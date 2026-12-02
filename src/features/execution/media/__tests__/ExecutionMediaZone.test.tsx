import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { Text } from "react-native";
import { fireGestureHandler, getByGestureTestId } from "react-native-gesture-handler/jest-utils";
import { State } from "react-native-gesture-handler";

import { ExecutionMediaZone } from "../ExecutionMediaZone";
import type { ExecutionMediaItem } from "../executionMedia";
import { SWITCH_VIEW_ACTION } from "../SwipeBetweenViews";
import { fakeVideo, resetFakeVideo } from "../testing/fakeExpoVideo";

jest.mock("expo-video", () => jest.requireActual<typeof import("../testing/fakeExpoVideo")>("../testing/fakeExpoVideo").fakeExpoVideoModule());

/**
 * Zone du bas à deux vues (D-611 (1)), galerie (D-611 (3)), vidéo en demi-écran (D-216, CONCEPTION § 6), mémoire de séance
 * (§ 4), média indisponible (§ 10). Lecteur `expo-video` simulé : la lecture réelle est vérifiée sur iPhone.
 */

const photo = (id: string): ExecutionMediaItem => ({ key: id, uri: `file:///${id}.jpg`, kind: "PHOTO" });
const video = (id: string): ExecutionMediaItem => ({ key: id, uri: `file:///${id}.mp4`, kind: "VIDEO" });

function Zone({ executionId = "exec-1", exerciseId = "A", media }: { executionId?: string; exerciseId?: string | null; media: readonly ExecutionMediaItem[] }) {
  return (
    <ExecutionMediaZone executionId={executionId} exerciseId={exerciseId} media={media} style={{ padding: 4 }}>
      <Text testID="infos">Infos</Text>
    </ExecutionMediaZone>
  );
}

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
