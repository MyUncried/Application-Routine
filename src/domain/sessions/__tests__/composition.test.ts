import { describe, expect, it } from "@jest/globals";

import {
  activitiesInZone,
  appendActivityAfterLastDisplayed,
  duplicateActivity,
  duplicateOccurrence,
  duplicateOccurrenceOutcome,
  groupActivitiesByZone,
  moveActivity,
  moveOccurrence,
  moveOccurrenceInSequence,
  moveOccurrenceOutcome,
  moveStopPoint,
  nextCopyName,
  nextCopyNumber,
  occurrenceDisplayName,
  orderActivitiesByZone,
  removeActivity,
  removeOccurrence,
  removeOccurrenceOutcome,
  resolveTourBoundaryConflict,
  stepOccurrence,
  type CompositionState,
} from "@/domain/sessions/composition";
import {
  createEmptyDraft,
  createExerciseDraft,
  draftMovementOf,
  toCreateSessionInput,
  withDraftMovement,
  type SessionDraft,
  type SessionDraftExercise,
} from "@/domain/sessions/SessionDraft";
import type { StructuralPosition } from "@/domain/sessions/Session";
import { NAME_MAX_LENGTH } from "@/domain/sessions/validation";
import { durationParameters } from "@/domain/activities/testing/executionParametersFixtures";

/**
 * Opérations métier pures de réorganisation de la Composition (T02-S01,
 * CE-T02-01/CE-T02-02, D-124/D-127/D-129, AC-04/AC-06/AC-07).
 */
function anActivity(
  id: string,
  zone: StructuralPosition,
  overrides: Partial<SessionDraftExercise> = {},
): SessionDraftExercise {
  return {
    ...createExerciseDraft(id),
    name: id,
    structuralPosition: zone,
    ...overrides,
  };
}

function ids(activities: readonly SessionDraftExercise[]): string[] {
  return activities.map((activity) => activity.id);
}

describe("groupActivitiesByZone / activitiesInZone / orderActivitiesByZone", () => {
  const activities = [
    anActivity("in-1", "IN_TOUR"),
    anActivity("before-1", "BEFORE_TOUR"),
    anActivity("after-1", "AFTER_TOUR"),
    anActivity("in-2", "IN_TOUR"),
  ];

  it("groups by zone while keeping the relative order of each zone", () => {
    const zones = groupActivitiesByZone(activities);
    expect(ids(zones.beforeTour)).toEqual(["before-1"]);
    expect(ids(zones.inTour)).toEqual(["in-1", "in-2"]);
    expect(ids(zones.afterTour)).toEqual(["after-1"]);
  });

  it("returns empty zones rather than undefined ones", () => {
    const zones = groupActivitiesByZone([]);
    expect(zones).toEqual({ beforeTour: [], inTour: [], afterTour: [] });
  });

  it("exposes a single zone directly", () => {
    expect(ids(activitiesInZone(activities, "IN_TOUR"))).toEqual(["in-1", "in-2"]);
    expect(activitiesInZone(activities, "AFTER_TOUR")).toHaveLength(1);
  });

  it("flattens back in the canonical structural order (before → in → after)", () => {
    expect(ids(orderActivitiesByZone(activities))).toEqual([
      "before-1",
      "in-1",
      "in-2",
      "after-1",
    ]);
  });
});

describe("moveActivity (AC-04)", () => {
  const activities = [
    anActivity("before-1", "BEFORE_TOUR"),
    anActivity("before-2", "BEFORE_TOUR"),
    anActivity("in-1", "IN_TOUR"),
    anActivity("after-1", "AFTER_TOUR"),
  ];

  it("reorders inside a zone without touching the other zones", () => {
    const next = moveActivity(activities, "before-2", "BEFORE_TOUR", 0);
    expect(ids(next)).toEqual(["before-2", "before-1", "in-1", "after-1"]);
    expect(next.map((activity) => activity.structuralPosition)).toEqual([
      "BEFORE_TOUR",
      "BEFORE_TOUR",
      "IN_TOUR",
      "AFTER_TOUR",
    ]);
  });

  it("moves an Activity between the three zones, updating only its structural position", () => {
    const toTour = moveActivity(activities, "before-1", "IN_TOUR", 0);
    expect(ids(toTour)).toEqual(["before-2", "before-1", "in-1", "after-1"]);
    expect(toTour.find((activity) => activity.id === "before-1")?.structuralPosition).toBe(
      "IN_TOUR",
    );

    const toAfter = moveActivity(activities, "in-1", "AFTER_TOUR", 1);
    expect(ids(toAfter)).toEqual(["before-1", "before-2", "after-1", "in-1"]);
    expect(toAfter.find((activity) => activity.id === "in-1")?.structuralPosition).toBe(
      "AFTER_TOUR",
    );
  });

  it("accepts an empty destination zone", () => {
    const onlyBefore = [anActivity("before-1", "BEFORE_TOUR")];
    const next = moveActivity(onlyBefore, "before-1", "AFTER_TOUR", 0);
    expect(ids(next)).toEqual(["before-1"]);
    expect(next[0]?.structuralPosition).toBe("AFTER_TOUR");
  });

  it("keeps the identifier and every parameter of the moved Activity", () => {
    const source = anActivity("in-1", "IN_TOUR", {
      name: "Gainage",
      executionParameters: durationParameters(90, 3, 15),
      instruction: "Dos droit",
      bodyZoneIds: ["dos", "abdominaux"],
    });
    const next = moveActivity([source], "in-1", "BEFORE_TOUR", 0);
    expect(next[0]).toEqual({ ...source, structuralPosition: "BEFORE_TOUR" });
  });

  it("never creates, duplicates nor loses an Activity", () => {
    const next = moveActivity(activities, "after-1", "BEFORE_TOUR", 1);
    expect(next).toHaveLength(activities.length);
    expect(new Set(ids(next))).toEqual(new Set(ids(activities)));
  });

  it("clamps an out-of-range destination index to the end of the zone", () => {
    expect(ids(moveActivity(activities, "in-1", "BEFORE_TOUR", 99))).toEqual([
      "before-1",
      "before-2",
      "in-1",
      "after-1",
    ]);
    expect(ids(moveActivity(activities, "after-1", "BEFORE_TOUR", -5))).toEqual([
      "after-1",
      "before-1",
      "before-2",
      "in-1",
    ]);
  });

  it("returns the collection unchanged for an unknown identifier (a drop without a valid target)", () => {
    expect(moveActivity(activities, "unknown", "IN_TOUR", 0)).toBe(activities);
  });

  /** V2-PRE-1 (plan §3.3) : le Circuit (Tour) n'a plus d'influence fonctionnelle — une Activité déplacée conserve toujours sa direction propre. */
  it("keeps the Activity's own side mode on any displacement, into or out of IN_TOUR (V2-PRE-1)", () => {
    const source = anActivity("before-1", "BEFORE_TOUR", { sideMode: "RIGHT_LEFT" });
    const next = moveActivity([source], "before-1", "IN_TOUR", 0);
    expect(next[0]?.sideMode).toBe("RIGHT_LEFT");
    expect(next[0]?.structuralPosition).toBe("IN_TOUR");
  });

  /**
   * V2-PRE-2 (plan §6.1, UI-9194767E574D-A0D8A00099FB7 ; 04 L259, CE-T03-08
   * L884) : la Récupération après exercice appartient à l'occurrence — un
   * déplacement ne la relit jamais du Profil, même si celui-ci a changé
   * depuis la création de l'occurrence.
   */
  it("preserves the occurrence's own postActivityRecoverySeconds on any displacement, never re-reading the Profile (V2-PRE-2)", () => {
    const source = anActivity("before-1", "BEFORE_TOUR", { postActivityRecoverySeconds: 45 });
    const next = moveActivity([source], "before-1", "AFTER_TOUR", 0);
    expect(next[0]?.postActivityRecoverySeconds).toBe(45);
  });
});

describe("removeActivity (AC-07)", () => {
  const activities = [
    anActivity("before-1", "BEFORE_TOUR"),
    anActivity("in-1", "IN_TOUR"),
    anActivity("in-2", "IN_TOUR"),
  ];

  it("removes only the targeted Activity and keeps the others' order and identity", () => {
    const next = removeActivity(activities, "in-1");
    expect(ids(next)).toEqual(["before-1", "in-2"]);
    expect(next[1]).toBe(activities[2]);
  });

  it("returns the collection unchanged for an unknown identifier", () => {
    expect(removeActivity(activities, "unknown")).toBe(activities);
  });

  it("supports removing the very last Activity", () => {
    expect(removeActivity([activities[0]!], "before-1")).toEqual([]);
  });
});

/**
 * **T02-S02 (troisième recette visuelle, point 1)** — insertion DYNAMIQUE :
 * une nouvelle Activité se place immédiatement APRÈS la dernière carte
 * ACTUELLEMENT AFFICHÉE et en reprend la zone structurelle. Aucune position ni
 * zone mémorisée à l'ouverture de l'écran n'intervient : la fonction ne
 * consulte que la collection qu'on lui passe.
 */
describe("appendActivityAfterLastDisplayed", () => {
  const composed = [
    anActivity("before-1", "BEFORE_TOUR"),
    anActivity("in-1", "IN_TOUR"),
    anActivity("after-1", "AFTER_TOUR"),
  ];

  /** Zone effectivement attribuée à l'Activité ajoutée. */
  function zoneOfAdded(
    activities: readonly SessionDraftExercise[],
    id: string,
  ): StructuralPosition | undefined {
    return activities.find((activity) => activity.id === id)?.structuralPosition;
  }

  it("places the new Activity right after the last DISPLAYED card, taking that card's zone", () => {
    // Dernière carte affichée : `after-1` (`AFTER_TOUR`). La nouvelle la suit
    // et hérite de sa zone — elle se place donc avant `Fin de séance`, même
    // si elle est née `BEFORE_TOUR`.
    const next = appendActivityAfterLastDisplayed(
      composed,
      anActivity("new-1", "BEFORE_TOUR"),
    );

    expect(ids(next)).toEqual(["before-1", "in-1", "after-1", "new-1"]);
    expect(zoneOfAdded(next, "new-1")).toBe("AFTER_TOUR");
  });

  it("makes it the LAST of the Tour when the last displayed card is IN_TOUR", () => {
    const next = appendActivityAfterLastDisplayed(
      [anActivity("before-1", "BEFORE_TOUR"), anActivity("in-1", "IN_TOUR")],
      anActivity("new-1", "AFTER_TOUR"),
    );

    expect(ids(next)).toEqual(["before-1", "in-1", "new-1"]);
    expect(zoneOfAdded(next, "new-1")).toBe("IN_TOUR");
    // Dernière du Tour : aucune Activité `IN_TOUR` ne la suit.
    expect(ids(activitiesInZone(next, "IN_TOUR"))).toEqual(["in-1", "new-1"]);
  });

  it("places it just after the last BEFORE_TOUR card — therefore before the Tour", () => {
    const next = appendActivityAfterLastDisplayed(
      [anActivity("before-1", "BEFORE_TOUR")],
      anActivity("new-1", "IN_TOUR"),
    );

    expect(ids(next)).toEqual(["before-1", "new-1"]);
    expect(zoneOfAdded(next, "new-1")).toBe("BEFORE_TOUR");
  });

  /**
   * « Dernière carte affichée » est celle de l'ORDRE DE LECTURE, pas celle de
   * la fin du tableau : `moveActivity` peut rendre la collection NON contiguë
   * par zone, et `[after-1, in-1]` est une Composition parfaitement légitime
   * dont la dernière carte affichée reste `after-1`.
   */
  it("reads the CURRENT reading order, never the raw tail of the collection", () => {
    const reordered = [anActivity("after-1", "AFTER_TOUR"), anActivity("in-1", "IN_TOUR")];

    const next = appendActivityAfterLastDisplayed(reordered, anActivity("new-1", "BEFORE_TOUR"));

    expect(ids(next)).toEqual(["after-1", "new-1", "in-1"]);
    expect(zoneOfAdded(next, "new-1")).toBe("AFTER_TOUR");
    // Et elle est bien la dernière carte AFFICHÉE, malgré sa position dans le
    // tableau.
    expect(ids(orderActivitiesByZone(next)).at(-1)).toBe("new-1");
  });

  it("always makes the new Activity the LAST displayed card, whatever the collection", () => {
    const collections: readonly (readonly SessionDraftExercise[])[] = [
      composed,
      [anActivity("in-1", "IN_TOUR"), anActivity("before-1", "BEFORE_TOUR")],
      [anActivity("after-1", "AFTER_TOUR"), anActivity("in-1", "IN_TOUR")],
      [anActivity("before-1", "BEFORE_TOUR"), anActivity("before-2", "BEFORE_TOUR")],
    ];

    for (const collection of collections) {
      const next = appendActivityAfterLastDisplayed(collection, anActivity("new-1", "BEFORE_TOUR"));
      expect(ids(orderActivitiesByZone(next)).at(-1)).toBe("new-1");
    }
  });

  it("keeps the Activity's own zone on an empty composition", () => {
    const next = appendActivityAfterLastDisplayed([], anActivity("in-1", "IN_TOUR"));

    expect(ids(next)).toEqual(["in-1"]);
    expect(zoneOfAdded(next, "in-1")).toBe("IN_TOUR");
  });

  it("returns a NEW collection and never mutates the source", () => {
    const next = appendActivityAfterLastDisplayed(composed, anActivity("new-1", "BEFORE_TOUR"));

    expect(next).not.toBe(composed);
    expect(ids(composed)).toEqual(["before-1", "in-1", "after-1"]);
    // La source garde sa zone d'origine : seule la COPIE insérée est
    // rezonée.
    expect(composed[0]!.structuralPosition).toBe("BEFORE_TOUR");
  });

  it("copies every other parameter of the added Activity unchanged", () => {
    const added = anActivity("new-1", "BEFORE_TOUR", {
      name: "Squats",
      executionParameters: durationParameters(45, 3, 15),
    });

    const next = appendActivityAfterLastDisplayed(composed, added);

    expect(next.find((activity) => activity.id === "new-1")).toEqual({
      ...added,
      structuralPosition: "AFTER_TOUR",
    });
  });
});

describe("duplicateActivity (AC-06 ; T02-S02, D-138)", () => {
  // PRE-7 (R-3, C05) : chaque occurrence terminée référence son Mouvement (création locale :
  // Mouvement NEW à l'identifiant de l'occurrence).
  const activities = [
    anActivity("before-1", "BEFORE_TOUR", { name: "Échauffement", sourceMovementId: "before-1" }),
    anActivity("in-1", "IN_TOUR", {
      name: "Gainage",
      executionParameters: durationParameters(45, 3, 20),
      postActivityRecoverySeconds: 90,
      instruction: "Dos droit",
      bodyZoneIds: ["dos"],
      sourceMovementId: "in-1",
    }),
    anActivity("in-2", "IN_TOUR", { name: "Squats", sourceMovementId: "in-2" }),
  ];
  const displayed = (list: readonly SessionDraftExercise[]) =>
    list.map((activity) => occurrenceDisplayName(activity.name, activity.copyNumber));

  it("inserts the copy immediately after its source, in the same structural zone", () => {
    const next = duplicateActivity(activities, "in-1", "copy-1");
    expect(ids(next)).toEqual(["before-1", "in-1", "copy-1", "in-2"]);
    expect(next[2]?.structuralPosition).toBe("IN_TOUR");
  });

  /**
   * PRE-6 (story 2.3, D-124, RM-021, ch13) : la copie est affichée
   * `{nom} (copie)`, puis `{nom} (copie 2)`… sans collision (remplace
   * l'attente T02-S02 d'un titre identique). PRE-7 (R-3, Q3 de Hermann du
   * 26/10/2026) : le suffixe est le numéro de copie, attribut non éditable de
   * l'occurrence ; le nom reste celui du Mouvement, jamais renommé.
   */
  // [Copie numérotée « (copie) » — remplacé le 09/12/2026 : Recette iPhone du 09/12/2026 (Hermann) : la copie ne porte plus de numéro de copie, même titre que la source.]
  it("gives the copy a new identifier, the same Movement and name, without copy number (same title), leaving the source untouched", () => {
    const next = duplicateActivity(activities, "in-1", "copy-1");
    expect(next[2]?.id).toBe("copy-1");
    expect(next[2]?.name).toBe("Gainage");
    expect(next[2]?.sourceMovementId).toBe("in-1");
    expect(next[2]?.copyNumber).toBeUndefined();
    expect(displayed(next)[2]).toBe("Gainage");
    expect(next[1]).toBe(activities[1]);
  });

  it("copies every parameter and association of the source, Récupération attachée included", () => {
    const next = duplicateActivity(activities, "in-1", "copy-1");
    // PRE-7 (R-3, C05) : même Mouvement que la source ; aucune marque d'attente. [Numéro de copie propre — retiré le 09/12/2026.]
    expect(next[2]).toEqual({ ...activities[1], id: "copy-1" });
    expect(next[2]?.postActivityRecoverySeconds).toBe(90);
    expect(next[2]?.executionParameters).toEqual(durationParameters(45, 3, 20));
    // AD-9 : clonage profond — aucune référence partagée des paramètres.
    expect(next[2]?.executionParameters).not.toBe(activities[1]?.executionParameters);
  });

  it("makes the copy independent: its body zones never share the source's array", () => {
    const next = duplicateActivity(activities, "in-1", "copy-1");
    expect(next[2]?.bodyZoneIds).not.toBe(activities[1]?.bodyZoneIds);
    expect(next[2]?.bodyZoneIds).toEqual(activities[1]?.bodyZoneIds);
  });

  // [Remplacé le 09/12/2026 : Recette iPhone du 09/12/2026 (Hermann) : la copie ne porte plus de numéro de copie.]
  it.skip("[remplacé le 09/12/2026] numbers successive copies without collision: (copie), (copie 2), (copie 3)", () => {
    const once = duplicateActivity(activities, "in-1", "copy-1");
    const twice = duplicateActivity(once, "in-1", "copy-2");
    const thrice = duplicateActivity(twice, "in-1", "copy-3");
    expect(thrice.map((activity) => activity.copyNumber ?? null)).toEqual([null, null, 3, 2, 1, null]);
    expect(new Set(thrice.slice(1, 5).map((activity) => activity.sourceMovementId))).toEqual(new Set(["in-1"]));
    expect(displayed(thrice)).toEqual([
      "Échauffement",
      "Gainage",
      "Gainage (copie 3)",
      "Gainage (copie 2)",
      "Gainage (copie)",
      "Squats",
    ]);
    expect(ids(thrice)).toEqual(["before-1", "in-1", "copy-3", "copy-2", "copy-1", "in-2"]);
    expect(new Set(ids(thrice)).size).toBe(thrice.length);
  });

  // PRE-7 (R-3, Q3) : la copie d'une copie est une occurrence du même Mouvement — numéro suivant,
  // jamais un suffixe empilé (« (copie) (copie) »).
  // [Remplacé le 09/12/2026 : Recette iPhone du 09/12/2026 (Hermann) : la copie ne porte plus de numéro de copie.]
  it.skip("[remplacé le 09/12/2026] numbers a copy of a copy within the same Movement (« (copie 2) »)", () => {
    const once = duplicateActivity(activities, "in-1", "copy-1");
    const ofCopy = duplicateActivity(once, "copy-1", "copy-2");
    const copy = ofCopy.find((activity) => activity.id === "copy-2");
    expect([copy?.name, copy?.sourceMovementId, copy?.copyNumber]).toEqual(["Gainage", "in-1", 2]);
    expect(occurrenceDisplayName(copy!.name, copy!.copyNumber)).toBe("Gainage (copie 2)");
  });

  // [Remplacé le 09/12/2026 : Recette iPhone du 09/12/2026 (Hermann) : la copie ne porte plus de numéro de copie.]
  it.skip("[remplacé le 09/12/2026] R-3 : deux copies → 1 puis 2, même Mouvement et même nom ; copie 1 supprimée puis nouvelle copie → 1 réattribué", () => {
    const twice = duplicateActivity(duplicateActivity(activities, "in-1", "copy-1"), "in-1", "copy-2");
    const copies = twice.filter((activity) => activity.id.startsWith("copy-"));
    expect(copies.map((activity) => [activity.id, activity.copyNumber, activity.sourceMovementId, activity.name])).toEqual([
      ["copy-2", 2, "in-1", "Gainage"],
      ["copy-1", 1, "in-1", "Gainage"],
    ]);
    const withoutFirst = removeActivity(twice, "copy-1");
    expect(nextCopyNumber(withoutFirst, "in-1")).toBe(1);
    const again = duplicateActivity(withoutFirst, "in-1", "copy-3");
    expect(again.find((activity) => activity.id === "copy-3")?.copyNumber).toBe(1);
    // Numérotation propre à chaque Mouvement : « Squats » a sa propre suite.
    expect(duplicateActivity(again, "in-2", "copy-4").find((activity) => activity.id === "copy-4")?.copyNumber).toBe(1);
  });

  it("occurrenceDisplayName (R-3, Q3) : nom seul pour l'original, « (copie) » pour 1, « (copie n) » au-delà", () => {
    expect(occurrenceDisplayName("Squat", null)).toBe("Squat");
    expect(occurrenceDisplayName("Squat", undefined)).toBe("Squat");
    expect(occurrenceDisplayName("Squat", 1)).toBe("Squat (copie)");
    expect(occurrenceDisplayName("Squat", 2)).toBe("Squat (copie 2)");
    expect(occurrenceDisplayName("Squat", 12)).toBe("Squat (copie 12)");
  });

  it("nextCopyName takes the first free suffix, filling a gap", () => {
    expect(nextCopyName("Squat", [])).toBe("Squat (copie)");
    expect(nextCopyName("Squat", ["Squat", "Squat (copie)"])).toBe("Squat (copie 2)");
    expect(nextCopyName("Squat", ["Squat (copie)", "Squat (copie 3)"])).toBe("Squat (copie 2)");
    expect(nextCopyName("Squat", ["Squat (copie)", "Squat (copie 2)"])).toBe("Squat (copie 3)");
  });

  it("nextCopyName compare les noms normalisés (espaces), comme l'enregistrement", () => {
    expect(nextCopyName("Squat", ["  Squat   (copie) "])).toBe("Squat (copie 2)");
    expect(nextCopyName("  Squat  ", [])).toBe("Squat (copie)");
  });

  it("nextCopyName tronque la base (points de code) pour tenir dans NAME_MAX_LENGTH", () => {
    const long = "é".repeat(NAME_MAX_LENGTH);
    const first = nextCopyName(long, []);
    expect(Array.from(first)).toHaveLength(NAME_MAX_LENGTH);
    expect(first.endsWith(" (copie)")).toBe(true);
    const second = nextCopyName(long, [first]);
    expect(Array.from(second)).toHaveLength(NAME_MAX_LENGTH);
    expect(second.endsWith(" (copie 2)")).toBe(true);
    // Emoji (deux unités UTF-16) : jamais coupé en deux.
    const emoji = nextCopyName("💪".repeat(NAME_MAX_LENGTH), []);
    expect(Array.from(emoji)).toHaveLength(NAME_MAX_LENGTH);
  });

  it("returns the collection unchanged for an unknown identifier", () => {
    expect(duplicateActivity(activities, "unknown", "copy-1")).toBe(activities);
  });

  /** V2-BILAT-01 : la direction propre (`sideMode`) fait partie des paramètres reproduits à l'identique. */
  it("conserves the source's own side mode on the copy", () => {
    const bilateral = anActivity("in-3", "IN_TOUR", { sideMode: "RIGHT_LEFT" });
    const next = duplicateActivity([...activities, bilateral], "in-3", "copy-1");
    expect(next.find((activity) => activity.id === "copy-1")?.sideMode).toBe("RIGHT_LEFT");
  });

  /**
   * V2-PRE-2 (plan §6.1, UI-9194767E574D-A0D8A00099FB7 ; 04 L259, CE-T03-08
   * L884) : la duplication reproduit la Récupération après exercice
   * attachée EXACTEMENT, sans jamais la relire du Profil.
   */
  it("conserves the source's own postActivityRecoverySeconds on the copy, never re-reading the Profile (V2-PRE-2)", () => {
    const withRecovery = anActivity("in-3", "IN_TOUR", { postActivityRecoverySeconds: 45 });
    const next = duplicateActivity([...activities, withRecovery], "in-3", "copy-1");
    expect(next.find((activity) => activity.id === "copy-1")?.postActivityRecoverySeconds).toBe(45);
  });
});

describe("appendActivityAfterLastDisplayed — side mode (V2-PRE-1)", () => {
  it("keeps the appended Activity's own side mode regardless of destination zone or composition state", () => {
    const next = appendActivityAfterLastDisplayed(
      [anActivity("in-1", "IN_TOUR")],
      anActivity("new-1", "IN_TOUR", { sideMode: "RIGHT_LEFT" }),
    );
    expect(next.find((activity) => activity.id === "new-1")?.sideMode).toBe("RIGHT_LEFT");
  });
});

/**
 * PRE-6 story 6.1 (D-441, RM-251 ; remplace ARB-3 de la story 1.2) :
 * opérations de Composition sur la séquence mêlée — les points gardent leur
 * place, toute opération invalide est refusée sans mutation. Matrice I/O de
 * la spec 6.1 et corrections de revue (tête de Circuit, Circuit vidé,
 * unicité, paires héritées, non-déplacement, « Monter » / « Descendre »).
 */
describe("opérations de Composition et Points d'arrêt indépendants (D-441, RM-251)", () => {
  function stateOf(
    activities: readonly SessionDraftExercise[],
    stopPoints: CompositionState["stopPoints"],
  ): CompositionState {
    return { exercises: activities, stopPoints };
  }
  const inTour = (...names: string[]) => names.map((name) => anActivity(name, "IN_TOUR"));
  const legacyRecovery = (name: string): SessionDraftExercise => ({ ...anActivity(name, "IN_TOUR"), type: "RECOVERY" });
  const point = (id: string, scope: StructuralPosition, position: number) => ({ id, scope, position });
  /** [W | A, P, B | Z] : P après A dans le Circuit. */
  const withCircuitPoint = () =>
    stateOf(
      [anActivity("W", "BEFORE_TOUR"), ...inTour("A", "B"), anActivity("Z", "AFTER_TOUR")],
      [point("P", "IN_TOUR", 1)],
    );

  describe("déplacer une occurrence (R1)", () => {
    it("[W, A, P, B] → A après B : [W, P, B, A], P reste à sa place", () => {
      const state = stateOf(inTour("W", "A", "B"), [point("P", "IN_TOUR", 2)]);
      const next = moveOccurrence(state, "A", "IN_TOUR", 2);
      expect(ids(next.exercises)).toEqual(["W", "B", "A"]);
      expect(next.stopPoints).toEqual([point("P", "IN_TOUR", 1)]);
    });

    it("D-442 — [A, P, B, C] → A après B : P deviendrait premier (après le Compte à rebours) → appliqué, P retiré", () => {
      const state = stateOf(inTour("A", "B", "C"), [point("P", "IN_TOUR", 1)]);
      const outcome = moveOccurrenceOutcome(state, "A", "IN_TOUR", 1);
      expect(outcome).toMatchObject({ status: "APPLIED", removedStopPointIds: ["P"] });
      expect(outcome.status === "APPLIED" && ids(outcome.state.exercises)).toEqual(["B", "A", "C"]);
      expect(outcome.status === "APPLIED" && outcome.state.stopPoints).toEqual([]);
      expect(moveOccurrence(state, "A", "IN_TOUR", 1).stopPoints).toEqual([]);
    });

    it("D-442 — [A, P, B] → B en tête : P deviendrait le dernier (juste avant la Fin) → appliqué, P retiré", () => {
      const state = stateOf(inTour("A", "B"), [point("P", "IN_TOUR", 1)]);
      const outcome = moveOccurrenceOutcome(state, "B", "IN_TOUR", 0);
      expect(outcome).toMatchObject({ status: "APPLIED", removedStopPointIds: ["P"] });
      expect(outcome.status === "APPLIED" && ids(outcome.state.exercises)).toEqual(["B", "A"]);
    });

    it("D-442 — [A, P, B, Q, C] → B après C : P et Q consécutifs → appliqué, Q retiré (le premier est conservé)", () => {
      const state = stateOf(inTour("A", "B", "C"), [point("P", "IN_TOUR", 1), point("Q", "IN_TOUR", 2)]);
      const outcome = moveOccurrenceOutcome(state, "B", "IN_TOUR", 2);
      expect(outcome).toEqual({
        status: "APPLIED",
        state: { exercises: moveActivity(state.exercises, "B", "IN_TOUR", 2), stopPoints: [point("P", "IN_TOUR", 1)] },
        removedStopPointIds: ["Q"],
      });
    });

    it("D-442 — trois points devenus consécutifs : retrait itératif du second, seul le premier reste", () => {
      // [A, P, B, Q, C, R, D] : B et C sortent après D → [A, P, Q, R, D, B, C].
      const state = stateOf(inTour("A", "B", "C", "D"), [
        point("P", "IN_TOUR", 1),
        point("Q", "IN_TOUR", 2),
        point("R", "IN_TOUR", 3),
      ]);
      const first = moveOccurrenceOutcome(state, "B", "IN_TOUR", 3);
      expect(first).toMatchObject({ status: "APPLIED", removedStopPointIds: ["Q"] });
      if (first.status !== "APPLIED") return;
      // [A, P, C, R, D, B] → C après B : [A, P, R, D, B, C] : R suit P → R retiré.
      const second = moveOccurrenceOutcome(first.state, "C", "IN_TOUR", 3);
      expect(second).toMatchObject({ status: "APPLIED", removedStopPointIds: ["R"] });
      expect(second.status === "APPLIED" && second.state.stopPoints).toEqual([point("P", "IN_TOUR", 1)]);
    });

    it("D-442 — interdit puis consécutif : les interdits d'abord, puis le second de la paire", () => {
      // [A, P, B, Q, C] : A part en fin → [P, B, Q, C, A] : P interdit (après le compte à rebours), retiré ;
      // Q reste (aucune paire).
      const state = stateOf(inTour("A", "B", "C"), [point("P", "IN_TOUR", 1), point("Q", "IN_TOUR", 2)]);
      const outcome = moveOccurrenceOutcome(state, "A", "IN_TOUR", 2);
      expect(outcome).toMatchObject({ status: "APPLIED", removedStopPointIds: ["P"] });
      expect(outcome.status === "APPLIED" && outcome.state.stopPoints).toEqual([point("Q", "IN_TOUR", 1)]);
    });

    it("D-442 — tête de Circuit autorisée : [W | A, P, B | Z], A descend → P en (IN, 0), conservé", () => {
      const state = withCircuitPoint();
      const outcome = moveOccurrenceOutcome(state, "A", "IN_TOUR", 1);
      expect(outcome).toMatchObject({ status: "APPLIED", removedStopPointIds: [] });
      expect(outcome.status === "APPLIED" && outcome.state.stopPoints).toEqual([point("P", "IN_TOUR", 0)]);
      expect(stepOccurrence(state, "A", "DOWN")).toMatchObject({ status: "APPLIED", removedStopPointIds: [] });
    });

    it("D-442 — tête de Circuit : A sortie vers AFTER_TOUR → appliqué, P en tête", () => {
      const outcome = moveOccurrenceOutcome(withCircuitPoint(), "A", "AFTER_TOUR", 0);
      expect(outcome).toMatchObject({ status: "APPLIED", removedStopPointIds: [] });
      expect(outcome.status === "APPLIED" && outcome.state.stopPoints).toEqual([point("P", "IN_TOUR", 0)]);
    });

    it("D-442 — tête de Circuit sans rien avant (N = 1) : interdite (après le Compte à rebours) → retirée", () => {
      const state = stateOf([...inTour("A", "B"), anActivity("Z", "AFTER_TOUR")], [point("P", "IN_TOUR", 1)]);
      expect(moveOccurrenceOutcome(state, "A", "AFTER_TOUR", 1)).toMatchObject({
        status: "APPLIED",
        removedStopPointIds: ["P"],
      });
    });

    it("D-442 — N ≥ 2 : la même tête de Circuit, en ouverture de Séance, est conservée (début de Tour)", () => {
      const state = { ...stateOf([...inTour("A", "B"), anActivity("Z", "AFTER_TOUR")], [point("P", "IN_TOUR", 1)]), tourRepeatCount: 3 };
      const outcome = moveOccurrenceOutcome(state, "A", "AFTER_TOUR", 1);
      expect(outcome).toMatchObject({ status: "APPLIED", removedStopPointIds: [] });
      expect(outcome.status === "APPLIED" && outcome.state.stopPoints).toEqual([point("P", "IN_TOUR", 0)]);
      expect(outcome.status === "APPLIED" && outcome.state.tourRepeatCount).toBe(3);
    });

    it("D-442 — N ≥ 2 : un déplacement qui ferait coexister début et fin de Tour → choix requis, sans mutation", () => {
      // [W | A, P, B, Q | Z], N = 2 : A sort en tête d'AFTER_TOUR → P en début de Tour, Q en fin.
      const state = {
        ...stateOf(
          [anActivity("W", "BEFORE_TOUR"), ...inTour("A", "B"), anActivity("Z", "AFTER_TOUR")],
          [point("P", "IN_TOUR", 1), point("Q", "IN_TOUR", 2)],
        ),
        tourRepeatCount: 2,
      };
      const outcome = moveOccurrenceOutcome(state, "A", "AFTER_TOUR", 0);
      expect(outcome.status).toBe("CHOICE_REQUIRED");
      if (outcome.status !== "CHOICE_REQUIRED") return;
      expect(outcome.conflict).toEqual({ headStopPointId: "P", tailStopPointId: "Q" });
      expect(outcome.resolutions.HEAD.removedStopPointIds).toEqual(["Q"]);
      expect(outcome.resolutions.HEAD.state.stopPoints).toEqual([point("P", "IN_TOUR", 0)]);
      expect(ids(outcome.resolutions.HEAD.state.exercises)).toEqual(["W", "B", "A", "Z"]);
      expect(outcome.resolutions.TAIL.removedStopPointIds).toEqual(["P"]);
      expect(outcome.resolutions.TAIL.state.stopPoints).toEqual([point("Q", "IN_TOUR", 1)]);
      // Forme historique : rien n'est appliqué sans le choix.
      expect(moveOccurrence(state, "A", "AFTER_TOUR", 0)).toBe(state);
      // À N = 1, pas de conflit : appliqué, les deux points restent.
      expect(moveOccurrenceOutcome({ ...state, tourRepeatCount: 1 }, "A", "AFTER_TOUR", 0)).toMatchObject({
        status: "APPLIED",
        removedStopPointIds: [],
      });
    });

    it("D-442 — choix requis : les points déjà retirés par la tolérance figurent dans chaque résolution", () => {
      // [W | H, A, B, P, C | Y, Z], N = 2 : C part en fin de Séance → [W | H, A, B, P | Y, Z, C] :
      // Y suit P (retiré, le second) ; P devient fin de Tour, H est début de Tour → conflit.
      const state = {
        ...stateOf(
          [anActivity("W", "BEFORE_TOUR"), ...inTour("A", "B", "C"), anActivity("Z", "AFTER_TOUR")],
          [point("H", "IN_TOUR", 0), point("P", "IN_TOUR", 2), point("Y", "AFTER_TOUR", 0)],
        ),
        tourRepeatCount: 2,
      };
      const outcome = moveOccurrenceOutcome(state, "C", "AFTER_TOUR", 1);
      expect(outcome.status).toBe("CHOICE_REQUIRED");
      if (outcome.status !== "CHOICE_REQUIRED") return;
      expect(outcome.conflict).toEqual({ headStopPointId: "H", tailStopPointId: "P" });
      expect(outcome.resolutions.HEAD.removedStopPointIds).toEqual(["Y", "P"]);
      expect(outcome.resolutions.HEAD.state.stopPoints).toEqual([point("H", "IN_TOUR", 0)]);
      expect(outcome.resolutions.TAIL.removedStopPointIds).toEqual(["Y", "H"]);
      expect(outcome.resolutions.TAIL.state.stopPoints).toEqual([point("P", "IN_TOUR", 2)]);
    });

    it("D-442 — un conflit de Tour hérité n'est pas redemandé", () => {
      const state = {
        ...stateOf(
          [anActivity("W", "BEFORE_TOUR"), ...inTour("A", "B", "C"), anActivity("Z", "AFTER_TOUR")],
          [point("H", "IN_TOUR", 0), point("T", "IN_TOUR", 3)],
        ),
        tourRepeatCount: 2,
      };
      expect(moveOccurrenceOutcome(state, "B", "IN_TOUR", 0)).toMatchObject({ status: "APPLIED", removedStopPointIds: [] });
    });

    it("inter-portées : un point hérité déjà en tête de Circuit y reste ; l'opération n'est pas refusée pour lui", () => {
      const state = stateOf(
        [anActivity("W", "BEFORE_TOUR"), ...inTour("A", "B"), anActivity("Z", "AFTER_TOUR")],
        [point("H", "IN_TOUR", 0)],
      );
      const outcome = moveOccurrenceOutcome(state, "A", "AFTER_TOUR", 0);
      expect(outcome.status).toBe("APPLIED");
      if (outcome.status === "APPLIED") {
        expect(ids(outcome.state.exercises)).toEqual(["W", "B", "A", "Z"]);
        expect(outcome.state.stopPoints).toBe(state.stopPoints);
      }
    });

    it("D-442 — Circuit vidé alors qu'il porte un point : déplacement appliqué, le point du Circuit retiré", () => {
      const state = stateOf(
        [anActivity("W", "BEFORE_TOUR"), anActivity("A", "IN_TOUR"), anActivity("Z", "AFTER_TOUR")],
        [point("P", "IN_TOUR", 1)],
      );
      const outcome = moveOccurrenceOutcome(state, "A", "AFTER_TOUR", 1);
      expect(outcome).toMatchObject({ status: "APPLIED", removedStopPointIds: ["P"] });
      expect(outcome.status === "APPLIED" && outcome.state.stopPoints).toEqual([]);
    });

    it("D-442 — Circuit vidé, « avant » + « après » le Circuit consécutifs → appliqué, le second (« après ») retiré", () => {
      const state = stateOf(
        [anActivity("W", "BEFORE_TOUR"), anActivity("A", "IN_TOUR"), anActivity("Z", "AFTER_TOUR")],
        [point("B", "BEFORE_TOUR", 1), point("C", "AFTER_TOUR", 0)],
      );
      const outcome = moveOccurrenceOutcome(state, "A", "AFTER_TOUR", 2);
      expect(outcome).toMatchObject({ status: "APPLIED", removedStopPointIds: ["C"] });
      expect(outcome.status === "APPLIED" && outcome.state.stopPoints).toEqual([point("B", "BEFORE_TOUR", 1)]);
    });

    it("convention de l'indice en occurrences : insérée AVANT le point qui occupe l'emplacement visé", () => {
      const state = stateOf(inTour("A", "B", "C"), [point("P", "IN_TOUR", 2)]);
      // Restent [B, P, C] : indice 1 = après B, donc avant P.
      const beforePoint = moveOccurrence(state, "A", "IN_TOUR", 1);
      expect(ids(beforePoint.exercises)).toEqual(["B", "A", "C"]);
      expect(beforePoint.stopPoints).toEqual([point("P", "IN_TOUR", 2)]);
      // Indice 2 = après C.
      const atEnd = moveOccurrence(state, "A", "IN_TOUR", 2);
      expect(ids(atEnd.exercises)).toEqual(["B", "C", "A"]);
      expect(atEnd.stopPoints).toEqual([point("P", "IN_TOUR", 1)]);
    });

    it("convention : en tête d'AFTER_TOUR, l'occurrence passe avant le point « après le Circuit »", () => {
      const state = stateOf(
        [anActivity("W", "BEFORE_TOUR"), ...inTour("A"), anActivity("Z", "AFTER_TOUR"), anActivity("Y", "AFTER_TOUR")],
        [point("C", "AFTER_TOUR", 0)],
      );
      const next = moveOccurrence(state, "Y", "AFTER_TOUR", 0);
      expect(ids(next.exercises)).toEqual(["W", "A", "Y", "Z"]);
      expect(next.stopPoints).toEqual([point("C", "AFTER_TOUR", 1)]);
    });

    it("non-déplacement (même portée, même rang d'occurrence) : l'entrée elle-même, aucun point ne change de côté", () => {
      const state = stateOf(inTour("A", "B", "C"), [point("P", "IN_TOUR", 1)]);
      expect(moveOccurrenceOutcome(state, "B", "IN_TOUR", 1)).toEqual({ status: "APPLIED", state, removedStopPointIds: [] });
      expect(moveOccurrence(state, "B", "IN_TOUR", 1)).toBe(state);
    });
  });

  describe("moveOccurrenceInSequence (contrat de l'indice mêlé)", () => {
    it("indice compté sur la séquence cible, source déjà retirée", () => {
      const state = stateOf(inTour("A", "B", "C"), [point("P", "IN_TOUR", 2)]);
      // [A, B, P, C] → restent [B, P, C] : rang 2 = après P.
      const afterPoint = moveOccurrenceInSequence(state, "A", "IN_TOUR", 2);
      expect(afterPoint.status).toBe("APPLIED");
      if (afterPoint.status === "APPLIED") {
        expect(ids(afterPoint.state.exercises)).toEqual(["B", "A", "C"]);
        expect(afterPoint.state.stopPoints).toEqual([point("P", "IN_TOUR", 1)]);
      }
      // Rang 1 = entre B et P.
      const beforePoint = moveOccurrenceInSequence(state, "A", "IN_TOUR", 1);
      expect(beforePoint.status === "APPLIED" && beforePoint.state.stopPoints).toEqual([point("P", "IN_TOUR", 2)]);
      expect(moveOccurrenceInSequence(state, "inconnu", "IN_TOUR", 0)).toEqual({ status: "NOT_FOUND" });
    });

    it("D-442 — [A, P, B, C], A au rang 1 de [P, B, C] → P deviendrait premier : appliqué, P retiré", () => {
      const state = stateOf(inTour("A", "B", "C"), [point("P", "IN_TOUR", 1)]);
      const outcome = moveOccurrenceInSequence(state, "A", "IN_TOUR", 1);
      expect(outcome).toMatchObject({ status: "APPLIED", removedStopPointIds: ["P"] });
      expect(outcome.status === "APPLIED" && ids(outcome.state.exercises)).toEqual(["A", "B", "C"]);
    });

    it("même place (rang d'origine) : l'entrée elle-même", () => {
      const state = stateOf(inTour("A", "B", "C"), [point("P", "IN_TOUR", 1)]);
      // [A, P, B, C] : B est au rang 2 ; restent [A, P, C], le rang 2 est sa place.
      expect(moveOccurrenceInSequence(state, "B", "IN_TOUR", 2)).toEqual({ status: "APPLIED", state, removedStopPointIds: [] });
    });
  });

  describe("stepOccurrence (« Monter » / « Descendre » dans la séquence mêlée)", () => {
    const state = () =>
      stateOf(
        [anActivity("W", "BEFORE_TOUR"), ...inTour("A", "B", "C"), anActivity("Z", "AFTER_TOUR")],
        [point("P", "IN_TOUR", 1)],
      );

    it("échange avec le point voisin : B monte au-dessus de P", () => {
      const outcome = stepOccurrence(state(), "B", "UP");
      expect(outcome.status === "APPLIED" && outcome.state.stopPoints).toEqual([point("P", "IN_TOUR", 2)]);
    });

    it("échange avec l'occurrence voisine : B descend sous C, P ne bouge pas", () => {
      const initial = state();
      const outcome = stepOccurrence(initial, "B", "DOWN");
      expect(outcome.status).toBe("APPLIED");
      if (outcome.status === "APPLIED") {
        expect(ids(outcome.state.exercises)).toEqual(["W", "A", "C", "B", "Z"]);
        expect(outcome.state.stopPoints).toBe(initial.stopPoints);
      }
    });

    it("franchit les limites de portée comme aujourd'hui ; début et fin de Séance : AT_BOUNDARY", () => {
      const descended = stepOccurrence(state(), "C", "DOWN");
      expect(descended.status === "APPLIED" && ids(descended.state.exercises)).toEqual(["W", "A", "B", "C", "Z"]);
      expect(descended.status === "APPLIED" && descended.state.exercises[3]!.structuralPosition).toBe("AFTER_TOUR");
      expect(stepOccurrence(state(), "W", "UP")).toEqual({ status: "REFUSED", reason: "AT_BOUNDARY", stopPointIds: [] });
      expect(stepOccurrence(state(), "Z", "DOWN")).toEqual({ status: "REFUSED", reason: "AT_BOUNDARY", stopPointIds: [] });
      expect(stepOccurrence(state(), "inconnu", "UP")).toEqual({ status: "NOT_FOUND" });
    });

    it("en montant hors du Circuit, l'occurrence passe après le point final de la portée précédente", () => {
      const initial = stateOf(
        [anActivity("W", "BEFORE_TOUR"), ...inTour("A", "B"), anActivity("Z", "AFTER_TOUR")],
        [point("Q", "BEFORE_TOUR", 1)],
      );
      const outcome = stepOccurrence(initial, "A", "UP");
      expect(outcome.status).toBe("APPLIED");
      if (outcome.status === "APPLIED") {
        expect(ids(outcome.state.exercises)).toEqual(["W", "A", "B", "Z"]);
        expect(outcome.state.exercises[1]!.structuralPosition).toBe("BEFORE_TOUR");
        expect(outcome.state.stopPoints).toBe(initial.stopPoints);
      }
    });
  });

  describe("paires héritées et unicité", () => {
    /** [A, P, R, Q, B, C, D] : P et Q consécutifs (R, ancienne Récupération, ne sépare pas). */
    const legacyPair = () =>
      stateOf(
        [anActivity("A", "IN_TOUR"), legacyRecovery("R"), ...inTour("B", "C", "D")],
        [point("P", "IN_TOUR", 1), point("Q", "IN_TOUR", 2)],
      );

    it("une paire déjà consécutive, restée aux mêmes emplacements, n'est pas jugée", () => {
      const state = legacyPair();
      const next = moveOccurrence(state, "D", "IN_TOUR", 3);
      expect(next).not.toBe(state);
      expect(ids(next.exercises)).toEqual(["A", "R", "B", "D", "C"]);
      expect(next.stopPoints).toBe(state.stopPoints);
    });

    it("une paire héritée seulement renumérotée (occurrence déplacée devant elle) reste autorisée", () => {
      const state = legacyPair();
      const outcome = moveOccurrenceOutcome(state, "D", "IN_TOUR", 0);
      expect(outcome.status).toBe("APPLIED");
      if (outcome.status === "APPLIED") {
        expect(ids(outcome.state.exercises)).toEqual(["D", "A", "R", "B", "C"]);
        expect(outcome.state.stopPoints).toEqual([
          { id: "P", scope: "IN_TOUR", position: 2 },
          { id: "Q", scope: "IN_TOUR", position: 3 },
        ]);
      }
    });

    it("retirer l'ancienne Récupération entre P et Q les réunirait → story 7.5 : Q retiré ; la sortir (D-442) : Q retiré", () => {
      const removal = removeOccurrenceOutcome(legacyPair(), "R");
      expect(removal).toMatchObject({ status: "APPLIED", removedStopPointIds: ["Q"] });
      expect(removal.status === "APPLIED" && removal.state.stopPoints).toEqual([point("P", "IN_TOUR", 1)]);
      // Paire héritée exemptée de RM-251, mais réunie sur un même emplacement : le second est retiré.
      const outcome = moveOccurrenceOutcome(legacyPair(), "R", "IN_TOUR", 4);
      expect(outcome).toMatchObject({ status: "APPLIED", removedStopPointIds: ["Q"] });
      expect(outcome.status === "APPLIED" && outcome.state.stopPoints).toEqual([point("P", "IN_TOUR", 1)]);
    });

    it("D-442 — une paire héritée reste exemptée au déplacement : aucun des deux n'est retiré", () => {
      const state = legacyPair();
      expect(moveOccurrenceOutcome(state, "D", "IN_TOUR", 0)).toMatchObject({ status: "APPLIED", removedStopPointIds: [] });
    });

    it("moveStopPoint : déplacer P de l'autre côté de Q, qui reste adjacent, est refusé (aucune exemption)", () => {
      const state = stateOf(
        [anActivity("A", "IN_TOUR"), legacyRecovery("R1"), legacyRecovery("R2"), ...inTour("B", "C")],
        [point("P", "IN_TOUR", 1), point("Q", "IN_TOUR", 2)],
      );
      // [A, P, R1, Q, R2, B, C] → P après R2 : [A, R1, Q, R2, P, B, C].
      expect(moveStopPoint(state, "P", { scope: "IN_TOUR", position: 3 })).toEqual({
        status: "REFUSED",
        reason: "CONSECUTIVE_STOP_POINTS",
        stopPointIds: ["Q", "P"],
      });
    });
  });

  describe("supprimer une occurrence", () => {
    it("story 7.5 (D-442 amendée) — [A, P, B] : supprimer A → appliqué, P retiré (il suivrait le Compte à rebours)", () => {
      const state = stateOf(inTour("A", "B"), [point("P", "IN_TOUR", 1)]);
      const outcome = removeOccurrenceOutcome(state, "A");
      expect(outcome).toMatchObject({ status: "APPLIED", removedStopPointIds: ["P"] });
      expect(outcome.status === "APPLIED" && ids(outcome.state.exercises)).toEqual(["B"]);
      expect(outcome.status === "APPLIED" && outcome.state.stopPoints).toEqual([]);
      expect(ids(removeOccurrence(state, "A").exercises)).toEqual(["B"]);
    });

    it("story 7.5 — [A, P, B] : supprimer B → appliqué, P retiré (il précéderait la Fin)", () => {
      const state = stateOf(inTour("A", "B"), [point("P", "IN_TOUR", 1)]);
      expect(removeOccurrenceOutcome(state, "B")).toMatchObject({ status: "APPLIED", removedStopPointIds: ["P"] });
    });

    it("story 7.5 — [A, P, B, Q, C] : supprimer B → appliqué, Q retiré, P (premier de la paire) conservé", () => {
      const state = stateOf(inTour("A", "B", "C"), [point("P", "IN_TOUR", 1), point("Q", "IN_TOUR", 2)]);
      const outcome = removeOccurrenceOutcome(state, "B");
      expect(outcome).toMatchObject({ status: "APPLIED", removedStopPointIds: ["Q"] });
      expect(outcome.status === "APPLIED" && outcome.state.stopPoints).toEqual([point("P", "IN_TOUR", 1)]);
    });

    it("story 7.5 — même règle que le déplacement : interdits d'abord, puis paires consécutives", () => {
      // [A, P, B, Q, C] dans le Circuit seul : supprimer A → P interdit (après le Compte à rebours),
      // retiré d'abord ; [B, Q, C] ne contient plus de paire.
      const state = stateOf(inTour("A", "B", "C"), [point("P", "IN_TOUR", 1), point("Q", "IN_TOUR", 2)]);
      const outcome = removeOccurrenceOutcome(state, "A");
      expect(outcome).toMatchObject({ status: "APPLIED", removedStopPointIds: ["P"] });
      expect(outcome.status === "APPLIED" && outcome.state.stopPoints).toEqual([point("Q", "IN_TOUR", 1)]);
    });

    it("D-442 — [W | A, P, B | Z] : supprimer A amène P en tête de Circuit → accepté (tête autorisée)", () => {
      const outcome = removeOccurrenceOutcome(withCircuitPoint(), "A");
      expect(outcome).toMatchObject({ status: "APPLIED", removedStopPointIds: [] });
      expect(outcome.status === "APPLIED" && outcome.state.stopPoints).toEqual([point("P", "IN_TOUR", 0)]);
    });

    it("story 7.5 — N ≥ 2 : une suppression qui ferait coexister début et fin de Tour demande le choix (comme le déplacement)", () => {
      // [A, P, B, Q] dans le Circuit, N = 2 : supprimer A → P en début de Tour, Q en fin.
      const state = { ...stateOf(inTour("A", "B"), [point("P", "IN_TOUR", 1), point("Q", "IN_TOUR", 2)]), tourRepeatCount: 2 };
      const outcome = removeOccurrenceOutcome(state, "A");
      expect(outcome.status).toBe("CHOICE_REQUIRED");
      if (outcome.status === "CHOICE_REQUIRED") {
        expect(outcome.conflict).toEqual({ headStopPointId: "P", tailStopPointId: "Q" });
        expect(outcome.resolutions.HEAD.removedStopPointIds).toEqual(["Q"]);
        expect(outcome.resolutions.TAIL.removedStopPointIds).toEqual(["P"]);
        expect(ids(outcome.resolutions.HEAD.state.exercises)).toEqual(["B"]);
      }
      // Forme historique : rien n'est appliqué sans le choix.
      expect(removeOccurrence(state, "A")).toBe(state);
    });

    it("D-442 — N ≥ 2 : supprimer l'Exercice qui précède un point de fin de Tour en clôture de Séance est accepté", () => {
      // [W | A, B, Q] (Q en fin de Tour, rien après le Circuit), N = 2 : supprimer W → Q reste autorisé.
      const state = {
        ...stateOf([anActivity("W", "BEFORE_TOUR"), ...inTour("A", "B")], [point("Q", "IN_TOUR", 2)]),
        tourRepeatCount: 2,
      };
      expect(removeOccurrenceOutcome(state, "W")).toMatchObject({ status: "APPLIED", removedStopPointIds: [] });
    });

    it("story 7.5 — Circuit vidé par une suppression : ses points sont retirés ; « avant » + « après » consécutifs → le second retiré", () => {
      const withPoint = stateOf(
        [anActivity("W", "BEFORE_TOUR"), anActivity("A", "IN_TOUR"), anActivity("Z", "AFTER_TOUR")],
        [point("P", "IN_TOUR", 1)],
      );
      expect(removeOccurrenceOutcome(withPoint, "A")).toMatchObject({ status: "APPLIED", removedStopPointIds: ["P"] });
      const borders = stateOf(
        [anActivity("W", "BEFORE_TOUR"), anActivity("A", "IN_TOUR"), anActivity("Z", "AFTER_TOUR")],
        [point("B", "BEFORE_TOUR", 1), point("C", "AFTER_TOUR", 0)],
      );
      const outcome = removeOccurrenceOutcome(borders, "A");
      expect(outcome).toMatchObject({ status: "APPLIED", removedStopPointIds: ["C"] });
      expect(outcome.status === "APPLIED" && outcome.state.stopPoints).toEqual([point("B", "BEFORE_TOUR", 1)]);
    });

    it("suppression acceptée : les points restent à leur place, leur position est recalculée", () => {
      const state = stateOf(inTour("A", "B", "C"), [point("P", "IN_TOUR", 2)]);
      const next = removeOccurrence(state, "A");
      expect(ids(next.exercises)).toEqual(["B", "C"]);
      expect(next.stopPoints).toEqual([point("P", "IN_TOUR", 1)]);
    });

    it("suppression sans effet sur les points : même référence de points", () => {
      const state = stateOf(inTour("A", "B", "C", "D"), [point("P", "IN_TOUR", 1)]);
      const next = removeOccurrence(state, "C");
      expect(ids(next.exercises)).toEqual(["A", "B", "D"]);
      expect(next.stopPoints).toBe(state.stopPoints);
    });
  });

  describe("dupliquer une occurrence", () => {
    it("[A, P, B] → [A, A′, P, B] : le point n'est pas copié, la récupération l'est", () => {
      const state = stateOf(
        [anActivity("A", "IN_TOUR", { postActivityRecoverySeconds: 30 }), anActivity("B", "IN_TOUR")],
        [point("P", "IN_TOUR", 1)],
      );
      expect(duplicateOccurrenceOutcome(state, "A", "A2").status).toBe("APPLIED");
      const next = duplicateOccurrence(state, "A", "A2");
      expect(ids(next.exercises)).toEqual(["A", "A2", "B"]);
      expect(next.exercises[1]!.postActivityRecoverySeconds).toBe(30);
      expect(next.stopPoints).toEqual([point("P", "IN_TOUR", 2)]);
    });

    it("les points qui précèdent la source ne bougent pas", () => {
      const state = stateOf(inTour("A", "B", "C"), [point("P", "IN_TOUR", 1)]);
      expect(duplicateOccurrence(state, "B", "B2").stopPoints).toBe(state.stopPoints);
    });

    it("un point hérité hors bornes ou de position non entière est laissé intact", () => {
      const far = point("X", "IN_TOUR", 9);
      const fractional = point("Y", "BEFORE_TOUR", 0.5);
      const state = stateOf(
        [anActivity("W", "BEFORE_TOUR"), ...inTour("A", "B", "C"), anActivity("Z", "AFTER_TOUR")],
        [point("P", "IN_TOUR", 1), far, fractional],
      );
      const next = duplicateOccurrence(state, "A", "A2");
      expect(next.stopPoints).toEqual([point("P", "IN_TOUR", 2), far, fractional]);
      expect(next.stopPoints[1]).toBe(far);
      expect(next.stopPoints[2]).toBe(fractional);
    });

    it("entrée invalide : un identifiant de copie déjà présent lève une exception", () => {
      const state = stateOf(inTour("A", "B"), []);
      expect(() => duplicateOccurrenceOutcome(state, "A", "B")).toThrow();
    });
  });

  describe("déplacer un point (R2)", () => {
    it("[A, P, B, C] → P après B : [A, B, P, C], identité conservée", () => {
      const state = stateOf(inTour("A", "B", "C"), [point("P", "IN_TOUR", 1)]);
      const outcome = moveStopPoint(state, "P", { scope: "IN_TOUR", position: 2 });
      expect(outcome).toEqual({
        status: "APPLIED",
        state: { exercises: state.exercises, stopPoints: [point("P", "IN_TOUR", 2)] },
        removedStopPointIds: [],
      });
      expect(outcome.status === "APPLIED" && outcome.state.exercises).toBe(state.exercises);
    });

    it("[A, P, B, Q, C, Z] → P après C : autorisé (ni consécutif ni avant la Fin)", () => {
      const state = stateOf(
        [...inTour("A", "B", "C"), anActivity("Z", "AFTER_TOUR")],
        [point("P", "IN_TOUR", 1), point("Q", "IN_TOUR", 2)],
      );
      expect(moveStopPoint(state, "P", { scope: "IN_TOUR", position: 3 }).status).toBe("APPLIED");
    });

    it("refus : consécutif (frontière du Circuit), emplacement occupé, interdit ; D-442 : tête de Circuit acceptée", () => {
      const state = stateOf(
        [anActivity("W", "BEFORE_TOUR"), ...inTour("A", "B"), anActivity("Z", "AFTER_TOUR")],
        [point("P", "BEFORE_TOUR", 1), point("L", "IN_TOUR", 2)],
      );
      expect(moveStopPoint(state, "P", { scope: "AFTER_TOUR", position: 0 })).toEqual({
        status: "REFUSED",
        reason: "CONSECUTIVE_STOP_POINTS",
        stopPointIds: ["L", "P"],
      });
      expect(moveStopPoint(state, "P", { scope: "IN_TOUR", position: 2 })).toEqual({
        status: "REFUSED",
        reason: "LOCATION_OCCUPIED",
        stopPointIds: ["P", "L"],
      });
      expect(moveStopPoint(state, "P", { scope: "AFTER_TOUR", position: 1 })).toMatchObject({
        status: "REFUSED",
        reason: "STOP_POINT_NOT_ALLOWED",
      });
      expect(moveStopPoint(state, "P", { scope: "BEFORE_TOUR", position: 0 })).toMatchObject({ status: "REFUSED" });
      const head = moveStopPoint(state, "P", { scope: "IN_TOUR", position: 0 });
      expect(head).toMatchObject({ status: "APPLIED", removedStopPointIds: [] });
      expect(head.status === "APPLIED" && head.state.stopPoints).toEqual([point("P", "IN_TOUR", 0), point("L", "IN_TOUR", 2)]);
    });

    it("D-442 — tête de Circuit : interdite à N = 1 si rien ne la précède ; autorisée à N ≥ 2 (début de Tour)", () => {
      const state = stateOf([...inTour("A", "B"), anActivity("Z", "AFTER_TOUR")], [point("P", "IN_TOUR", 1)]);
      expect(moveStopPoint(state, "P", { scope: "IN_TOUR", position: 0 })).toMatchObject({
        status: "REFUSED",
        reason: "STOP_POINT_NOT_ALLOWED",
      });
      expect(moveStopPoint({ ...state, tourRepeatCount: 2 }, "P", { scope: "IN_TOUR", position: 0 })).toMatchObject({
        status: "APPLIED",
      });
      // Fin de Tour en clôture de Séance : [A, B] seul Circuit, N = 2 → autorisée ; N = 1 → refusée.
      const closing = stateOf(inTour("A", "B"), [point("P", "IN_TOUR", 1)]);
      expect(moveStopPoint(closing, "P", { scope: "IN_TOUR", position: 2 })).toMatchObject({ status: "REFUSED" });
      expect(moveStopPoint({ ...closing, tourRepeatCount: 2 }, "P", { scope: "IN_TOUR", position: 2 })).toMatchObject({
        status: "APPLIED",
      });
    });

    it("D-442 — N ≥ 2 : une dépose qui ferait coexister début et fin de Tour → choix requis", () => {
      // [W | A, P, B, C, T | Z], N = 3 : P déposé en tête de Circuit, T en fin de Tour.
      const state = {
        ...stateOf(
          [anActivity("W", "BEFORE_TOUR"), ...inTour("A", "B", "C"), anActivity("Z", "AFTER_TOUR")],
          [point("P", "IN_TOUR", 1), point("T", "IN_TOUR", 3)],
        ),
        tourRepeatCount: 3,
      };
      const outcome = moveStopPoint(state, "P", { scope: "IN_TOUR", position: 0 });
      expect(outcome.status).toBe("CHOICE_REQUIRED");
      if (outcome.status !== "CHOICE_REQUIRED") return;
      expect(outcome.conflict).toEqual({ headStopPointId: "P", tailStopPointId: "T" });
      expect(outcome.resolutions.HEAD).toEqual({
        state: { ...state, stopPoints: [point("P", "IN_TOUR", 0)] },
        removedStopPointIds: ["T"],
      });
      // Conserver la fin de Tour retire le point déplacé.
      expect(outcome.resolutions.TAIL).toEqual({
        state: { ...state, stopPoints: [point("T", "IN_TOUR", 3)] },
        removedStopPointIds: ["P"],
      });
      // À N = 1 : pas de conflit, la dépose est appliquée.
      expect(moveStopPoint({ ...state, tourRepeatCount: 1 }, "P", { scope: "IN_TOUR", position: 0 }).status).toBe("APPLIED");
    });

    it("D-442 — resolveTourBoundaryConflict : sans conflit, l'entrée elle-même ; avec, l'autre point retiré", () => {
      const conflicting = {
        ...stateOf(inTour("A", "B"), [point("H", "IN_TOUR", 0), point("T", "IN_TOUR", 2)]),
        tourRepeatCount: 2,
      };
      expect(resolveTourBoundaryConflict(conflicting, "TAIL")).toEqual({
        state: { ...conflicting, stopPoints: [point("T", "IN_TOUR", 2)] },
        removedStopPointIds: ["H"],
      });
      const single = { ...conflicting, tourRepeatCount: 1 };
      expect(resolveTourBoundaryConflict(single, "HEAD")).toEqual({ state: single, removedStopPointIds: [] });
    });

    it("même emplacement : l'entrée elle-même ; point inconnu : NOT_FOUND", () => {
      const state = stateOf(inTour("A", "B"), [point("P", "IN_TOUR", 1)]);
      expect(moveStopPoint(state, "P", { scope: "IN_TOUR", position: 1 })).toEqual({ status: "APPLIED", state, removedStopPointIds: [] });
      expect(moveStopPoint(state, "X", { scope: "IN_TOUR", position: 1 })).toEqual({ status: "NOT_FOUND" });
    });
  });

  it("identifiant inconnu : formes historiques à l'identique, résultats NOT_FOUND ; sans point, même référence de points", () => {
    const state = stateOf(inTour("A", "B", "C"), [point("P", "IN_TOUR", 1)]);
    expect(moveOccurrence(state, "inconnu", "IN_TOUR", 0)).toBe(state);
    expect(duplicateOccurrence(state, "inconnu", "x")).toBe(state);
    expect(removeOccurrence(state, "inconnu")).toBe(state);
    expect(moveOccurrenceOutcome(state, "inconnu", "IN_TOUR", 0)).toEqual({ status: "NOT_FOUND" });
    expect(removeOccurrenceOutcome(state, "inconnu")).toEqual({ status: "NOT_FOUND" });
    expect(duplicateOccurrenceOutcome(state, "inconnu", "x")).toEqual({ status: "NOT_FOUND" });
    const empty = stateOf(inTour("A", "B"), []);
    expect(moveOccurrence(empty, "A", "IN_TOUR", 1).stopPoints).toBe(empty.stopPoints);
  });
});

/** PRE-6 story 7.1 — compléments de la revue (D-442). */
describe("story 7.1 — revue : pas, retrait itératif, conflits à plusieurs points (D-442)", () => {
  const point = (id: string, scope: StructuralPosition, position: number) => ({ id, scope, position });
  const ex = (name: string, zone: StructuralPosition) => anActivity(name, zone);
  const legacy = (name: string, zone: StructuralPosition): SessionDraftExercise => ({ ...anActivity(name, zone), type: "RECOVERY" });

  it("stepOccurrence tolérant : [A, P, B], B monte → [A, B], P retiré (il précéderait la Fin)", () => {
    const state: CompositionState = { exercises: [ex("A", "IN_TOUR"), ex("B", "IN_TOUR")], stopPoints: [point("P", "IN_TOUR", 1)] };
    const outcome = stepOccurrence(state, "B", "UP");
    expect(outcome).toMatchObject({ status: "APPLIED", removedStopPointIds: ["P"] });
    expect(outcome.status === "APPLIED" && outcome.state.stopPoints).toEqual([]);
  });

  it("retrait itératif dans une même opération : P conservé, Q puis R retirés (une paire héritée rattrapée perd son point)", () => {
    // Circuit [A, P, B, Q, Rec, R, C] (Rec : ancienne Récupération, Q et R paire héritée) | Z. B sort après Z.
    const state: CompositionState = {
      exercises: [ex("A", "IN_TOUR"), ex("B", "IN_TOUR"), legacy("Rec", "IN_TOUR"), ex("C", "IN_TOUR"), ex("Z", "AFTER_TOUR")],
      stopPoints: [point("P", "IN_TOUR", 1), point("Q", "IN_TOUR", 2), point("R", "IN_TOUR", 3)],
    };
    const outcome = moveOccurrenceOutcome(state, "B", "AFTER_TOUR", 1);
    expect(outcome).toMatchObject({ status: "APPLIED", removedStopPointIds: ["Q", "R"] });
    expect(outcome.status === "APPLIED" && outcome.state.stopPoints).toEqual([point("P", "IN_TOUR", 1)]);
  });

  it("stepOccurrence peut demander un choix : [W | A, P, B, Q | Z], N = 2, A monte hors du Circuit", () => {
    const state: CompositionState = {
      exercises: [ex("W", "BEFORE_TOUR"), ex("A", "IN_TOUR"), ex("B", "IN_TOUR"), ex("Z", "AFTER_TOUR")],
      stopPoints: [point("P", "IN_TOUR", 1), point("Q", "IN_TOUR", 2)],
      tourRepeatCount: 2,
    };
    const outcome = stepOccurrence(state, "A", "UP");
    expect(outcome).toMatchObject({ status: "CHOICE_REQUIRED", conflict: { headStopPointId: "P", tailStopPointId: "Q" } });
  });

  it("Circuit vidé qui porte un point, puis « avant » et « après » consécutifs : point du Circuit puis le second retirés", () => {
    const state: CompositionState = {
      exercises: [ex("W", "BEFORE_TOUR"), ex("A", "IN_TOUR"), ex("Z", "AFTER_TOUR")],
      stopPoints: [point("B", "BEFORE_TOUR", 1), point("P", "IN_TOUR", 1), point("C", "AFTER_TOUR", 0)],
    };
    // Avant : W B | A P | C Z — P et C sont déjà consécutifs (paire héritée), B et P non.
    const outcome = moveOccurrenceOutcome(state, "A", "AFTER_TOUR", 2);
    expect(outcome).toMatchObject({ status: "APPLIED", removedStopPointIds: ["P", "C"] });
    expect(outcome.status === "APPLIED" && outcome.state.stopPoints).toEqual([point("B", "BEFORE_TOUR", 1)]);
  });

  it("résolution : TOUS les points de la limite écartée sont retirés (deux fins héritées)", () => {
    // Circuit [E, Rec] : (IN, 1) et (IN, 2) sont deux fins de Tour (Rec ne sépare pas), N = 3.
    const state: CompositionState = {
      exercises: [ex("W", "BEFORE_TOUR"), ex("E", "IN_TOUR"), legacy("Rec", "IN_TOUR"), ex("Z", "AFTER_TOUR")],
      stopPoints: [point("T1", "IN_TOUR", 1), point("T2", "IN_TOUR", 2), point("H", "IN_TOUR", 0)],
      tourRepeatCount: 3,
    };
    const resolution = resolveTourBoundaryConflict(state, "HEAD");
    expect(resolution.removedStopPointIds).toEqual(["T1", "T2"]);
    expect(resolution.state.stopPoints).toEqual([point("H", "IN_TOUR", 0)]);
  });

  it("conflit hérité : une fin de Tour déplacée vers une autre fin de Tour ne redemande rien", () => {
    const state: CompositionState = {
      exercises: [ex("W", "BEFORE_TOUR"), ex("E", "IN_TOUR"), legacy("Rec", "IN_TOUR"), ex("Z", "AFTER_TOUR")],
      stopPoints: [point("H", "IN_TOUR", 0), point("T", "IN_TOUR", 2)],
      tourRepeatCount: 2,
    };
    expect(moveStopPoint(state, "T", { scope: "IN_TOUR", position: 1 })).toMatchObject({ status: "APPLIED" });
  });
});

/**
 * PRE-7 (R-3, D-445 C05, arbitrage de Hermann du 26/10/2026 : « Le contenu du mouvement est
 * désormais partagé… N'ajoute pas de mécanisme particulier ») : `settlePendingLocalCopies` et
 * `pendingLocalMovement` sont retirés. La copie d'une création locale référence le même Mouvement
 * NEW du brouillon ; corriger ce Mouvement (`withDraftMovement`), depuis l'original ou depuis la
 * copie, met à jour la vue de toutes ses occurrences, chacune gardant ses paramètres propres.
 */
describe("copies d'un Mouvement local : contenu partagé (R-3, withDraftMovement)", () => {
  const phased = (durations: readonly [number, number], countdownSeconds = 0) => {
    const base = durationParameters(9, 3, 15);
    if (base.series.kind !== "UNIFORM") throw new Error("uniform expected");
    return {
      ...base,
      countdownSeconds,
      series: {
        ...base.series,
        workPhases: [
          { id: 1, label: "Descente", durationSeconds: durations[0] },
          { id: 2, label: "Remontée", durationSeconds: durations[1] },
        ],
      },
    };
  };
  const source = anActivity("S", "IN_TOUR", {
    name: "Fentes",
    instruction: "Dos droit",
    categoryId: "cat-1",
    bodyZoneIds: ["jambes"],
    sourceMovementId: "S",
    executionParameters: phased([3, 6]),
  });
  const draftWithCopy = (): SessionDraft => {
    const exercises = duplicateActivity([source], "S", "C1").map((activity) =>
      activity.id === "C1" ? { ...activity, executionParameters: phased([4, 5], 7), postActivityRecoverySeconds: 30 } : activity,
    );
    return { ...createEmptyDraft(), exercises, movements: { S: draftMovementOf(source, "NEW") } };
  };
  const byId = (draft: Pick<SessionDraft, "exercises">, id: string) => draft.exercises.find((activity) => activity.id === id)!;

  it("Mouvement NEW corrigé depuis la copie : l'original et la copie affichent le nouveau contenu ; paramètres distincts ; durées conservées par identité de phase", () => {
    const draft = draftWithCopy();
    const copy = byId(draft, "C1");
    expect([copy.sourceMovementId, copy.copyNumber ?? null, copy.name]).toEqual(["S", null, "Fentes"]); // 09/12/2026 : copie sans numéro
    const corrected = {
      ...draftMovementOf(copy, "NEW"),
      name: "Fentes arrière",
      description: "Genou aligné",
      categoryId: "cat-2",
      bodyZoneIds: ["jambes", "genoux"],
      // Ordre et libellé changés, phase 3 ajoutée : identités 2 et 1 conservées.
      phases: [
        { id: 2, label: "Remontée lente" },
        { id: 1, label: "Descente" },
        { id: 3, label: "Maintien" },
      ],
      nextPhaseId: 4,
    };
    const next = withDraftMovement(draft, corrected);

    expect(next.movements).toEqual({ S: corrected });
    for (const id of ["S", "C1"]) {
      expect(byId(next, id)).toMatchObject({
        name: "Fentes arrière",
        instruction: "Genou aligné",
        categoryId: "cat-2",
        bodyZoneIds: ["jambes", "genoux"],
        sourceMovementId: "S",
      });
    }
    expect(byId(next, "S").executionParameters.series.workPhases).toEqual([
      { id: 2, label: "Remontée lente", durationSeconds: 6 },
      { id: 1, label: "Descente", durationSeconds: 3 },
      { id: 3, label: "Maintien", durationSeconds: 0 },
    ]);
    expect(byId(next, "C1").executionParameters.series.workPhases).toEqual([
      { id: 2, label: "Remontée lente", durationSeconds: 5 },
      { id: 1, label: "Descente", durationSeconds: 4 },
      { id: 3, label: "Maintien", durationSeconds: 0 },
    ]);
    // Paramètres propres de chaque occurrence : inchangés et indépendants.
    expect([byId(next, "S").executionParameters.countdownSeconds, byId(next, "C1").executionParameters.countdownSeconds]).toEqual([0, 7]);
    expect([byId(next, "S").postActivityRecoverySeconds, byId(next, "C1").postActivityRecoverySeconds]).toEqual([null, 30]);
    expect(byId(next, "C1").copyNumber).toBeUndefined(); // 09/12/2026 : copie sans numéro
    // Le brouillon d'origine n'est pas modifié (fonction pure).
    expect(byId(draft, "S").name).toBe("Fentes");
  });

  it("une occurrence d'un autre Mouvement n'est jamais touchée ; un seul Mouvement émis à l'enregistrement", () => {
    const other = anActivity("O", "IN_TOUR", { name: "Gainage", sourceMovementId: "mov-cat" });
    const draft = { ...draftWithCopy(), name: "Séance", exercises: [...draftWithCopy().exercises, other] };
    const next = { ...draft, ...withDraftMovement(draft, { ...draftMovementOf(source, "NEW"), name: "Fentes avant" }) };
    expect(byId(next, "O")).toBe(other);
    const input = toCreateSessionInput({
      ...next,
      exercises: next.exercises.map((activity) => (activity.id === "O" ? activity : { ...activity, categoryId: "cardio" })),
      movements: { S: { ...next.movements!.S!, categoryId: "cardio", bodyZoneIds: ["cuisses"] } },
    });
    expect(input.ok).toBe(true);
    if (!input.ok) return;
    expect(input.value.movements?.map((movement) => [movement.id, movement.change, movement.name])).toEqual([["S", "NEW", "Fentes avant"]]);
    expect(input.value.exercises.map((activity) => [activity.id, activity.sourceMovementId, activity.copyNumber ?? null])).toEqual([
      ["S", "S", null],
      ["C1", "S", null], // 09/12/2026 : copie sans numéro
      ["O", "mov-cat", null],
    ]);
  });

  it("Mouvement dont toutes les occurrences sont retirées : non émis", () => {
    const draft = { ...draftWithCopy(), name: "Séance" };
    const withoutLocal = { ...draft, exercises: [anActivity("O", "IN_TOUR", { name: "Gainage", sourceMovementId: "mov-cat" })] };
    const input = toCreateSessionInput(withoutLocal);
    expect(input.ok && input.value.movements).toEqual([]);
  });
});
