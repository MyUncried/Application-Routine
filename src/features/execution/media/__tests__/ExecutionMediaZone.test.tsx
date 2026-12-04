import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { act, fireEvent, render as renderRaw, screen, within } from "@testing-library/react-native";
import type { ReactElement } from "react";
import { StyleSheet, Text } from "react-native";
import { Slider } from "@expo/ui/swift-ui";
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
      <ExecutionMediaFullscreen media={controller} frame={FRAME} commands={{ leading: <Text testID="sound">Son</Text>, center: <Text testID="commands">Commandes</Text>, trailing: <Text testID="voice">Voix</Text> }} />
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

  // Recette du 02/12/2026 (me-glisse b, Hermann : « Une seule photo, mais le glissé droit passe de la photo à l'information, à la
  // photo, etc. ») : infos à gauche, média à droite ; le glissé dans le mauvais sens ne fait rien. [Les deux sens permutaient
  // depuis chaque vue — remplacé le 03/12/2026.]
  it("deux pages côte à côte : vers la gauche des infos au média, vers la droite du média aux infos ; l'autre sens ne fait rien", () => {
    jest.useFakeTimers();
    try {
      render(<Zone executionId={freshExecution()} media={[photo("p1")]} />);
      fireEvent(screen.getByTestId("execution-zone"), "layout", { nativeEvent: { layout: { x: 0, y: 0, width: 300, height: 200 } } });
      const pan = getByGestureTestId("execution-zone-pan");
      const swipe = (dx: number) => {
        fireGestureHandler(pan, [{ state: State.BEGAN, translationX: 0 }, { state: State.ACTIVE, translationX: dx * 0.75 }, { state: State.END, translationX: dx, velocityX: Math.sign(dx) * 400 }]);
        act(() => jest.advanceTimersByTime(500));
      };
      swipe(160);
      expect(mediaShown()).toBe(false);
      swipe(-160);
      expect(mediaShown()).toBe(true);
      // Une seule photo : glisser encore vers la gauche ne revient pas aux informations.
      swipe(-160);
      expect(mediaShown()).toBe(true);
      swipe(-160);
      expect(mediaShown()).toBe(true);
      swipe(160);
      expect(mediaShown()).toBe(false);
      swipe(160);
      expect(mediaShown()).toBe(false);
    } finally {
      jest.useRealTimers();
    }
  });

  // Recette du 02/12/2026 (me-glisse a, Hermann : « la photo s'affiche puis disparait au profit de l'écran d'information ») : avant
  // la mesure de la zone, la vue cachée n'était décalée que d'un point et recouvrait la vue affichée.
  it("avant la mesure de la zone, la vue cachée est transparente ; après la mesure, elle est visible hors de la zone", () => {
    render(<Zone executionId={freshExecution()} media={[photo("p1")]} />);
    const styleOf = (testID: string) => StyleSheet.flatten(screen.getByTestId(testID, { includeHiddenElements: true }).props.style);
    expect(styleOf("execution-zone-second").opacity).toBe(0);
    expect(styleOf("execution-zone-first").opacity).toBeUndefined();
    fireEvent(screen.getByTestId("execution-zone"), "layout", { nativeEvent: { layout: { x: 0, y: 0, width: 300, height: 200 } } });
    expect(styleOf("execution-zone-second").opacity).toBeUndefined();
  });

  // Recette du 04/12/2026 (me-glisse@v2 KO, Hermann : « Premier glissé gauche ok pour l'affichage de la photo. Ensuite problème après
  // le glissé droit ») : une seule photo ; gauche → photo, droite → informations, droite encore → rien ; chaque page reste à sa place
  // de repos (informations à 0 ou une largeur à gauche, média une largeur à droite des informations), sans position intermédiaire.
  it("une photo : gauche, droite, droite sur les informations — pages posées à leur place à chaque étape", () => {
    jest.useFakeTimers();
    try {
      render(<Zone executionId={freshExecution()} media={[photo("p1")]} />);
      fireEvent(screen.getByTestId("execution-zone"), "layout", { nativeEvent: { layout: { x: 0, y: 0, width: 300, height: 200 } } });
      const pan = getByGestureTestId("execution-zone-pan");
      const x = (testID: string) =>
        (StyleSheet.flatten(screen.getByTestId(testID, { includeHiddenElements: true }).props.style) as { transform?: { translateX?: number }[] }).transform?.[0]?.translateX;
      const pages = () => [x("execution-zone-first"), x("execution-zone-second")];
      const swipe = (dx: number) => {
        fireGestureHandler(pan, [{ state: State.BEGAN, translationX: 0 }, { state: State.ACTIVE, translationX: dx * 0.5 }, { state: State.ACTIVE, translationX: dx * 0.75 }, { state: State.END, translationX: dx, velocityX: Math.sign(dx) * 400 }]);
        act(() => jest.advanceTimersByTime(500));
      };
      expect(pages()).toEqual([0, 300]);
      swipe(-160);
      expect(mediaShown()).toBe(true);
      expect(pages()).toEqual([-300, 0]);
      swipe(160);
      expect(mediaShown()).toBe(false);
      expect(pages()).toEqual([0, 300]);
      swipe(160);
      expect(mediaShown()).toBe(false);
      expect(pages()).toEqual([0, 300]);
      // Le cycle recommence à l'identique.
      swipe(-160);
      expect(mediaShown()).toBe(true);
      expect(pages()).toEqual([-300, 0]);
    } finally {
      jest.useRealTimers();
    }
  });

  // Recette du 02/12/2026 (me-glisse c, Hermann : « L'image doit prendre au maximum la surface du cadre gris, alors que là il y a
  // une marge en haut et en bas. ») : marges intérieures de la zone portées par les informations seules.
  it("le média occupe tout le cadre gris : marges intérieures de la zone sur les informations seulement", () => {
    render(<Zone executionId={freshExecution()} media={[photo("p1")]} />);
    expect(StyleSheet.flatten(screen.getByTestId("execution-zone-info").props.style)).toEqual(expect.objectContaining({ padding: 4 }));
    const clip = screen.getByTestId("execution-zone");
    // Ancêtres de la zone jusqu'à sa racine (style de la zone, découpe aux coins arrondis) : aucune marge intérieure.
    const ancestors: Record<string, unknown>[] = [];
    for (let node = clip.parent; node !== null; node = node.parent) {
      const style: Record<string, unknown> = StyleSheet.flatten(node.props.style) ?? {};
      ancestors.push(style);
      if (style.overflow === "hidden") break;
    }
    expect(ancestors[ancestors.length - 1]).toEqual(expect.objectContaining({ overflow: "hidden" }));
    expect(ancestors.every((style) => style.padding === undefined)).toBe(true);
    switchView();
    expect(screen.getByTestId("execution-media-photo").props.contentFit).toBe("contain");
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

  // Recette du 02/12/2026 (me-galerie, Hermann : « Une photo, deux vidéos, seule la photo est affichée. ») : galerie mixte.
  it("galerie mixte (une photo, deux vidéos) : les flèches atteignent chaque vidéo, dans l'ordre, sans lecture automatique", () => {
    render(<Zone executionId={freshExecution()} media={[photo("p1"), video("v2"), video("v3")]} />);
    switchView();
    expect(screen.getByTestId("execution-media-pagination").props.accessibilityLabel).toBe("Média 1 sur 3");
    fireEvent.press(screen.getByTestId("execution-media-next"));
    expect(screen.queryByTestId("execution-media-photo")).toBeNull();
    expect(screen.getByTestId("execution-media-video").props.player.uri).toBe("file:///v2.mp4");
    fireEvent.press(screen.getByTestId("execution-media-next"));
    expect(screen.getByTestId("execution-media-video").props.player.uri).toBe("file:///v3.mp4");
    expect(screen.getByTestId("execution-media-pagination").props.accessibilityLabel).toBe("Média 3 sur 3");
    expect(fakeVideo.players.every((player) => !player.calls.includes("play"))).toBe(true);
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

describe("ExecutionMediaZone — mémoire de séance (CONCEPTION § 4, remarque c de la recette du 02/12/2026)", () => {
  it("retour sur un exercice : vue et média restaurés, vidéo non relancée ; nouvelle Exécution : Informations", () => {
    const executionId = freshExecution();
    const { rerender } = render(<Zone executionId={executionId} exerciseId="A" media={[photo("p1"), video("v2")]} />);
    switchView();
    fireEvent.press(screen.getByTestId("execution-media-next"));
    fireEvent.press(screen.getByTestId("execution-media-play"));
    const played = fakeVideo.players[0]!;
    // Exercice suivant qui a un média : vue Média de la séance (remarque c, Hermann : « les exercices suivants doivent se dérouler
    // avec le mode photo aussi »), premier média ; lecteur précédent libéré. [Vue Informations (mémoire par exercice) — remplacé
    // le 03/12/2026.]
    rerender(<Zone executionId={executionId} exerciseId="B" media={[photo("b1")]} />);
    expect(mediaShown()).toBe(true);
    expect(screen.getByTestId("execution-media-photo").props.source).toEqual([{ uri: "file:///b1.jpg" }]);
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

  it("vue de la séance : retour aux informations sur un exercice → informations sur les suivants ; sans média : zone telle quelle ; index par exercice", () => {
    const executionId = freshExecution();
    const { rerender } = render(<Zone executionId={executionId} exerciseId="A" media={[photo("a1"), photo("a2")]} />);
    switchView();
    fireEvent.press(screen.getByTestId("execution-media-next"));
    // Exercice sans média : la zone reste celle des informations.
    rerender(<Zone executionId={executionId} exerciseId="R" media={[]} />);
    expect(screen.queryByTestId("execution-zone")).toBeNull();
    rerender(<Zone executionId={executionId} exerciseId="B" media={[photo("b1"), photo("b2")]} />);
    expect(mediaShown()).toBe(true);
    expect(screen.getByTestId("execution-media-pagination").props.accessibilityLabel).toBe("Média 1 sur 2");
    // Retour aux informations sur B : la séance passe en informations.
    switchView();
    rerender(<Zone executionId={executionId} exerciseId="C" media={[photo("c1")]} />);
    expect(mediaShown()).toBe(false);
    // Retour sur A en vue média : son 2ᵉ média est retrouvé.
    switchView();
    rerender(<Zone executionId={executionId} exerciseId="A" media={[photo("a1"), photo("a2")]} />);
    expect(mediaShown()).toBe(true);
    expect(screen.getByTestId("execution-media-pagination").props.accessibilityLabel).toBe("Média 2 sur 2");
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

  // Recette du 04/12/2026 (Hermann) : cadre flottant un peu transparent ; déplacé par simple glisser vers le haut et vers le bas, avec la
  // mécanique du bouton flottant des catalogues (seuil, ressorts, élan, bornes). Le simulacre de Reanimated pose les ressorts aussitôt.
  it("cadre flottant un peu transparent, déplaçable verticalement par simple glisser, borné entre la zone sûre et la barre média", () => {
    const element = () => <Zone executionId="exec-frame" media={[photo("p1")]} />;
    const view = render(element());
    switchView();
    fireEvent.press(screen.getByTestId("execution-media-expand"));
    const frameStyle = () => {
      view.rerender(element());
      return StyleSheet.flatten(screen.getByTestId("execution-floating-frame").props.style) as { backgroundColor?: string; transform?: { translateY?: number }[] };
    };
    expect(frameStyle().backgroundColor).toBe("rgba(244, 244, 246, 0.8)");
    // Zone sûre du haut (47) + 8 : place de départ, comme avant.
    expect(frameStyle().transform?.[0]?.translateY).toBe(55);
    fireEvent(screen.getByTestId("execution-floating-layer"), "layout", { nativeEvent: { layout: { x: 0, y: 0, width: 402, height: 874 } } });
    fireEvent(screen.getByTestId("execution-floating-frame"), "layout", { nativeEvent: { layout: { x: 16, y: 0, width: 370, height: 150 } } });
    const drag = (translationY: number, velocityY = 0) =>
      act(() => {
        fireGestureHandler(getByGestureTestId("execution-floating-frame-pan"), [
          { state: State.BEGAN, translationX: 0, translationY: 0 },
          { state: State.ACTIVE, translationX: 0, translationY: translationY / 2 },
          { state: State.ACTIVE, translationX: 0, translationY, velocityY },
          { state: State.END, translationX: 0, translationY, velocityY },
        ]);
      });
    drag(200);
    expect(frameStyle().transform?.[0]?.translateY).toBe(255);
    drag(-100);
    expect(frameStyle().transform?.[0]?.translateY).toBe(155);
    // Élan prolongé puis borné : en bas, le cadre entier reste au-dessus de la barre média (874 − 34 − 12 − 48 − 8 − 150).
    drag(300, 3000);
    expect(frameStyle().transform?.[0]?.translateY).toBe(622);
    drag(-2000);
    expect(frameStyle().transform?.[0]?.translateY).toBe(55);
    // Les commandes restent dans le cadre.
    expect(within(screen.getByTestId("execution-floating-frame")).getByTestId("commands")).toBeTruthy();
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

  // Recette du 02/12/2026 (me-plein-ecran g, Hermann : « on ne peut pas revenir en arrière de la vidéo ou en avance, en déplaçant
  // la barre horizontale de progression ») : curseur natif SwiftUI (`Slider` d'@expo/ui) qui positionne le lecteur. [Barre en
  // lecture seule — remplacé le 03/12/2026.]
  it("barre de progression : curseur natif alimenté par le lecteur ; le déplacer positionne la vidéo", () => {
    render(<Zone executionId={freshExecution()} media={[video("v1")]} />);
    switchView();
    fireEvent.press(screen.getByTestId("execution-media-expand"));
    const player = fakeVideo.players[0]!;
    expect(player.timeUpdateEventInterval).toBeGreaterThan(0);
    act(() => player.emit("timeUpdate", { currentTime: 15 }));
    const slider = () => screen.UNSAFE_getByType(Slider);
    expect(slider().props).toEqual(expect.objectContaining({ value: 15, min: 0, max: 30 }));
    // Pendant le geste, la position du lecteur n'écrase pas le curseur ; le lecteur suit le doigt.
    act(() => slider().props.onEditingChanged?.(true));
    act(() => slider().props.onValueChange?.(5));
    expect(player.currentTime).toBe(5);
    act(() => player.emit("timeUpdate", { currentTime: 16 }));
    expect(slider().props.value).toBe(5);
    act(() => slider().props.onEditingChanged?.(false));
    act(() => player.emit("timeUpdate", { currentTime: 6 }));
    expect(slider().props.value).toBe(6);
    // Aucune lecture lancée par le déplacement.
    expect(player.calls).toEqual([]);
  });

  // Recette du 02/12/2026 (me-plein-ecran a, d, f, h, i).
  it("média sur tout l'écran, cadre et barre superposés ; Son et Voix aux bords ; pas de Texte en direct", () => {
    render(<Zone executionId={freshExecution()} media={[video("v1")]} />);
    switchView();
    fireEvent.press(screen.getByTestId("execution-media-expand"));
    expect(StyleSheet.flatten(screen.getByTestId("execution-media-full").props.style)).toEqual(
      expect.objectContaining({ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }),
    );
    expect(StyleSheet.flatten(screen.getByTestId("execution-floating-frame").props.style)).toEqual(expect.objectContaining({ position: "absolute" }));
    expect(StyleSheet.flatten(screen.getByTestId("execution-media-bar").props.style)).toEqual(expect.objectContaining({ position: "absolute" }));
    expect(screen.getByTestId("execution-media-full-video").props.contentFit).toBe("contain");
    expect(screen.getByTestId("execution-media-full-video").props.allowsVideoFrameAnalysis).toBe(false);
    const commands = screen.getByTestId("execution-floating-commands");
    expect(StyleSheet.flatten(commands.props.style)).toEqual(expect.objectContaining({ justifyContent: "space-between" }));
    expect(within(screen.getByTestId("execution-floating-leading")).getByTestId("sound")).toBeTruthy();
    expect(within(screen.getByTestId("execution-floating-trailing")).getByTestId("voice")).toBeTruthy();
  });

  it("toucher la vidéo la met en pause ou la relance ; arrivée au bout, Lecture repart du début", () => {
    render(<Zone executionId={freshExecution()} media={[video("v1")]} />);
    switchView();
    fireEvent.press(screen.getByTestId("execution-media-expand"));
    const player = fakeVideo.players[0]!;
    fireEvent.press(screen.getByTestId("execution-media-full-toggle"));
    expect(player.calls).toEqual(["play"]);
    fireEvent.press(screen.getByTestId("execution-media-full-toggle"));
    expect(player.calls).toEqual(["play", "pause"]);
    fireEvent.press(screen.getByTestId("execution-media-full-toggle"));
    // Fin de la vidéo : le lecteur natif s'arrête au bout.
    act(() => {
      player.currentTime = 30;
      player.setPlaying(false);
      player.emit("playToEnd", undefined);
    });
    fireEvent.press(screen.getByTestId("execution-media-full-play"));
    expect(player.currentTime).toBe(0);
    expect(player.calls).toEqual(["play", "pause", "play", "play"]);
    // Ailleurs dans la vidéo (après un déplacement), Lecture reprend où elle est.
    fireEvent.press(screen.getByTestId("execution-media-full-pause"));
    player.currentTime = 12;
    fireEvent.press(screen.getByTestId("execution-media-full-toggle"));
    expect(player.currentTime).toBe(12);
    // Demi-écran : le bouton Lecture central repart aussi du début après la fin.
    fireEvent.press(screen.getByTestId("execution-media-full-close"));
    act(() => {
      player.currentTime = 30;
      player.setPlaying(false);
      player.emit("playToEnd", undefined);
    });
    fireEvent.press(screen.getByTestId("execution-media-play"));
    expect(player.currentTime).toBe(0);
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
