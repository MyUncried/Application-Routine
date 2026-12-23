import { describe, expect, it } from "@jest/globals";

import { failureTarget, numberTarget, unsetTarget, type ExecutionParametersInput, type SeriesTarget } from "@/domain/activities/ExecutionParameters";
import { openSheetDraft, removeRow, setLoadEnabled, setSeriesCount } from "@/domain/activities/ExecutionParametersDraft";
import {
  applyLoadEdit,
  applyPhaseDurationEdit,
  applyPhaseLabelEdit,
  applyRowPauseEdit,
  applyRowTargetEdit,
  KEYBOARD_REVEAL_MARGIN,
  keyboardFieldOrder,
  loadEditText,
  loadFieldOrder,
  loadOfField,
  phaseDurationEditText,
  phaseLabelEditText,
  revealDelta,
  rowPauseEditText,
  rowTargetEditText,
} from "@/features/activities/useSheetKeyboard";

/**
 * PRE-5 story 2.2 (AC1, AC2, AC8 ; FR-23 à FR-25, AD-19, AD-26) — fonctions pures du hook
 * clavier : ordre de navigation entre les champs de charge et sortie d'un champ
 * (`parseLoadText` : vide → 0, illisible ou négatif → valeur précédente, sans changement →
 * aucune transition).
 */

function params(overrides: Partial<ExecutionParametersInput> = {}): ExecutionParametersInput {
  return {
    version: 6,
    mode: "DURATION",
    series: { kind: "UNIFORM", count: 3, target: numberTarget(30), pauseSeconds: 15, loadKg: 20, workPhases: [] },
    sideMode: "UNILATERAL",
    sideOrder: "BY_SIDE",
    sideRecoverySeconds: 0,
    cadenceBeepIntervalSeconds: 0,
    countdownSeconds: 10,
    endSeconds: 5,
    loadEnabled: true,
    ...overrides,
  };
}

const variable = (loads: number[]) =>
  params({
    series: { kind: "VARIABLE", rows: loads.map((loadKg, index) => ({ target: numberTarget(30 + index), pauseSeconds: 10, loadKg })), workPhases: [] },
  });

describe("PRE5-2.2 — ordre de navigation des champs de charge (FR-25)", () => {
  it("PRE5-2.2/AC2 — Sans : aucun champ ; identiques effectives : la charge commune ; variables : les lignes dans l'ordre, tableau déplié seulement", () => {
    expect(loadFieldOrder(openSheetDraft(params({ loadEnabled: false })), true)).toEqual([]);
    expect(loadFieldOrder(openSheetDraft(params()), true)).toEqual(["uniform"]);
    expect(loadFieldOrder(openSheetDraft(params()), false)).toEqual(["uniform"]);
    const draft = openSheetDraft(variable([10, 0, 5, 7, 8, 9]));
    expect(loadFieldOrder(draft, true)).toEqual(draft.rowIds);
    expect(loadFieldOrder(draft, true)).toHaveLength(6);
    expect(loadFieldOrder(draft, false)).toEqual([]);
    expect(loadFieldOrder(openSheetDraft(variable([10, 0]), {}), true)).toHaveLength(2);
  });

  it("PRE5-2.2/AC2 — N = 1 en état variable demandé : identiques effectives, la charge commune", () => {
    const single = setSeriesCount(openSheetDraft(variable([10, 20])), 1);
    expect(single.variable).toBe(true);
    expect(loadFieldOrder(single, true)).toEqual(["uniform"]);
  });

  it("PRE5-2.2/AC2 — les lignes sont désignées par leur identité : un retrait garde l'ordre des identités restantes", () => {
    const draft = removeRow(openSheetDraft(variable([10, 20, 30])), 0);
    expect(loadFieldOrder(draft, true)).toEqual(draft.rowIds);
    expect(draft.rowIds).not.toContain(1);
  });
});

describe("PRE5-2.2 — sortie d'un champ de charge (AD-19, §9-10)", () => {
  it("PRE5-2.2/AC1 — « 1,3 » → 1,5 kg ; « 0.01 » → 0,25 kg ; « , » et « . » acceptés", () => {
    const draft = openSheetDraft(params());
    expect(loadOfField(applyLoadEdit(draft, "uniform", "1,3"), "uniform")).toBe(1.5);
    expect(loadOfField(applyLoadEdit(draft, "uniform", "0.01"), "uniform")).toBe(0.25);
    expect(loadOfField(applyLoadEdit(draft, "uniform", "12,75"), "uniform")).toBe(12.75);
  });

  it("PRE5-2.2/AC8 — champ vidé → 0 kg (la règle du zéro reste à la fermeture) ; illisible ou négatif → Brouillon inchangé", () => {
    const draft = openSheetDraft(params());
    const emptied = applyLoadEdit(draft, "uniform", "");
    expect(loadOfField(emptied, "uniform")).toBe(0);
    expect(emptied.loadEnabled).toBe(true);
    for (const text of ["1,2,3", "-2", "abc", "1..2"]) {
      expect({ text, same: applyLoadEdit(draft, "uniform", text) === draft }).toEqual({ text, same: true });
    }
  });

  it("PRE5-2.2/AC1 — sortie sans changement de valeur (« 20 » sur 20 kg, « 19,9 » arrondi à 20) : aucune transition, `pendingRemoval` intact", () => {
    const withPending = removeRow(openSheetDraft(variable([20, 30, 40])), 2);
    expect(withPending.pendingRemoval).not.toBeNull();
    const row = withPending.rowIds[0]!;
    expect(applyLoadEdit(withPending, row, "20")).toBe(withPending);
    expect(applyLoadEdit(withPending, row, "19,9")).toBe(withPending);
    // Un vrai changement est une transition : l'annulation en attente tombe (Q29).
    const changed = applyLoadEdit(withPending, row, "25");
    expect(loadOfField(changed, row)).toBe(25);
    expect(changed.pendingRemoval).toBeNull();
  });

  it("PRE5-2.2/AC1 — saisie d'une ligne : seule cette série change ; identité inconnue → Brouillon inchangé", () => {
    const draft = openSheetDraft(variable([10, 20, 30]));
    const [first, second, third] = draft.rowIds;
    const next = applyLoadEdit(draft, second!, "22,1");
    expect([first, second, third].map((row) => loadOfField(next, row!))).toEqual([10, 22.25, 30]);
    expect(applyLoadEdit(draft, 99, "5")).toBe(draft);
  });

  it("PRE5-2.2/AC1 — texte d'édition : le nombre seul au séparateur « , », vide pour 0 ; kg jamais saisi", () => {
    expect([loadEditText(20), loadEditText(1.25), loadEditText(0.5), loadEditText(0), loadEditText(null)]).toEqual(["20", "1,25", "0,5", "", ""]);
  });

  // Décision de Hermann du 16/11/2026 : charge à renseigner. [0,25 kg sur la charge commune — remplacé le 16/11/2026.]
  it("PRE5-2.2/AC5 — première activation : charge commune à renseigner (0, aucune valeur inventée ; transition 2.1 réutilisée)", () => {
    const draft = setLoadEnabled(openSheetDraft(params({ loadEnabled: false, series: { kind: "UNIFORM", count: 3, target: numberTarget(30), pauseSeconds: 15, loadKg: 0, workPhases: [] } })), true);
    expect(draft.loadEnabled).toBe(true);
    expect(loadOfField(draft, "uniform")).toBe(0);
  });
});

/**
 * D-434 (décision de Hermann du 19/10 ; QD-434-1 à 4) — cellules Cible et Pause au clavier :
 * ordre de Précédent / Suivant, texte d'édition « MMSS », sortie par les transitions existantes.
 */
describe("D-434 — champs clavier des cellules du tableau des séries", () => {
  const rows = (targets: SeriesTarget[], mode: "DURATION" | "REPETITIONS" | null = "DURATION", loadEnabled = false) =>
    openSheetDraft(
      params({
        mode,
        loadEnabled,
        series: { kind: "VARIABLE", rows: targets.map((target, index) => ({ target, pauseSeconds: 10 * index, loadKg: 0 })), workPhases: [] },
      }),
    );

  // [Remplacé le 01/12/2026 (recette iPhone, Hermann : « le déplacement se fasse sur les lignes d'une même colonne, puis sur
  // les lignes de la colonne suivante ») — attente antérieure QD-434-2, ligne par ligne :
  //   [rowTarget a, rowPause a, load a, rowTarget b, rowPause b, load b] ; sans charge : [rowTarget, rowPause, rowTarget, rowPause].]
  it("recette du 01/12/2026 — ordre : colonne par colonne (toutes les Cibles, puis les Pauses, puis les Charges si présentes), sans champ hors tableau ; tableau replié : aucun", () => {
    const draft = rows([numberTarget(30), numberTarget(45)], "DURATION", true);
    const [a, b] = draft.rowIds;
    expect(keyboardFieldOrder(draft, true)).toEqual([
      { kind: "rowTarget", row: a },
      { kind: "rowTarget", row: b },
      { kind: "rowPause", row: a },
      { kind: "rowPause", row: b },
      { kind: "load", row: a },
      { kind: "load", row: b },
    ]);
    expect(keyboardFieldOrder(rows([numberTarget(30), numberTarget(45)]), true).map((field) => field.kind)).toEqual([
      "rowTarget",
      "rowTarget",
      "rowPause",
      "rowPause",
    ]);
    // Trois séries, Répétitions, charge Avec : Répétitions 1, 2, 3, puis Pause 1, 2, 3, puis Charge 1, 2, 3.
    const three = rows([numberTarget(10), numberTarget(8), numberTarget(6)], "REPETITIONS", true);
    const [r1, r2, r3] = three.rowIds;
    expect(keyboardFieldOrder(three, true)).toEqual([
      { kind: "rowTarget", row: r1 },
      { kind: "rowTarget", row: r2 },
      { kind: "rowTarget", row: r3 },
      { kind: "rowPause", row: r1 },
      { kind: "rowPause", row: r2 },
      { kind: "rowPause", row: r3 },
      { kind: "load", row: r1 },
      { kind: "load", row: r2 },
      { kind: "load", row: r3 },
    ]);
    // EMOM : colonne Intervalle à la place de la Pause ; sans Pause : Cibles puis Charges.
    expect(keyboardFieldOrder(three, true, false, null, [], true, true).map((field) => field.kind)).toEqual([
      "rowTarget", "rowTarget", "rowTarget", "rowInterval", "rowInterval", "rowInterval", "load", "load", "load",
    ]);
    expect(keyboardFieldOrder(three, true, false, null, [], false).map((field) => field.kind)).toEqual([
      "rowTarget", "rowTarget", "rowTarget", "load", "load", "load",
    ]);
    expect(keyboardFieldOrder(draft, false)).toEqual([]);
    // Mode non choisi : pas de cellule Cible.
    expect(keyboardFieldOrder(rows([unsetTarget(), unsetTarget()], null), true).map((field) => field.kind)).toEqual(["rowPause", "rowPause"]);
    // Identiques : la charge commune seule (inchangé).
    expect(keyboardFieldOrder(openSheetDraft(params()), true)).toEqual([{ kind: "load", row: "uniform" }]);
  });

  it("texte d'édition : « MMSS » (Durée), le nombre (Répétitions), vide pour À l'échec ou à renseigner ; Pause « MMSS »", () => {
    const draft = rows([numberTarget(65), failureTarget(), unsetTarget()]);
    const [a, b, c] = draft.rowIds;
    expect([a, b, c].map((row) => rowTargetEditText(draft, row!))).toEqual(["0105", "", ""]);
    expect([a, b, c].map((row) => rowPauseEditText(draft, row!))).toEqual(["0000", "0010", "0020"]);
    const repetitions = rows([numberTarget(12), failureTarget()], "REPETITIONS");
    expect(rowTargetEditText(repetitions, repetitions.rowIds[0]!)).toBe("12");
    expect(rowTargetEditText(draft, 999)).toBe("");
  });

  it("sortie de la Cible : secondes reportées, bornes, vidée → à renseigner ; valeur inchangée → Brouillon tel quel", () => {
    const draft = rows([numberTarget(65), numberTarget(45)]);
    const row = draft.rowIds[0]!;
    expect(applyRowTargetEdit(draft, row, "175").rows[0]!.target).toEqual(numberTarget(135));
    expect(applyRowTargetEdit(draft, row, "9999").rows[0]!.target).toEqual(numberTarget(3535));
    // PRE-9 (B.3, COMP §3) : 0 saisi est une Cible 0 (« 0 n'est pas permis » remplacé) ; vidée reste « — ».
    expect(applyRowTargetEdit(draft, row, "0").rows[0]!.target).toEqual(numberTarget(0));
    expect(applyRowTargetEdit(draft, row, "").rows[0]!.target).toEqual(unsetTarget());
    expect(applyRowTargetEdit(draft, row, "105")).toBe(draft);
    expect(applyRowTargetEdit(draft, 999, "30")).toBe(draft);
    const repetitions = rows([numberTarget(12), numberTarget(10)], "REPETITIONS");
    expect(applyRowTargetEdit(repetitions, repetitions.rowIds[0]!, "150").rows[0]!.target).toEqual(numberTarget(150));
    expect(applyRowTargetEdit(repetitions, repetitions.rowIds[0]!, "0").rows[0]!.target).toEqual(numberTarget(0));
    expect(applyRowTargetEdit(repetitions, repetitions.rowIds[0]!, "").rows[0]!.target).toEqual(unsetTarget());
    expect(applyRowTargetEdit(repetitions, repetitions.rowIds[0]!, "").rows[0]!.target).toEqual(unsetTarget());
  });

  it("sortie de la Pause : bornes 0..300, vidée → 0 s ; valeur inchangée → Brouillon tel quel", () => {
    const draft = rows([numberTarget(30), numberTarget(45)]);
    const row = draft.rowIds[1]!;
    // D-666 (4), Hermann, 07/12/2026 : pause entre les séries 0..5 400 s (90 min). [0..300 — remplacé.]
    expect(applyRowPauseEdit(draft, row, "9999").rows[1]!.pauseSeconds).toBe(5400);
    expect(applyRowPauseEdit(draft, row, "").rows[1]!.pauseSeconds).toBe(0);
    expect(applyRowPauseEdit(draft, row, "130").rows[1]!.pauseSeconds).toBe(90);
    expect(applyRowPauseEdit(draft, row, "10")).toBe(draft);
  });
});

describe("PRE5-2.2 — révélation de la ligne active au-dessus du clavier (FR-24, AC4)", () => {
  // Corps défilant à partir de y 100 ; haut du clavier (barre comprise) à y 500 ; marge 12.
  const BODY_TOP = 100;
  const KEYBOARD_TOP = 500;

  it("PRE5-2.2/AC4 — ligne sous « haut du clavier − 12 » : défilement de l'écart (bas de ligne − limite)", () => {
    expect(KEYBOARD_REVEAL_MARGIN).toBe(12);
    // Ligne de 36 de 470 à 506 : limite 488, écart 18.
    expect(revealDelta(470, 506, BODY_TOP, KEYBOARD_TOP)).toBe(18);
    // Ligne entièrement sous le clavier.
    expect(revealDelta(600, 636, BODY_TOP, KEYBOARD_TOP)).toBe(148);
  });

  it("PRE5-2.2/AC4 — ligne au-dessus du haut du corps : écart négatif (défilement vers le haut)", () => {
    expect(revealDelta(80, 116, BODY_TOP, KEYBOARD_TOP)).toBe(-20);
  });

  it("PRE5-2.2/AC4 — ligne entièrement visible (bas exactement à la limite compris) : aucun défilement", () => {
    expect(revealDelta(200, 236, BODY_TOP, KEYBOARD_TOP)).toBe(0);
    expect(revealDelta(452, 488, BODY_TOP, KEYBOARD_TOP)).toBe(0);
    expect(revealDelta(100, 136, BODY_TOP, KEYBOARD_TOP)).toBe(0);
  });
});

/**
 * PRE-5 story 2.8 (D-434, FR-6, AD-26) — champs clavier des phases : texte d'édition, sortie par
 * les transitions existantes (`setWorkPhaseLabel`, `setWorkPhaseDuration`) et ordre de
 * Précédent / Suivant (durées des phases seulement).
 */
describe("PRE5-2.8 — champs clavier des phases (D-434)", () => {
  const phased = () =>
    openSheetDraft(
      params({
        series: {
          kind: "UNIFORM",
          count: 3,
          target: numberTarget(74),
          pauseSeconds: 15,
          loadKg: 20,
          workPhases: [
            { id: 4, label: "Descente", durationSeconds: 65 },
            { id: 7, label: "Maintien", durationSeconds: 9 },
          ],
        },
      }),
    );

  it("ordre : une durée de phase active ne parcourt que les durées, dans l'ordre du tableau ; tableau replié : aucune ; sinon ordre inchangé", () => {
    const draft = phased();
    const active = { kind: "phaseDuration", phase: 7 } as const;
    expect(keyboardFieldOrder(draft, true, true, active)).toEqual([
      { kind: "phaseDuration", phase: 4 },
      { kind: "phaseDuration", phase: 7 },
    ]);
    expect(keyboardFieldOrder(draft, true, false, active)).toEqual([]);
    // Libellé actif ou aucun champ : ordre des champs de charge, inchangé.
    expect(keyboardFieldOrder(draft, true, true, { kind: "phaseLabel", phase: 4 })).toEqual([{ kind: "load", row: "uniform" }]);
    expect(keyboardFieldOrder(draft, true, true)).toEqual([{ kind: "load", row: "uniform" }]);
  });

  it("texte d'édition de la durée : « MMSS » ; vide si à renseigner ou si la phase n'existe plus", () => {
    const draft = phased();
    expect(phaseDurationEditText(draft, 4)).toBe("0105");
    expect(phaseDurationEditText(draft, 7)).toBe("0009");
    expect(phaseDurationEditText(applyPhaseDurationEdit(draft, 7, ""), 7)).toBe("");
    expect(phaseDurationEditText(draft, 99)).toBe("");
  });

  it("sortie de la durée : 1,7,5 → 135 s ; 9999 → 3535 s ; 0 → 0 s (D-448, point 6, remplace 0 → 1 s) ; vidée → à renseigner ; D inchangée (D-446) ; inchangée → Brouillon tel quel", () => {
    const draft = phased();
    const durationOf = (next: typeof draft, id: number) => next.workPhases.find((phase) => phase.id === id)!.durationSeconds;
    const edited = applyPhaseDurationEdit(draft, 4, "175");
    expect(durationOf(edited, 4)).toBe(135);
    // PRE-7 (D-446) : la durée de série n'est plus redérivée de la somme des phases.
    expect(edited.uniform.target).toEqual(numberTarget(74));
    expect(durationOf(applyPhaseDurationEdit(draft, 4, "9999"), 4)).toBe(3535);
    expect(durationOf(applyPhaseDurationEdit(draft, 4, "0"), 4)).toBe(0);
    expect(durationOf(applyPhaseDurationEdit(draft, 4, "0000"), 4)).toBe(0);
    const emptied = applyPhaseDurationEdit(draft, 4, "");
    expect(durationOf(emptied, 4)).toBeNull();
    // PRE-7 (D-446, remplace A2.1) : D inchangée quand une durée manque.
    expect(emptied.uniform.target).toEqual(numberTarget(74));
    expect(applyPhaseDurationEdit(draft, 4, "105")).toBe(draft);
    expect(applyPhaseDurationEdit(draft, 99, "30")).toBe(draft);
  });

  it("libellé : texte d'édition = libellé courant ; sortie par `setWorkPhaseLabel` ; inchangé, disparu ou > 20 points de code → Brouillon tel quel ; vide admis", () => {
    const draft = phased();
    expect(phaseLabelEditText(draft, 7)).toBe("Maintien");
    expect(phaseLabelEditText(draft, 99)).toBe("");
    expect(applyPhaseLabelEdit(draft, 7, "Tenue").workPhases[1]!.label).toBe("Tenue");
    expect(applyPhaseLabelEdit(draft, 7, "").workPhases[1]!.label).toBe("");
    expect(applyPhaseLabelEdit(draft, 7, "Maintien")).toBe(draft);
    expect(applyPhaseLabelEdit(draft, 99, "Tenue")).toBe(draft);
    expect(applyPhaseLabelEdit(draft, 7, "x".repeat(21))).toBe(draft);
  });
});

/**
 * Décision de Hermann du 06/11/2026 (constat c) — champ actif hors tableau (valeur `scalar` ou charge
 * commune) : Précédent / Suivant parcourent les champs hors tableau fournis par la Feuille ; le tableau
 * des séries garde son parcours propre (QD-434-2).
 */
describe("Décision du 06/11/2026 — ordre de navigation des champs hors tableau", () => {
  const outside = [
    { kind: "scalar", field: "count" },
    { kind: "scalar", field: "uniformTarget" },
    { kind: "load", row: "uniform" },
  ] as const;

  it("valeur hors tableau ou charge commune active : l'ordre de la Feuille", () => {
    const draft = openSheetDraft(params());
    expect(keyboardFieldOrder(draft, true, false, { kind: "scalar", field: "count" }, outside)).toBe(outside);
    expect(keyboardFieldOrder(draft, true, false, { kind: "load", row: "uniform" }, outside)).toBe(outside);
  });

  it("sans ordre fourni, la charge commune garde son ordre antérieur", () => {
    const draft = openSheetDraft(params());
    expect(keyboardFieldOrder(draft, true, false, { kind: "load", row: "uniform" })).toEqual([{ kind: "load", row: "uniform" }]);
  });

  it("cellule du tableau active : le parcours du tableau, sans les champs hors tableau", () => {
    const draft = openSheetDraft(variable([20, 30]));
    const order = keyboardFieldOrder(draft, true, false, { kind: "rowTarget", row: draft.rowIds[0]! }, outside);
    expect(order.every((field) => field.kind !== "scalar")).toBe(true);
  });
});
