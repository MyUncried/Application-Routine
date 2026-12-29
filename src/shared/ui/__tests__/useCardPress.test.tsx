import { afterEach, beforeEach, describe, expect, it, jest } from "@jest/globals";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { AccessibilityInfo, Pressable, Text } from "react-native";

import { SwipeActionsRow } from "@/features/activities/SwipeActionsRow";
import {
  MOTION_CARD_PRESS_IN_MS,
  MOTION_CARD_PRESS_SCALE,
  MOTION_GENTLE_SPRING,
  MOTION_PRESS_EASE_IN_BEZIER,
  MOTION_PRESS_REDUCED_IN_MS,
  MOTION_PRESS_REDUCED_OPACITY,
  MOTION_PRESS_REDUCED_OUT_MS,
} from "@/shared/ui/motion";
import { useCardPress, useCardPressRelay, type CardPressHandlers } from "@/shared/ui/useCardPress";

/**
 * D-726 (Hermann, 29/12/2026 : « Lorsque j'appuie sur une fiche mouvement du catalogue (mode liste ou carrousel) j'aimerais une animation
 * standard qui marque l'appui sur la carte ») — famille « Carte » de D-237 : ×0,97 en 120 ms ease-in au contact, retour Gentle ; « Réduire
 * les animations » : opacité seule 100 % → 55 % → 100 %. Les animations sont observées par les appels à `withTiming` / `withSpring`.
 */

const mockWithTiming = jest.fn((value: number, _config?: unknown) => value);
const mockWithSpring = jest.fn((value: number, _config?: unknown) => value);

jest.mock("react-native-reanimated", () => {
  const actual = jest.requireActual<Record<string, unknown>>("react-native-reanimated/mock");
  return {
    ...actual,
    withTiming: (value: number, config?: unknown) => mockWithTiming(value, config),
    withSpring: (value: number, config?: unknown) => mockWithSpring(value, config),
  };
});

let reduceMotion = false;

beforeEach(() => {
  reduceMotion = false;
  mockWithTiming.mockClear();
  mockWithSpring.mockClear();
  jest.spyOn(AccessibilityInfo, "isReduceMotionEnabled").mockImplementation(() => Promise.resolve(reduceMotion));
});

afterEach(() => {
  jest.restoreAllMocks();
});

function Probe({ onReady }: { readonly onReady: (handlers: CardPressHandlers) => void }) {
  const { handlers } = useCardPress();
  onReady(handlers);
  return null;
}

async function renderProbe(): Promise<CardPressHandlers> {
  let latest: CardPressHandlers | null = null;
  render(<Probe onReady={(handlers) => (latest = handlers)} />);
  // Lecture asynchrone du réglage « Réduire les animations ».
  await act(async () => undefined);
  return latest!;
}

describe("D-726 — constantes de la famille « Carte » (motion.ts)", () => {
  it("réduction ×0,97 en 120 ms ease-in ; ressort Gentle ; mode réduit 55 % (80 ms / 150 ms)", () => {
    expect(MOTION_CARD_PRESS_SCALE).toBe(0.97);
    expect(MOTION_CARD_PRESS_SCALE).toBeLessThan(1); // jamais de dilatation
    expect(MOTION_CARD_PRESS_IN_MS).toBe(120);
    expect(MOTION_PRESS_EASE_IN_BEZIER).toEqual([0.42, 0, 1, 1]);
    expect(MOTION_GENTLE_SPRING).toEqual({ mass: 1, stiffness: 100, damping: 15 });
    expect(MOTION_PRESS_REDUCED_OPACITY).toBe(0.55);
    expect(MOTION_PRESS_REDUCED_IN_MS).toBe(80);
    expect(MOTION_PRESS_REDUCED_OUT_MS).toBe(150);
  });
});

describe("D-726 — useCardPress", () => {
  it("contact : réduction à ×0,97 en 120 ms ; relâchement : retour à 100 % par le ressort Gentle", async () => {
    const handlers = await renderProbe();
    handlers.onPressIn();
    expect(mockWithTiming).toHaveBeenCalledWith(MOTION_CARD_PRESS_SCALE, expect.objectContaining({ duration: MOTION_CARD_PRESS_IN_MS }));
    handlers.onPressOut();
    expect(mockWithSpring).toHaveBeenCalledWith(1, MOTION_GENTLE_SPRING);
    // Aucune variation d'opacité hors « Réduire les animations ».
    expect(mockWithTiming).not.toHaveBeenCalledWith(MOTION_PRESS_REDUCED_OPACITY, expect.anything());
  });

  it("« Réduire les animations » : opacité seule 100 % → 55 % → 100 %, sans mise à l'échelle ni ressort", async () => {
    reduceMotion = true;
    const handlers = await renderProbe();
    handlers.onPressIn();
    expect(mockWithTiming).toHaveBeenCalledWith(MOTION_PRESS_REDUCED_OPACITY, expect.objectContaining({ duration: MOTION_PRESS_REDUCED_IN_MS }));
    handlers.onPressOut();
    expect(mockWithTiming).toHaveBeenCalledWith(1, expect.objectContaining({ duration: MOTION_PRESS_REDUCED_OUT_MS }));
    expect(mockWithTiming).not.toHaveBeenCalledWith(MOTION_CARD_PRESS_SCALE, expect.anything());
    expect(mockWithSpring).not.toHaveBeenCalled();
  });
});

function renderRow({ pressFeedback, revealed = false, onPress = () => undefined, onLongPress }: {
  readonly pressFeedback: boolean;
  readonly revealed?: boolean;
  readonly onPress?: () => void;
  readonly onLongPress?: () => void;
}) {
  render(
    <SwipeActionsRow
      actions={[{ key: "delete", label: "Supprimer", backgroundColor: "#E5484D", onPress: () => undefined }]}
      revealed={revealed}
      onReveal={() => undefined}
      onHide={() => undefined}
      onPress={onPress}
      {...(onLongPress !== undefined ? { onLongPress } : {})}
      accessibilityLabel="Carte"
      pressFeedback={pressFeedback}
      testID="row"
    >
      <Text>Carte</Text>
      <RelayedPhoto />
    </SwipeActionsRow>,
  );
}

/** `Pressable` intérieur qui ouvre comme la carte (photos d'une carte de Séance) : relais de l'appui. */
function RelayedPhoto() {
  const relay = useCardPressRelay();
  return <Pressable {...(relay !== null ? { onPressIn: relay.onPressIn, onPressOut: relay.onPressOut } : {})} testID="photo" />;
}

describe("D-726 — carte de catalogue à actions glissées (SwipeActionsRow, pressFeedback)", () => {
  it("contact puis relâchement : réduction, ouverture au relâchement, retour Gentle", async () => {
    const onPress = jest.fn();
    renderRow({ pressFeedback: true, onPress });
    await act(async () => undefined);
    expect(screen.getByTestId("row-press")).toBeTruthy();
    fireEvent(screen.getByTestId("row-card"), "pressIn");
    expect(mockWithTiming).toHaveBeenCalledWith(MOTION_CARD_PRESS_SCALE, expect.anything());
    fireEvent(screen.getByTestId("row-card"), "pressOut");
    fireEvent.press(screen.getByTestId("row-card"));
    expect(mockWithSpring).toHaveBeenCalledWith(1, MOTION_GENTLE_SPRING);
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it("appui annulé (défilement, doigt sorti) : retour à 100 % sans ouverture", async () => {
    const onPress = jest.fn();
    renderRow({ pressFeedback: true, onPress });
    await act(async () => undefined);
    fireEvent(screen.getByTestId("row-card"), "pressIn");
    fireEvent(screen.getByTestId("row-card"), "pressOut");
    expect(mockWithSpring).toHaveBeenCalledWith(1, MOTION_GENTLE_SPRING);
    expect(onPress).not.toHaveBeenCalled();
  });

  it("appui long : la carte revient à 100 % et le déplacement démarre (geste inchangé)", async () => {
    const onLongPress = jest.fn();
    renderRow({ pressFeedback: true, onLongPress });
    await act(async () => undefined);
    fireEvent(screen.getByTestId("row-card"), "pressIn");
    fireEvent(screen.getByTestId("row-card"), "longPress");
    expect(mockWithSpring).toHaveBeenCalledWith(1, MOTION_GENTLE_SPRING);
    expect(onLongPress).toHaveBeenCalledTimes(1);
  });

  it("carte ouverte (actions révélées) : appui neutre, aucune réduction", async () => {
    renderRow({ pressFeedback: true, revealed: true });
    await act(async () => undefined);
    fireEvent(screen.getByTestId("row-card"), "pressIn");
    expect(mockWithTiming).not.toHaveBeenCalledWith(MOTION_CARD_PRESS_SCALE, expect.anything());
  });

  it("Pressable intérieur relayé : son appui anime la carte entière", async () => {
    renderRow({ pressFeedback: true });
    await act(async () => undefined);
    fireEvent(screen.getByTestId("photo"), "pressIn");
    expect(mockWithTiming).toHaveBeenCalledWith(MOTION_CARD_PRESS_SCALE, expect.anything());
  });

  it("sans pressFeedback (Agenda, Journal, Composition…) : aucune enveloppe ni animation", async () => {
    renderRow({ pressFeedback: false });
    await act(async () => undefined);
    expect(screen.queryByTestId("row-press")).toBeNull();
    fireEvent(screen.getByTestId("row-card"), "pressIn");
    fireEvent(screen.getByTestId("photo"), "pressIn");
    expect(mockWithTiming).not.toHaveBeenCalledWith(MOTION_CARD_PRESS_SCALE, expect.anything());
  });
});
