import { describe, expect, it, jest } from "@jest/globals";
import { render, screen } from "@testing-library/react-native";
import { StyleSheet } from "react-native";

import { createEmptyExecutionParameters, failureTarget, numberTarget, type SeriesTarget } from "@/domain/activities/ExecutionParameters";
import type { ElementFormat } from "@/domain/sessions/formats/elementFormat";
import { CircuitHeader } from "@/features/sessions/CircuitHeader";
import { formatOccurrenceCardPrescription } from "@/features/sessions/compositionPresentation";
import { BOUNDARY_VALUE_TEXT_INSET } from "@/features/sessions/CompositionSequence";
import { CycleHeader } from "@/features/sessions/CycleHeader";

/**
 * D-582 (Hermann, 29/11/2026 ; DSF Carte d'exercice à deux lignes) : ligne 2 de la carte « N × prescription » et en-têtes de Circuit et de
 * Cycle (chevron puis nom à 8 ; durée alignée à droite sur la valeur du Compte à rebours). Jest ne prouve pas le rendu sur iPhone.
 */
const base = createEmptyExecutionParameters({ countdownSeconds: 0, endSeconds: 0 });
const hidden = { includeHiddenElements: true } as const;
const style = (testID: string) => StyleSheet.flatten(screen.getByTestId(testID, hidden).props.style);

function uniform(mode: "REPETITIONS" | "DURATION", count: number, target: SeriesTarget) {
  return { ...base, mode, series: { kind: "UNIFORM" as const, count, target, pauseSeconds: 0, loadKg: 0, workPhases: base.series.workPhases } };
}

function variable(values: readonly number[]) {
  return {
    ...base,
    mode: "REPETITIONS" as const,
    series: {
      kind: "VARIABLE" as const,
      rows: values.map((value) => ({ target: numberTarget(value), pauseSeconds: 0, loadKg: 0 })),
      workPhases: base.series.workPhases,
    },
  };
}

const card = (executionParameters: ReturnType<typeof uniform> | ReturnType<typeof variable>, format?: ElementFormat) =>
  formatOccurrenceCardPrescription({ executionParameters, format: format ?? null });

describe("D-582 — « N × prescription » de la carte", () => {
  it("séries identiques : inchangé (« 3 × 12 rép. », « 2 × 45″ »)", () => {
    expect(card(uniform("REPETITIONS", 3, numberTarget(12)))).toBe("3 × 12 rép.");
    expect(card(uniform("DURATION", 2, numberTarget(45)))).toBe("2 × 45″");
  });

  it("séries variables : préfixe du nombre de séries (« 3 × 10 · 12 · 14 rép. »)", () => {
    expect(card(variable([10, 12, 14]))).toBe("3 × 10 · 12 · 14 rép.");
  });

  it("formats de durée inchangés (M′SS″) ; jamais « ≈ » ni « ≥ »", () => {
    const text = card(uniform("DURATION", 3, numberTarget(90)));
    expect(text).toBe("3 × 1′30″");
    expect(text).not.toMatch(/[≈≥]/u);
  });

  it("règles conservées : une série (cible seule), à l'échec, départ et incrément", () => {
    expect(card(uniform("REPETITIONS", 1, numberTarget(10)))).toBe("10 rép.");
    expect(card(uniform("REPETITIONS", 1, failureTarget()))).toBe("à l’échec");
    expect(card(uniform("REPETITIONS", 1, numberTarget(10)), { key: "AMRAP", settings: { incrementPerRound: 2 } })).toBe("10 rép. +2/tour");
  });
});

describe("D-582 — en-têtes de Circuit et de Cycle", () => {
  it("Circuit : chevron puis nom, à 8 l'un de l'autre", () => {
    render(
      <CircuitHeader
        nature="TOURS"
        count={3}
        duration="≥ 19′"
        isCounterOpen={false}
        onToggleCounter={jest.fn()}
        onChangeCount={jest.fn()}
        isNatureMenuOpen={false}
        natureFocusRequest={0}
        onOpenNatureMenu={jest.fn()}
        onCloseNatureMenu={jest.fn()}
        onSelectNature={jest.fn()}
        isCollapsed={false}
        onToggleCollapsed={jest.fn()}
        memberNames={[]}
        counterRef={{ current: null }}
        titleInset={40}
        trailingInset={14}
        testID="header"
      />,
    );
    const target = screen.getByTestId("header-collapse", hidden);
    const ids = target.children.map((child) => (typeof child === "string" ? child : child.props.testID));
    expect(ids).toEqual(["header-chevron", "header-title"]);
    expect(style("header-collapse").gap).toBe(8);
    expect(style("header")).toMatchObject({ paddingLeft: 40, paddingRight: 14 });
  });

  it("Cycle : retrait de droite (durée alignée sur la valeur du Compte à rebours), sans chevron", () => {
    render(
      <CycleHeader count={2} duration="≥ 30′" isCounterOpen={false} onToggleCounter={jest.fn()} onChangeCount={jest.fn()} titleInset={40} trailingInset={14} testID="cycle" />,
    );
    expect(style("cycle")).toMatchObject({ paddingLeft: 40, paddingRight: 14 });
    expect(screen.queryByTestId("cycle-chevron", hidden)).toBeNull();
  });

  it("la marge de la pastille de valeur des bornes est celle dont dépend l'alignement (10)", () => {
    expect(BOUNDARY_VALUE_TEXT_INSET).toBe(10);
  });
});
