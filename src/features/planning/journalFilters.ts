import type { DimensionGroup } from "@/domain/catalogue/dimensionReferentials";
import type { Routine } from "@/domain/planning/Routine";
import type { Program } from "@/domain/programs/Program";
import { familyDot, sessionDimensionGroups, type DimensionReferentials } from "@/features/catalogue/catalogueDimensionMenus";
import { catalogueFormatColor } from "@/features/sessions/catalogueFormatColors";
import {
  isOnlyMovementFormats,
  sessionDimensionSelection,
  optionCountFilters,
  withSessionDimension,
  type SessionDimension,
} from "@/features/sessions/sessionCatalogueContext";
import { countActiveSessionFilters, matchesSessionFilters, type SessionCatalogueFilters } from "@/features/sessions/sessionCatalogueFilters";
import type { CatalogueMovementFormat, SessionCatalogueProjection } from "@/features/sessions/sessionCatalogueProjection";
import { dimensionPillLabel, formatPillLabel, type DimensionMenuGroup, type DimensionPillSpec, type OnlyFormatsPillTexts } from "@/shared/ui/CatalogueDimensionFilters";

import { groupJournalByProgram, JOURNAL_NO_PROGRAM_GROUP, matchesJournalQuery } from "./journal";

/**
 * D-725 (Hermann, 29/12/2026 : « Onglet Routines — filtres en pastilles, comme le catalogue des Séances ») — filtres de l'onglet Routines du
 * Calendrier, sur les critères du catalogue des Séances (`matchesSessionFilters`, inchangé) :
 * - « Pastilles, dans l'ordre : Statut, Programme, Spécialité, Catégorie, Zones, Format, Matériel » ;
 * - « Statut : choix unique Actives (en cours ou à venir) / Terminées (date de fin passée), avec leur nombre ; toujours renseigné, Actives
 *   par défaut ; la pastille affiche la valeur choisie (style actif), sans croix » ;
 * - « Programme : programmes des routines affichées, plus « Sans programme » » ;
 * - « Autres pastilles : une routine correspond à une valeur dès qu'une de ses séances l'a ; les nombres comptent des routines » ;
 * - « Le bouton filtre n'est actif que si un filtre autre que le Statut est posé ».
 * Module pur : la liste, le nombre de la recherche, les pastilles et les chiffres des menus sortent de la même dérivation.
 * [Interprétations techniques, à confirmer : plusieurs dimensions choisies — une même séance de la routine les porte toutes (règle du
 * filtre par routine de l'Agenda, `matchesRoutineFilter`) ; chiffres des menus par facettes (règle des catalogues du 27/12/2026 : la
 * recherche, le Statut et les filtres des AUTRES dimensions appliqués) ; programmes proposés = ceux des routines du Statut choisi, dans
 * l'ordre des groupes de la liste, plus les programmes déjà choisis.]
 */

/** Statut d'une routine (D-540) : « Actives » (`ACTIVE`) ou « Terminées » (`ARCHIVED`), statuts de la feuille globale. */
export type JournalStatus = "ACTIVE" | "ARCHIVED";
export type JournalDimension = "status" | "programs" | SessionDimension;
/** Ordre de D-725. */
export const JOURNAL_DIMENSIONS: readonly JournalDimension[] = ["status", "programs", "specialties", "categories", "bodyZones", "formats", "equipment"];

/** Option « Sans programme » de la pastille Programme (même clé que le groupe de la liste). */
export const JOURNAL_NO_PROGRAM_OPTION = JOURNAL_NO_PROGRAM_GROUP;

/** Routine de la liste, avec ses séances (projections du catalogue) et son statut. */
export type JournalCandidate = { readonly routine: Routine; readonly sessions: readonly SessionCatalogueProjection[]; readonly active: boolean };

const BOTH_STATUSES: SessionCatalogueFilters["statuses"] = new Set(["ACTIVE", "ARCHIVED"]);
const NO_SELECTION: ReadonlySet<string> = new Set();

/** Programme de la routine pour le filtre : celui de son groupe (programme introuvable : « Sans programme », comme la liste). */
export function journalProgramKey(routine: Routine, programs: ReadonlyMap<string, Program>): string {
  return routine.programId !== undefined && routine.programId !== null && programs.has(routine.programId) ? routine.programId : JOURNAL_NO_PROGRAM_OPTION;
}

/** Filtres posés hors Statut (le Statut est porté à part, jamais vide) : nombre de valeurs choisies — bouton filtre plein dès 1. */
export function countJournalFilters(filters: SessionCatalogueFilters): number {
  return countActiveSessionFilters({ ...filters, statuses: new Set() });
}

/** Programme, puis critères des séances : une séance de la routine les porte tous ; aucun critère : retenue. */
export function matchesJournalFilters(candidate: JournalCandidate, filters: SessionCatalogueFilters, programs: ReadonlyMap<string, Program>): boolean {
  const programIds = filters.programIds;
  if (programIds !== undefined && programIds.size > 0 && !programIds.has(journalProgramKey(candidate.routine, programs))) return false;
  const { programIds: _programs, ...criteria } = filters;
  if (countJournalFilters(criteria) === 0) return true;
  // Le Statut porte sur la routine (D-540), jamais sur ses séances.
  const sessionFilters = { ...criteria, statuses: BOTH_STATUSES };
  return candidate.sessions.some((session) => matchesSessionFilters(session, sessionFilters));
}

const hasStatus = (candidate: JournalCandidate, status: JournalStatus) => candidate.active === (status === "ACTIVE");

/** Routines affichées : Statut, recherche et filtres. */
export function visibleJournal(
  candidates: readonly JournalCandidate[],
  status: JournalStatus,
  query: string,
  filters: SessionCatalogueFilters,
  programs: ReadonlyMap<string, Program>,
): JournalCandidate[] {
  return candidates.filter(
    (candidate) => hasStatus(candidate, status) && matchesJournalQuery(candidate.routine, candidate.sessions, query) && matchesJournalFilters(candidate, filters, programs),
  );
}

/** Valeurs choisies d'une dimension (Statut : la valeur choisie). */
export function journalDimensionSelection(filters: SessionCatalogueFilters, status: JournalStatus, dimension: JournalDimension): ReadonlySet<string> {
  if (dimension === "status") return new Set([status]);
  if (dimension === "programs") return filters.programIds ?? NO_SELECTION;
  return sessionDimensionSelection(filters, dimension);
}

/** Filtres avec la sélection d'une dimension remplacée (vide : effacée) ; le Statut n'est pas un filtre (`status` à part). */
export function withJournalDimension(filters: SessionCatalogueFilters, dimension: Exclude<JournalDimension, "status">, selection: ReadonlySet<string>): SessionCatalogueFilters {
  if (dimension === "programs") return { ...filters, programIds: selection };
  return withSessionDimension(filters, dimension, selection);
}

export type JournalFilterTexts = {
  readonly statusLabel: string;
  readonly statusValues: Readonly<Record<JournalStatus, string>>;
  readonly programLabel: string;
  readonly noProgram: string;
  readonly labels: Readonly<Record<SessionDimension, string>>;
  readonly clearPill: (label: string) => string;
  /** D-731 : pastille Format, option « Uniquement ces formats » active ; absent : libellé d'avant. */
  readonly onlyFormats?: OnlyFormatsPillTexts;
};

/**
 * Programmes proposés : ceux des routines du Statut choisi, dans l'ordre des groupes de la liste (date de début la plus récente d'abord),
 * les programmes déjà choisis gardés, puis « Sans programme ».
 */
export function journalProgramGroups(
  candidates: readonly JournalCandidate[],
  status: JournalStatus,
  filters: SessionCatalogueFilters,
  programs: ReadonlyMap<string, Program>,
  noProgram: string,
): readonly DimensionGroup[] {
  const shown = groupJournalByProgram(
    candidates.filter((candidate) => hasStatus(candidate, status)).map((candidate) => candidate.routine),
    programs,
  ).flatMap((group) => (group.program === null ? [] : [{ id: group.program.id, label: group.program.name }]));
  const shownIds = new Set(shown.map((value) => value.id));
  const kept = [...(filters.programIds ?? NO_SELECTION)]
    .filter((id) => id !== JOURNAL_NO_PROGRAM_OPTION && !shownIds.has(id) && programs.has(id))
    .map((id) => ({ id, label: programs.get(id)!.name }));
  return [{ id: "all", label: "", values: [...shown, ...kept, { id: JOURNAL_NO_PROGRAM_OPTION, label: noProgram }] }];
}

/** Groupes d'une dimension : Statut (Actives, Terminées), Programme, puis ceux du catalogue des Séances. */
export function journalDimensionGroups(
  dimension: JournalDimension,
  referentials: DimensionReferentials,
  candidates: readonly JournalCandidate[],
  status: JournalStatus,
  filters: SessionCatalogueFilters,
  programs: ReadonlyMap<string, Program>,
  texts: JournalFilterTexts,
): readonly DimensionGroup[] {
  if (dimension === "status")
    return [{ id: "all", label: "", values: (["ACTIVE", "ARCHIVED"] as const).map((value) => ({ id: value, label: texts.statusValues[value] })) }];
  if (dimension === "programs") return journalProgramGroups(candidates, status, filters, programs, texts.noProgram);
  return sessionDimensionGroups(dimension, referentials);
}

/** Pastilles dans l'ordre de D-725 ; Statut toujours renseigné, sans croix. */
export function journalDimensionPills(
  referentials: DimensionReferentials,
  candidates: readonly JournalCandidate[],
  status: JournalStatus,
  filters: SessionCatalogueFilters,
  programs: ReadonlyMap<string, Program>,
  texts: JournalFilterTexts,
): readonly DimensionPillSpec[] {
  return JOURNAL_DIMENSIONS.map((dimension) => {
    if (dimension === "status") return { key: dimension, label: texts.statusLabel, activeLabel: texts.statusValues[status], clearLabel: "", clearable: false };
    const label = dimension === "programs" ? texts.programLabel : texts.labels[dimension];
    const selection = journalDimensionSelection(filters, status, dimension);
    const groups = selection.size === 0 ? [] : journalDimensionGroups(dimension, referentials, candidates, status, filters, programs, texts);
    const chosen = [...new Set(groups.flatMap((group) => group.values.filter((value) => selection.has(value.id)).map((value) => value.label)))];
    const activeLabel = dimension === "formats" ? formatPillLabel(chosen, isOnlyMovementFormats(filters), texts.onlyFormats) : dimensionPillLabel(chosen);
    return { key: dimension, label, activeLabel, clearLabel: texts.clearPill(label) };
  });
}

/**
 * Chiffres d'un menu, en routines, par facettes : pour chaque option, routines qui la portent, la recherche, le Statut et les filtres des
 * AUTRES dimensions appliqués (Statut : chaque statut, la recherche et tous les filtres appliqués).
 */
export function journalOptionCounts(
  candidates: readonly JournalCandidate[],
  status: JournalStatus,
  query: string,
  filters: SessionCatalogueFilters,
  programs: ReadonlyMap<string, Program>,
  dimension: JournalDimension,
  optionIds: readonly string[],
): ReadonlyMap<string, number> {
  const searched = candidates.filter((candidate) => matchesJournalQuery(candidate.routine, candidate.sessions, query));
  if (dimension === "status")
    return new Map(
      optionIds.map((id) => [id, searched.filter((candidate) => hasStatus(candidate, id as JournalStatus) && matchesJournalFilters(candidate, filters, programs)).length] as const),
    );
  const ofStatus = searched.filter((candidate) => hasStatus(candidate, status));
  return new Map(
    optionIds.map((id) => {
      const own = optionCountFilters(filters, dimension, id, journalDimensionSelection(filters, status, dimension), (next, selection) => withJournalDimension(next, dimension, selection));
      return [id, ofStatus.filter((candidate) => matchesJournalFilters(candidate, own, programs)).length] as const;
    }),
  );
}

/** Menu d'une dimension : puces « Nom · N » (N : routines) ; Format : couleur du format, comme au catalogue des Séances. */
export function journalDimensionMenu(groups: readonly DimensionGroup[], dimension: JournalDimension, counts: ReadonlyMap<string, number>): readonly DimensionMenuGroup[] {
  return groups.map((group) => ({
    id: group.id,
    label: group.label,
    ...familyDot(dimension, group.id),
    options: group.values.map((value) => ({
      id: value.id,
      label: value.label,
      count: counts.get(value.id) ?? 0,
      ...(dimension === "formats" ? { color: catalogueFormatColor(value.id as CatalogueMovementFormat) } : {}),
    })),
  }));
}
