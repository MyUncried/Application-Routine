import { describe, expect, it } from "@jest/globals";

import { matchesJournalFilters, type JournalCandidate } from "@/features/planning/journalFilters";
import {
  isOnlyMovementFormats,
  sessionOptionCounts,
  withOnlyMovementFormats,
  withSessionDimension,
} from "@/features/sessions/sessionCatalogueContext";
import { EMPTY_SESSION_FILTERS, matchesSessionFilters, type SessionCatalogueFilters } from "@/features/sessions/sessionCatalogueFilters";
import type { SessionCatalogueProjection } from "@/features/sessions/sessionCatalogueProjection";
import { formatPillLabel } from "@/shared/ui/CatalogueDimensionFilters";

/**
 * D-731 (Hermann, 31/12/2026) — option « Uniquement ces formats » du filtre Format : désactivée, la séance contient au moins un format
 * coché (inchangé) ; activée, formats de la séance ⊆ formats cochés, avec au moins un format coché. Tout décocher la désactive ;
 * Réinitialiser la remet à désactivée ; compteurs des puces inchangés.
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
  it("sans format coché, l'option ne s'active pas ; tout décocher (ou Effacer) la désactive", () => {
    expect(isOnlyMovementFormats(withOnlyMovementFormats(EMPTY_SESSION_FILTERS, true))).toBe(false);
    const active = formats(["TABATA"], true);
    expect(isOnlyMovementFormats(active)).toBe(true);
    const cleared = withSessionDimension(active, "formats", new Set());
    expect(isOnlyMovementFormats(cleared)).toBe(false);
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

  it("compteurs des puces Format inchangés par l'option ; total calculé avec l'option", () => {
    const ids = ["FREE", "TABATA", "EMOM"];
    expect([...sessionOptionCounts(SESSIONS, "", formats(["FREE"], true), "formats", ids)]).toEqual([
      ...sessionOptionCounts(SESSIONS, "", formats(["FREE"], false), "formats", ids),
    ]);
  });

  it("pastille Format : « <format> seul », « N formats seuls » ; option inactive : libellé d'avant", () => {
    const texts = { one: "{label} seul", many: "{count} formats seuls" };
    expect(formatPillLabel(["Libre"], true, texts)).toBe("Libre seul");
    expect(formatPillLabel(["Tabata", "Libre"], true, texts)).toBe("2 formats seuls");
    expect(formatPillLabel(["Tabata", "Libre"], false, texts)).toBe("Tabata +1");
  });
});
