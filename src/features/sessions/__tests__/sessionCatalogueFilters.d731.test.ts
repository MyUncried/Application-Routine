import { describe, expect, it } from "@jest/globals";

import { effectiveSessionFilters as effectiveFiltersForListKey } from "@/features/sessions/sessionCatalogueFilters";

import { matchesJournalFilters, type JournalCandidate } from "@/features/planning/journalFilters";
import { routineOptionCounts, matchesRoutineFilter } from "@/features/planning/RoutineFilterSheet";
import { routineDimensionPills, withRoutineDimension } from "@/features/catalogue/catalogueDimensionMenus";
import { journalOptionCounts } from "@/features/planning/journalFilters";
import {
  isOnlyMovementFormats,
  isOnlyMovementFormatsOn,
  sessionOptionCounts,
  withOnlyMovementFormats,
  withSessionDimension,
} from "@/features/sessions/sessionCatalogueContext";
import { EMPTY_SESSION_FILTERS, matchesSessionFilters, type SessionCatalogueFilters } from "@/features/sessions/sessionCatalogueFilters";
import type { SessionCatalogueProjection } from "@/features/sessions/sessionCatalogueProjection";
import { formatPillLabel } from "@/shared/ui/CatalogueDimensionFilters";
import { selectedSessionFilterLabels } from "@/features/sessions/SessionFilterSheet";

/**
 * D-731 (Hermann, 31/12/2026) — option « Uniquement ces formats » du filtre Format : désactivée, la séance contient au moins un format
 * coché (inchangé) ; activée, formats de la séance ⊆ formats cochés, avec au moins un format coché. Tout décocher la désactive ;
 * Réinitialiser la remet à désactivée. Recette du 31/12/2026 : interrupteur affiché par défaut (non actif), activable sans format coché
 * (sans effet tant qu'aucun format n'est coché) ; compteurs des puces Format selon l'interrupteur ; mêmes règles dans le filtre par
 * routine de l'Agenda et de l'Historique (une routine reste affichée dès qu'une de ses séances est faite uniquement des formats cochés).
 */
const session = (id: string, formats: readonly string[]): SessionCatalogueProjection =>
  ({
    id,
    name: id,
    status: "ACTIVE",
    categories: [],
    tree: [],
    bodyZoneIds: [],
    labelId: null,
    format: "FREE",
    movements: formats.map((format, index) => ({ key: `${id}-${index}`, name: format, volume: null, image: null, format })),
  }) as unknown as SessionCatalogueProjection;

const SESSIONS = [
  session("libre", ["FREE", "FREE"]),
  session("tabata", ["TABATA"]),
  session("tabata-libre", ["TABATA", "FREE"]),
  session("emom-libre", ["EMOM", "FREE"]),
  session("vide", []),
];
const candidate = (id: string, ids: readonly string[]): JournalCandidate =>
  ({ routine: { id, entries: [], name: id } as never, sessions: SESSIONS.filter((item) => ids.includes(item.id)), active: true }) as JournalCandidate;
const filtered = (filters: SessionCatalogueFilters) => SESSIONS.filter((item) => matchesSessionFilters(item, filters)).map((item) => item.id);
const formats = (values: readonly string[], only: boolean) =>
  withOnlyMovementFormats(withSessionDimension(EMPTY_SESSION_FILTERS, "formats", new Set(values)), only);

describe("D-731 — règle « Uniquement ces formats »", () => {
  it("désactivée : inchangée, au moins un format coché", () => {
    expect(filtered(formats(["FREE"], false))).toEqual(["libre", "tabata-libre", "emom-libre"]);
    expect(filtered(formats(["TABATA"], false))).toEqual(["tabata", "tabata-libre"]);
  });

  it("Libre seul : séances 100 % libres", () => {
    expect(filtered(formats(["FREE"], true))).toEqual(["libre"]);
  });

  it("Tabata seul : séances 100 % Tabata", () => {
    expect(filtered(formats(["TABATA"], true))).toEqual(["tabata"]);
  });

  it("Tabata + Libre : séances faites de Tabata et/ou de libre uniquement ; séance sans mouvement jamais retenue", () => {
    expect(filtered(formats(["TABATA", "FREE"], true))).toEqual(["libre", "tabata", "tabata-libre"]);
  });

  it("Routines : une séance de la routine faite seulement des formats cochés", () => {
    const candidate = (ids: readonly string[]): JournalCandidate =>
      ({ routine: {} as never, sessions: SESSIONS.filter((item) => ids.includes(item.id)), active: true }) as JournalCandidate;
    const only = formats(["FREE"], true);
    expect(matchesJournalFilters(candidate(["libre", "emom-libre"]), only, new Map())).toBe(true);
    expect(matchesJournalFilters(candidate(["tabata-libre", "emom-libre"]), only, new Map())).toBe(false);
    expect(matchesJournalFilters(candidate(["tabata-libre"]), formats(["FREE"], false), new Map())).toBe(true);
  });
});

describe("D-731 — état de l'option", () => {
  it("sans format coché : interrupteur activable, sans effet sur le filtre ; tout décocher (ou Effacer) la désactive", () => {
    const on = withOnlyMovementFormats(EMPTY_SESSION_FILTERS, true);
    expect(isOnlyMovementFormatsOn(on)).toBe(true);
    expect(isOnlyMovementFormats(on)).toBe(false);
    expect(filtered(on)).toEqual(SESSIONS.map((item) => item.id));
    // Interrupteur activé puis format coché : l'option agit.
    expect(filtered(withSessionDimension(on, "formats", new Set(["FREE"])))).toEqual(["libre"]);
    const active = formats(["TABATA"], true);
    expect(isOnlyMovementFormats(active)).toBe(true);
    const cleared = withSessionDimension(active, "formats", new Set());
    expect(isOnlyMovementFormatsOn(cleared)).toBe(false);
    expect(cleared.onlyMovementFormats).toBeUndefined();
    // Recocher un format ensuite : l'option reste désactivée.
    expect(isOnlyMovementFormats(withSessionDimension(cleared, "formats", new Set(["TABATA"])))).toBe(false);
  });

  it("autre format coché ou décoché, au moins un restant : l'option reste active", () => {
    const active = formats(["TABATA", "FREE"], true);
    expect(isOnlyMovementFormats(withSessionDimension(active, "formats", new Set(["TABATA"])))).toBe(true);
  });

  it("Réinitialiser : filtres vides, option désactivée", () => {
    expect(isOnlyMovementFormats(EMPTY_SESSION_FILTERS)).toBe(false);
  });

  it("compteurs des puces Format : interrupteur désactivé, puce seule (inchangé)", () => {
    const ids = ["FREE", "TABATA", "EMOM"];
    expect([...sessionOptionCounts(SESSIONS, "", formats(["FREE"], false), "formats", ids)]).toEqual([
      ["FREE", 3],
      ["TABATA", 2],
      ["EMOM", 1],
    ]);
  });

  it("compteurs des puces Format : interrupteur activé, formats ⊆ cochés ∪ {puce}", () => {
    const ids = ["FREE", "TABATA", "EMOM"];
    // Libre coché : Libre → {libre} ; + Tabata → {libre, tabata, tabata-libre} ; + EMOM → {libre, emom-libre}.
    expect([...sessionOptionCounts(SESSIONS, "", formats(["FREE"], true), "formats", ids)]).toEqual([
      ["FREE", 1],
      ["TABATA", 3],
      ["EMOM", 2],
    ]);
    // Interrupteur activé sans format coché : chaque puce seule, avec l'option.
    expect([...sessionOptionCounts(SESSIONS, "", withOnlyMovementFormats(EMPTY_SESSION_FILTERS, true), "formats", ids)]).toEqual([
      ["FREE", 1],
      ["TABATA", 1],
      ["EMOM", 0],
    ]);
  });

  it("onglet Routines : compteurs des puces Format selon l'interrupteur", () => {
    const candidates = [candidate("r1", ["libre"]), candidate("r2", ["tabata-libre"]), candidate("r3", ["emom-libre", "tabata"])];
    const ids = ["FREE", "TABATA"];
    expect([...journalOptionCounts(candidates, "ACTIVE", "", formats(["FREE"], false), new Map(), "formats", ids)]).toEqual([
      ["FREE", 3],
      ["TABATA", 2],
    ]);
    expect([...journalOptionCounts(candidates, "ACTIVE", "", formats(["FREE"], true), new Map(), "formats", ids)]).toEqual([
      ["FREE", 1],
      ["TABATA", 3],
    ]);
  });

  it("pastille Format : « <format> seul », « N formats seuls » ; option inactive : libellé d'avant", () => {
    const texts = { one: "{label} seul", many: "{count} formats seuls" };
    expect(formatPillLabel(["Libre"], true, texts)).toBe("Libre seul");
    expect(formatPillLabel(["Tabata", "Libre"], true, texts)).toBe("2 formats seuls");
    expect(formatPillLabel(["Tabata", "Libre"], false, texts)).toBe("Tabata +1");
  });
});

describe("D-731 étendue — filtre par routine de l'Agenda et de l'Historique", () => {
  const routine = (id: string, ids: readonly string[]) => ({ routine: { id, entries: [], name: id } as never, sessions: SESSIONS.filter((item) => ids.includes(item.id)) });
  const routineFormats = (values: readonly string[], only: boolean) =>
    withOnlyMovementFormats(withRoutineDimension(EMPTY_SESSION_FILTERS, "formats", new Set(values)), only);
  const NO_CLASSIFICATIONS = new Map();

  it("routine retenue dès qu'une de ses séances est faite uniquement des formats cochés", () => {
    const only = routineFormats(["FREE"], true);
    expect(matchesRoutineFilter(SESSIONS.filter((item) => ["libre", "emom-libre"].includes(item.id)), only, NO_CLASSIFICATIONS)).toBe(true);
    expect(matchesRoutineFilter(SESSIONS.filter((item) => ["tabata-libre", "emom-libre"].includes(item.id)), only, NO_CLASSIFICATIONS)).toBe(false);
    expect(matchesRoutineFilter(SESSIONS.filter((item) => item.id === "tabata-libre"), routineFormats(["FREE"], false), NO_CLASSIFICATIONS)).toBe(true);
  });

  it("tout décocher (ou Effacer) désactive l'interrupteur ; activé sans format : sans effet", () => {
    const cleared = withRoutineDimension(routineFormats(["TABATA"], true), "formats", new Set());
    expect(isOnlyMovementFormatsOn(cleared)).toBe(false);
    const on = withOnlyMovementFormats(EMPTY_SESSION_FILTERS, true);
    expect(matchesRoutineFilter(SESSIONS.filter((item) => item.id === "tabata-libre"), on, NO_CLASSIFICATIONS)).toBe(true);
  });

  it("compteurs des puces Format (en routines) selon l'interrupteur", () => {
    const candidates = [routine("r1", ["libre"]), routine("r2", ["tabata-libre"]), routine("r3", ["emom-libre", "tabata"])];
    const ids = ["FREE", "TABATA"];
    expect([...routineOptionCounts(candidates, "", routineFormats(["FREE"], false), NO_CLASSIFICATIONS, "formats", ids)]).toEqual([
      ["FREE", 3],
      ["TABATA", 2],
    ]);
    expect([...routineOptionCounts(candidates, "", routineFormats(["FREE"], true), NO_CLASSIFICATIONS, "formats", ids)]).toEqual([
      ["FREE", 1],
      ["TABATA", 3],
    ]);
  });

  it("pastille Format : « Libre seul » avec l'option, libellé d'avant sans", () => {
    const texts = {
      labels: { formats: "Format", specialties: "Spécialité", categories: "Catégorie", bodyZones: "Zone", equipment: "Matériel", programs: "Programmes" } as never,
      clearPill: (label: string) => label,
      onlyFormats: { one: "{label} seul", many: "{count} formats seuls" },
    };
    const pillOf = (filters: SessionCatalogueFilters) =>
      routineDimensionPills({ categories: [], bodyZones: [] }, [], filters, texts).find((pill) => pill.key === "formats")?.activeLabel;
    expect(pillOf(routineFormats(["FREE"], true))).toBe("Libre seul");
    expect(pillOf(routineFormats(["FREE", "TABATA"], true))).toBe("2 formats seuls");
    expect(pillOf(routineFormats(["FREE"], false))).toBe("Libre");
  });
});

// Hermann, 31/12/2026 (« Oui ») : interrupteur aussi dans la feuille Filtres du catalogue ouvert depuis Planifier — résumé des filtres.
describe("D-731 étendue — feuille Filtres de Planifier", () => {
  const labelsOf = (formats: readonly string[], only: boolean) =>
    selectedSessionFilterLabels(withOnlyMovementFormats({ ...EMPTY_SESSION_FILTERS, movementFormats: new Set(formats) } as SessionCatalogueFilters, only), [], [], []);
  it("option active : un libellé « Libre seul » / « 2 formats seuls » ; sans option ou sans format : libellés d'avant", () => {
    expect(labelsOf(["FREE"], true)).toEqual(["Libre seul"]);
    expect(labelsOf(["FREE", "TABATA"], true)).toEqual(["2 formats seuls"]);
    expect(labelsOf(["FREE"], false)).toEqual(["Libre"]);
    expect(labelsOf([], true)).toEqual([]);
  });
});

// Hermann, 31/12/2026 : « Au changement de statut de l'interrupteur la liste du fond d'écran disparaît et réapparaît » — sans format coché,
// l'interrupteur ne compte pas dans la clé du fondu de la liste.
describe("effectiveSessionFilters", () => {
  const base = { formats: new Set<never>(), categories: new Set<string>(), bodyZones: new Set<string>() } as never;
  it("sans format coché : l'interrupteur est ignoré ; avec un format : conservé", () => {
    expect(effectiveFiltersForListKey({ ...(base as object), onlyMovementFormats: true } as never)).not.toHaveProperty("onlyMovementFormats");
    const withFormat = { ...(base as object), movementFormats: new Set(["FREE"]), onlyMovementFormats: true } as never;
    expect(effectiveFiltersForListKey(withFormat)).toBe(withFormat);
  });
});
