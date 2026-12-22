import { afterEach, beforeEach, describe, expect, it, jest } from "@jest/globals";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { StyleSheet, Text } from "react-native";
import * as Reanimated from "react-native-reanimated";

import type { SessionDraftExercise } from "@/domain/sessions/SessionDraft";
import type { StructureCircuit } from "@/domain/sessions/structure";
import { FormatCard, formatCardChips, formatCardCompact, formatCardExecutionChip } from "@/features/sessions/FormatCard";
import { RAIL_WIDTH } from "@/features/sessions/CompositionSequence";
import { advanceFor, compactOverlapOpacity, compactZoneGeometry, revealOpacity, zoneFactor } from "@/features/sessions/FormatCardMorph";

// Le simulacre livré recrée chaque valeur partagée à chaque rendu ; la transition de la carte lit ses valeurs d'un rendu à l'autre (comme
// sur l'appareil) : valeurs partagées persistantes pour ce fichier.
jest.mock("react-native-reanimated", () => {
  const actual = jest.requireActual<Record<string, unknown>>("react-native-reanimated/mock");
  const { useRef } = jest.requireActual<typeof import("react")>("react");
  return {
    ...actual,
    useSharedValue: (init: unknown) => {
      const ref = useRef<{ value: unknown; get: () => unknown; set: (next: unknown) => void } | null>(null);
      if (ref.current === null) {
        const box = {
          value: init,
          get: () => box.value,
          set: (next: unknown) => {
            box.value = next;
          },
        };
        ref.current = box;
      }
      return ref.current;
    },
  };
});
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

/**
 * Spec §2 (Hermann, 22/12/2026, « Transition de pliage (un seul mouvement fluide) ») : les fins de mouvement (`withTiming`) sont retenues
 * puis libérées, pour observer chaque étape.
 */
describe("FormatCard — transition de pliage, un seul mouvement (22/12/2026)", () => {
  type Call = { readonly to: number; readonly config: { duration: number; easing: unknown }; readonly finish: () => void };
  let calls: Call[] = [];
  const release = async (some: readonly Call[] = calls) => {
    await act(async () => {
      for (const call of some) call.finish();
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
  };
  const layout = (testID: string, height: number) => fireEvent(screen.getByTestId(testID), "layout", { nativeEvent: { layout: { x: 0, y: 0, width: 300, height } } });
  const compact = formatCardCompact(circuit({ exercises: [movement("A"), movement("B")] }));
  const cardOf = (expanded: boolean, settingsOpen: boolean) => (
    <FormatCard {...base} onPress={() => undefined} expanded={expanded} settings={{ open: settingsOpen, onPress: () => undefined }} compact={compact}>
      <Text testID="list">mouvements</Text>
    </FormatCard>
  );
  const flat = (testID: string) => StyleSheet.flatten(screen.getByTestId(testID).props.style) as Record<string, unknown>;
  beforeEach(() => {
    calls = [];
    jest.spyOn(Reanimated, "withTiming").mockImplementation(((to: number, config: Call["config"], callback?: (finished: boolean) => void) => {
      calls.push({ to, config, finish: () => callback?.(true) });
      return to;
    }) as never);
  });
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("dépliage : seconde partie et liste animées ensemble (même durée, même courbe), superposées ; hauteur automatique à la fin", async () => {
    const { rerender } = render(cardOf(false, false));
    layout("card-compact-zone-content", 68);
    rerender(cardOf(true, false));
    // Liste montée hors du flux (position absolue) pour être mesurée avant d'animer ; rien ne part avant la mesure.
    expect(flat("card-region-content").position).toBe("absolute");
    expect(calls).toHaveLength(0);
    layout("card-region-content", 240);
    expect(calls.map((call) => call.to).sort()).toEqual([0, 1]);
    expect(new Set(calls.map((call) => call.config.duration))).toEqual(new Set([300]));
    expect(calls[0]!.config.easing).toBe(calls[1]!.config.easing);
    // Pendant le mouvement : les deux contenus sont montés, la seconde partie recouvre la zone de la liste.
    expect(screen.getByTestId("card-compact-zone")).toBeTruthy();
    await release();
    expect(screen.queryByTestId("card-compact-zone")).toBeNull();
    expect(flat("card-region-content").position).toBe("relative");
    expect([flat("card-region").minHeight, flat("card-region").maxHeight]).toEqual([0, 100000]);
  });

  it("repliement : même mouvement dans l'autre sens ; la seconde partie revient en hauteur automatique", async () => {
    const { rerender } = render(cardOf(true, false));
    layout("card-region-content", 240);
    rerender(cardOf(false, false));
    expect(calls).toHaveLength(0);
    layout("card-compact-zone-content", 68);
    expect(calls.map((call) => call.to).sort()).toEqual([0, 1]);
    expect(new Set(calls.map((call) => call.config.duration))).toEqual(new Set([300]));
    await release();
    expect(screen.queryByTestId("card-region")).toBeNull();
    expect([flat("card-compact-zone").minHeight, flat("card-compact-zone").maxHeight, flat("card-compact-zone").marginTop]).toEqual([0, 100000, 0]);
  });

  it("interrompu : un second appui repart des valeurs courantes, sans démonter ni remesurer ; la fin du premier mouvement est ignorée", async () => {
    const { rerender } = render(cardOf(false, false));
    layout("card-compact-zone-content", 68);
    rerender(cardOf(true, false));
    layout("card-region-content", 240);
    const first = [...calls];
    calls = [];
    rerender(cardOf(false, false));
    // Retour immédiat (aucune mesure attendue : tout est monté), vers les cibles inverses.
    expect(calls.map((call) => call.to).sort()).toEqual([0, 1]);
    await release(first);
    expect(screen.getByTestId("card-region")).toBeTruthy();
    expect(screen.getByTestId("card-compact-zone")).toBeTruthy();
    await release();
    expect(screen.queryByTestId("card-region")).toBeNull();
    expect(screen.getByTestId("card-compact")).toBeTruthy();
  });

  it("même courbe de sortie dans les deux sens, appliquée au temps ; fondus répartis sur le temps du mouvement", () => {
    // Dépliage et repliement : après 10 % du temps, environ 30 % du chemin, dans les deux sens (sortie rapide puis douce).
    expect(zoneFactor(0.1, 1, 0)).toBeCloseTo(0.304, 2);
    expect(1 - zoneFactor(0.9, 0, 0)).toBeCloseTo(0.304, 2);
    // Avancée linéaire dans le temps : la seconde partie s'estompe sur le premier tiers du DURÉE (100 ms sur 300), pas en 30 ms.
    expect(compactOverlapOpacity(1 - 0.05)).toBeGreaterThan(0.8);
    expect(compactOverlapOpacity(1 - 0.2)).toBeGreaterThan(0.35);
    expect(compactOverlapOpacity(1 - 1 / 3)).toBeCloseTo(0);
    // Repliement : la seconde partie apparaît sur le dernier tiers, symétrique.
    expect(compactOverlapOpacity(2 / 3)).toBeCloseTo(0);
    expect(compactOverlapOpacity(1)).toBe(1);
  });

  it("interruption sans saut : la reprise garde la hauteur courante dans le nouveau sens", () => {
    for (const at of [0.1, 0.4, 0.8]) {
      const shown = zoneFactor(at, 1, 0);
      expect(zoneFactor(advanceFor(shown, 0, 0), 0, 0)).toBeCloseTo(shown, 4);
    }
  });

  it("aucun saut de hauteur : la carte passe continûment de la hauteur compacte à celle de la liste", () => {
    const compactHeight = 68;
    const listHeight = 240;
    const total = (progress: number) => {
      const zone = compactZoneGeometry(progress * listHeight, 1 - progress, compactHeight);
      return progress * listHeight + zone.marginTop + zone.height;
    };
    expect(total(0)).toBe(compactHeight);
    expect(total(1)).toBe(listHeight);
    for (let step = 1; step <= 100; step += 1) expect(Math.abs(total(step / 100) - total((step - 1) / 100))).toBeLessThanOrEqual(Math.abs(listHeight - compactHeight) / 100 + 1e-9);
    // Contenus : la seconde partie s'estompe sur le premier tiers, la liste apparaît sur les deux derniers, avec un court recouvrement.
    expect(compactOverlapOpacity(1)).toBe(1);
    expect(compactOverlapOpacity(2 / 3)).toBeCloseTo(0);
    expect(revealOpacity(0.28)).toBe(0);
    expect(revealOpacity(1)).toBe(1);
  });

  it("paramètres globaux et mouvements déployés : repli simultané de la zone, puis la seconde partie réapparaît", async () => {
    const { rerender } = render(cardOf(true, true));
    layout("card-region-content", 320);
    rerender(cardOf(false, false));
    layout("card-compact-zone-content", 68);
    // Premier temps : la zone (tiroir global et mouvements) seule se replie ; la seconde partie, montée, ne recouvre rien.
    expect(calls.map((call) => call.to)).toEqual([0]);
    expect(flat("card-compact-zone").marginTop === 0 || flat("card-compact-zone").marginTop === -0).toBe(true);
    await release();
    // Second temps : la seconde partie réapparaît, même durée et même courbe.
    expect(calls.map((call) => call.to)).toEqual([0, 1]);
    expect(calls[1]!.config.duration).toBe(calls[0]!.config.duration);
    await release(calls.slice(1));
    expect(screen.queryByTestId("card-region")).toBeNull();
    expect(screen.getByTestId("card-compact")).toBeTruthy();
  });

  it("tiroir global ouvert, mouvements repliés : la seconde partie reste sous le tiroir global", () => {
    render(cardOf(false, true));
    const ids: string[] = [];
    const walk = (node: unknown) => {
      const json = node as { props?: { testID?: string }; children?: unknown[] | null };
      if (typeof json?.props?.testID === "string") ids.push(json.props.testID);
      for (const child of json?.children ?? []) if (typeof child === "object") walk(child);
    };
    walk(screen.toJSON());
    expect(ids.indexOf("card-row")).toBeLessThan(ids.indexOf("card-region"));
    expect(ids.indexOf("card-region")).toBeLessThan(ids.indexOf("card-compact-zone"));
  });
});
