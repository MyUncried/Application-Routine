import { DEFAULT_GUIDANCE_EVENTS, type GuidanceEvent, type GuidanceEvents, type GuidanceSettings } from "@/domain/preferences/guidanceSettings";
import type { ExecutionSignal, SignalObjective } from "@/features/execution/ExecutionService";
import { ExecutionSounds, type BeepPort, type BeepTone } from "@/infrastructure/audio/ExecutionSounds";
import { ExecutionVoice, type VoicePort } from "@/infrastructure/speech/ExecutionVoice";
import { strings } from "@/shared/i18n";

import { deviceVibration, type VibrationPort } from "./ExecutionVibration";

/**
 * PRE-10.2 — signaux d'exécution (ch12 §12.11 ; conception §16.1). Le moteur demande un signal ; cet adaptateur
 * le restitue sur trois canaux indépendants : vibration (préférence `Vibrations` du Profil), Sons et Annonces
 * vocales (interrupteurs de l'Exécution ; ch08 « Guidage sonore »).
 *
 * Table de guidage : définition de Hermann du 10/11/2026 (formulaire « Guidage sonore KODJO »), mise à jour
 * avec ses choix suivants dans le formulaire et la recette du 10/11/2026 (G2 à G10, constats). Recopiée dans
 * ch08 et la spec `pre10-son-voix`.
 * - Le prochain exercice est annoncé avant son départ (« À suivre : Pompes »), au début du Compte à rebours
 *   initial, de la Pause ou de la récupération qui le précède ; au départ, après le sifflet, son objectif
 *   (« 12 répétitions »), précédé du nom s'il n'a pas été annoncé avant (recette h4, constat c).
 * - Bilatéral : « premier côté » au départ, « Second côté » au changement de côté (recette du 13/11/2026, Hermann : « Changer l'annonce "changer de coté" par "second coté" » ; [« Changez de côté » — remplacé]).
 * - Zéro d'une étape chronométrée : double bip, sauf si l'étape suivante a son propre son (un seul signal par
 *   instant, T07 ; recette h2). Arrivée sur une Pause ou une récupération : double bip (recette k3).
 * - Pause demandée par l'utilisateur : double bip (constat a). Achèvement de la Séance : fanfare courte, puis
 *   « Bravo, séance terminée » (recette a1, catégorie début et fin de séance).
 * - Aucun bip de cadence juste après un autre son (recette h2 : sifflet et clic ensemble).
 * - Une étape sans son défini et dont l'annonce est coupée reçoit un bip grave (S5).
 * Premier plan seulement (arrière-plan : tranche suivante). Un échec natif n'interrompt jamais l'Exécution.
 */
export type Vibration = "NONE" | "LIGHT" | "TAP" | "MEDIUM" | "HEAVY";
export type Cue = { readonly sound: BeepTone | null; readonly volume: number; readonly vibration: Vibration };

export const GUIDANCE = {
  countdownStart: { sound: null, volume: 1, vibration: "HEAVY" },
  // Recette du 13/11/2026 (mesure : vibration à l'heure, mais trois tapotements traînant après le bip ; choix de Hermann
  // « Un seul tapotement fort »). [« MEDIUM » (trois tapotements) — remplacé.]
  lastSeconds: { sound: "BIP_GRAVE", volume: 1, vibration: "TAP" },
  zero: { sound: "BIP_DOUBLE", volume: 1, vibration: "NONE" },
  startTimed: { sound: "SIFFLET_ROULE", volume: 0.55, vibration: "HEAVY" },
  startStopwatch: { sound: "SIFFLET_PUR", volume: 0.55, vibration: "HEAVY" },
  sideChange: { sound: "SIFFLET_COURT", volume: 0.55, vibration: "HEAVY" },
  cadence: { sound: "CLIC_DOUX", volume: 0.35, vibration: "LIGHT" },
  // Recette du 10/11/2026 (constat B ; choix « Bip et nom de la phase ») : son provisoire, à choisir dans le formulaire.
  phase: { sound: "BIP_COURT", volume: 0.5, vibration: "LIGHT" },
  minute: { sound: "DING", volume: 0.15, vibration: "LIGHT" },
  // Recette du 11/11/2026 (y5) : mi-temps d'un exercice en Durée définie ; son par défaut de l'événement (Bip long).
  halfTime: { sound: "BIP_LONG", volume: 0.6, vibration: "MEDIUM" },
  // Recette du 10/11/2026 (k3) : double bip à l'arrivée sur une Pause ou une récupération, au zéro comme après Suivant.
  seriesPause: { sound: "BIP_DOUBLE", volume: 1, vibration: "HEAVY" },
  recovery: { sound: "BIP_DOUBLE", volume: 1, vibration: "HEAVY" },
  stopPoint: { sound: "BIP_DOUBLE", volume: 1, vibration: "HEAVY" },
  userPause: { sound: "BIP_DOUBLE", volume: 1, vibration: "HEAVY" },
  sessionEnd: { sound: null, volume: 1, vibration: "MEDIUM" },
  finish: { sound: "FANFARE_COURTE", volume: 0.6, vibration: "MEDIUM" },
  other: { sound: "BIP_GRAVE", volume: 1, vibration: "HEAVY" },
} as const satisfies Record<string, Cue>;

/** Délai entre le son et l'annonce, pour ne pas les superposer. */
export const ANNOUNCEMENT_AFTER_SOUND_MS = 500;

/** Délai entre la fanfare de fin (0,64 s) et « Bravo, séance terminée ». */
export const ANNOUNCEMENT_AFTER_FINISH_MS = 800;

/** Pas de bip de cadence moins de ce délai après un autre son (sifflet, bips de fin, double bip). */
export const CADENCE_QUIET_AFTER_SOUND_MS = 700;


type Defer = (run: () => void, delayMs?: number) => void;

/** Minuterie annulable des vibrations programmées d'avance (recette du 13/11/2026). */
export type VibrationTimer = { readonly set: (run: () => void, delayMs: number) => unknown; readonly clear: (handle: unknown) => void };

const jsTimer: VibrationTimer = {
  set: (run, delayMs) => setTimeout(run, delayMs),
  clear: (handle) => clearTimeout(handle as ReturnType<typeof setTimeout>),
};

const later: Defer = (run, delayMs = 0) => {
  if (delayMs > 0) setTimeout(run, delayMs);
  else run();
};

/**
 * Guidance d'un signal : son, vibration, annonce et événement du guidage sonore (documentation de main `ebe72f76`,
 * RM-087) dont le réglage Son et Vibration s'applique ; `null` pour une étape qui n'en relève d'aucun.
 */
export type Guidance = {
  readonly cue: Cue;
  readonly announcement: string | null;
  readonly event?: GuidanceEvent | null;
  /** D-530 : annonce du tour seule, aucun son (pas même un son choisi pour l'événement) — « jamais les deux ». */
  readonly silent?: boolean;
};

/** Volume d'un son choisi pour un événement qui n'en avait pas par défaut. */
const CHOSEN_SOUND_VOLUME = 0.6;

/**
 * Catégories d'annonces vocales, réglées séparément dans le Profil — décision de Hermann du 10/11/2026 (« Il faut
 * séparer : noms d'exercices ; pauses / récupérations / point d'arrêt ; début / fin de séance ; changements de
 * côté », plus les répétitions ou la durée). L'interrupteur Voix de la séance coupe toutes les annonces.
 */
export type Announcements = {
  /** Nom de l'exercice au départ et « À suivre : … ». */
  readonly names: boolean;
  /** Répétitions, durée, « jusqu'à l'échec ». */
  readonly objective: boolean;
  /** « Pause », « Récupération » (et le Point d'arrêt, sans annonce aujourd'hui). */
  readonly pauses: boolean;
  /** « Préparez-vous » (et la fin de séance, sans annonce aujourd'hui). */
  readonly session: boolean;
  /** « Premier côté », « Second côté » (recette du 13/11/2026). */
  readonly sides: boolean;
  /** Nom de chaque phase du mouvement (« Descente », « Montée »…). */
  readonly phases: boolean;
  /**
   * D-530 / RM-269 (Hermann, 18/11/2026) : début de chaque tour d'un For time ou d'un AMRAP (« Premier tour, 21 répétitions »).
   * Activée : annonce seule, sans son ; coupée : son seul (réglage Son et Vibration du départ d'exercice), sans annonce.
   */
  readonly rounds: boolean;
  /** D-663, RM-290 : approche de l'objectif de distance (annonce jouée au lot final, avec la mesure GPS). */
  readonly distanceApproach: boolean;
};

export const ALL_ANNOUNCEMENTS: Announcements = { names: true, objective: true, pauses: true, session: true, sides: true, phases: true, rounds: true, distanceApproach: true };

export class ExecutionSignalAdapter {
  private vibrationEnabled = true;
  private soundEnabled = true;
  private voiceEnabled = true;
  /** Catégories d'annonces du Profil (groupe Guidage). */
  private announce: Announcements = ALL_ANNOUNCEMENTS;
  /** Son et vibration des neuf événements (Profil ou Séance). */
  private events: GuidanceEvents = DEFAULT_GUIDANCE_EVENTS;
  /** Nom déjà annoncé comme « À suivre », pour ne pas le répéter au départ. */
  private announcedNext: string | null = null;
  /** L'étape qui se termine était chronométrée : son zéro est marqué (bip grave). */
  private previousTimed = false;
  /** Dernier exercice commencé : seul ce qui change est annoncé à la Série suivante (recette du 13/11/2026). */
  private lastActivity: { readonly name: string | null; readonly sideRank: 1 | 2 | null; readonly series: number | null; readonly objective: string | null } | null = null;
  /** Dernier signal joué, pour ne jamais restituer deux fois le même. */
  private lastKey: string | null = null;
  /** Instant logique du dernier son autre qu'un bip de cadence. */
  private lastSoundAtMs: number | null = null;
  /** Signaux dont le son est déjà programmé sur l'horloge audio (§8, étape 3) : à leur instant, ni rejoué ni doublé. */
  private readonly scheduled = new Set<string>();
  /**
   * Vibrations programmées avec leur son (recette du 13/11/2026, Hermann : « Les vibrations sont légèrement en retard
   * par rapport au bip ») : à leur instant, `play` ne vibre plus.
   */
  private readonly scheduledVibrations = new Map<string, unknown>();
  /** Instant du dernier son programmé autre qu'un bip de cadence (oublié à l'annulation). */
  private lastScheduledSoundAtMs: number | null = null;
  /** Annonces différées : une Pause invalide celles demandées avant elle. */
  private voiceEpoch = 0;
  /** Annonce coupée par la Pause, et l'étape où elle l'a été. */
  private interrupted: { readonly text: string; readonly target: string | null } | null = null;
  /** Étape en cours à la dernière Pause. */
  private pausedTarget: string | null = null;

  constructor(
    private readonly vibrator: VibrationPort = deviceVibration(),
    private readonly beeps: BeepPort = new ExecutionSounds(),
    private readonly voice: VoicePort = new ExecutionVoice(),
    private readonly defer: Defer = later,
    private readonly timer: VibrationTimer = jsTimer,
  ) {}

  /** Préférence Vibrations du Profil (vibrations fonctionnelles de séance). */
  setVibrationEnabled(enabled: boolean): void {
    this.vibrationEnabled = enabled;
  }

  /** Catégories d'annonces du Profil (spec `spec-guidage-reglages` §3.1, décision du 10/11/2026). */
  setAnnouncements(announcements: Announcements): void {
    this.announce = announcements;
  }

  /**
   * Réglages du guidage sonore effectifs pour la Séance (Profil, ou modale de Composition validée) : six annonces
   * vocales, son et vibration des neuf événements (RM-087).
   */
  setGuidance(settings: GuidanceSettings): void {
    this.announce = { ...settings.announcements };
    this.events = settings.events;
  }

  /** Sons et Annonces vocales : état initial selon le Profil (groupe Guidage), modifiables pendant (ch08). */
  setAudible(sound: boolean, voice: boolean): void {
    this.soundEnabled = sound;
    this.voiceEnabled = voice;
    if (!sound) this.cancelScheduled();
    if (sound) this.beeps.prepare?.();
    if (voice) this.voice.prepare?.();
  }

  get audible(): { readonly sound: boolean; readonly voice: boolean } {
    return { sound: this.soundEnabled, voice: this.voiceEnabled };
  }

  /**
   * Fin de PRE-10, sons programmés à l'avance (spec `spec-guidage-reglages` §8, étape 3 ; Hermann, 12/11/2026 : « Sons
   * programmés à l’avance ») : le son d'un signal de l'étape (cadence, dernières secondes, minute, mi-temps, phase) est
   * programmé sur l'horloge audio `delayMs` avant son instant, pour tomber à l'heure exacte. À son instant, `play`
   * restitue la vibration et l'annonce, sans rejouer le son. Bibliothèque indisponible : rien n'est programmé, le son
   * est joué à son instant comme avant.
   */
  schedule(signal: ExecutionSignal, delayMs: number): void {
    if (signal.kind === "TRANSITION") return;
    const key = signalKey(signal);
    if (key === this.lastKey || this.scheduled.has(key) || this.scheduledVibrations.has(key) || this.quietCadence(signal)) return;
    const guidance = this.guidance(signal);
    // Recette du 13/11/2026 (Hermann : « Les vibrations sont légèrement en retard par rapport au bip », puis « La
    // correction de la vibration doit être appliquée pour toute vibration, les comptes à rebours, bip de phase, etc ») :
    // toute vibration d'un signal de l'étape (dernières secondes, phase, cadence, minute, mi-temps) part de sa propre
    // minuterie réglée sur son instant, avec ou sans son, au lieu d'attendre le rafraîchissement suivant (jusqu'à 250 ms).
    const level = this.vibrationOf(guidance);
    if (level !== null) {
      const handle = this.timer.set(() => {
        if (this.scheduledVibrations.get(key) !== handle) return;
        if (this.vibrationEnabled) this.vibrator.vibrate(level);
      }, delayMs);
      this.scheduledVibrations.set(key, handle);
    }
    if (!this.soundEnabled || this.beeps.schedule === undefined) return;
    const sounding = this.soundOf(signal, guidance);
    if (sounding === null || !this.beeps.schedule(sounding.sound, sounding.volume, delayMs)) return;
    this.scheduled.add(key);
    if (signal.kind !== "CADENCE") this.lastScheduledSoundAtMs = Math.max(this.lastScheduledSoundAtMs ?? signal.atMs, signal.atMs);
  }

  /** Les sons programmés ne tomberont plus (Pause, étape suivante, Sons coupés…). */
  cancelScheduled(): void {
    this.scheduled.clear();
    for (const handle of this.scheduledVibrations.values()) this.timer.clear(handle);
    this.scheduledVibrations.clear();
    this.lastScheduledSoundAtMs = null;
    this.beeps.cancelScheduled?.();
  }

  /** Vibration d'un signal selon les préférences (Vibrations du Profil, réglage de l'événement), `null` sans vibration. */
  private vibrationOf(guidance: { readonly cue: Cue; readonly event?: string | null }): Exclude<Vibration, "NONE"> | null {
    const { cue, event } = guidance;
    const setting = event == null ? null : this.events[event as keyof GuidanceEvents];
    const vibrates = setting === null || setting === undefined || setting.vibration;
    return this.vibrationEnabled && vibrates && cue.vibration !== "NONE" ? cue.vibration : null;
  }

  play(signal: ExecutionSignal): void {
    const key = signalKey(signal);
    if (key === this.lastKey) return;
    this.lastKey = key;
    const preScheduled = this.scheduled.delete(key);
    const vibrationScheduled = this.scheduledVibrations.delete(key);
    if (!preScheduled && !vibrationScheduled && this.quietCadence(signal)) return;
    if (__DEV__) console.log(`[guidage] ${signal.kind} ${signal.phase ?? "-"} ${signal.atMs} vibration=${this.vibrationEnabled ? "oui" : "non"} sons=${this.soundEnabled ? "oui" : "non"} voix=${this.voiceEnabled ? "oui" : "non"} annonces=${JSON.stringify(this.announce)}`);
    const guidance = this.guidance(signal);
    const { announcement } = guidance;
    const level = vibrationScheduled ? null : this.vibrationOf(guidance);
    if (level !== null) this.vibrator.vibrate(level);
    const spoken = this.voiceEnabled ? announcement : null;
    const sounding = this.soundOf(signal, guidance);
    const played = this.soundEnabled && sounding !== null;
    if (played && !preScheduled) this.beeps.play(sounding.sound, sounding.volume);
    if (played && signal.kind !== "CADENCE") this.lastSoundAtMs = signal.atMs;
    if (spoken !== null && __DEV__) console.log(`[guidage] annonce « ${spoken} »`);
    const after = signal.kind === "FINISH" ? ANNOUNCEMENT_AFTER_FINISH_MS : ANNOUNCEMENT_AFTER_SOUND_MS;
    if (spoken !== null) {
      const epoch = this.voiceEpoch;
      this.defer(() => {
        // Coupée par une Pause survenue avant son départ : elle reprendra au début avec l'étape.
        if (epoch !== this.voiceEpoch) this.interrupted = { text: spoken, target: this.pausedTarget };
        else this.voice.say(spoken);
      }, played ? after : 0);
    }
  }

  /**
   * Recette du 12/11/2026 (Hermann, e1e : « L'annonce doit s'arrêter net à la pause, et reprendre au début lorsqu'on
   * recommence l'exercice ») : la Pause coupe l'annonce en cours ; la reprise de la même étape la redit depuis le
   * début. Une autre étape à la reprise (Réinitialiser, Suivant) ne la redit pas : elle a sa propre annonce.
   * [Annonce poursuivie pendant la Pause — remplacé.]
   */
  pauseVoice(target: string | null): void {
    this.voiceEpoch += 1;
    this.pausedTarget = target;
    const text = this.voice.interrupt?.() ?? null;
    if (text !== null) this.interrupted = { text, target };
  }

  resumeVoice(target: string | null): void {
    const interrupted = this.interrupted;
    this.interrupted = null;
    if (interrupted !== null && interrupted.target === target && this.voiceEnabled) this.voice.say(interrupted.text);
  }

  /** Pas de bip de cadence juste après un autre son (recette h2). */
  private quietCadence(signal: ExecutionSignal): boolean {
    if (signal.kind !== "CADENCE") return false;
    return [this.lastSoundAtMs, this.lastScheduledSoundAtMs].some((at) => at !== null && signal.atMs >= at && signal.atMs - at < CADENCE_QUIET_AFTER_SOUND_MS);
  }

  /** Son restitué pour un signal, selon la table de guidage et le réglage Son de son événement (RM-087). */
  private soundOf(signal: ExecutionSignal, { cue, announcement, event, silent }: Guidance): { readonly sound: BeepTone; readonly volume: number } | null {
    if (silent === true) return null;
    const setting = event == null ? null : this.events[event];
    const spoken = this.voiceEnabled ? announcement : null;
    // « Aucun » coupe uniquement le son de l'événement, sans bip de remplacement (RM-087).
    const muted = setting !== null && setting.sound === "NONE";
    const fallback = signal.kind === "TRANSITION" && spoken === null && !muted ? GUIDANCE.other : null;
    const base = cue.sound !== null ? cue : fallback;
    const chosen = setting !== null && setting.sound !== "DEFAULT" && setting.sound !== "NONE" ? setting.sound : null;
    if (muted) return null;
    if (chosen !== null) return { sound: chosen, volume: base?.volume ?? CHOSEN_SOUND_VOLUME };
    return base !== null && base.sound !== null ? { sound: base.sound, volume: base.volume } : null;
  }

  /** Son, vibration et annonce d'un signal ; tient compte du « À suivre » déjà annoncé et de l'étape précédente. */
  guidance(signal: ExecutionSignal): Guidance {
    // Recette du 13/11/2026 (Hermann : « Annoncer les changements de phase jusqu'à la fin, oui ») : un bip des dernières
    // secondes qui tombe sur un changement de phase annonce aussi la phase.
    if (signal.kind === "COUNTDOWN")
      return { cue: GUIDANCE.lastSeconds, announcement: signal.phaseChange === true && this.announce.phases ? cleanName(signal.phaseLabel) : null, event: "COUNTDOWN" };
    if (signal.kind === "CADENCE") return { cue: GUIDANCE.cadence, announcement: null, event: "CADENCE" };
    if (signal.kind === "MINUTE") return { cue: GUIDANCE.minute, announcement: null, event: "EVERY_MINUTES" };
    if (signal.kind === "HALF_TIME") return { cue: GUIDANCE.halfTime, announcement: null, event: "HALF_TIME" };
    if (signal.kind === "PHASE") return { cue: GUIDANCE.phase, announcement: this.announce.phases ? cleanName(signal.phaseLabel) : null, event: "PHASE_CHANGE" };
    // Recette du 10/11/2026 (a1) : « Bravo, séance terminée » après la fanfare, catégorie début et fin de séance.
    if (signal.kind === "FINISH") return { cue: GUIDANCE.finish, announcement: this.announce.session ? strings.voice.sessionFinished : null, event: "SESSION_END" };
    if (signal.kind === "PAUSE") return { cue: GUIDANCE.userPause, announcement: null, event: "STOP_POINT" };
    // Recette du 17/11/2026 (Hermann : « Quand on appuie sur pause dans le centre du cercle, on doit entendre le double bip (paramétrage partagé avec la pause) et un bip long (celui de la minute) lorsqu'on redémarre ») : reprise d'une durée retenue — le son choisi pour « Toutes les minutes », sinon un bip long (ce son joue même si la minute
    // est réglée sur « Aucun », son réglage par défaut).
    // Précision du 18/11/2026 (Hermann : « Normalement le son est le bip long de la minute, mais le réglage est celui du démarrage d'un
    // exercice ») : bip long par défaut, réglage Son et Vibration de « Démarrage d'un exercice ». [Son choisi pour « Toutes les minutes »,
    // joué même sur « Aucun » — remplacé.]
    if (signal.kind === "RELEASE") return { cue: { sound: "BIP_LONG", volume: GUIDANCE.halfTime.volume, vibration: "LIGHT" }, announcement: null, event: "EXERCISE_START" };
    if (signal.phase === "INITIAL_COUNTDOWN") {
      // Nouvelle Exécution : rien n'est hérité de la précédente (recette du 10/11/2026, constat f).
      this.announcedNext = null;
      this.previousTimed = false;
      this.lastActivity = null;
    }
    // D-530 / RM-269 (Hermann, 18/11/2026 : « annonce à chaque tour : Premier / Deuxième / … tour, X répétition » ; « soit le bip,
    // soit l’annonce » ; « l’objectif du tour » ; « le tour qui démarre ») : début d'un tour du For time ou de l'AMRAP dont l'objectif de
    // répétitions est un nombre unique. Un tour d'objectif non unique garde l'annonce d'avant (cas non tranché, rapport D-530).
    const round = signal.kind === "TRANSITION" && signal.phase === "ACTIVITY" && signal.sideRank !== 2 && signal.round != null && signal.round.repetitions !== null ? signal.round : null;
    const roundName = round === null ? null : this.roundNameOf(signal);
    const previousTimed = this.previousTimed;
    this.previousTimed = signal.timed === true;
    const { cue, announcement } = this.transition(signal);
    if (round !== null) {
      // Interrupteur « Annonce des tours » activé (et voix de la séance active) : annonce seule, sans son.
      if (this.announce.rounds && this.voiceEnabled) {
        const parts = [capitalize(strings.voice.roundOrdinal.replace("{ordinal}", roundOrdinal(round.rank))), roundName, this.announce.sides && signal.sideRank === 1 ? strings.voice.firstSide : null, repetitionsText(round.repetitions!)];
        return { cue: { sound: null, volume: 1, vibration: cue.vibration }, announcement: parts.filter((part): part is string => part !== null).join(", "), event: "EXERCISE_START", silent: true };
      }
      // Sinon : son seul, selon le réglage Son et Vibration existant, sans annonce.
      return { ...this.transitionGuidance(signal, cue, null, previousTimed), announcement: null };
    }
    return this.transitionGuidance(signal, cue, announcement, previousTimed);
  }

  /**
   * D-530 : nom dit au début d'un tour, selon la règle existante — catégorie « Nom des exercices » active, nom différent de l'exercice
   * précédent (recette du 13/11/2026 : « ne pas répéter ce qui ne change pas ») et pas déjà annoncé en « À suivre ».
   */
  private roundNameOf(signal: ExecutionSignal): string | null {
    const name = cleanName(signal.exerciseName);
    if (!this.announce.names || name === null || this.announcedNext === name) return null;
    return this.lastActivity !== null && this.lastActivity.name === name ? null : name;
  }

  /** Son, vibration et annonce d'une transition (fenêtre EMOM, zéro de l'étape chronométrée), une fois la transition calculée. */
  private transitionGuidance(signal: ExecutionSignal, cue: Cue, announcement: string | null, previousTimed: boolean): Guidance {
    // PRE-11 (T2, arbitrage de Hermann du 18/11/2026 : « Bip long de la minute au début de chaque fenêtre (réglage « Démarrage d'un
    // exercice ») ») : début d'une fenêtre EMOM — l'annonce est conservée, le son est le bip long.
    if (signal.kind === "TRANSITION" && signal.windowStart === true) return { cue: { sound: "BIP_LONG", volume: GUIDANCE.halfTime.volume, vibration: cue.vibration }, announcement, event: "EXERCISE_START" };
    const event = transitionEvent(signal);
    // Zéro de l'étape chronométrée qui se termine : double bip (événement Compte à rebours), si l'étape qui commence
    // n'a pas son propre son.
    if (cue.sound === null && previousTimed) return { cue: { ...GUIDANCE.zero, vibration: cue.vibration }, announcement, event: event === "SESSION_END" ? "COUNTDOWN" : event };
    return { cue, announcement, event };
  }

  private transition(signal: ExecutionSignal): Guidance {
    const name = cleanName(signal.exerciseName);
    switch (signal.phase) {
      case "INITIAL_COUNTDOWN":
        return { cue: GUIDANCE.countdownStart, announcement: sentences(this.announce.session ? strings.voice.getReady : null, this.nextPart(signal)) };
      case "SERIES_PAUSE":
        return { cue: GUIDANCE.seriesPause, announcement: sentences(this.announce.pauses ? strings.voice.pause : null, this.nextPart(signal)) };
      // Recette EMOM du 18/11/2026 (Hermann : « Appui sur Suivant : double bip de la pause (même paramétrage) ») : le repos révélé d'une
      // fenêtre EMOM ou Death by a le son de la Pause entre les Séries (même événement « Point d'arrêt »), sans annonce. [Aucun son — remplacé.]
      case "WINDOW_REST":
        return { cue: GUIDANCE.seriesPause, announcement: null };
      case "SIDE_RECOVERY":
      case "POST_ACTIVITY_RECOVERY":
      case "BLOCK_REST":
        return { cue: GUIDANCE.recovery, announcement: sentences(this.announce.pauses ? strings.voice.recovery : null, this.nextPart(signal)) };
      case "STOP_POINT":
        return { cue: GUIDANCE.stopPoint, announcement: null };
      case "SESSION_END":
        return { cue: GUIDANCE.sessionEnd, announcement: null };
      case "ACTIVITY": {
        const alreadyAnnounced = name !== null && this.announcedNext === name;
        this.announcedNext = null;
        const previous = this.lastActivity;
        const objective = objectiveText(signal.objective);
        const series = signal.series ?? null;
        this.lastActivity = { name, sideRank: signal.sideRank, series: series?.current ?? null, objective };
        // Recette du 13/11/2026 (Hermann : « ne pas répéter ce qui ne change pas (le nom de l'exercice, le côté) ;
        // annoncer deuxième série, troisième série, etc. ») : Série suivante du même exercice, seul ce qui change est
        // annoncé. Même Série et même côté (Réinitialiser) : annonce complète, comme avant.
        // Recette du 18/11/2026 (Hermann, amrap-1 : « Appui sur +Tour - Annonce : ne pas répéter le nom du mouvement s'il ne change pas,
        // seulement le nombre de répétition / durée ») : début d'un tour (AMRAP, For time) sur le même mouvement que l'étape précédente —
        // ni le nom, ni la série ; l'objectif seul (côté compris). [Annonce complète « Nom, objectif » — remplacé.]
        // Seul le cas où la série et le côté sont aussi identiques (tour AMRAP d'un mouvement : Série 1 à chaque tour) est concerné ; une
        // série ou un côté qui change garde la règle ci-dessous (For time inchangé).
        if (signal.round != null && previous !== null && previous.name === name && previous.series === (series?.current ?? null) && previous.sideRank === signal.sideRank) {
          const parts = [this.announce.objective ? objective : null].filter((part): part is string => part !== null);
          return { cue: signal.timed === false ? GUIDANCE.startStopwatch : GUIDANCE.startTimed, announcement: parts.length === 0 ? null : capitalize(parts.join(", ")) };
        }
        const continuing = previous !== null && previous.name === name && (previous.series !== (series?.current ?? null) || (previous.sideRank !== null && signal.sideRank !== null && previous.sideRank !== signal.sideRank));
        if (continuing) {
          const sideChanged = previous.sideRank !== signal.sideRank;
          const seriesPart = series !== null && series.total > 1 && previous.series !== series.current ? strings.voice.seriesOrdinal.replace("{ordinal}", ordinal(series.current)) : null;
          const objectivePart = this.announce.objective && objective !== previous.objective ? objective : null;
          if (sideChanged && signal.sideRank === 2) {
            const parts = [this.announce.sides ? strings.voice.secondSide : null, seriesPart, objectivePart].filter((part): part is string => part !== null);
            return { cue: GUIDANCE.sideChange, announcement: parts.length === 0 ? null : capitalize(parts.join(", ")) };
          }
          const parts = [this.announce.sides && sideChanged && signal.sideRank === 1 ? strings.voice.firstSide : null, seriesPart, objectivePart].filter((part): part is string => part !== null);
          return { cue: signal.timed === false ? GUIDANCE.startStopwatch : GUIDANCE.startTimed, announcement: parts.length === 0 ? null : capitalize(parts.join(", ")) };
        }
        if (signal.sideRank === 2) return { cue: GUIDANCE.sideChange, announcement: this.announce.sides ? strings.voice.secondSide : null };
        const cue = signal.timed === false ? GUIDANCE.startStopwatch : GUIDANCE.startTimed;
        // Après le sifflet : nom (s'il n'a pas été annoncé avant), côté, puis objectif (recette h4, constat c).
        const parts = [
          this.announce.names && !alreadyAnnounced ? name : null,
          this.announce.sides && signal.sideRank === 1 ? strings.voice.firstSide : null,
          this.announce.objective ? objectiveText(signal.objective) : null,
        ].filter((part): part is string => part !== null);
        return { cue, announcement: parts.length === 0 ? null : capitalize(parts.join(", ")) };
      }
      default:
        return { cue: GUIDANCE.other, announcement: null };
    }
  }

  /**
   * « À suivre : Fente » lorsque l'étape suivante est un autre exercice et que les noms sont annoncés. Pendant le
   * Compte à rebours initial d'une Séance de plusieurs Exercices : « Premier exercice : Fente » (recette du 11/11/2026,
   * constat b, Hermann : « Première annonce d'exercices, dire "Premier exercice" s'il y en a plus d'un, et sinon "A
   * suivre" comme maintenant »).
   */
  private nextPart(signal: ExecutionSignal): string | null {
    const next = signal.next;
    const nextName = next?.phase === "ACTIVITY" ? cleanName(next.exerciseName) : null;
    if (!this.announce.names || nextName === null || nextName === cleanName(signal.exerciseName)) return null;
    if (this.voiceEnabled) this.announcedNext = nextName;
    const first = signal.phase === "INITIAL_COUNTDOWN" && (signal.exerciseCount ?? 0) > 1;
    return (first ? strings.voice.firstExercise : strings.voice.next).replace("{name}", () => nextName);
  }
}

/** « premier », « deuxième »… (annonce des tours, D-530). */
function roundOrdinal(rank: number): string {
  const words: readonly string[] = strings.voice.roundOrdinals;
  return words[rank - 1] ?? strings.voice.ordinalFallback.replace("{rank}", String(rank));
}

/** « 21 répétitions », « 1 répétition » au singulier (D-530). */
function repetitionsText(value: number): string {
  return value === 1 ? strings.voice.repetitionsOne : strings.voice.repetitionsMany.replace("{n}", String(value));
}

/** « Première », « Deuxième »… (annonce des Séries, recette du 13/11/2026). */
function ordinal(rank: number): string {
  const words: readonly string[] = strings.voice.ordinals;
  return words[rank - 1] ?? strings.voice.ordinalFallback.replace("{rank}", String(rank));
}

function signalKey(signal: Pick<ExecutionSignal, "kind" | "atMs">): string {
  return `${signal.kind}@${signal.atMs}`;
}

/** Événement du guidage sonore d'une transition (ch13 : « Point d’arrêt » regroupe pauses, récupérations et points d’arrêt). */
function transitionEvent(signal: ExecutionSignal): GuidanceEvent | null {
  switch (signal.phase) {
    case "INITIAL_COUNTDOWN":
      return "COUNTDOWN";
    case "SERIES_PAUSE":
    case "WINDOW_REST":
    case "SIDE_RECOVERY":
    case "POST_ACTIVITY_RECOVERY":
    case "BLOCK_REST":
    case "STOP_POINT":
      return "STOP_POINT";
    case "SESSION_END":
      return "SESSION_END";
    case "ACTIVITY":
      return signal.sideRank === 2 ? "SIDE_CHANGE" : "EXERCISE_START";
    default:
      return null;
  }
}

/** Phrases d'une annonce, dans l'ordre ; `null` si aucune. */
function sentences(...parts: readonly (string | null)[]): string | null {
  const kept = parts.filter((part): part is string => part !== null);
  return kept.length === 0 ? null : kept.join(". ");
}

function cleanName(name: string | null | undefined): string | null {
  return name === null || name === undefined || name.trim() === "" ? null : name.trim();
}

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** Objectif annoncé avec le nom (recette du 10/11/2026, G8 ; spec `spec-guidage-reglages` §7.3). */
export function objectiveText(objective: SignalObjective | undefined): string | null {
  const target = objective?.target;
  if (target === undefined) return null;
  if (target.kind === "FAILURE") return strings.voice.failure;
  if (target.kind !== "NUMBER" || target.value <= 0) return null;
  if (objective?.mode === "REPETITIONS") return target.value === 1 ? strings.voice.repetitionsOne : strings.voice.repetitionsMany.replace("{n}", String(target.value));
  if (objective?.mode === "DURATION") return durationWords(target.value);
  return null;
}

function durationWords(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const rest = Math.round(seconds % 60);
  const unit = (n: number, one: string, many: string) => (n === 1 ? one : many.replace("{n}", String(n)));
  const minutesText = unit(minutes, strings.voice.minutesOne, strings.voice.minutesMany);
  if (minutes === 0) return unit(rest, strings.voice.secondsOne, strings.voice.secondsMany);
  if (rest === 0) return minutesText;
  return `${minutesText} ${rest}`;
}

/** Texte annoncé au début d'une étape, sans contexte d'enchaînement (ch08 « Guidage sonore »). */
export function announcementOf(signal: Pick<ExecutionSignal, "phase" | "exerciseName" | "sideRank">): string | null {
  const silent = new ExecutionSignalAdapter({ vibrate: () => undefined }, { play: () => undefined }, { say: () => undefined });
  return silent.guidance({ kind: "TRANSITION", atMs: 0, ...signal }).announcement;
}
