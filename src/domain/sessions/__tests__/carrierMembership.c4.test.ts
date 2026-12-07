import { describe, expect, it } from "@jest/globals";

import { durationParameters, repetitionParameters, variableParameters } from "@/domain/activities/testing/executionParametersFixtures";
import { seriesCountOf, seriesRowsOf } from "@/domain/activities/ExecutionParameters";
// D-649 (07/12/2026) : `freeExerciseOf` et `withFreeValues` n'étaient lus que par les tests remplacés (conservés en commentaire).
import { enterCarrier, leaveFormat } from "@/domain/sessions/carrierMembership";
import type { ElementFormat } from "@/domain/sessions/formats";
import { duplicateLayoutExercise, moveLayoutItem } from "@/domain/sessions/layoutMoves";
import { applyLayoutNatureChange, setLayoutCircuitCount, setLayoutCircuitFormatSetting } from "@/domain/sessions/layoutOperations";
import { createEmptyDraft, type SessionDraft, type SessionDraftExercise } from "@/domain/sessions/SessionDraft";
import { structureCircuits, type StructureElement } from "@/domain/sessions/structure";

/**
 * PRE-9 C.4 (référence Formats du 02/11/2026 §6, §11, §13 ; CE-FMT-03) — entrée dans un Circuit porteur
 * (paramètres compatibles repris, le reste à compléter, aucune conversion ni confirmation), sortie
 * (Conserver le format / Adopter un format libre / Annuler), buy-in et buy-out, adaptation du For time à N.
 * [Remplacé le 02/12/2026 (D-622), Hermann : sortie sans choix ni confirmation — exercice libre avec tous ses paramètres ; Death by : incrément
 * jamais inventé.]
 */

const exercise = (id: string, parameters = repetitionParameters(12, 3, 30), format?: ElementFormat): SessionDraftExercise => ({
  id,
  type: "EXERCISE",
  structuralPosition: "BEFORE_TOUR",
  name: `Mouvement ${id}`,
  executionParameters: parameters,
  postActivityRecoverySeconds: 45,
  instruction: null,
  bodyZoneIds: [],
  sideMode: "UNILATERAL",
  sourceMovementId: `mv-${id}`,
  ...(format !== undefined ? { format } : {}),
});

const AMRAP_CIRCUIT = { nature: "TOURS" as const, repeatCount: 3, format: { key: "AMRAP" as const, settings: { blockSeconds: 600, restBetweenBlocksSeconds: 120 } } };
const FOR_TIME_CIRCUIT = { nature: "SERIES" as const, repeatCount: 3, format: { key: "FOR_TIME" as const, settings: { restBetweenRoundsSeconds: 0, timeCapSeconds: 900 } } };
const DEATH_BY_ALTERNATED = { nature: "SERIES" as const, repeatCount: 1, format: { key: "DEATH_BY" as const, settings: {} } };

describe("entrée dans un Circuit porteur (§6 point 1)", () => {
  // [Incrément 0 — remplacé le 26/11/2026, réponse de Hermann (D-607) : incrément jamais saisi absent, repris s'il a été saisi.]
  it("AMRAP : cible commune reprise par passage, séries retirées, incrément absent (jamais saisi) ou repris (saisi, 0 compris) ; Mode Durée conservé", () => {
    const entered = enterCarrier(exercise("a"), AMRAP_CIRCUIT);
    expect(entered.format).toEqual({ key: "AMRAP", settings: {} });
    expect(enterCarrier(exercise("z", repetitionParameters(12), { key: "AMRAP", settings: { durationSeconds: 600, incrementPerRound: 0 } }), AMRAP_CIRCUIT).format).toEqual({ key: "AMRAP", settings: { incrementPerRound: 0 } });
    expect(seriesCountOf(entered.executionParameters)).toBe(1);
    expect(seriesRowsOf(entered.executionParameters)[0]!.target).toEqual({ kind: "NUMBER", value: 12 });
    const timed = enterCarrier(exercise("d", durationParameters(30, 2)), AMRAP_CIRCUIT);
    expect(timed.executionParameters.mode).toBe("DURATION");
  });

  it("cibles différentes ou mélange chiffré/échec : à compléter — ni somme, ni moyenne, ni choix d'une série", () => {
    const mixed = enterCarrier(exercise("v", variableParameters({ mode: "REPETITIONS", rows: [[10, 0], [12, 0], [14, 0]] })), AMRAP_CIRCUIT);
    expect(seriesRowsOf(mixed.executionParameters)[0]!.target).toEqual({ kind: "UNSET" });
  });

  // [« Répétitions » imposé au membre For time — remplacé le 04/11/2026 (MAJ §6 bis 2) : Répétitions ou Durée, Mode conservé.]
  it("For time : une série par tour, récupération 0 s ; une Durée reste en Durée, jamais convertie en répétitions", () => {
    const entered = enterCarrier(exercise("a"), FOR_TIME_CIRCUIT);
    expect(seriesRowsOf(entered.executionParameters).map((row) => row.target)).toEqual(Array.from({ length: 3 }, () => ({ kind: "NUMBER", value: 12 })));
    expect(entered.postActivityRecoverySeconds).toBe(0);
    const timed = enterCarrier(exercise("d", durationParameters(30)), FOR_TIME_CIRCUIT);
    expect(timed.executionParameters.mode).toBe("DURATION");
    expect(seriesRowsOf(timed.executionParameters).every((row) => row.target.kind === "NUMBER" && row.target.value === 30)).toBe(true);
  });

  it("Death by alterné : départ repris, incrément ≥ 1, intervalle propre au membre (A2) ; un Format d'une autre clé est remplacé, jamais imbriqué", () => {
    const emom = exercise("e", repetitionParameters(10, 6), { key: "EMOM", settings: { intervalSeconds: 90 } });
    const entered = enterCarrier(emom, DEATH_BY_ALTERNATED);
    // L'Intervalle est le même champ en EMOM et en Death by (§14) : paramètre compatible, repris.
    // [Remplacé le 02/12/2026 (D-622), réponse de Hermann du 02/12/2026 (2) : incrément absent, à compléter — jamais 1 inventé. Ancienne attente :
    // `expect(entered.format).toEqual({ key: "DEATH_BY", settings: { incrementPerRound: 1, intervalSeconds: 90 } })`.]
    expect(entered.format).toEqual({ key: "DEATH_BY", settings: { intervalSeconds: 90 } });
    expect(seriesRowsOf(entered.executionParameters)).toHaveLength(1);
  });
});

describe("EMOM « dans chaque intervalle » — décisions de Hermann du 07/11/2026 (A2, D14, tableau B cas 4)", () => {
  const EMOM_CIRCUIT = { nature: "TOURS" as const, repeatCount: 4, format: { key: "EMOM" as const, settings: { windowSeconds: 60 } } };

  it("entrée : cible commune « à l'échec » → à renseigner (À l'objectif seul), séries = tours, récupération 0 s", () => {
    const entered = enterCarrier(exercise("f", repetitionParameters("FAILURE", 2)), EMOM_CIRCUIT);
    expect(seriesRowsOf(entered.executionParameters).map((row) => row.target)).toEqual(Array.from({ length: 4 }, () => ({ kind: "UNSET" })));
    expect(entered.postActivityRecoverySeconds).toBe(0);
  });

  it("entrée d'un EMOM simple : Intervalle propre retiré, séries = tours, récupération 0 s, cible commune chiffrée reprise", () => {
    const simple = exercise("e", repetitionParameters(10, 6, 0), { key: "EMOM", settings: { intervalSeconds: 90 } });
    const entered = enterCarrier(simple, EMOM_CIRCUIT);
    expect(entered.format).toEqual({ key: "EMOM", settings: {} });
    expect(seriesRowsOf(entered.executionParameters).map((row) => row.target)).toEqual(Array.from({ length: 4 }, () => ({ kind: "NUMBER", value: 10 })));
    expect(entered.postActivityRecoverySeconds).toBe(0);
  });

  it("nombre de tours du Circuit porteur : séries des membres redimensionnées (4 → 5 → 2)", () => {
    const member = exercise("a", variableParameters({ mode: "REPETITIONS", rows: [[8, 0], [9, 0], [10, 0], [11, 0]] }), { key: "EMOM", settings: {} });
    const draft = draftOf([{ kind: "CIRCUIT", circuit: { id: "m", nature: "TOURS", repeatCount: 4, format: EMOM_CIRCUIT.format, exercises: ["a"] } }], [member]);
    const rows = (d: SessionDraft) => seriesRowsOf(d.exercises.find((item) => item.id === "a")!.executionParameters).map((row) => row.target);
    const five = setLayoutCircuitCount(draft, "m", 5);
    expect(rows(five)).toEqual([...[8, 9, 10, 11].map((value) => ({ kind: "NUMBER", value })), { kind: "UNSET" }]);
    expect(rows(setLayoutCircuitCount(five, "m", 2))).toEqual([8, 9].map((value) => ({ kind: "NUMBER", value })));
  });
});

describe("EMOM — sorties et Circuits standards, décisions de Hermann du 07/11/2026 (points 15, 17, 18)", () => {
  const EMOM_CIRCUIT = { nature: "TOURS" as const, repeatCount: 3, format: { key: "EMOM" as const, settings: { windowSeconds: 75 } } };
  let next = 0;
  const newId = () => `e${++next}`;
  const emomSimple = (id: string, count: number, recovery: number): SessionDraftExercise => ({
    ...exercise(id, repetitionParameters(10, count, 0), { key: "EMOM", settings: { intervalSeconds: 60 } }),
    postActivityRecoverySeconds: recovery,
  });

  // [Remplacé le 02/12/2026 (D-622) : « Conserver le format » n'existe plus. Anciennes attentes (`exitCarrier(member, EMOM_CIRCUIT, "KEEP")`) : format
  // `{ key: "EMOM", settings: { intervalSeconds: 75 } }`, cibles [8, à renseigner, 12], Récupération 0 s.]
  it("D-622 — sortie d'un EMOM « dans chaque intervalle » : exercice libre, séries, cibles (« à l'échec » compris) et Récupération conservées", () => {
    const member = { ...exercise("m", variableParameters({ mode: "REPETITIONS", rows: [[8, 0], ["FAILURE", 0], [12, 0]] }), { key: "EMOM", settings: {} }), postActivityRecoverySeconds: 30 };
    const free = leaveFormat(member);
    expect(free).not.toHaveProperty("format");
    expect(seriesRowsOf(free.executionParameters).map((row) => row.target)).toEqual([{ kind: "NUMBER", value: 8 }, { kind: "FAILURE" }, { kind: "NUMBER", value: 12 }]);
    expect(free.postActivityRecoverySeconds).toBe(30);
  });

  // [Décisions du 07/11/2026, point 17 : « EMOM simple déposé dans un Circuit standard alterné : admis, séries = tours, Récupération
  // retirée » — remplacé le 04/12/2026 par D-631 (branche docs/planification-grille-creneaux) : « Circuit à séries alternées : exercice
  // libre uniquement, et uniquement des exercices libres ». Attendus d origine : APPLIED, 4 séries, Récupération 0 s.]
  it("D-631 — EMOM simple déposé dans un Circuit standard alterné : refusé, exercice inchangé", () => {
    const draft = draftOf(
      // Deux Circuits : structure riche (un Circuit seul se lit comme un ancien brouillon).
      [{ kind: "EXERCISE", exercise: "x" }, { kind: "CIRCUIT", circuit: { id: "s", nature: "SERIES", repeatCount: 4, exercises: ["y"] } }, { kind: "CIRCUIT", circuit: { id: "t", nature: "TOURS", repeatCount: 2, exercises: ["z"] } }],
      [emomSimple("x", 4, 45), emomSimple("y", 4, 0), exercise("z")],
    );
    const outcome = moveLayoutItem(draft, { kind: "EXERCISE", id: "x" }, { container: { kind: "CIRCUIT", id: "s" }, index: 1 }, newId);
    expect(outcome).toEqual({ status: "REFUSED", reason: "FORMAT_INCOMPATIBLE" });
  });

  // Réponses de Hermann du 07/11/2026 (points 1 et 3) : confirmation de perte seulement s'il y a plus de séries que de tours ; séries ajoutées à renseigner,
  // sans confirmation ni recopie ; Récupération à 0 s dans les données (entrée, changement de nature).
  const variableEmom = (id: string, targets: readonly number[], recovery: number): SessionDraftExercise => ({
    ...exercise(id, variableParameters({ rows: targets.map((target) => [target, 15, 20] as const) }), { key: "EMOM", settings: { intervalSeconds: 60 } }),
    postActivityRecoverySeconds: recovery,
  });
  const alternatedDraft = (incoming: SessionDraftExercise) =>
    draftOf(
      [{ kind: "EXERCISE", exercise: incoming.id }, { kind: "CIRCUIT", circuit: { id: "s", nature: "SERIES", repeatCount: 3, exercises: ["y"] } }, { kind: "CIRCUIT", circuit: { id: "t", nature: "TOURS", repeatCount: 2, exercises: ["z"] } }],
      [incoming, emomSimple("y", 3, 0), exercise("z")],
    );

  // [Point 17, « plus de séries que de tours » (confirmation de perte, séries = tours) et « moins de séries que de tours » (séries ajoutées
  // à renseigner) — remplacés le 04/12/2026 par D-631 : l EMOM n entre plus dans un Circuit alterné, quel que soit son nombre de séries.]
  it.each([[[10, 12, 14, 16, 18]], [[10]]])("D-631 — EMOM de séries %j déposé dans un Circuit alterné : refusé", (targets) => {
    const outcome = moveLayoutItem(alternatedDraft(variableEmom("x", targets, 45)), { kind: "EXERCISE", id: "x" }, { container: { kind: "CIRCUIT", id: "s" }, index: 1 }, newId);
    expect(outcome).toEqual({ status: "REFUSED", reason: "FORMAT_INCOMPATIBLE" });
  });

  // [Point 3, « Circuit standard groupé passé en alterné : Récupération des EMOM simples à 0 s, séries ajoutées à renseigner » — remplacé
  // le 04/12/2026 par D-631 : un Circuit qui contient un format ne passe pas en séries alternées (brouillon inchangé).]
  it("D-631 — Circuit standard groupé avec un EMOM simple : passage en alterné refusé, brouillon inchangé", () => {
    const draft = draftOf(
      [{ kind: "CIRCUIT", circuit: { id: "g", nature: "TOURS", repeatCount: 3, exercises: ["x", "w"] } }, { kind: "CIRCUIT", circuit: { id: "t", nature: "TOURS", repeatCount: 2, exercises: ["z"] } }],
      [variableEmom("x", [10, 12], 45), exercise("w"), exercise("z")],
    );
    expect(applyLayoutNatureChange(draft, "g", "SERIES")).toBe(draft);
  });

  it("3 — membre EMOM déjà au format du Circuit porteur, Récupération ancienne non nulle : ramenée à 0 s à l'entrée", () => {
    const member = { ...exercise("m", repetitionParameters(10, 3, 0), { key: "EMOM", settings: {} }), postActivityRecoverySeconds: 30 };
    const entered = enterCarrier(member, EMOM_CIRCUIT);
    expect(entered.postActivityRecoverySeconds).toBe(0);
    expect(entered.executionParameters).toBe(member.executionParameters);
  });

  it("20 — d'un Circuit porteur EMOM vers un autre Circuit porteur : seule la règle d'entrée du Circuit d'arrivée, sans étape intermédiaire", () => {
    const member = { ...exercise("m", repetitionParameters(10, 3, 0), { key: "EMOM", settings: {} }), postActivityRecoverySeconds: 0 };
    const draft = draftOf(
      [
        { kind: "CIRCUIT", circuit: { id: "e", nature: "TOURS", repeatCount: 3, format: EMOM_CIRCUIT.format, exercises: ["m", "k"] } },
        { kind: "CIRCUIT", circuit: { id: "c", nature: "TOURS", repeatCount: 2, format: AMRAP_CIRCUIT.format, exercises: ["a"] } },
      ],
      [member, { ...member, id: "k" }, exercise("a", repetitionParameters(12), { key: "AMRAP", settings: { incrementPerRound: 0 } })],
    );
    const outcome = moveLayoutItem(draft, { kind: "EXERCISE", id: "m" }, { container: { kind: "CIRCUIT", id: "c" }, index: 1 }, newId);
    expect(outcome.status).toBe("APPLIED");
    if (outcome.status !== "APPLIED") return;
    const moved = outcome.draft.exercises.find((item) => item.id === "m")!;
    // Recette du 26/11/2026 (D-607) : incrément jamais saisi, absent. [`{ incrementPerRound: 0 }` — remplacé.]
    expect(moved.format).toEqual({ key: "AMRAP", settings: {} });
    expect(seriesRowsOf(moved.executionParameters)).toHaveLength(1);
  });

  it("18 — sortie d'un Circuit standard « À la suite » : reste EMOM simple (Intervalle conservé), sans choix, Récupération 0 s", () => {
    const draft = draftOf(
      [{ kind: "CIRCUIT", circuit: { id: "g", nature: "TOURS", repeatCount: 1, exercises: ["a", "b"] } }, { kind: "CIRCUIT", circuit: { id: "h", nature: "TOURS", repeatCount: 2, exercises: ["z"] } }],
      [emomSimple("a", 6, 60), emomSimple("b", 6, 0), exercise("z")],
    );
    const outcome = moveLayoutItem(draft, { kind: "EXERCISE", id: "a" }, { container: { kind: "SESSION" }, index: 1 }, newId);
    expect(outcome.status).toBe("APPLIED");
    if (outcome.status !== "APPLIED") return;
    const out = outcome.draft.exercises.find((item) => item.id === "a")!;
    expect(out.format).toEqual({ key: "EMOM", settings: { intervalSeconds: 60 } });
    expect(seriesRowsOf(out.executionParameters)).toHaveLength(6);
    expect(out.postActivityRecoverySeconds).toBe(0);
  });
});

/*
 * [Remplacé le 02/12/2026 (D-622, Hermann, 01/12/2026 ; réponses du 02/12/2026, 3 et 4) : plus de choix « Conserver le format » /
 * « Adopter un format libre » ; l'exercice sorti devient libre avec tous ses paramètres (`leaveFormat`). Anciennes attentes conservées
 * ci-dessous, en commentaire :]
 */
// describe("sortie d'un Circuit porteur (§13)", () => {
//   const member = enterCarrier(exercise("a"), AMRAP_CIRCUIT);
// 
//   it("Conserver le format AMRAP : AMRAP simple, durée d'un bloc reprise, Répétitions ; Adopter un format libre : Exercice standard", () => {
//     // Recette du 26/11/2026 (D-607) : incrément jamais saisi, absent ; saisi, repris. [`incrementPerRound: 0` — remplacé.]
//     expect(exitCarrier(member, AMRAP_CIRCUIT, "KEEP").format).toEqual({ key: "AMRAP", settings: { durationSeconds: 600 } });
//     expect(exitCarrier({ ...member, format: { key: "AMRAP", settings: { incrementPerRound: 0 } } }, AMRAP_CIRCUIT, "KEEP").format).toEqual({ key: "AMRAP", settings: { durationSeconds: 600, incrementPerRound: 0 } });
//     const free = exitCarrier(member, AMRAP_CIRCUIT, "FREE");
//     expect(free).not.toHaveProperty("format");
//     // D-604 (25/11/2026) : rien n'est repris du bloc — valeurs par défaut d'un exercice libre. [Répétitions du bloc reprises — remplacé.]
//     expect(seriesRowsOf(free.executionParameters)[0]!.target).toEqual({ kind: "UNSET" });
//     expect(seriesCountOf(free.executionParameters)).toBe(1);
//     expect(free.profileDefaultsPending).toBe(true);
//   });
// 
//   it("D-604 : exercice libre entré dans le format — valeurs libres conservées, rendues à la sortie libre ; créé dans le format — valeurs par défaut", () => {
//     const own = { ...exercise("a", repetitionParameters(12, 3, 30)), postActivityRecoverySeconds: 45 };
//     const entered = enterCarrier(withFreeValues(own), FOR_TIME_CIRCUIT);
//     expect(entered.format?.key).toBe("FOR_TIME");
//     expect(entered.postActivityRecoverySeconds).toBe(0);
//     expect(entered.freeValues).toEqual({ executionParameters: own.executionParameters, postActivityRecoverySeconds: 45 });
//     const out = exitCarrier(entered, FOR_TIME_CIRCUIT, "FREE");
//     expect(out).not.toHaveProperty("format");
//     expect(out).not.toHaveProperty("freeValues");
//     expect(out.executionParameters).toEqual(own.executionParameters);
//     expect(out.postActivityRecoverySeconds).toBe(45);
//     // Conserver le format : il reste dans un format, ses valeurs libres restent masquées.
//     expect(exitCarrier(entered, FOR_TIME_CIRCUIT, "KEEP").freeValues).toEqual(entered.freeValues);
//     // Valeurs par défaut : Compte à rebours et Fin du Profil gardés, sans Récupération.
//     const created = { ...enterCarrier(exercise("b"), FOR_TIME_CIRCUIT), executionParameters: { ...repetitionParameters(5, 2, 0), countdownSeconds: 7, endSeconds: 4 } };
//     const freed = freeExerciseOf(created);
//     expect(freed.executionParameters).toMatchObject({ mode: "REPETITIONS" /* D-606 (25/11/2026) : Mode Répétitions par défaut d’un exercice libre [Durée — remplacé] */, countdownSeconds: 7, endSeconds: 4, series: { kind: "UNIFORM", count: 1, target: { kind: "UNSET" } } });
//     expect(freed.postActivityRecoverySeconds).toBeNull();
//     // Un exercice déjà formaté ne reçoit pas de valeurs libres.
//     expect(withFreeValues(created)).toBe(created);
//   });
// 
//   it("membre AMRAP en Durée : aucune durée convertie, objectif de répétitions à renseigner", () => {
//     const timed = enterCarrier(exercise("d", durationParameters(30)), AMRAP_CIRCUIT);
//     const kept = exitCarrier(timed, AMRAP_CIRCUIT, "KEEP");
//     expect(kept.executionParameters.mode).toBe("REPETITIONS");
//     expect(seriesRowsOf(kept.executionParameters)[0]!.target).toEqual({ kind: "UNSET" });
//   });
// 
//   it("For time : Séries = nombre de tours, mêmes volumes, temps limite repris ; buy-out libre d'office, sans choix", () => {
//     const forTime = enterCarrier(exercise("a"), FOR_TIME_CIRCUIT);
//     expect(exitCarrier(forTime, FOR_TIME_CIRCUIT, "KEEP").format).toEqual({ key: "FOR_TIME", settings: { timeCapSeconds: 900 } });
//     const buyOut = { ...forTime, format: { key: "FOR_TIME" as const, settings: { passageOnce: 1 } } };
//     expect(exitNeedsChoice(buyOut)).toBe(false);
//     expect(exitCarrier(buyOut, FOR_TIME_CIRCUIT, "KEEP")).not.toHaveProperty("format");
//   });
// });

describe("D-622 — sortie d'un Circuit porteur : exercice libre avec tous ses paramètres, sans choix", () => {
  it("AMRAP : format retiré, cible par passage, Mode et Récupération conservés ; aucune valeur par défaut d'exercice libre", () => {
    const member = enterCarrier(exercise("a"), AMRAP_CIRCUIT);
    const free = leaveFormat({ ...member, format: { key: "AMRAP", settings: { incrementPerRound: 2 } } });
    expect(free).not.toHaveProperty("format");
    expect(seriesCountOf(free.executionParameters)).toBe(1);
    expect(seriesRowsOf(free.executionParameters)[0]!.target).toEqual({ kind: "NUMBER", value: 12 });
    expect(free.postActivityRecoverySeconds).toBe(45);
    expect(free.profileDefaultsPending).toBeUndefined();
    // Membre en Durée : reste en Durée, rien n'est converti.
    const timed = leaveFormat(enterCarrier(exercise("d", durationParameters(30)), AMRAP_CIRCUIT));
    expect(timed.executionParameters.mode).toBe("DURATION");
    expect(seriesRowsOf(timed.executionParameters)[0]!.target).toEqual({ kind: "NUMBER", value: 30 });
  });

  it("For time : séries d'un tour à l'autre conservées ; buy-out libre, inchangé ; valeurs libres masquées abandonnées", () => {
    const forTime = enterCarrier(exercise("a"), FOR_TIME_CIRCUIT);
    const free = leaveFormat(forTime);
    expect(free).not.toHaveProperty("format");
    expect(free.executionParameters).toEqual(forTime.executionParameters);
    const buyOut = { ...forTime, format: { key: "FOR_TIME" as const, settings: { passageOnce: 1 } } };
    expect(leaveFormat(buyOut).executionParameters).toEqual(buyOut.executionParameters);
    expect(leaveFormat(buyOut)).not.toHaveProperty("format");
    const masked = { ...forTime, freeValues: { executionParameters: repetitionParameters(5), postActivityRecoverySeconds: 10 } };
    const out = leaveFormat(masked);
    expect(out).not.toHaveProperty("freeValues");
    expect(out.executionParameters).toEqual(forTime.executionParameters);
  });

  it("Death by : départ conservé comme cible, incrément et intervalle retirés ; un exercice libre est rendu tel quel", () => {
    const member = enterCarrier(exercise("a", repetitionParameters(5, 1)), DEATH_BY_ALTERNATED);
    const free = leaveFormat({ ...member, format: { key: "DEATH_BY", settings: { incrementPerRound: 2, intervalSeconds: 60 } } });
    expect(free).not.toHaveProperty("format");
    expect(seriesRowsOf(free.executionParameters).map((row) => row.target)).toEqual([{ kind: "NUMBER", value: 5 }]);
    const plain = exercise("p");
    expect(leaveFormat(plain)).toBe(plain);
  });

  it("entrée : rien n'est masqué ni marqué « à vérifier » ; Death by sans incrément propre → incrément absent (à compléter)", () => {
    const entered = enterCarrier(exercise("a", repetitionParameters(8, 3)), DEATH_BY_ALTERNATED);
    expect(entered.format?.settings).not.toHaveProperty("incrementPerRound");
    expect(entered).not.toHaveProperty("seriesToVerify");
    expect(entered).not.toHaveProperty("freeValues");
    // Départ : cible commune chiffrée propre reprise (§6 point 1, valeur compatible), sans conversion.
    expect(seriesRowsOf(entered.executionParameters).map((row) => row.target)).toEqual([{ kind: "NUMBER", value: 8 }]);
    // Incrément propre compatible (≥ 1, ici venant d'un AMRAP) : repris ; incompatible (0) : absent.
    const amrap = (increment: number) => exercise("b", repetitionParameters(8), { key: "AMRAP", settings: { incrementPerRound: increment } });
    expect(enterCarrier(amrap(2), DEATH_BY_ALTERNATED).format?.settings.incrementPerRound).toBe(2);
    expect(enterCarrier(amrap(0), DEATH_BY_ALTERNATED).format?.settings).not.toHaveProperty("incrementPerRound");
    // Death by « dans chaque intervalle » : même règle.
    const eachInterval = { nature: "TOURS" as const, repeatCount: 1, format: { key: "DEATH_BY" as const, settings: { windowSeconds: 60 } } };
    expect(enterCarrier(exercise("c"), eachInterval).format).toEqual({ key: "DEATH_BY", settings: {} });
  });
});

const draftOf = (elements: readonly StructureElement<string>[], exercises: readonly SessionDraftExercise[]): SessionDraft => ({
  ...createEmptyDraft(),
  exercises,
  structure: { elements, stopPoints: [] },
});

describe("Composition : déplacement, duplication, compte et nature", () => {
  const amrapMember = (id: string, settings: Record<string, number> = { incrementPerRound: 0 }) =>
    exercise(id, repetitionParameters(10), { key: "AMRAP", settings });
  const carrierDraft = () =>
    draftOf(
      [
        { kind: "EXERCISE", exercise: "x" },
        { kind: "CIRCUIT", circuit: { id: "c", nature: "TOURS", repeatCount: 2, format: AMRAP_CIRCUIT.format, exercises: ["in", "a", "b"] } },
      ],
      [exercise("x"), amrapMember("in", { incrementPerRound: 0, passageOnce: 1 }), amrapMember("a"), amrapMember("b")],
    );
  let next = 0;
  const newId = () => `n${++next}`;

  it("un Exercice libre déposé dans le Circuit porteur y entre selon ses règles, sans confirmation", () => {
    const outcome = moveLayoutItem(carrierDraft(), { kind: "EXERCISE", id: "x" }, { container: { kind: "CIRCUIT", id: "c" }, index: 3 }, newId);
    expect(outcome.status).toBe("APPLIED");
    if (outcome.status !== "APPLIED") return;
    // Recette du 26/11/2026 (D-607) : incrément jamais saisi, absent. [`{ incrementPerRound: 0 }` — remplacé.]
    expect(outcome.draft.exercises.find((item) => item.id === "x")!.format).toEqual({ key: "AMRAP", settings: {} });
  });

  // [Remplacé le 02/12/2026 (D-622, réponses de Hermann du 02/12/2026, 3 et 4) : « un membre qui sort demande le choix ; chaque
  // résolution est complète » — anciennes attentes : `outcome.status` « FORMAT_EXIT_CHOICE », `formatKey` « AMRAP », résolution KEEP au
  // format `{ key: "AMRAP", settings: { durationSeconds: 600, incrementPerRound: 0 } }`, résolution FREE sans format.]
  it("D-622 — un membre qui sort devient libre sans choix ni message, avec ses paramètres ; le buy-in de même", () => {
    const outcome = moveLayoutItem(carrierDraft(), { kind: "EXERCISE", id: "a" }, { container: { kind: "SESSION" }, index: 0 }, newId);
    expect(outcome.status).toBe("APPLIED");
    if (outcome.status !== "APPLIED") return;
    const out = outcome.draft.exercises.find((item) => item.id === "a")!;
    expect(out).not.toHaveProperty("format");
    expect(seriesRowsOf(out.executionParameters).map((row) => row.target)).toEqual([{ kind: "NUMBER", value: 10 }]);
    expect(out.postActivityRecoverySeconds).toBe(45);
    const buyIn = moveLayoutItem(carrierDraft(), { kind: "EXERCISE", id: "in" }, { container: { kind: "SESSION" }, index: 0 }, newId);
    expect(buyIn.status).toBe("APPLIED");
    expect(buyIn.status === "APPLIED" && buyIn.draft.exercises.find((item) => item.id === "in")).not.toHaveProperty("format");
  });

  // [« buy-in non duplicable (§6 point 4) » — remplacé le 04/11/2026 (MAJ §6 bis 2) : la copie d'un buy-in est un
  // second buy-in, juste après l'original dans sa zone.]
  it("D-622 (3) — le dernier exercice sorti supprime le format vide, comme un Circuit", () => {
    const single = draftOf(
      [
        { kind: "EXERCISE", exercise: "x" },
        { kind: "CIRCUIT", circuit: { id: "d", nature: "SERIES", repeatCount: 1, format: DEATH_BY_ALTERNATED.format, exercises: ["only"] } },
      ],
      [exercise("x"), exercise("only", repetitionParameters(3, 1), { key: "DEATH_BY", settings: { incrementPerRound: 1, intervalSeconds: 60 } })],
    );
    const outcome = moveLayoutItem(single, { kind: "EXERCISE", id: "only" }, { container: { kind: "SESSION" }, index: 0 }, newId);
    expect(outcome.status).toBe("APPLIED");
    if (outcome.status !== "APPLIED") return;
    expect(structureCircuits(outcome.draft.structure!)).toHaveLength(0);
    expect(outcome.removedContainers).toEqual([{ kind: "CIRCUIT", id: "d" }]);
    expect(outcome.draft.exercises.find((item) => item.id === "only")).not.toHaveProperty("format");
  });

  it("MAJ 04/11 §6 bis 2 : buy-in duplicable — second buy-in juste après l'original ; membre de boucle duplicable", () => {
    const outcome = duplicateLayoutExercise(carrierDraft(), "in", "copy", newId);
    expect(outcome.status).toBe("APPLIED");
    const circuit = outcome.status === "APPLIED" ? structureCircuits(outcome.draft.structure!)[0]! : null;
    expect(circuit!.exercises.slice(0, 2)).toEqual(["in", "copy"]);
    expect(duplicateLayoutExercise(carrierDraft(), "a", "copy2", newId).status).not.toBe("REFUSED");
  });

  it("nature fixée ; durée de chaque bloc modifiable sans retirer le Format ; compte de blocs modifiable", () => {
    const draft = carrierDraft();
    expect(applyLayoutNatureChange(draft, "c", "SERIES")).toBe(draft);
    const longer = setLayoutCircuitFormatSetting(draft, "c", "blockSeconds", 900);
    expect(structureCircuits(longer.structure!)[0]!.format).toEqual({ key: "AMRAP", settings: { blockSeconds: 900, restBetweenBlocksSeconds: 120 } });
    expect(structureCircuits(setLayoutCircuitCount(draft, "c", 3).structure!)[0]!.repeatCount).toBe(3);
  });

  // Règles de Hermann du 14/11/2026, FT-7 : ligne ajoutée = dernière valeur. [« ajoute une ligne à compléter » — remplacé.]
  it("For time porteur : N 3 → 4 complète avec la dernière valeur, 4 → 2 retire le surplus, sans confirmation ; buy-out inchangé (FT-7)", () => {
    const member = (id: string) => exercise(id, variableParameters({ mode: "REPETITIONS", rows: [[21, 0], [15, 0], [9, 0]] }), { key: "FOR_TIME", settings: {} });
    const out = exercise("out", repetitionParameters(50), { key: "FOR_TIME", settings: { passageOnce: 1 } });
    const draft = draftOf(
      [{ kind: "CIRCUIT", circuit: { id: "f", nature: "SERIES", repeatCount: 3, format: FOR_TIME_CIRCUIT.format, exercises: ["a", "out"] } }],
      [member("a"), out],
    );
    const four = setLayoutCircuitCount(draft, "f", 4);
    const rows = (d: SessionDraft, id: string) => seriesRowsOf(d.exercises.find((item) => item.id === id)!.executionParameters).map((row) => row.target);
    // Recette du 15/11/2026 (Hermann, ft-i6 : « La dernière valeur ne doit pas être reprise » ; h1 : « les valeurs des Nouvelles séries doivent être entrée manuellement ») : séries ajoutées à renseigner. [Dernière valeur reprise (FT-7, FT-10) — remplacé.]
    expect(rows(four, "a")).toEqual([...[21, 15, 9].map((value) => ({ kind: "NUMBER", value })), { kind: "UNSET" }]);
    expect(rows(four, "out")).toHaveLength(1);
    expect(rows(setLayoutCircuitCount(four, "f", 2), "a")).toEqual([21, 15].map((value) => ({ kind: "NUMBER", value })));
  });
});

/*
 * D-604 (Hermann, 25/11/2026 ; Formats § 9.7, « Sortie et entrée d'un format » ; D-569 sur la branche de documentation) : un exercice
 * déplacé hors du format prend les champs et les valeurs par défaut d'un exercice libre, sans rien reprendre du bloc d'origine ; un
 * exercice libre qui entre dans un format présente les champs du format, ses autres valeurs étant conservées, masquées et inactives —
 * elles réapparaissent à sa sortie. Déplacements réels (`moveLayoutItem`), départ rapide (Tabata) et format porteur (For time).
 */
describe("D-604 — sortie et entrée d'un format (déplacements)", () => {
  let next = 0;
  const newId = () => `d${++next}`;
  const at = (draft: SessionDraft, id: string) => draft.exercises.find((item) => item.id === id)!;
  const applied = (outcome: ReturnType<typeof moveLayoutItem>): SessionDraft => {
    if (outcome.status === "APPLIED" || outcome.status === "CONFIRMATION_REQUIRED") return outcome.draft;
    throw new Error(`issue inattendue : ${outcome.status}`);
  };
  const tabata = (ids: readonly string[]): StructureElement<string> => ({
    kind: "CIRCUIT",
    circuit: { id: "tab", nature: "SERIES", repeatCount: 8, originModel: "TABATA", exercises: [...ids] },
  });

  // D-649 (décision de Hermann du 07/12/2026 : « Ce déplacement ne marche pas bien : décision de ne plus autoriser de déplacement d'un exercice libre dans un format, et inversement, d'un format vers un exercice libre, ou d'un format vers un autre format. ») : un mouvement ne sort plus du Tabata. [Avant (test d'origine, remplacé le 07/12/2026) :
  // it("Tabata : exercice créé dans le format, déplacé hors du format — valeurs par défaut d'un exercice libre, rien du bloc", () => {
  //   const member = { ...exercise("t1", { ...durationParameters(20), countdownSeconds: 5, endSeconds: 3 }), postActivityRecoverySeconds: 0 };
  //   const draft = draftOf([tabata(["t1", "t2"])], [member, exercise("t2", durationParameters(20))]);
  //   const out = at(applied(moveLayoutItem(draft, { kind: "EXERCISE", id: "t1" }, { container: { kind: "SESSION" }, index: 1 }, newId)), "t1");
  //   expect(out).not.toHaveProperty("format");
  //   expect(out.executionParameters).toMatchObject({ mode: "REPETITIONS" /* D-606 (25/11/2026) [Durée — remplacé] */, countdownSeconds: 5, endSeconds: 3, series: { kind: "UNIFORM", count: 1, target: { kind: "UNSET" }, pauseSeconds: 0 } });
  //   expect(out.postActivityRecoverySeconds).toBeNull();
  //   expect(out.profileDefaultsPending).toBe(true);
  // });
  // ]
  it("D-649 — Tabata : mouvement déplacé hors du format — refusé, rien ne change", () => {
    const member = { ...exercise("t1", { ...durationParameters(20), countdownSeconds: 5, endSeconds: 3 }), postActivityRecoverySeconds: 0 };
    const draft = draftOf([tabata(["t1", "t2"])], [member, exercise("t2", durationParameters(20))]);
    expect(moveLayoutItem(draft, { kind: "EXERCISE", id: "t1" }, { container: { kind: "SESSION" }, index: 1 }, newId)).toEqual({ status: "REFUSED", reason: "FORMAT_CROSSING" });
  });

  // D-649 (décision de Hermann du 07/12/2026 : « Ce déplacement ne marche pas bien : décision de ne plus autoriser de déplacement d'un exercice libre dans un format, et inversement, d'un format vers un exercice libre, ou d'un format vers un autre format. ») : un exercice libre n'entre plus dans le Tabata. [Avant (test d'origine, remplacé le 07/12/2026) :
  // it("Tabata : exercice libre entré puis ressorti — ses valeurs libres, conservées et masquées dans le format, réapparaissent", () => {
  //   const free = { ...exercise("x", repetitionParameters(12, 3, 30)), postActivityRecoverySeconds: 45 };
  //   const draft = draftOf([{ kind: "EXERCISE", exercise: "x" }, tabata(["t1", "t2"])], [free, exercise("t1", durationParameters(20)), exercise("t2", durationParameters(20))]);
  //   const inside = applied(moveLayoutItem(draft, { kind: "EXERCISE", id: "x" }, { container: { kind: "CIRCUIT", id: "tab" }, index: 2 }, newId));
  //   expect(at(inside, "x").freeValues).toEqual({ executionParameters: free.executionParameters, postActivityRecoverySeconds: 45 });
  //   const back = at(applied(moveLayoutItem(inside, { kind: "EXERCISE", id: "x" }, { container: { kind: "SESSION" }, index: 0 }, newId)), "x");
  //   expect(back.executionParameters).toEqual(free.executionParameters);
  //   expect(back.postActivityRecoverySeconds).toBe(45);
  //   expect(back).not.toHaveProperty("freeValues");
  // });
  // ]
  it("D-649 — Tabata : exercice libre déposé dans le format — refusé, rien ne change", () => {
    const free = { ...exercise("x", repetitionParameters(12, 3, 30)), postActivityRecoverySeconds: 45 };
    const draft = draftOf([{ kind: "EXERCISE", exercise: "x" }, tabata(["t1", "t2"])], [free, exercise("t1", durationParameters(20)), exercise("t2", durationParameters(20))]);
    expect(moveLayoutItem(draft, { kind: "EXERCISE", id: "x" }, { container: { kind: "CIRCUIT", id: "tab" }, index: 2 }, newId)).toEqual({ status: "REFUSED", reason: "FORMAT_CROSSING" });
  });

  /*
   * [Remplacé le 02/12/2026 (D-622, Hermann) : plus de choix de sortie ; l'exercice sorti d'un Circuit porteur garde ses paramètres
   * actuels (les valeurs libres ne sont plus masquées à l'entrée d'un Circuit porteur). Ancien test, en commentaire :]
   */
  // it("For time : exercice libre entré (champs du format) puis « Adopter un format libre » — valeurs libres retrouvées ; « Conserver » les garde masquées", () => {
  //   const free = { ...exercise("x", repetitionParameters(12, 3, 30)), postActivityRecoverySeconds: 45 };
  //   const forTime: StructureElement<string> = { kind: "CIRCUIT", circuit: { id: "ft", nature: "SERIES", repeatCount: 3, format: FOR_TIME_CIRCUIT.format, exercises: ["f1"] } };
  //   const draft = draftOf([{ kind: "EXERCISE", exercise: "x" }, forTime], [free, enterCarrier(exercise("f1"), FOR_TIME_CIRCUIT)]);
  //   const inside = applied(moveLayoutItem(draft, { kind: "EXERCISE", id: "x" }, { container: { kind: "CIRCUIT", id: "ft" }, index: 1 }, newId));
  //   expect(at(inside, "x").format?.key).toBe("FOR_TIME");
  //   expect(at(inside, "x").postActivityRecoverySeconds).toBe(0);
  //   const exit = moveLayoutItem(inside, { kind: "EXERCISE", id: "x" }, { container: { kind: "SESSION" }, index: 0 }, newId);
  //   expect(exit.status).toBe("FORMAT_EXIT_CHOICE");
  //   if (exit.status !== "FORMAT_EXIT_CHOICE") return;
  //   const freed = at(applied(exit.resolutions.FREE), "x");
  //   expect(freed).not.toHaveProperty("format");
  //   expect(freed.executionParameters).toEqual(free.executionParameters);
  //   expect(freed.postActivityRecoverySeconds).toBe(45);
  //   expect(at(applied(exit.resolutions.KEEP), "x").freeValues).toEqual({ executionParameters: free.executionParameters, postActivityRecoverySeconds: 45 });
  //   // Exercice créé dans le format : « Adopter un format libre » — valeurs par défaut, rien du bloc.
  //   const created = moveLayoutItem(inside, { kind: "EXERCISE", id: "f1" }, { container: { kind: "SESSION" }, index: 0 }, newId);
  //   if (created.status !== "FORMAT_EXIT_CHOICE") throw new Error(created.status);
  //   const createdFree = at(applied(created.resolutions.FREE), "f1");
  //   expect(createdFree.executionParameters.series).toMatchObject({ kind: "UNIFORM", count: 1, target: { kind: "UNSET" } });
  //   expect(createdFree.postActivityRecoverySeconds).toBeNull();
  // });
  it("D-622 — For time : exercice libre entré (paramètres du format, compatibles repris) puis ressorti — libre avec ses paramètres du format, sans choix", () => {
    const free = { ...exercise("x", repetitionParameters(12, 3, 30)), postActivityRecoverySeconds: 45 };
    const forTime: StructureElement<string> = { kind: "CIRCUIT", circuit: { id: "ft", nature: "SERIES", repeatCount: 3, format: FOR_TIME_CIRCUIT.format, exercises: ["f1"] } };
    const draft = draftOf([{ kind: "EXERCISE", exercise: "x" }, forTime], [free, enterCarrier(exercise("f1"), FOR_TIME_CIRCUIT)]);
    const inside = applied(moveLayoutItem(draft, { kind: "EXERCISE", id: "x" }, { container: { kind: "CIRCUIT", id: "ft" }, index: 1 }, newId));
    expect(at(inside, "x").format?.key).toBe("FOR_TIME");
    expect(at(inside, "x").postActivityRecoverySeconds).toBe(0);
    expect(at(inside, "x")).not.toHaveProperty("freeValues");
    expect(at(inside, "x")).not.toHaveProperty("seriesToVerify");
    const insideParameters = at(inside, "x").executionParameters;
    const exit = moveLayoutItem(inside, { kind: "EXERCISE", id: "x" }, { container: { kind: "SESSION" }, index: 0 }, newId);
    expect(exit.status).toBe("APPLIED");
    const freed = at(applied(exit), "x");
    expect(freed).not.toHaveProperty("format");
    expect(freed.executionParameters).toEqual(insideParameters);
    expect(seriesRowsOf(freed.executionParameters).map((row) => row.target)).toEqual(Array.from({ length: 3 }, () => ({ kind: "NUMBER", value: 12 })));
    expect(freed.postActivityRecoverySeconds).toBe(0);
    // Exercice créé dans le format : libre avec ses paramètres (aucune valeur par défaut d'exercice libre).
    const created = at(applied(moveLayoutItem(inside, { kind: "EXERCISE", id: "f1" }, { container: { kind: "SESSION" }, index: 0 }, newId)), "f1");
    expect(created).not.toHaveProperty("format");
    expect(seriesRowsOf(created.executionParameters)).toHaveLength(3);
    expect(created.profileDefaultsPending).toBeUndefined();
  });
});
