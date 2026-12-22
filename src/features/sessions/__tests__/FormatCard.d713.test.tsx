import { describe, expect, it, jest } from "@jest/globals";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { StyleSheet } from "react-native";

import type { SessionDraftExercise } from "@/domain/sessions/SessionDraft";
import type { StructureCircuit } from "@/domain/sessions/structure";
import { FormatCard, formatCardChips } from "@/features/sessions/FormatCard";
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

describe("FormatCard — carte compacte (spec D-720 §2 du 22/12/2026)", () => {
  it("au-delà de trois mouvements : trois noms puis « +n mouvements », trois photos puis le badge « +n »", () => {
    const compact = ["A", "B", "C", "D", "E"].map((name) => ({ name, media: null }));
    render(<FormatCard {...base} onPress={() => undefined} settings={{ open: false, onPress: () => undefined }} compact={compact} />);
    expect(screen.getByTestId("card-compact-names").props.children).toBe("A • B • C • +2 mouvements");
    expect(screen.getByTestId("card-compact-photo-2")).toBeTruthy();
    expect(screen.queryByTestId("card-compact-photo-3")).toBeNull();
    expect(screen.getByText("+2")).toBeTruthy();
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

  it("un seul tour : aucune pastille de tours", () => {
    expect(formatCardChips("FOR_TIME", circuit({ repeatCount: 1 }))).toEqual([]);
  });
});
