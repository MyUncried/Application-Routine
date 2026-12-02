import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { act, fireEvent, render as renderRaw, screen } from "@testing-library/react-native";
import type { ReactElement } from "react";
import { Text } from "react-native";
import { fireGestureHandler, getByGestureTestId } from "react-native-gesture-handler/jest-utils";
import { State } from "react-native-gesture-handler";

import { TestSafeAreaProvider } from "@/shared/ui/TestSafeAreaProvider";

import { ExecutionMediaFullscreen, type FloatingFrameInfo } from "../ExecutionMediaFullscreen";
import { ExecutionMediaZone } from "../ExecutionMediaZone";
import { useExecutionMedia } from "../useExecutionMedia";
import { ANNOUNCEMENT_VIDEO_VOLUME } from "../useExecutionVideoPlayer";
import type { ExecutionMediaItem } from "../executionMedia";
import { SWITCH_VIEW_ACTION } from "../SwipeBetweenViews";
import { fakeVideo, resetFakeVideo } from "../testing/fakeExpoVideo";

jest.mock("expo-video", () => jest.requireActual<typeof import("../testing/fakeExpoVideo")>("../testing/fakeExpoVideo").fakeExpoVideoModule());

/** Signal début / fin d'annonce d'`ExecutionVoice`, piloté par le test. */
const mockAnnouncements = {
  speaking: false,
  listeners: new Set<(speaking: boolean) => void>(),
  set(speaking: boolean) {
    this.speaking = speaking;
    for (const listener of [...this.listeners]) listener(speaking);
  },
};
jest.mock("@/infrastructure/speech/ExecutionVoice", () => ({
  voiceAnnouncements: {
    isSpeaking: () => mockAnnouncements.speaking,
    subscribe: (listener: (speaking: boolean) => void) => {
      mockAnnouncements.listeners.add(listener);
      return () => mockAnnouncements.listeners.delete(listener);
    },
  },
}));

/**
 * Zone du bas à deux vues (D-611 (1)), galerie (D-611 (3)), vidéo en demi-écran (D-216, CONCEPTION § 6), mémoire de séance
 * (§ 4), média indisponible (§ 10). Lecteur `expo-video` simulé : la lecture réelle est vérifiée sur iPhone.
 */

const photo = (id: string): ExecutionMediaItem => ({ key: id, uri: `file:///${id}.jpg`, kind: "PHOTO" });
const video = (id: string): ExecutionMediaItem => ({ key: id, uri: `file:///${id}.mp4`, kind: "VIDEO" });

const FRAME: FloatingFrameInfo = { title: "Squat", context: "1er côté · Contracter", clock: "00:12", counters: "Série 1/3 · Tour 1/2" };

/** Zone du bas et plein écran branchés sur le même état, comme dans l'écran d'exécution. */
function Zone({ executionId = "exec-1", exerciseId = "A", media }: { executionId?: string; exerciseId?: string | null; media: readonly ExecutionMediaItem[] }) {
  const controller = useExecutionMedia({ executionId, exerciseId, media });
  return (
    <>
      <ExecutionMediaZone media={controller} style={{ padding: 4 }}>
        <Text testID="infos">Infos</Text>
      </ExecutionMediaZone>
      <ExecutionMediaFullscreen media={controller} frame={FRAME} commands={<Text testID="commands">Commandes</Text>} />
    </>
  );
}

const render = (element: ReactElement) => renderRaw(element, { wrapper: TestSafeAreaProvider });

function switchView() {
  fireEvent(screen.getByTestId("execution-zone"), "accessibilityAction", { nativeEvent: { actionName: SWITCH_VIEW_ACTION } });
}

const mediaShown = () => screen.getByTestId("execution-zone-second", { includeHiddenElements: true }).props.accessibilityElementsHidden === false;

let counter = 0;
/** Une Exécution neuve par test : la mémoire de séance repart de zéro. */
const freshExecution = () => `exec-${++counter}`;

beforeEach(() => {
  resetFakeVideo();
});

describe("ExecutionMediaZone — zone du bas à deux vues", () => {
  it("sans média ou hors d'un exercice : zone rendue telle quelle, sans geste ni vue média", () => {
    const { rerender } = render(<Zone media={[]} />);
    expect(screen.getByTestId("infos")).toBeTruthy();
    expect(screen.queryByTestId("execution-zone")).toBeNull();
    expect(screen.queryByTestId("execution-media")).toBeNull();
    rerender(<Zone exerciseId={null} media={[photo("p1")]} />);
    expect(screen.queryByTestId("execution-zone")).toBeNull();
  });

  it("vue Informations au départ ; le glissé (ou l'action d'accessibilité) permute infos ↔ média, sans bouton ⇄", () => {
    const executionId = freshExecution();
    render(<Zone executionId={executionId} media={[photo("p1"), photo("p2")]} />);
    expect(mediaShown()).toBe(false);
    expect(screen.getByTestId("execution-zone-first", { includeHiddenElements: true }).props.accessibilityElementsHidden).toBe(false);
    switchView();
    expect(mediaShown()).toBe(true);
    switchView();
    expect(mediaShown()).toBe(false);
    // Aucun bouton de changement de vue (D-611 (2)).
    expect(screen.queryByLabelText("Afficher le média", { exact: false })).toBeNull();
  });

  it("glissé horizontal natif qui suit le doigt : au-delà du seuil, permutation ; en deçà, retour en place", () => {
    jest.useFakeTimers();
    try {
      render(<Zone executionId={freshExecution()} media={[photo("p1")]} />);
      fireEvent(screen.getByTestId("execution-zone"), "layout", { nativeEvent: { layout: { x: 0, y: 0, width: 300, height: 200 } } });
      const pan = getByGestureTestId("execution-zone-pan");
      fireGestureHandler(pan, [{ state: State.BEGAN, translationX: 0 }, { state: State.ACTIVE, translationX: -20 }, { state: State.END, translationX: -30, velocityX: 0 }]);
      act(() => jest.advanceTimersByTime(500));
      expect(mediaShown()).toBe(false);
      fireGestureHandler(pan, [{ state: State.BEGAN, translationX: 0 }, { state: State.ACTIVE, translationX: -120 }, { state: State.END, translationX: -160, velocityX: -100 }]);
      act(() => jest.advanceTimersByTime(500));
      expect(mediaShown()).toBe(true);
      // Glissé dans l'autre sens : retour aux informations.
      fireGestureHandler(pan, [{ state: State.BEGAN, translationX: 0 }, { state: State.ACTIVE, translationX: 120 }, { state: State.END, translationX: 160, velocityX: 100 }]);
      act(() => jest.advanceTimersByTime(500));
      expect(mediaShown()).toBe(false);
    } finally {
      jest.useRealTimers();
    }
  });
});

describe("ExecutionMediaZone — galerie (D-611 (3))", () => {
  it("un média à la fois, ordre de la galerie, flèches inactives aux bornes, pagination annoncée", () => {
    render(<Zone executionId={freshExecution()} media={[photo("p1"), photo("p2"), photo("p3")]} />);
    switchView();
    expect(screen.getByTestId("execution-media-photo").props.source).toEqual([{ uri: "file:///p1.jpg" }]);
    expect(screen.getByTestId("execution-media-pagination").props.accessibilityLabel).toBe("Média 1 sur 3");
    expect(screen.getByTestId("execution-media-previous").props.accessibilityState).toEqual({ disabled: true });
    fireEvent.press(screen.getByTestId("execution-media-previous"));
    expect(screen.getByTestId("execution-media-photo").props.source).toEqual([{ uri: "file:///p1.jpg" }]);
    fireEvent.press(screen.getByTestId("execution-media-next"));
    expect(screen.getByTestId("execution-media-photo").props.source).toEqual([{ uri: "file:///p2.jpg" }]);
    fireEvent.press(screen.getByTestId("execution-media-next"));
    expect(screen.getByTestId("execution-media-photo").props.source).toEqual([{ uri: "file:///p3.jpg" }]);
    expect(screen.getByTestId("execution-media-next").props.accessibilityState).toEqual({ disabled: true });
    // Non circulaire : pas de retour au premier.
    fireEvent.press(screen.getByTestId("execution-media-next"));
    expect(screen.getByTestId("execution-media-photo").props.source).toEqual([{ uri: "file:///p3.jpg" }]);
    expect(screen.getByTestId("execution-media-pagination").props.accessibilityLabel).toBe("Média 3 sur 3");
  });

  it("affichage entier, ratio conservé (contain)", () => {
    render(<Zone executionId={freshExecution()} media={[photo("p1")]} />);
    switchView();
    expect(screen.getByTestId("execution-media-photo").props.contentFit).toBe("contain");
  });

  it("média indisponible : erreur discrète à sa place, face Média conservée, navigation possible", () => {
    render(<Zone executionId={freshExecution()} media={[photo("p1"), photo("p2")]} />);
    switchView();
    fireEvent(screen.getByTestId("execution-media-photo"), "error", { nativeEvent: { error: "illisible" } });
    expect(screen.getByTestId("execution-media-photo-unavailable")).toBeTruthy();
    expect(screen.getByText("Média indisponible")).toBeTruthy();
    expect(mediaShown()).toBe(true);
    fireEvent.press(screen.getByTestId("execution-media-next"));
    expect(screen.getByTestId("execution-media-photo").props.source).toEqual([{ uri: "file:///p2.jpg" }]);
  });
});

describe("ExecutionMediaZone — vidéo en demi-écran (D-216, CONCEPTION § 6)", () => {
  it("aucune lecture automatique ; Lecture lance la vidéo et disparaît ; son actif, sans boucle", () => {
    render(<Zone executionId={freshExecution()} media={[video("v1")]} />);
    expect(fakeVideo.players).toHaveLength(0);
    switchView();
    expect(fakeVideo.players).toHaveLength(1);
    const player = fakeVideo.players[0]!;
    expect(player.calls).not.toContain("play");
    expect(player.loop).toBe(false);
    expect(player.volume).toBe(1);
    expect(player.muted).toBe(false);
    expect(screen.getByTestId("execution-media-video").props.player).toBe(player);
    expect(screen.getByTestId("execution-media-video").props.nativeControls).toBe(false);
    expect(screen.getByTestId("execution-media-video").props.contentFit).toBe("contain");
    fireEvent.press(screen.getByTestId("execution-media-play"));
    expect(player.calls).toEqual(["play"]);
    expect(screen.queryByTestId("execution-media-play")).toBeNull();
  });

  it("retour aux informations : pause ; retour immédiat au média : même lecteur, sans reprise automatique", () => {
    render(<Zone executionId={freshExecution()} media={[video("v1")]} />);
    switchView();
    const player = fakeVideo.players[0]!;
    fireEvent.press(screen.getByTestId("execution-media-play"));
    switchView();
    expect(player.calls).toEqual(["play", "pause"]);
    switchView();
    expect(fakeVideo.players).toHaveLength(1);
    expect(player.calls).toEqual(["play", "pause"]);
    expect(screen.getByTestId("execution-media-play")).toBeTruthy();
  });

  it("changement de média : vidéo arrêtée et libérée ; le média atteint ne démarre pas", () => {
    render(<Zone executionId={freshExecution()} media={[video("v1"), video("v2")]} />);
    switchView();
    const first = fakeVideo.players[0]!;
    fireEvent.press(screen.getByTestId("execution-media-play"));
    fireEvent.press(screen.getByTestId("execution-media-next"));
    expect(first.calls).toEqual(["play", "pause", "release"]);
    const second = fakeVideo.players[1]!;
    expect(second.uri).toBe("file:///v2.mp4");
    expect(second.calls).toEqual([]);
  });

  it("vidéo illisible : erreur discrète, navigation conservée", () => {
    render(<Zone executionId={freshExecution()} media={[video("v1"), photo("p2")]} />);
    switchView();
    act(() => fakeVideo.players[0]!.fail());
    expect(screen.getByTestId("execution-media-video-unavailable")).toBeTruthy();
    fireEvent.press(screen.getByTestId("execution-media-next"));
    expect(screen.getByTestId("execution-media-photo")).toBeTruthy();
  });
});

describe("ExecutionMediaZone — mémoire de séance par exercice (CONCEPTION § 4)", () => {
  it("retour sur un exercice : vue et média restaurés, vidéo non relancée ; nouvelle Exécution : Informations", () => {
    const executionId = freshExecution();
    const { rerender } = render(<Zone executionId={executionId} exerciseId="A" media={[photo("p1"), video("v2")]} />);
    switchView();
    fireEvent.press(screen.getByTestId("execution-media-next"));
    fireEvent.press(screen.getByTestId("execution-media-play"));
    const played = fakeVideo.players[0]!;
    // Exercice suivant (sans média consulté) : vue Informations, lecteur précédent libéré.
    rerender(<Zone executionId={executionId} exerciseId="B" media={[photo("b1")]} />);
    expect(mediaShown()).toBe(false);
    expect(played.calls).toEqual(["play", "pause", "release"]);
    // Récupération (aucun exercice) puis retour sur A.
    rerender(<Zone executionId={executionId} exerciseId={null} media={[]} />);
    rerender(<Zone executionId={executionId} exerciseId="A" media={[photo("p1"), video("v2")]} />);
    expect(mediaShown()).toBe(true);
    expect(screen.getByTestId("execution-media-pagination").props.accessibilityLabel).toBe("Média 2 sur 2");
    const restored = fakeVideo.players[fakeVideo.players.length - 1]!;
    expect(restored).not.toBe(played);
    expect(restored.calls).toEqual([]);
    expect(screen.getByTestId("execution-media-play")).toBeTruthy();
    // Nouvelle Exécution : vue Informations.
    rerender(<Zone executionId={freshExecution()} exerciseId="A" media={[photo("p1"), video("v2")]} />);
    expect(mediaShown()).toBe(false);
  });
});

describe("ExecutionMediaFullscreen — plein écran et cadre flottant (CONCEPTION § 7 et § 8, D-611 (4), D-627)", () => {
  it("demi-écran tant que le bouton d'extension n'est pas actionné ; plein écran fond #0A0A0C, cadre flottant et commandes d'Exécution", () => {
    render(<Zone executionId={freshExecution()} media={[photo("p1"), photo("p2")]} />);
    switchView();
    expect(screen.queryByTestId("execution-media-fullscreen")).toBeNull();
    fireEvent.press(screen.getByTestId("execution-media-expand"));
    const full = screen.getByTestId("execution-media-fullscreen");
    expect(full.props.style).toEqual(expect.objectContaining({ backgroundColor: "#0A0A0C" }));
    expect(screen.getByTestId("execution-floating-title").props.children).toBe("Squat");
    expect(screen.getByTestId("execution-floating-context").props.children).toBe("1er côté · Contracter");
    expect(screen.getByTestId("execution-floating-clock").props.children).toBe("00:12");
    expect(screen.getByTestId("execution-floating-counters").props.children).toBe("Série 1/3 · Tour 1/2");
    expect(screen.getByTestId("commands")).toBeTruthy();
    // Image entière ; flèches présentes en plein écran, mêmes règles ; pas de barre vidéo pour une photo.
    expect(screen.getByTestId("execution-media-full-photo").props.contentFit).toBe("contain");
    expect(screen.queryByTestId("execution-media-full-play")).toBeNull();
    expect(screen.getByTestId("execution-media-full-previous").props.accessibilityState).toEqual({ disabled: true });
    fireEvent.press(screen.getByTestId("execution-media-full-next"));
    expect(screen.getByTestId("execution-media-full-photo").props.source).toEqual([{ uri: "file:///p2.jpg" }]);
    expect(screen.getByTestId("execution-media-full-next").props.accessibilityState).toEqual({ disabled: true });
    // Fermer : retour à la face Média, sur le même média.
    fireEvent.press(screen.getByTestId("execution-media-full-close"));
    expect(screen.queryByTestId("execution-media-fullscreen")).toBeNull();
    expect(mediaShown()).toBe(true);
    expect(screen.getByTestId("execution-media-photo").props.source).toEqual([{ uri: "file:///p2.jpg" }]);
  });

  it("D-627 : vidéo en lecture → plein écran sans coupure (même lecteur), état conservé à la fermeture ; vidéo à l'arrêt : reste à l'arrêt", () => {
    render(<Zone executionId={freshExecution()} media={[video("v1")]} />);
    switchView();
    const player = fakeVideo.players[0]!;
    // Vidéo à l'arrêt : le plein écran ne lance jamais la lecture.
    fireEvent.press(screen.getByTestId("execution-media-expand"));
    expect(player.calls).toEqual([]);
    expect(screen.getByTestId("execution-media-full-video").props.player).toBe(player);
    // Une seule vue branchée sur le lecteur : le demi-écran l'a cédée.
    expect(screen.queryByTestId("execution-media-video")).toBeNull();
    fireEvent.press(screen.getByTestId("execution-media-full-close"));
    expect(player.calls).toEqual([]);
    // En lecture : ouverture et fermeture sans pause ni relance, même lecteur.
    fireEvent.press(screen.getByTestId("execution-media-play"));
    fireEvent.press(screen.getByTestId("execution-media-expand"));
    expect(fakeVideo.players).toHaveLength(1);
    expect(player.calls).toEqual(["play"]);
    expect(screen.getByTestId("execution-media-full-video").props.player).toBe(player);
    // Contrôles limités : Lecture/Pause, progression, Fermer (+ flèches) ; pas de bouton Lecture central.
    expect(screen.getByTestId("execution-media-full-pause")).toBeTruthy();
    expect(screen.getByTestId("execution-media-progress")).toBeTruthy();
    expect(screen.queryByTestId("execution-media-full-play-center")).toBeNull();
    fireEvent.press(screen.getByTestId("execution-media-full-close"));
    expect(player.calls).toEqual(["play"]);
    expect(screen.getByTestId("execution-media-video").props.player).toBe(player);
    // Pause en plein écran : conservée à la fermeture.
    fireEvent.press(screen.getByTestId("execution-media-expand"));
    fireEvent.press(screen.getByTestId("execution-media-full-pause"));
    fireEvent.press(screen.getByTestId("execution-media-full-close"));
    expect(player.calls).toEqual(["play", "pause"]);
    expect(player.playing).toBe(false);
  });

  it("barre de progression alimentée par le lecteur natif", () => {
    render(<Zone executionId={freshExecution()} media={[video("v1")]} />);
    switchView();
    fireEvent.press(screen.getByTestId("execution-media-expand"));
    const player = fakeVideo.players[0]!;
    expect(player.timeUpdateEventInterval).toBeGreaterThan(0);
    act(() => player.emit("timeUpdate", { currentTime: 15 }));
    expect(screen.getByTestId("execution-media-progress").props.accessibilityValue).toEqual({ min: 0, max: 100, now: 50 });
  });

  it("fin de l'exercice : plein écran fermé, lecteur libéré, aucun média de l'exercice précédent", () => {
    const executionId = freshExecution();
    const { rerender } = render(<Zone executionId={executionId} exerciseId="A" media={[video("v1")]} />);
    switchView();
    fireEvent.press(screen.getByTestId("execution-media-play"));
    fireEvent.press(screen.getByTestId("execution-media-expand"));
    const player = fakeVideo.players[0]!;
    rerender(<Zone executionId={executionId} exerciseId={null} media={[]} />);
    expect(screen.queryByTestId("execution-media-fullscreen")).toBeNull();
    expect(screen.queryByTestId("execution-media")).toBeNull();
    expect(player.calls).toEqual(["play", "pause", "release"]);
    // Retour sur l'exercice : face Média restaurée, plein écran fermé, aucune relance.
    rerender(<Zone executionId={executionId} exerciseId="A" media={[video("v1")]} />);
    expect(mediaShown()).toBe(true);
    expect(screen.queryByTestId("execution-media-fullscreen")).toBeNull();
    expect(fakeVideo.players[fakeVideo.players.length - 1]!.calls).toEqual([]);
  });
});

describe("Vidéo — son abaissé pendant les annonces vocales KODJO (CONCEPTION § 6)", () => {
  it("volume abaissé pendant l'annonce puis restauré, sans pause ni coupure du son ; demi-écran et plein écran", () => {
    render(<Zone executionId={freshExecution()} media={[video("v1")]} />);
    switchView();
    const player = fakeVideo.players[0]!;
    fireEvent.press(screen.getByTestId("execution-media-play"));
    expect(player.volume).toBe(1);
    act(() => mockAnnouncements.set(true));
    expect(player.volume).toBe(ANNOUNCEMENT_VIDEO_VOLUME);
    expect(player.volume).toBeLessThan(1);
    expect(player.muted).toBe(false);
    expect(player.calls).toEqual(["play"]);
    act(() => mockAnnouncements.set(false));
    expect(player.volume).toBe(1);
    // Plein écran : même lecteur, même règle.
    fireEvent.press(screen.getByTestId("execution-media-expand"));
    act(() => mockAnnouncements.set(true));
    expect(player.volume).toBe(ANNOUNCEMENT_VIDEO_VOLUME);
    act(() => mockAnnouncements.set(false));
    expect(player.volume).toBe(1);
    expect(player.calls).toEqual(["play"]);
  });

  it("vidéo affichée pendant une annonce déjà en cours : volume abaissé dès la création ; lecteur libéré : plus abonné", () => {
    act(() => mockAnnouncements.set(true));
    const { rerender } = render(<Zone executionId={freshExecution()} media={[video("v1")]} />);
    switchView();
    expect(fakeVideo.players[0]!.volume).toBe(ANNOUNCEMENT_VIDEO_VOLUME);
    rerender(<Zone exerciseId={null} media={[]} />);
    act(() => mockAnnouncements.set(false));
    expect(mockAnnouncements.listeners.size).toBe(0);
  });
});
