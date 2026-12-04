import { describe, expect, it } from "@jest/globals";

import { durationParameters } from "@/domain/activities/testing/executionParametersFixtures";
import { expandComposedStructure } from "@/domain/sessions/composedExpansion";
import { composedCircuits } from "@/domain/sessions/formatObject";
import { circuitRestBetweenRounds, formatToLegacy, legacyToFormatStructure } from "@/domain/sessions/formatObjectConversion";
import { setLayoutCircuitRecovery } from "@/domain/sessions/layoutOperations";
import type { Activity } from "@/domain/sessions/Session";
import { createExerciseDraft, toStructuredSessionInput, type SessionDraft } from "@/domain/sessions/SessionDraft";
import type { StructuredSession } from "@/domain/sessions/SessionRepository";
import { createExecutionSnapshot, isSessionSnapshotV2 } from "@/domain/sessions/sessionSnapshot";
import { structureCircuits, type SessionStructure, type StructureCircuit, type StructureStopPointLocation } from "@/domain/sessions/structure";
import { withLocalMovements } from "@/domain/sessions/testing/draftMovements";

/**
 * D-638 — réponse de Hermann du 03/12/2026 (« Valeur propre au Circuit ») : la ligne « Repos entre les tours » affiche et modifie le
 * repos propre au Circuit (`tours.recovery_seconds`, migration 046), distinct de la Récupération de son dernier exercice ; la valeur
 * transite par le brouillon d'édition, l'écriture (`legacyToFormatStructure`), la relecture (`formatToLegacy`) et l'instantané joué
 * par le moteur (Q8, `composedExpansion`, inchangé).
 */

const activity = (id: string, recovery: number | null = null): Activity => ({
  id,
  type: "EXERCISE",
  structuralPosition: "BEFORE_TOUR",
  position: 0,
  name: `Mouvement ${id}`,
  executionParameters: durationParameters(20, 1, 0),
  postActivityRecoverySeconds: recovery,
  instruction: null,
  bodyZoneIds: [],
  sideMode: "UNILATERAL",
  categoryId: null,
  sourceMovementId: `mv-${id}`,
  media: [],
});

const circuitOf = (extra: Partial<StructureCircuit<Activity>> = {}): StructureCircuit<Activity> => ({
  id: "c",
  repeatCount: 3,
  nature: "TOURS",
  exercises: [activity("a"), activity("b", 20)],
  ...extra,
});

describe("D-638 — valeur affichée par la ligne « Repos entre les tours »", () => {
  it("valeur propre du Circuit, sinon Récupération du dernier exercice (Q8), sinon 0 ; aucune ligne pour un tour ou un Format", () => {
    expect(circuitRestBetweenRounds(circuitOf({ recoverySeconds: 45 }))).toBe(45);
    expect(circuitRestBetweenRounds(circuitOf({ recoverySeconds: 0 }))).toBe(0);
    // Recette du 04/12/2026 (Hermann, point 3) : aucune valeur héritée. [toBe(20) — remplacé le 04/12/2026.]
    expect(circuitRestBetweenRounds(circuitOf())).toBe(0);
    expect(circuitRestBetweenRounds(circuitOf({ exercises: [activity("a")] }))).toBe(0);
    expect(circuitRestBetweenRounds(circuitOf({ repeatCount: 1, recoverySeconds: 45 }))).toBeNull();
    expect(circuitRestBetweenRounds(circuitOf({ format: { key: "AMRAP", settings: { blockSeconds: 300 } } }))).toBeNull();
  });
});

describe("D-638 — aller-retour : écriture, relecture, instantané, moteur", () => {
  it("la valeur propre prime sur la Récupération du dernier exercice à l'écriture et revient à la relecture", () => {
    const structure: SessionStructure<Activity> = { elements: [{ kind: "CIRCUIT", circuit: circuitOf({ recoverySeconds: 45 }) }], stopPoints: [] };
    const composed = legacyToFormatStructure(structure);
    expect(composedCircuits(composed)[0]!.recoverySeconds).toBe(45);
    const lowered = formatToLegacy(composed);
    expect(lowered.status).toBe("LOWERED");
    if (lowered.status !== "LOWERED") return;
    expect(structureCircuits(lowered.structure)[0]!.recoverySeconds).toBe(45);
    // La Récupération du dernier exercice reste inchangée.
    expect(structureCircuits(lowered.structure)[0]!.exercises[1]!.postActivityRecoverySeconds).toBe(20);
  });

  it("sans valeur propre : règle Q8 inchangée (Récupération du dernier exercice)", () => {
    const composed = legacyToFormatStructure({ elements: [{ kind: "CIRCUIT", circuit: circuitOf() }], stopPoints: [] });
    // Recette du 04/12/2026 (Hermann, point 3) : aucune valeur héritée. [toBe(20) — remplacé le 04/12/2026.]
    expect(composedCircuits(composed)[0]!.recoverySeconds).toBeNull();
  });

  it("l'instantané d'exécution porte la valeur propre ; le moteur la joue entre deux passes (Q8)", () => {
    const session: StructuredSession = {
      id: "s",
      ownerId: "u",
      name: "Circuit",
      color: "#9AA4B2" as StructuredSession["color"],
      labelId: null,
      status: "ACTIVE",
      initialCountdownSeconds: 0,
      finalPhaseSeconds: 0,
      origin: null,
      createdAt: "2026-12-03T00:00:00.000Z",
      updatedAt: "2026-12-03T00:00:00.000Z",
      structure: { elements: [{ kind: "CIRCUIT", circuit: circuitOf({ recoverySeconds: 45 }) }], stopPoints: [] },
    };
    const snapshot = createExecutionSnapshot(session);
    expect(isSessionSnapshotV2(snapshot)).toBe(true);
    if (!isSessionSnapshotV2(snapshot)) return;
    expect(composedCircuits(snapshot.structure)[0]!.recoverySeconds).toBe(45);
    const steps = expandComposedStructure({ structure: snapshot.structure });
    const recoveries = steps.flatMap((step) => (step.kind === "RECOVERY" ? [step.seconds] : []));
    // Entre le tour 1 et 2, puis 2 et 3 : 45 ; après la dernière passe : Récupération du dernier exercice (20).
    expect(recoveries).toEqual([45, 45, 20]);
  });
});

describe("D-638 — brouillon d'édition", () => {
  const draftOf = (): SessionDraft => {
    const structure: SessionStructure<string, StructureStopPointLocation> = {
      elements: [{ kind: "CIRCUIT", circuit: { id: "c", repeatCount: 3, nature: "TOURS", exercises: ["a", "b"] } }],
      stopPoints: [],
    };
    const exercise = (id: string) => ({ ...createExerciseDraft(id, 0), name: id, structuralPosition: "BEFORE_TOUR" as const, executionParameters: durationParameters(20, 1, 0) });
    return withLocalMovements({ name: "Séance", labelId: null, initialCountdownSeconds: 10, finalPhaseSeconds: 5, exercises: ["a", "b"].map(exercise), structure });
  };

  it("modifier la ligne écrit la valeur du Circuit (bornée 0..5999) et elle passe dans l'entrée d'enregistrement", () => {
    const edited = setLayoutCircuitRecovery(draftOf(), "c", 75);
    expect(structureCircuits(edited.structure!)[0]!.recoverySeconds).toBe(75);
    expect(structureCircuits(setLayoutCircuitRecovery(draftOf(), "c", 99999).structure!)[0]!.recoverySeconds).toBe(5999);
    const input = toStructuredSessionInput(edited, () => "new");
    expect(input.ok).toBe(true);
    if (!input.ok) return;
    expect(structureCircuits(input.value.structure)[0]!.recoverySeconds).toBe(75);
    expect(composedCircuits(legacyToFormatStructure(input.value.structure))[0]!.recoverySeconds).toBe(75);
  });
});
