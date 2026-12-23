import type { VideoPlayer } from "expo-video";
import { useEffect, useState, useSyncExternalStore } from "react";

import { voiceAnnouncements } from "@/infrastructure/speech/ExecutionVoice";

/**
 * Lecteur vidéo de l'écran d'exécution (D-203 § 6, D-627) : lecteur natif `expo-video` 57 (exception à AD-17 autorisée par
 * Hermann le 02/12/2026 ; API relue dans la documentation versionnée SDK 57), jamais un lecteur réimplémenté.
 *
 * - Un lecteur par vidéo affichée, créé par `createVideoPlayer` quand la vidéo devient le média courant et libéré
 *   (`release`, obligatoire hors du crochet `useVideoPlayer`, documentation SDK 57) quand elle cesse de l'être. Le lecteur
 *   appartient à la zone média, pas à une vue : le MÊME lecteur passe de la vue du demi-écran à celle du plein écran, sans
 *   coupure (D-627).
 * - Aucune lecture automatique : le lecteur est créé à l'arrêt, sans boucle ; seule l'action Lecture appelle `play()`.
 * - Son actif par défaut (CONCEPTION § 6) ; mode de mixage `duckOthers`, celui de la session audio de l'Exécution
 *   (`ExecutionSounds`), pour ne pas la reconfigurer (le mode s'applique à toute l'application, documentation SDK 57).
 * - Annonce vocale KODJO en cours : volume abaissé à `ANNOUNCEMENT_VIDEO_VOLUME`, puis rendu à 1 à la fin de l'annonce
 *   (CONCEPTION § 6, signal `voiceAnnouncements` d'`ExecutionVoice`) ; le son de la vidéo reste actif (jamais coupé).
 * - Module natif absent ou création en échec : `unavailable`, sans exception (média indisponible, CONCEPTION § 10).
 */
type ExpoVideoModule = typeof import("expo-video");

let videoModule: ExpoVideoModule | null | undefined;

/**
 * Volume de la vidéo pendant une annonce vocale KODJO (CONCEPTION § 6 : « temporairement abaissé »). Valeur technique, sans
 * règle chiffrée dans les sources ; écoute jugée par Hermann sur iPhone.
 */
export const ANNOUNCEMENT_VIDEO_VOLUME = 0.2;

/** Chargement paresseux (même module natif que `VideoPoster.ts`) : rien n'est chargé tant qu'aucune vidéo n'est affichée. */
export function loadExecutionVideo(): ExpoVideoModule | null {
  if (videoModule === undefined) {
    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      videoModule = require("expo-video") as ExpoVideoModule;
    } catch {
      videoModule = null;
    }
  }
  return videoModule;
}

export type ExecutionVideoState = {
  readonly player: VideoPlayer | null;
  readonly playing: boolean;
  readonly failed: boolean;
  /** Lecture arrivée au bout (`playToEnd`) ; remis à faux dès que la lecture reprend. */
  readonly ended: boolean;
};

const IDLE: ExecutionVideoState = { player: null, playing: false, failed: false, ended: false };

/** Position considérée comme la fin de la vidéo (secondes). */
const END_TOLERANCE_S = 0.05;
/** Après `playToEnd`, marge sous la fin au-dessus de laquelle la lecture repart du début (secondes). */
const ENDED_REWIND_S = 0.5;

/**
 * Lancer la lecture (action Lecture du demi-écran, Lecture/Pause ou toucher de la vidéo en plein écran). Recette du 02/12/2026
 * (me-plein-ecran i, Hermann : « lorsque la vidéo va au bout, on ne peut pas la relancer sans quitter la vidéo et revenir ») :
 * arrivée au bout, la lecture repart du début (`currentTime = 0`, documentation expo-video SDK 57) ; sinon elle reprend où elle
 * est. Le lecteur natif ne repart pas de lui-même après la fin (`loop = false`).
 */
export function startVideoPlayback(state: ExecutionVideoState): void {
  const player = state.player;
  if (player === null) return;
  const atEnd = player.duration > 0 && player.currentTime >= player.duration - END_TOLERANCE_S;
  if (atEnd || (state.ended && player.duration > 0 && player.currentTime >= player.duration - ENDED_REWIND_S)) player.currentTime = 0;
  player.play();
}

/**
 * Emplacement du lecteur courant : système externe (lecteur natif) dont l'état est lu par `useSyncExternalStore`. Il crée le
 * lecteur d'une source, suit sa lecture et son erreur, puis le libère quand la source change ou que la zone disparaît.
 */
class VideoSlot {
  private state: ExecutionVideoState = IDLE;
  private readonly listeners = new Set<() => void>();
  private detach: (() => void) | null = null;

  readonly subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  readonly snapshot = () => this.state;

  private set(next: ExecutionVideoState): void {
    this.state = next;
    for (const listener of [...this.listeners]) listener();
  }

  load(uri: string): void {
    this.clear();
    const video = loadExecutionVideo();
    let player: VideoPlayer;
    try {
      if (video === null) throw new Error("expo-video indisponible");
      player = video.createVideoPlayer(uri);
      player.loop = false;
      player.audioMixingMode = "duckOthers";
      // Progression du plein écran : un événement `timeUpdate` toutes les 250 ms (0 par défaut : aucun événement).
      player.timeUpdateEventInterval = 0.25;
    } catch {
      this.set({ player: null, playing: false, failed: true, ended: false });
      return;
    }
    const update = (patch: Partial<ExecutionVideoState>) => {
      if (this.state.player === player) this.set({ ...this.state, ...patch });
    };
    const subscriptions = [
      player.addListener("playingChange", ({ isPlaying }) => update(isPlaying ? { playing: true, ended: false } : { playing: false })),
      player.addListener("playToEnd", () => update({ ended: true })),
      player.addListener("statusChange", ({ status }) => update({ failed: status === "error" })),
    ];
    // Annonces vocales : volume abaissé pendant la parole, rendu ensuite.
    const duck = (speaking: boolean) => {
      try {
        player.volume = speaking ? ANNOUNCEMENT_VIDEO_VOLUME : 1;
      } catch {
        // Lecteur libéré : rien à faire.
      }
    };
    duck(voiceAnnouncements.isSpeaking());
    const stopDucking = voiceAnnouncements.subscribe(duck);
    this.detach = () => {
      stopDucking();
      for (const subscription of subscriptions) subscription.remove();
      try {
        player.pause();
        player.release();
      } catch {
        // Lecteur déjà libéré : rien à faire.
      }
    };
    this.set({ player, playing: false, failed: player.status === "error", ended: false });
  }

  clear(): void {
    const detach = this.detach;
    this.detach = null;
    if (detach !== null) {
      // L'état passe à vide AVANT la libération : aucun rendu ne pilote un lecteur libéré.
      this.set(IDLE);
      detach();
    } else if (this.state !== IDLE) {
      this.set(IDLE);
    }
  }
}

/** `source` : vidéo courante (clé de galerie et URI d'affichage), `null` sans vidéo courante. */
export function useExecutionVideoPlayer(source: { readonly key: string; readonly uri: string } | null): ExecutionVideoState {
  const key = source?.key ?? null;
  const uri = source?.uri ?? null;
  const [slot] = useState(() => new VideoSlot());
  useEffect(() => {
    if (key === null || uri === null) return;
    slot.load(uri);
    return () => slot.clear();
  }, [slot, key, uri]);
  const state = useSyncExternalStore(slot.subscribe, slot.snapshot, slot.snapshot);
  return key === null ? IDLE : state;
}
