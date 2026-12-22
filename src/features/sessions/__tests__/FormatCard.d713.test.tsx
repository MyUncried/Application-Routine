import { afterEach, beforeEach, describe, expect, it, jest } from "@jest/globals";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { useContext } from "react";
import { StyleSheet, Text } from "react-native";
import * as Reanimated from "react-native-reanimated";

import type { SessionDraftExercise } from "@/domain/sessions/SessionDraft";
import type { StructureCircuit } from "@/domain/sessions/structure";
import { FormatCard, formatCardChips, formatCardCompact, formatCardExecutionChip } from "@/features/sessions/FormatCard";
import { FormatMovementsShownContext, RAIL_WIDTH } from "@/features/sessions/CompositionSequence";
import { formatModelTint } from "@/features/sessions/FormatsWindow";

/**
 * D-720 (Hermann, 20/12/2026 ; spec « Composition — formats dans le rail » §2) — en-tête de la carte de format : pastilles sous le nom,
 * durée en noir sur la surface Réglages (teinte du format, signe dans un carré de 24) ; l'appui sur la carte la déplie ou la replie,
 * rien d'autre ; la surface ouvre et ferme le tiroir global (repliée : déplie et ouvre, logique portée par la Composition).
 */
const base = {
  model: "TABATA" as const,
  title: "Tabata",
  summary: "8 séries · 2 mouvements",
  chips: ["8 séries", "20″ / 10″"],
  duration: "8′00″",
  expanded: false,
  timeline: null,
  testID: "card",
};

describe("FormatCard — en-tête D-720", () => {
  it("pastilles sous le nom, sans résumé texte", () => {
    render(<FormatCard {...base} onPress={() => undefined} settings={{ open: false, onPress: () => undefined }} />);
    expect(screen.queryByTestId("card-summary")).toBeNull();
    expect(screen.getByTestId("card-chip-0").props.children.props.children).toBe("8 séries");
    expect(screen.getByTestId("card-chip-1").props.children.props.children).toBe("20″ / 10″");
  });

  it("durée sur la surface Réglages, teinte du format, signe dans un carré de 24", () => {
    render(<FormatCard {...base} onPress={() => undefined} settings={{ open: false, onPress: () => undefined }} />);
    const surface = screen.getByTestId("card-settings");
    expect(StyleSheet.flatten(surface.props.style)).toMatchObject({ backgroundColor: formatModelTint("TABATA").tint, borderRadius: 12 });
    expect(screen.getByTestId("card-duration").props.children).toBe("8′00″");
    expect(screen.getByTestId("card-settings-sign")).toBeTruthy();
  });

  it("appui sur la surface : réglages seulement ; appui sur la carte : dépliage seulement", () => {
    const onPress = jest.fn();
    const onSettings = jest.fn();
    render(<FormatCard {...base} onPress={onPress} settings={{ open: false, onPress: onSettings }} />);
    fireEvent.press(screen.getByTestId("card-settings"));
    expect(onSettings).toHaveBeenCalledTimes(1);
    expect(onPress).not.toHaveBeenCalled();
    fireEvent.press(screen.getByTestId("card-row"));
    expect(onPress).toHaveBeenCalledTimes(1);
    expect(onSettings).toHaveBeenCalledTimes(1);
  });

  it("réglage de durée : sa valeur s'affiche en noir sur la surface, sans édition sur la carte", () => {
    render(
      <FormatCard
        {...base}
        model="FOR_TIME"
        onPress={() => undefined}
        setting={{ text: "Sans limite", onPress: () => undefined }}
        settings={{ open: false, onPress: () => undefined }}
      />,
    );
    expect(screen.queryByTestId("card-setting")).toBeNull();
    expect(screen.getByTestId("card-duration").props.children).toBe("Sans\nlimite");
  });
});

const circuit = (overrides: Partial<StructureCircuit<SessionDraftExercise>>): StructureCircuit<SessionDraftExercise> =>
  ({ id: "c", repeatCount: 1, nature: "TOURS", exercises: [], ...overrides }) as StructureCircuit<SessionDraftExercise>;

const role = (circuitRole: number) => ({ key: "FOR_TIME", settings: { circuitRole } });
const movement = (name: string, format: unknown = null) => ({ name, media: null, format }) as unknown as SessionDraftExercise;

describe("FormatCard — carte compacte (spec D-720 §2 révisée le 22/12/2026)", () => {
  it("au-delà de trois mouvements : trois photos, « +n » sur la dernière, noms des seules photos affichées", () => {
    const compact = formatCardCompact(circuit({ exercises: ["A", "B", "C", "D", "E"].map((name) => movement(name)) }));
    render(<FormatCard {...base} onPress={() => undefined} settings={{ open: false, onPress: () => undefined }} compact={compact} />);
    expect(screen.getByTestId("card-compact-names").props.children).toBe("A • B • C");
    expect(screen.getByTestId("card-compact-photo-2")).toBeTruthy();
    expect(screen.queryByTestId("card-compact-photo-3")).toBeNull();
    // « +n » superposé à la troisième photo (aucune place en plus).
    expect(screen.getByTestId("card-compact-photo-2").findByProps({ testID: "card-compact-more" })).toBeTruthy();
    expect(screen.getByText("+2")).toBeTruthy();
    const photo = StyleSheet.flatten(screen.getByTestId("card-compact-photo-0").props.style);
    expect([photo.width, photo.height, photo.borderRadius]).toEqual([44, 44, 8]);
  });

  it("Hermann, 22/12 : noms des mouvements sur trois lignes au plus", () => {
    render(<FormatCard {...base} onPress={() => undefined} settings={{ open: false, onPress: () => undefined }} compact={formatCardCompact(circuit({ exercises: [movement("A")] }))} />);
    expect(screen.getByTestId("card-compact-names").props.numberOfLines).toBe(3);
  });

  it("trois mouvements ou moins : pas de « +n »", () => {
    render(<FormatCard {...base} onPress={() => undefined} settings={{ open: false, onPress: () => undefined }} compact={formatCardCompact(circuit({ exercises: [movement("A"), movement("B")] }))} />);
    expect(screen.getByTestId("card-compact-names").props.children).toBe("A • B");
    expect(screen.queryByTestId("card-compact-more")).toBeNull();
  });

  it("plus de trois mouvements : ceux de la boucle d'abord, dans l'ordre du format", () => {
    const exercises = [movement("Buy-in", role(1)), movement("L1"), movement("L2"), movement("L3"), movement("Buy-out", role(2))];
    expect(formatCardCompact(circuit({ exercises })).shown.map((item) => item.name)).toEqual(["L1", "L2", "L3"]);
    expect(formatCardCompact(circuit({ exercises })).hidden).toBe(2);
    const fewLoop = [movement("Buy-in", role(1)), movement("L1"), movement("L2"), movement("Buy-out", role(2))];
    expect(formatCardCompact(circuit({ exercises: fewLoop })).shown.map((item) => item.name)).toEqual(["Buy-in", "L1", "L2"]);
  });

  it("Hermann, 22/12 : première photo centrée sur le rail ; le rail traverse la seconde partie de haut en bas", () => {
    render(<FormatCard {...base} onPress={() => undefined} settings={{ open: false, onPress: () => undefined }} compact={formatCardCompact(circuit({ exercises: [movement("A")] }))} />);
    const rail = StyleSheet.flatten(screen.getByTestId("card-compact-rail").props.style) as { left: number; top: number; bottom: number; width: number };
    expect([rail.top, rail.bottom, rail.width]).toEqual([0, 0, RAIL_WIDTH]);
    // Même abscisse que le rail qui sort de l'illustration (`rail-out`, posé 4 plus loin dans la ligne).
    const out = StyleSheet.flatten(screen.getByTestId("card-rail-out").props.style) as { left: number };
    expect(rail.left).toBe(out.left + 4);
    const zone = StyleSheet.flatten(screen.getByTestId("card-compact").props.style) as { paddingLeft: number };
    expect(Math.abs(zone.paddingLeft + 22 - (rail.left + RAIL_WIDTH / 2))).toBeLessThanOrEqual(0.5);
  });

  it("Hermann, 22/12 : trait horizontal du rail reliant les photos (absent avec une seule photo)", () => {
    const { rerender } = render(<FormatCard {...base} onPress={() => undefined} settings={{ open: false, onPress: () => undefined }} compact={formatCardCompact(circuit({ exercises: [movement("A")] }))} />);
    expect(screen.queryByTestId("card-compact-link")).toBeNull();
    rerender(<FormatCard {...base} onPress={() => undefined} settings={{ open: false, onPress: () => undefined }} compact={formatCardCompact(circuit({ exercises: [movement("A"), movement("B"), movement("C")] }))} />);
    const link = StyleSheet.flatten(screen.getByTestId("card-compact-link").props.style) as { left: number; right: number; height: number };
    expect([link.left, link.right, link.height]).toEqual([22, 22, RAIL_WIDTH]);
  });

  it("deux fonds : haut de la carte à la couleur du format, seconde partie plus claire (`params`)", () => {
    render(<FormatCard {...base} onPress={() => undefined} settings={{ open: false, onPress: () => undefined }} compact={formatCardCompact(circuit({ exercises: [movement("A")] }))} />);
    expect(StyleSheet.flatten(screen.getByTestId("card-compact").props.style).backgroundColor).toBe(formatModelTint("TABATA").params);
  });
});

describe("FormatCard — bouton Réglages actif (spec §2 révisée le 22/12/2026)", () => {
  it("actif : seul le cadre du signe passe en teinte foncée, signe blanc ; surface claire, durée noire", () => {
    const { rerender } = render(<FormatCard {...base} onPress={() => undefined} settings={{ open: false, onPress: () => undefined }} />);
    const tint = formatModelTint("TABATA");
    expect(StyleSheet.flatten(screen.getByTestId("card-settings-frame").props.style).backgroundColor).toBe(tint.params);
    rerender(<FormatCard {...base} onPress={() => undefined} settings={{ open: true, onPress: () => undefined }} />);
    expect(StyleSheet.flatten(screen.getByTestId("card-settings-frame").props.style).backgroundColor).toBe(tint.settingsOpen);
    expect(screen.getByTestId("card-settings-sign").props.tintColor).toBe(0xffffffff);
    expect(StyleSheet.flatten(screen.getByTestId("card-settings").props.style).backgroundColor).toBe(tint.tint);
    expect(StyleSheet.flatten(screen.getByTestId("card-duration").props.style).color).toBe("#141414");
  });
});

/**
 * Hermann, 22/12/2026 (correction, point 2) : mode d'exécution en dernière pastille ; pastilles sur une seule ligne, jamais sous le
 * bouton Réglages — le mode d'exécution est omis quand la place manque, sans tronquer ni passer à la ligne.
 */
describe("FormatCard — pastille du mode d'exécution", () => {
  const layout = (width: number) => ({ nativeEvent: { layout: { x: 0, y: 0, width, height: 17 } } });
  const mount = () =>
    render(<FormatCard {...base} chips={["Buy-in", "3 tours", "Buy-out"]} executionChip="À la suite" onPress={() => undefined} settings={{ open: false, onPress: () => undefined }} />);

  it("la ligne entière tient : le mode d'exécution est la dernière pastille", () => {
    mount();
    fireEvent(screen.getByTestId("card-chips"), "layout", layout(220));
    fireEvent(screen.getByTestId("card-chips-own"), "layout", layout(150));
    fireEvent(screen.getByTestId("card-chip-execution-measure"), "layout", layout(60));
    expect(screen.getByTestId("card-chip-execution")).toBeTruthy();
    expect(screen.getByTestId("card-chip-2")).toBeTruthy();
  });

  it("la place manque : le mode d'exécution est omis, les autres pastilles restent entières", () => {
    mount();
    fireEvent(screen.getByTestId("card-chips"), "layout", layout(180));
    fireEvent(screen.getByTestId("card-chips-own"), "layout", layout(150));
    fireEvent(screen.getByTestId("card-chip-execution-measure"), "layout", layout(60));
    expect(screen.queryByTestId("card-chip-execution")).toBeNull();
    expect(screen.getByTestId("card-chip-2")).toBeTruthy();
  });

  it("mode d'exécution lu dans le format (« À la suite »), absent quand le format ne l'affiche pas", () => {
    expect(formatCardExecutionChip("AMRAP", circuit({ exercises: [movement("A")] }))).toBeNull();
  });
});

describe("formatCardChips — D-720 §2", () => {
  it("AMRAP : aucune pastille (Figma 14969:27214)", () => {
    expect(formatCardChips("AMRAP", circuit({ repeatCount: 1 }))).toEqual([]);
  });

  it("For time et Superset : nombre de tours", () => {
    expect(formatCardChips("FOR_TIME", circuit({ repeatCount: 3 }))).toEqual(["3 tours"]);
    expect(formatCardChips("SUPERSET", circuit({ repeatCount: 3 }))).toEqual(["3 tours"]);
  });

  it("pastilles dans l'ordre Buy-in, N tours, Buy-out, seulement celles qui existent", () => {
    const exercises = [movement("B", role(1)), movement("L1"), movement("O", role(2))];
    expect(formatCardChips("FOR_TIME", circuit({ repeatCount: 3, exercises }))).toEqual(["Buy-in", "3 tours", "Buy-out"]);
    expect(formatCardChips("FOR_TIME", circuit({ repeatCount: 3, exercises: exercises.slice(0, 2) }))).toEqual(["Buy-in", "3 tours"]);
  });

  it("un seul tour : aucune pastille de tours", () => {
    expect(formatCardChips("FOR_TIME", circuit({ repeatCount: 1 }))).toEqual([]);
  });
});

/** Mouvements tels que la carte les enchaîne (lus par la zone des mouvements du format). */
function MovementsProbe() {
  const shown = useContext(FormatMovementsShownContext);
  return <Text testID="probe">{shown === true ? "mouvements" : "replies"}</Text>;
}

/**
 * Spec §2 révisée le 22/12/2026 (« Transitions de pliage (tiroirs) ») : les fins de tiroir (`withTiming`) sont retenues puis libérées
 * une à une, pour observer chaque étape de l'enchaînement.
 */
describe("FormatCard — transitions de pliage (spec §2 révisée le 22/12/2026)", () => {
  const pending: (() => void)[] = [];
  const finishDrawers = () =>
    act(async () => {
      for (const finish of pending.splice(0)) finish();
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
  const compact = formatCardCompact(circuit({ exercises: [movement("A"), movement("B")] }));
  const cardOf = (expanded: boolean, settingsOpen: boolean) => (
    <FormatCard {...base} onPress={() => undefined} expanded={expanded} settings={{ open: settingsOpen, onPress: () => undefined }} compact={compact}>
      <MovementsProbe />
    </FormatCard>
  );
  beforeEach(() => {
    pending.length = 0;
    jest.spyOn(Reanimated, "withTiming").mockImplementation(((to: number, _config: unknown, callback?: (finished: boolean) => void) => {
      pending.push(() => callback?.(true));
      return to;
    }) as never);
  });
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("dépliage : la seconde partie se replie d'abord, les mouvements ne s'ouvrent qu'ensuite", async () => {
    const { rerender } = render(cardOf(false, false));
    expect(screen.getByTestId("card-compact")).toBeTruthy();
    expect(screen.queryByTestId("card-expanded")).toBeNull();
    rerender(cardOf(true, false));
    // Étape 1 : la seconde partie se replie (encore montée), aucun mouvement ouvert.
    expect(screen.getByTestId("card-compact-closing")).toBeTruthy();
    expect(screen.queryByTestId("card-expanded")).toBeNull();
    await finishDrawers();
    // Étape 2 : seconde partie repliée, mouvements ouverts.
    expect(screen.queryByTestId("card-compact-closing")).toBeNull();
    expect(screen.getByTestId("card-expanded")).toBeTruthy();
    expect(screen.getByTestId("probe").props.children).toBe("mouvements");
  });

  it("tiroir global ouvert : la seconde partie se replie, puis les mouvements s'ouvrent dans la zone", async () => {
    const { rerender } = render(cardOf(false, true));
    expect(screen.getByTestId("card-compact")).toBeTruthy();
    expect(screen.getByTestId("probe").props.children).toBe("replies");
    rerender(cardOf(true, true));
    expect(screen.getByTestId("card-compact-closing")).toBeTruthy();
    expect(screen.getByTestId("probe").props.children).toBe("replies");
    await finishDrawers();
    expect(screen.queryByTestId("card-compact-closing")).toBeNull();
    expect(screen.getByTestId("probe").props.children).toBe("mouvements");
  });

  it("repliement des deux tiroirs : mouvements et tiroir global se replient ensemble, la seconde partie apparaît ensuite", async () => {
    const { rerender } = render(cardOf(true, true));
    expect(screen.queryByTestId("card-compact")).toBeNull();
    rerender(cardOf(false, false));
    // Étape 1 : zone dépliée en repli d'un seul tenant (contenu figé : mouvements encore affichés), seconde partie absente.
    expect(screen.queryByTestId("card-expanded")).toBeNull();
    expect(screen.getByTestId("probe").props.children).toBe("mouvements");
    expect(screen.queryByTestId("card-compact")).toBeNull();
    await finishDrawers();
    // Étape 2 : zone repliée, la seconde partie s'ouvre.
    expect(screen.queryByTestId("probe")).toBeNull();
    expect(screen.getByTestId("card-compact")).toBeTruthy();
  });

  it("jamais la seconde partie et les mouvements ouverts ensemble (aucun saut de hauteur)", async () => {
    const { rerender } = render(cardOf(false, false));
    const both = () => screen.queryByTestId("card-expanded") !== null && (screen.queryByTestId("card-compact") ?? screen.queryByTestId("card-compact-closing")) !== null;
    rerender(cardOf(true, false));
    expect(both()).toBe(false);
    await finishDrawers();
    expect(both()).toBe(false);
    rerender(cardOf(false, false));
    expect(both()).toBe(false);
    await finishDrawers();
    expect(both()).toBe(false);
  });
});
