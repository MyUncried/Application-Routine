import { describe, expect, it } from "@jest/globals";

import { durationParameters } from "@/domain/activities/testing/executionParametersFixtures";
import { composedCircuits, composedFormats } from "@/domain/sessions/formatObject";
import { formatToLegacy, legacyToFormatStructure } from "@/domain/sessions/formatObjectConversion";
import { computeComposedStructureDuration } from "@/domain/sessions/formatObjectRules";
import { setLayoutFormatBlockRecovery } from "@/domain/sessions/layoutOperations";
import type { Activity } from "@/domain/sessions/Session";
import { createExerciseDraft, toStructuredSessionInput, type SessionDraft } from "@/domain/sessions/SessionDraft";
import {
  computeStructureDuration,
  structureCircuits,
  type SessionStructure,
  type StructureCircuit,
  type StructureElement,
  type StructureStopPointLocation,
} from "@/domain/sessions/structure";
import { withLocalMovements } from "@/domain/sessions/testing/draftMovements";

/**
 * Décision de Hermann du 07/12/2026 (« C'est une récupération entre les blocs ») — domaine : chaque format porte une Récupération
 * entre les blocs propre (`blockRecoverySeconds`), comptée une fois après le bloc entier (× répétitions d'un Cycle, × passages du
 * Circuit qui contient le format), absente par défaut ; aller-retour structure actuelle ↔ modèle cible ; opération du brouillon.
 */

const activity = (id: string, extra: Partial<Activity> = {}): Activity => ({
  id,
  type: "EXERCISE",
  structuralPosition: "BEFORE_TOUR",
  position: 0,
  name: `Mouvement ${id}`,
  executionParameters: durationParameters(20, 1, 0),
  postActivityRecoverySeconds: null,
  instruction: null,
  bodyZoneIds: [],
  sideMode: "UNILATERAL",
  categoryId: null,
  sourceMovementId: `mv-${id}`,
  media: [],
  ...extra,
});

const tabata = (extra: Partial<StructureCircuit<Activity>> = {}): StructureCircuit<Activity> => ({
  id: "tabata",
  repeatCount: 3,
  nature: "TOURS",
  originModel: "TABATA",
  exercises: [activity("a"), activity("b", { postActivityRecoverySeconds: 10 })],
  ...extra,
});

const amrap = (extra: Partial<StructureCircuit<Activity>> = {}): StructureCircuit<Activity> => ({
  id: "amrap",
  repeatCount: 1,
  nature: "TOURS",
  format: { key: "AMRAP", settings: { blockSeconds: 300, restBetweenBlocksSeconds: 0 } },
  exercises: [activity("m", { format: { key: "AMRAP", settings: { incrementPerRound: 0 } } })],
  ...extra,
});

const structureOf = (...elements: StructureElement<Activity>[]): SessionStructure<Activity> => ({ elements, stopPoints: [] });
const seconds = (structure: SessionStructure<Activity>) => computeStructureDuration(structure).seconds;

describe("Récupération entre les blocs (07/12/2026) — durée", () => {
  it("absente : durée inchangée ; présente : + N une seule fois (après tous les tours)", () => {
    const without = seconds(structureOf({ kind: "CIRCUIT", circuit: tabata() }));
    expect(seconds(structureOf({ kind: "CIRCUIT", circuit: tabata({ blockRecoverySeconds: null }) }))).toBe(without);
    expect(seconds(structureOf({ kind: "CIRCUIT", circuit: tabata({ blockRecoverySeconds: 0 }) }))).toBe(without);
    expect(seconds(structureOf({ kind: "CIRCUIT", circuit: tabata({ blockRecoverySeconds: 45 }) }))).toBe(without + 45);
  });

  it("circuit porteur (AMRAP) : + N une fois, après le bloc", () => {
    const without = seconds(structureOf({ kind: "CIRCUIT", circuit: amrap() }));
    expect(without).toBe(300);
    expect(seconds(structureOf({ kind: "CIRCUIT", circuit: amrap({ blockRecoverySeconds: 90 }) }))).toBe(390);
    // AMRAP de 2 blocs : repos entre les blocs (interne) inchangé, Récupération entre les blocs une fois après le dernier bloc.
    const blocks = amrap({ repeatCount: 2, format: { key: "AMRAP", settings: { blockSeconds: 300, restBetweenBlocksSeconds: 60 } } });
    expect(seconds(structureOf({ kind: "CIRCUIT", circuit: blocks }))).toBe(660);
    expect(seconds(structureOf({ kind: "CIRCUIT", circuit: { ...blocks, blockRecoverySeconds: 30 } }))).toBe(690);
  });

  it("dans un Cycle × k : + k × N", () => {
    const cycleOf = (circuit: StructureCircuit<Activity>): StructureElement<Activity> => ({ kind: "CYCLE", cycle: { id: "y", repeatCount: 3, members: [{ kind: "CIRCUIT", circuit }] } });
    const without = seconds(structureOf(cycleOf(tabata())));
    expect(seconds(structureOf(cycleOf(tabata({ blockRecoverySeconds: 40 }))))).toBe(without + 3 * 40);
  });

  it("format posé dans un circuit groupé (D-631) : + N à chaque passage du format, jamais par membre", () => {
    const outerOf = (card: Partial<StructureCircuit<Activity>>): StructureCircuit<Activity> => ({
      id: "outer",
      repeatCount: 2,
      nature: "TOURS",
      exercises: [activity("a"), activity("free")],
      formats: [{ id: "card", repeatCount: 2, nature: "TOURS", originModel: "TABATA", exercises: [activity("a"), activity("b")], ...card }],
    });
    const without = seconds(structureOf({ kind: "CIRCUIT", circuit: outerOf({}) }));
    expect(seconds(structureOf({ kind: "CIRCUIT", circuit: outerOf({ blockRecoverySeconds: 15 }) }))).toBe(without + 2 * 15);
  });

  it("modèle cible : même durée par l'abaissement", () => {
    const legacy = structureOf({ kind: "CIRCUIT", circuit: tabata({ blockRecoverySeconds: 45 }) });
    expect(computeComposedStructureDuration(legacyToFormatStructure(legacy))?.seconds).toBe(seconds(legacy));
  });
});

describe("Récupération entre les blocs (07/12/2026) — aller-retour structure actuelle ↔ modèle cible", () => {
  const roundTrip = (structure: SessionStructure<Activity>) => {
    const lowered = formatToLegacy(legacyToFormatStructure(structure));
    expect(lowered.status).toBe("LOWERED");
    return lowered.status === "LOWERED" ? lowered.structure : structure;
  };

  it("absente : aucun champ n'apparaît (modèle cible ni retour)", () => {
    const structure = structureOf({ kind: "CIRCUIT", circuit: tabata() }, { kind: "CIRCUIT", circuit: amrap() });
    const composed = legacyToFormatStructure(structure);
    for (const circuit of composedCircuits(composed)) expect(circuit).not.toHaveProperty("blockRecoverySeconds");
    for (const format of composedFormats(composed)) expect(format).not.toHaveProperty("blockRecoverySeconds");
    for (const circuit of structureCircuits(roundTrip(structure))) expect(circuit).not.toHaveProperty("blockRecoverySeconds");
  });

  it("circuit d'un modèle (Tabata) : porté par le circuit cible, rendu au retour", () => {
    const structure = structureOf({ kind: "CIRCUIT", circuit: tabata({ blockRecoverySeconds: 45 }) });
    expect(composedCircuits(legacyToFormatStructure(structure))[0]!.blockRecoverySeconds).toBe(45);
    expect(structureCircuits(roundTrip(structure))[0]!.blockRecoverySeconds).toBe(45);
  });

  it("circuit porteur AMRAP (un bloc, puis à blocs) : porté par le Format, ou par le circuit de blocs ; rendu au retour", () => {
    const single = structureOf({ kind: "CIRCUIT", circuit: amrap({ blockRecoverySeconds: 90 }) });
    expect(composedFormats(legacyToFormatStructure(single))[0]!.blockRecoverySeconds).toBe(90);
    expect(structureCircuits(roundTrip(single))[0]!.blockRecoverySeconds).toBe(90);
    const blocks = structureOf({ kind: "CIRCUIT", circuit: amrap({ repeatCount: 3, blockRecoverySeconds: 30, format: { key: "AMRAP", settings: { blockSeconds: 300, restBetweenBlocksSeconds: 60 } } }) });
    const composed = legacyToFormatStructure(blocks);
    expect(composedCircuits(composed)[0]!.blockRecoverySeconds).toBe(30);
    expect(composedFormats(composed)[0]).not.toHaveProperty("blockRecoverySeconds");
    expect(structureCircuits(roundTrip(blocks))[0]).toMatchObject({ repeatCount: 3, blockRecoverySeconds: 30 });
  });

  it("circuit porteur For time et EMOM : porté par le Format, rendu au retour", () => {
    const forTime = structureOf({
      kind: "CIRCUIT",
      circuit: {
        id: "ft",
        repeatCount: 3,
        nature: "SERIES",
        format: { key: "FOR_TIME", settings: { restBetweenRoundsSeconds: 0 } },
        exercises: [activity("x", { format: { key: "FOR_TIME", settings: {} } })],
        blockRecoverySeconds: 120,
      },
    });
    expect(composedFormats(legacyToFormatStructure(forTime))[0]!.blockRecoverySeconds).toBe(120);
    expect(structureCircuits(roundTrip(forTime))[0]!.blockRecoverySeconds).toBe(120);
    const emom = structureOf({
      kind: "CIRCUIT",
      circuit: { id: "em", repeatCount: 4, nature: "TOURS", format: { key: "EMOM", settings: { windowSeconds: 60 } }, exercises: [activity("e"), activity("f")], blockRecoverySeconds: 75 },
    });
    expect(composedFormats(legacyToFormatStructure(emom))[0]!.blockRecoverySeconds).toBe(75);
    expect(structureCircuits(roundTrip(emom))[0]!.blockRecoverySeconds).toBe(75);
  });

  it("format de modèle posé dans un circuit groupé (D-631) : porté par le membre MODEL, rendu à la carte", () => {
    const structure = structureOf({
      kind: "CIRCUIT",
      circuit: {
        id: "outer",
        repeatCount: 2,
        nature: "TOURS",
        exercises: [activity("a"), activity("free")],
        formats: [{ id: "card", repeatCount: 2, nature: "TOURS", originModel: "SUPERSET", exercises: [activity("a"), activity("b")], blockRecoverySeconds: 25 }],
      },
    });
    const members = composedCircuits(legacyToFormatStructure(structure))[0]!.members;
    expect(members[0]).toMatchObject({ kind: "MODEL", model: { id: "card", blockRecoverySeconds: 25 } });
    const outer = structureCircuits(roundTrip(structure))[0]!;
    expect(outer).not.toHaveProperty("blockRecoverySeconds");
    expect(outer.formats?.[0]).toMatchObject({ id: "card", blockRecoverySeconds: 25 });
  });
});

describe("Récupération entre les blocs (07/12/2026) — brouillon (setLayoutFormatBlockRecovery)", () => {
  const draftOf = (circuit: Partial<StructureCircuit<string>>): SessionDraft => {
    const structure: SessionStructure<string, StructureStopPointLocation> = {
      elements: [{ kind: "CIRCUIT", circuit: { id: "c", repeatCount: 3, nature: "TOURS", exercises: ["a", "b"], ...circuit } }],
      stopPoints: [],
    };
    const exercise = (id: string) => ({ ...createExerciseDraft(id, 0), name: id, structuralPosition: "BEFORE_TOUR" as const, executionParameters: durationParameters(20, 1, 0) });
    return withLocalMovements({ name: "Séance", labelId: null, initialCountdownSeconds: 10, finalPhaseSeconds: 5, exercises: ["a", "b"].map(exercise), structure });
  };

  it("format (modèle d'origine) : valeur écrite, bornée 0..5999, retirée par null ; passe dans l'entrée d'enregistrement", () => {
    const draft = draftOf({ originModel: "TABATA" });
    const edited = setLayoutFormatBlockRecovery(draft, "c", 60);
    expect(structureCircuits(edited.structure!)[0]!.blockRecoverySeconds).toBe(60);
    expect(structureCircuits(setLayoutFormatBlockRecovery(draft, "c", 99999).structure!)[0]!.blockRecoverySeconds).toBe(5999);
    expect(structureCircuits(setLayoutFormatBlockRecovery(draft, "c", -5).structure!)[0]!.blockRecoverySeconds).toBe(0);
    expect(structureCircuits(setLayoutFormatBlockRecovery(edited, "c", null).structure!)[0]).not.toHaveProperty("blockRecoverySeconds");
    // Le repos entre les tours (D-638) n'est pas touché.
    expect(structureCircuits(edited.structure!)[0]).not.toHaveProperty("recoverySeconds");
    const input = toStructuredSessionInput(edited, () => "new");
    expect(input.ok).toBe(true);
    if (!input.ok) return;
    expect(structureCircuits(input.value.structure)[0]!.blockRecoverySeconds).toBe(60);
  });

  it("circuit standard (ni modèle ni format) : sans effet", () => {
    const draft = draftOf({});
    expect(setLayoutFormatBlockRecovery(draft, "c", 60)).toBe(draft);
  });
});
