/**
 * Tests seulement — `expo-video` simulé pour le média de l'Exécution : `createVideoPlayer` crée un lecteur dont l'état est piloté
 * par le test ; `VideoView` est une vue simple qui expose le lecteur reçu. Aucun rendu ni lecture natifs n'est prouvé ici : la
 * lecture réelle, le passage sans coupure au plein écran et le volume sont vérifiés sur iPhone.
 *
 * Emploi : `jest.mock("expo-video", () => jest.requireActual("@/features/execution/media/testing/fakeExpoVideo").fakeExpoVideoModule());`
 */
import { createElement } from "react";
import { View } from "react-native";

type Listener = (payload: never) => void;

export class FakeVideoPlayer {
  loop = true;
  volume = 1;
  muted = false;
  audioMixingMode = "auto";
  timeUpdateEventInterval = 0;
  currentTime = 0;
  duration = 30;
  status: "idle" | "loading" | "readyToPlay" | "error" = "readyToPlay";
  playing = false;
  released = false;
  readonly calls: string[] = [];
  private readonly listeners = new Map<string, Set<Listener>>();

  constructor(readonly uri: string) {}

  play(): void {
    this.calls.push("play");
    this.setPlaying(true);
  }

  pause(): void {
    this.calls.push("pause");
    this.setPlaying(false);
  }

  release(): void {
    this.calls.push("release");
    this.released = true;
  }

  addListener(event: string, listener: Listener): { remove(): void } {
    const set = this.listeners.get(event) ?? new Set<Listener>();
    set.add(listener);
    this.listeners.set(event, set);
    return { remove: () => set.delete(listener) };
  }

  emit(event: string, payload: unknown): void {
    for (const listener of [...(this.listeners.get(event) ?? [])]) (listener as (value: unknown) => void)(payload);
  }

  setPlaying(isPlaying: boolean): void {
    if (this.playing === isPlaying) return;
    this.playing = isPlaying;
    this.emit("playingChange", { isPlaying });
  }

  fail(): void {
    this.status = "error";
    this.emit("statusChange", { status: "error" });
  }
}

export const fakeVideo = { players: [] as FakeVideoPlayer[] };

export function resetFakeVideo(): void {
  fakeVideo.players.length = 0;
}

export function fakeExpoVideoModule() {
  return {
    createVideoPlayer: (source: string | { uri: string }) => {
      const player = new FakeVideoPlayer(typeof source === "string" ? source : source.uri);
      fakeVideo.players.push(player);
      return player;
    },
    VideoView: (props: Record<string, unknown>) => createElement(View, { ...props, testID: props.testID as string }),
  };
}
