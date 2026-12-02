import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { act, fireEvent, render, screen, within } from "@testing-library/react-native";
import { Text } from "react-native";

import { DUCKED_VIDEO_VOLUME, ExecutionMediaZone } from "../ExecutionMediaZone";
import type { ExecutionMediaItem } from "../executionMedia";

/**
 * Média de l'écran d'exécution d'un exercice (D-203, D-216, D-611, D-627 ; CONCEPTION-EXECUTION-MEDIA § 3 à 10).
 * Comportement seulement : aucun rendu visuel contrôlé. Le lecteur natif `expo-video` est simulé ; ses appels
 * (`play`, `pause`, source, volume) sont observés.
 */

type Listener = (payload: never) => void;
const mockPlayer = {
  calls: [] as string[],
  volume: 1,
  duration: 20,
  listeners: new Map<string, Set<Listener>>(),
  play() {
    this.calls.push("play");
  },
  pause() {
    this.calls.push("pause");
  },
  replaceAsync(source: unknown) {
    this.calls.push(`source:${String(source)}`);
    return Promise.resolve();
  },
  addListener(event: string, listener: Listener) {
    const set = this.listeners.get(event) ?? new Set<Listener>();
    set.add(listener);
    this.listeners.set(event, set);
    return { remove: () => set.delete(listener) };
  },
  emit(event: string, payload: unknown) {
    for (const listener of this.listeners.get(event) ?? []) (listener as (value: unknown) => void)(payload);
  },
};

jest.mock("expo-video", () => {
  const { View } = jest.requireActual<typeof import("react-native")>("react-native");
  return {
    useVideoPlayer: () => mockPlayer,
    VideoView: (props: { testID?: string }) => <View testID={props.testID} />,
  };
});

const mockSpeaking = new Set<(speaking: boolean) => void>();
jest.mock("@/infrastructure/speech/ExecutionVoice", () => ({
  isVoiceSpeaking: () => false,
  subscribeVoiceSpeaking: (listener: (speaking: boolean) => void) => {
    mockSpeaking.add(listener);
    return () => mockSpeaking.delete(listener);
  },
}));

const PHOTO_1: ExecutionMediaItem = { uri: "file:///photo-1.webp", isVideo: false };
const VIDEO: ExecutionMediaItem = { uri: "file:///video.mp4", isVideo: true };
const PHOTO_3: ExecutionMediaItem = { uri: "file:///photo-3.webp", isVideo: false };
const GALLERY = [PHOTO_1, VIDEO, PHOTO_3];

function Zone({
  items = GALLERY,
  exerciseId = "ex-a",
  executionId = "exec-1",
}: {
  items?: readonly ExecutionMediaItem[];
  exerciseId?: string | null;
  executionId?: string | null;
}) {
  return (
    <ExecutionMediaZone
      executionId={executionId}
      exerciseId={exerciseId}
      items={items}
      backgroundColor="#F6F6FA"
      floating={<Text testID="floating-content">Squats · 00:12</Text>}
    >
      <Text testID="infos">Série 1/3</Text>
    </ExecutionMediaZone>
  );
}

/** Glissé horizontal sur la zone (de droite à gauche par défaut). */
function swipe(dx = -120) {
  const zone = screen.getByTestId("execution-media-zone");
  fireEvent(zone, "touchStart", { nativeEvent: { pageX: 200, pageY: 300 } });
  fireEvent(zone, "responderRelease", { nativeEvent: { pageX: 200 + dx, pageY: 304 } });
}

const layerVisible = () => screen.getByTestId("execution-media-layer", { includeHiddenElements: true }).props.pointerEvents === "auto";
const fullscreenOpen = () => screen.queryByTestId("execution-media-fullscreen") !== null;
const activeDot = (testID = "execution-media-pagination") =>
  [0, 1, 2].find((rank) => screen.queryByTestId(`${testID}-active-${rank}`) !== null);

async function flush() {
  await act(async () => {
    await Promise.resolve();
  });
}

beforeEach(() => {
  mockPlayer.calls = [];
  mockPlayer.volume = 1;
  mockPlayer.listeners = new Map();
  mockSpeaking.clear();
});

describe("zone du bas à deux vues (§ 3, D-611)", () => {
  it("sans média : informations seules, aucun glissé, aucune vue média", () => {
    render(<Zone items={[]} />);
    swipe();
    expect(screen.queryByTestId("execution-media-layer")).toBeNull();
    expect(screen.getByTestId("infos")).toBeTruthy();
  });

  it("vue informations par défaut ; le glissé horizontal permute la vue dans les deux sens, sans changer de média", async () => {
    render(<Zone />);
    await flush();
    expect(layerVisible()).toBe(false);
    swipe(-120);
    expect(layerVisible()).toBe(true);
    expect(activeDot()).toBe(0);
    // Un glissé vertical ou trop court ne permute rien.
    const zone = screen.getByTestId("execution-media-zone");
    fireEvent(zone, "touchStart", { nativeEvent: { pageX: 200, pageY: 300 } });
    fireEvent(zone, "responderRelease", { nativeEvent: { pageX: 210, pageY: 420 } });
    expect(layerVisible()).toBe(true);
    swipe(120);
    expect(layerVisible()).toBe(false);
    // Les informations restent montées (aucun déplacement du reste de l'écran) ; aucun bouton ⇄.
    expect(screen.getByTestId("infos")).toBeTruthy();
    expect(screen.queryByText("⇄")).toBeNull();
  });
});

describe("galerie (§ 5, D-611 (3))", () => {
  it("flèches : un média par appui, ordre de la galerie, non circulaire, flèche inactive à la borne", async () => {
    render(<Zone />);
    swipe();
    await flush();
    expect(screen.getByTestId("execution-media-photo")).toBeTruthy();
    expect(screen.getByTestId("execution-media-previous").props.accessibilityState.disabled).toBe(true);
    fireEvent.press(screen.getByTestId("execution-media-previous"));
    expect(activeDot()).toBe(0);
    fireEvent.press(screen.getByTestId("execution-media-next"));
    await flush();
    expect(activeDot()).toBe(1);
    expect(screen.getByTestId("execution-media-video")).toBeTruthy();
    fireEvent.press(screen.getByTestId("execution-media-next"));
    await flush();
    expect(activeDot()).toBe(2);
    expect(screen.getByTestId("execution-media-next").props.accessibilityState.disabled).toBe(true);
    fireEvent.press(screen.getByTestId("execution-media-next"));
    expect(activeDot()).toBe(2);
    // Le glissé change de vue, jamais de média.
    swipe();
    swipe();
    expect(layerVisible()).toBe(true);
    expect(activeDot()).toBe(2);
  });

  it("média introuvable : erreur discrète à sa place, navigation conservée (§ 10)", async () => {
    render(<Zone />);
    swipe();
    await flush();
    fireEvent(screen.getByTestId("execution-media-photo"), "error", { nativeEvent: { error: "introuvable" } });
    expect(screen.getByTestId("execution-media-error")).toBeTruthy();
    fireEvent.press(screen.getByTestId("execution-media-next"));
    await flush();
    act(() => mockPlayer.emit("statusChange", { status: "error" }));
    expect(screen.getByTestId("execution-media-error")).toBeTruthy();
    fireEvent.press(screen.getByTestId("execution-media-next"));
    await flush();
    expect(screen.getByTestId("execution-media-photo")).toBeTruthy();
    expect(screen.getByTestId("execution-media-previous").props.accessibilityState.disabled).toBe(false);
  });
});

describe("vidéo (§ 6, D-216)", () => {
  async function showVideo() {
    render(<Zone items={[VIDEO, PHOTO_3]} />);
    swipe();
    await flush();
  }

  it("jamais de lecture automatique ; Lecture central, masqué pendant la lecture", async () => {
    await showVideo();
    expect(mockPlayer.calls).not.toContain("play");
    expect(mockPlayer.calls).toContain(`source:${VIDEO.uri}`);
    fireEvent.press(screen.getByTestId("execution-media-play"));
    expect(mockPlayer.calls).toContain("play");
    act(() => mockPlayer.emit("playingChange", { isPlaying: true }));
    expect(screen.queryByTestId("execution-media-play")).toBeNull();
  });

  it("retour à la vue informations : pause", async () => {
    await showVideo();
    fireEvent.press(screen.getByTestId("execution-media-play"));
    act(() => mockPlayer.emit("playingChange", { isPlaying: true }));
    mockPlayer.calls = [];
    swipe();
    expect(layerVisible()).toBe(false);
    expect(mockPlayer.calls).toContain("pause");
    expect(mockPlayer.calls).not.toContain("play");
  });

  it("changement de média : pause, sans démarrage du média atteint", async () => {
    await showVideo();
    fireEvent.press(screen.getByTestId("execution-media-play"));
    act(() => mockPlayer.emit("playingChange", { isPlaying: true }));
    mockPlayer.calls = [];
    fireEvent.press(screen.getByTestId("execution-media-next"));
    await flush();
    expect(mockPlayer.calls[0]).toBe("pause");
    expect(mockPlayer.calls).not.toContain("play");
  });

  it("son abaissé pendant une annonce vocale puis restauré", async () => {
    await showVideo();
    expect(mockPlayer.volume).toBe(1);
    act(() => mockSpeaking.forEach((listener) => listener(true)));
    expect(mockPlayer.volume).toBe(DUCKED_VIDEO_VOLUME);
    act(() => mockSpeaking.forEach((listener) => listener(false)));
    expect(mockPlayer.volume).toBe(1);
  });
});

describe("plein écran (§ 7, § 8, D-627)", () => {
  it("ouvert uniquement par le bouton d'extension ; un appui sur le média est sans effet", async () => {
    render(<Zone />);
    swipe();
    await flush();
    fireEvent.press(screen.getByTestId("execution-media-photo"));
    expect(fullscreenOpen()).toBe(false);
    fireEvent.press(screen.getByTestId("execution-media-next"));
    await flush();
    fireEvent.press(screen.getByTestId("execution-media-video"));
    expect(fullscreenOpen()).toBe(false);
    fireEvent.press(screen.getByTestId("execution-media-expand"));
    expect(fullscreenOpen()).toBe(true);
  });

  it("flèches, Fermer et cadre flottant présents ; fermer revient au même média", async () => {
    render(<Zone />);
    swipe();
    await flush();
    fireEvent.press(screen.getByTestId("execution-media-expand"));
    const fullscreen = screen.getByTestId("execution-media-fullscreen");
    expect(within(fullscreen).getByTestId("floating-content")).toBeTruthy();
    fireEvent.press(within(fullscreen).getByTestId("execution-media-fullscreen-next"));
    await flush();
    expect(activeDot("execution-media-fullscreen-pagination")).toBe(1);
    // Contrôles vidéo : Lecture/Pause et progression.
    expect(within(fullscreen).getByTestId("execution-media-fullscreen-play")).toBeTruthy();
    expect(within(fullscreen).getByTestId("execution-media-fullscreen-progress")).toBeTruthy();
    fireEvent.press(within(fullscreen).getByTestId("execution-media-fullscreen-close"));
    expect(fullscreenOpen()).toBe(false);
    expect(layerVisible()).toBe(true);
    expect(activeDot()).toBe(1);
  });

  it("D-627 : une vidéo en lecture continue à l'ouverture et garde son état à la fermeture", async () => {
    render(<Zone items={[VIDEO]} />);
    swipe();
    await flush();
    fireEvent.press(screen.getByTestId("execution-media-play"));
    act(() => mockPlayer.emit("playingChange", { isPlaying: true }));
    mockPlayer.calls = [];
    fireEvent.press(screen.getByTestId("execution-media-expand"));
    expect(fullscreenOpen()).toBe(true);
    expect(mockPlayer.calls).toEqual([]);
    expect(screen.getByTestId("execution-media-fullscreen-play").props.accessibilityLabel).toMatch(/pause/i);
    fireEvent.press(screen.getByTestId("execution-media-fullscreen-close"));
    expect(mockPlayer.calls).toEqual([]);
    // Mise en pause en plein écran : la vidéo reste en pause à la fermeture.
    fireEvent.press(screen.getByTestId("execution-media-expand"));
    fireEvent.press(screen.getByTestId("execution-media-fullscreen-play"));
    act(() => mockPlayer.emit("playingChange", { isPlaying: false }));
    expect(mockPlayer.calls).toEqual(["pause"]);
    fireEvent.press(screen.getByTestId("execution-media-fullscreen-close"));
    expect(mockPlayer.calls).toEqual(["pause"]);
  });

  it("D-627 : une vidéo à l'arrêt n'est pas lancée par le plein écran", async () => {
    render(<Zone items={[VIDEO]} />);
    swipe();
    await flush();
    mockPlayer.calls = [];
    fireEvent.press(screen.getByTestId("execution-media-expand"));
    fireEvent.press(screen.getByTestId("execution-media-fullscreen-close"));
    expect(mockPlayer.calls).not.toContain("play");
  });
});

describe("fin d'exercice et mémoire de séance (§ 4, § 9)", () => {
  it("fin d'exercice : média et plein écran fermés ; retour sur l'exercice : vue et média restaurés, sans plein écran", async () => {
    const view = render(<Zone />);
    swipe();
    fireEvent.press(screen.getByTestId("execution-media-next"));
    fireEvent.press(screen.getByTestId("execution-media-expand"));
    await flush();
    expect(fullscreenOpen()).toBe(true);
    view.rerender(<Zone exerciseId={null} />);
    expect(fullscreenOpen()).toBe(false);
    expect(screen.queryByTestId("execution-media-layer")).toBeNull();
    view.rerender(<Zone exerciseId="ex-b" />);
    expect(layerVisible()).toBe(false);
    view.rerender(<Zone exerciseId="ex-a" />);
    await flush();
    expect(layerVisible()).toBe(true);
    expect(activeDot()).toBe(1);
    expect(fullscreenOpen()).toBe(false);
    expect(mockPlayer.calls).not.toContain("play");
  });

  it("nouvelle séance : vue informations par défaut", async () => {
    const view = render(<Zone />);
    swipe();
    fireEvent.press(screen.getByTestId("execution-media-next"));
    await flush();
    view.rerender(<Zone executionId="exec-2" />);
    expect(layerVisible()).toBe(false);
    swipe();
    expect(activeDot()).toBe(0);
  });
});
