import { formatPhraseDuration } from "@/domain/activities/durationFormat";
import { formatLocalDate, occurrenceInstant, type LocalDate, type LocalTime } from "@/domain/planning/Routine";
import type { AgendaExecution, OccurrenceExecution } from "@/domain/planning/occurrenceExecutions";
import type { Occurrence, OccurrenceContent } from "@/domain/planning/occurrences";
import { formatAgendaTime, sessionsDurationLabel } from "@/features/planning/agendaFormat";
import type { AgendaStatus } from "@/features/planning/RoutineAgendaCard";
import type { SessionSnapshot } from "@/domain/sessions/sessionSnapshot";
import { projectSnapshotForCatalogue, type CatalogueCategoryRef, type SessionCatalogueProjection } from "@/features/sessions/sessionCatalogueProjection";

/**
 * Agenda centré sur les Séances (D-553, 21/11/2026 ; spécification « Agenda centré sur les Séances, Journal et filtre », § 1
 * à § 5 et arbitrages 1 à 9 ; Figma « P-Calendrier — Semaine — Séances, parcours et hors planification (proposition B — lien
 * fin) » `12906:47`). Calcul pur des cartes, sans rendu :
 *
 * - une carte par Séance : planifiée, exécutée, ou Exécution « Hors planification » (lancée hors Agenda sans créneau
 *   éligible) ; titre = nom de la Séance (nom de l'instantané pour une Séance exécutée), jamais celui de la Routine ;
 * - parcours (occurrence à plusieurs Séances) : un groupe, sous le jour du créneau (arbitrage 2, passage de minuit compris),
 *   avec la ligne « Ⓟ nom de la Routine » ; une Routine à une Séance n'a ni ligne ni lien ; contre-recette du 23/11/2026
 *   (constat i) : une Routine à plusieurs Séances est un parcours à chaque créneau, même réduit à une Séance par la rotation ;
 * - heure : Séance exécutée → heure réelle de démarrage ; première Séance non exécutée → heure prévue ; Séance suivante non
 *   exécutée d'un parcours → « — » ; durée estimée avant l'exécution, réelle après ;
 * - Séance seule exécutée : carte placée à sa date et heure réelles (heure prévue conservée dans l'occurrence) ;
 * - statut par Séance seulement, jamais de statut de parcours ;
 * - actions : première Séance d'un créneau non commencé → « Démarrer » / « Rattraper » la chaîne complète (D-534, inchangé) ;
 *   Séance suivante d'un parcours non lancé → aucune ; Séance non exécutée d'un créneau commencé → « Rattraper » pour elle
 *   seule jusqu'au créneau suivant de la routine (10 jours pour le dernier), puis « Expirée » (arbitrage 8).
 *
 * D-714 (Hermann, 23/12/2026) : deux listes calculées par la même fonction (`view`).
 * - **Agenda** (`"agenda"`) — ce qui est prévu, à la date prévue : créneaux à venir, exécutés ou non, et créneaux passés encore
 *   exécutables (rattrapage) jusqu'à leur expiration ; une Séance exécutée y reste sur son créneau (séance seule comme parcours),
 *   avec « faite le <date> » quand elle l'a été avant le jour du créneau ; plus d'Exécution hors planification.
 * - **Historique** (`"history"`) — ce qui s'est passé, à la date réelle : Séances exécutées au jour et à l'heure de leur lancement
 *   (« prévue le <date> » pour une Séance faite avant le jour de son créneau), créneaux expirés sans exécution à leur date prévue,
 *   Exécutions hors planification ; un parcours est groupé au jour de son lancement (passage de minuit compris).
 * [D-553 : « Séance seule exécutée : carte placée à sa date et heure réelles » et « parcours sous le jour du créneau » dans une seule
 * liste — remplacé le 23/12/2026 par D-714.]
 *
 * [Choix techniques : ordre des cartes d'un parcours = ordre des Séances du créneau ; groupe d'un parcours placé à l'heure de sa
 * première carte ; durée réelle = fin − début de l'Exécution (pauses comprises) ; Exécution non terminée : la carte reste non
 * exécutée et aucune carte « Hors planification » n'est montrée tant qu'elle n'est pas terminée.]
 */

export type AgendaCardAction = "START_CHAIN" | "CATCH_UP_ONE" | null;

export type AgendaCard = {
  readonly key: string;
  /** Carte d'une Séance planifiée ; `false` : Exécution hors planification. */
  readonly planned: boolean;
  readonly sessionId: string | null;
  readonly title: string;
  readonly projection: SessionCatalogueProjection | undefined;
  /** Jour sous lequel la carte apparaît. */
  readonly day: LocalDate;
  /** « 8h00 », ou « — » pour une Séance suivante non exécutée d'un parcours. */
  readonly timeLabel: string;
  /** Heure de tri `HH:MM` (réelle si exécutée, prévue sinon). */
  readonly sortTime: LocalTime;
  readonly duration: string;
  readonly status: AgendaStatus;
  readonly action: AgendaCardAction;
  readonly executed: boolean;
  /** D-714 précisé (26/12/2026) : Exécution d'une carte exécutée (valeurs exécutées du détail déplié de l'Historique). */
  readonly executionId?: string;
  /** Séance planifiée : occurrence, rang dans la chaîne (à partir de 1) et rang dans la liste des séances de l'occurrence. */
  readonly occurrence?: Occurrence;
  readonly position?: number;
  readonly sessionIndex?: number;
  /**
   * D-568 / RM-276 : trace d'une Séance (ou de tout le créneau) supprimée depuis l'Agenda — carte grise « Supprimée », à l'heure
   * prévue ; `restorable` : « Rétablir » proposé au glisser tant que la date n'est pas passée.
   */
  readonly deleted?: boolean;
  readonly restorable?: boolean;
  /**
   * D-560 (22/11/2026), développé le 23/11/2026 — Hermann : « les deux concepts se rejoignent, une séance exécutée ou à exécuter
   * hors routine » : créneau hors de la répétition d'une routine — ajouté à la main (RM-273, occurrence `added`) ou créneau unique
   * d'une routine sans répétition (bouton flottant de l'Agenda, D-559 ; Hermann, 23/11/2026 : « Oui. C'est le même concept »).
   * Heure marquée d'une petite astérisque, comme une Exécution hors planification (`planned: false`) ; trace « Supprimée »
   * comprise. [Créneau unique non marqué (D-560, choix de Claude) — remplacé le 23/11/2026]
   */
  readonly addedSlot?: true;
  /** D-714 : Agenda — jour réel d'une Séance faite avant le jour de son créneau (« Faite le <date> à <heure> »). */
  readonly doneOn?: LocalDate;
  /** Heure réelle de `doneOn` : la carte porte alors l'heure prévue (Hermann, 23/12/2026, maquette). [Heure réelle — remplacé.] */
  readonly doneTime?: LocalTime;
  /** D-714 : Historique — jour prévu d'une Séance faite avant le jour de son créneau (« prévue le <date> »). */
  readonly plannedOn?: LocalDate;
  /**
   * D-718 (Hermann, 27/12/2026 : « la séance archivée reste dans les créneaux à venir, grisée, avec la mention « archivée ». Au
   * lancement du parcours, elle est sautée ») : Séance archivée non exécutée — carte grisée, sans action, hors de la chaîne.
   */
  readonly archived?: true;
};

/** D-714 : liste calculée — Agenda (prévu, date prévue) ou Historique (passé, date réelle). */
export type AgendaListView = "agenda" | "history";

export type AgendaGroup = {
  readonly key: string;
  readonly day: LocalDate;
  readonly sortTime: LocalTime;
  /** Routine du groupe ; `null` : Exécution hors planification. */
  readonly routineId: string | null;
  /** Parcours : plusieurs Séances dans l'occurrence (ligne « Ⓟ » et lien). */
  readonly parcours: boolean;
  readonly cards: readonly AgendaCard[];
};

const BUSINESS_STATUS: Readonly<Record<"COMPLETED" | "PARTIAL" | "INTERRUPTED", AgendaStatus>> = {
  COMPLETED: "COMPLETED",
  PARTIAL: "PARTIAL",
  INTERRUPTED: "STOPPED",
};

/** Date et heure locales d'un instant ISO. */
function localParts(iso: string): { readonly day: LocalDate; readonly time: LocalTime } {
  const date = new Date(iso);
  return { day: formatLocalDate(date), time: `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}` };
}

function realDuration(execution: AgendaExecution): string | null {
  if (execution.endedAt === null) return null;
  const seconds = Math.max(0, Math.round((new Date(execution.endedAt).getTime() - new Date(execution.startedAt).getTime()) / 1000));
  return formatPhraseDuration(seconds);
}

/** Exécutions liées connues seulement par le lien (sans liste complète) : forme minimale. */
export function mergeAgendaExecutions(all: readonly AgendaExecution[], linked: readonly OccurrenceExecution[]): AgendaExecution[] {
  const known = new Set(all.map((execution) => execution.executionId));
  return [
    ...all,
    ...linked
      .filter((execution) => !known.has(execution.executionId))
      .map((execution) => ({
        executionId: execution.executionId,
        sessionId: execution.sessionId ?? null,
        sessionName: "",
        startedAt: execution.startedAt,
        endedAt: null,
        businessStatus: execution.businessStatus,
        link: { routineId: execution.routineId, occurrenceKey: execution.occurrenceKey, rank: execution.rank },
      })),
  ];
}

/**
 * Exécution terminée de chaque Séance d'une occurrence : par Séance (identifiant) puis par rang, pour ne pas confondre deux
 * fois la même Séance ; la plus récente fait foi. `cards[i]` : Séance et rang dans la chaîne.
 */
function matchExecutions(
  slots: readonly { readonly sessionId: string; readonly position: number }[],
  executions: readonly AgendaExecution[],
): (AgendaExecution | undefined)[] {
  const finished = [...executions].filter((execution) => execution.businessStatus !== null).sort((a, b) => (a.startedAt < b.startedAt ? 1 : -1));
  const used = new Set<string>();
  const result: (AgendaExecution | undefined)[] = slots.map(() => undefined);
  const take = (index: number, predicate: (execution: AgendaExecution) => boolean) => {
    const found = finished.find((execution) => !used.has(execution.executionId) && predicate(execution));
    if (found === undefined) return;
    used.add(found.executionId);
    // Les autres Exécutions de la même Séance et du même rang (rejouée) ne créent pas d'autre carte.
    for (const other of finished) if (other.sessionId === found.sessionId && other.link?.rank === found.link?.rank) used.add(other.executionId);
    result[index] = found;
  };
  slots.forEach((slot, index) => take(index, (execution) => execution.sessionId === slot.sessionId && execution.link?.rank === slot.position));
  slots.forEach((slot, index) => {
    if (result[index] === undefined) take(index, (execution) => execution.sessionId === slot.sessionId);
  });
  // Données sans Séance connue (liens antérieurs) : par rang.
  slots.forEach((slot, index) => {
    if (result[index] === undefined) take(index, (execution) => (execution.sessionId === null || execution.sessionId === undefined) && execution.link?.rank === slot.position);
  });
  return result;
}

export type AgendaBuildInput = {
  readonly occurrences: readonly Occurrence[];
  readonly executions: readonly AgendaExecution[];
  readonly projections: ReadonlyMap<string, SessionCatalogueProjection>;
  /** Séance encore proposée (active) ; une Séance exécutée reste montrée même si elle ne l'est plus (historique). */
  readonly isPlannable: (sessionId: string) => boolean;
  /**
   * D-718 : Séance archivée, montrée grisée « archivée » à sa place dans le créneau (sautée au lancement). Absent : aucune — une
   * Séance non proposée reste masquée (Plan, programme).
   */
  readonly isArchived?: (sessionId: string) => boolean;
  /** Filtre par routine (D-539) ; `null` : sans filtre. Filtre actif : Exécutions hors planification masquées. */
  readonly routineFilter: ReadonlySet<string> | null;
  readonly now: number;
  /**
   * Recette du 22/11/2026 (constat b) : Séance telle qu'exécutée, par Exécution (instantané) ; une carte exécutée la montre au
   * lieu de la Séance actuelle du Catalogue. Absente : Séance du Catalogue.
   */
  readonly executionProjections?: ReadonlyMap<string, SessionCatalogueProjection>;
  /**
   * Contre-recette du 23/11/2026 (constat i) : routines à plusieurs Séances. Leur créneau est un parcours même quand la rotation
   * n'y joue qu'une Séance. Absent : parcours selon les seules Séances du créneau.
   */
  readonly parcoursRoutines?: ReadonlySet<string>;
  /** D-568 / RM-276 : créneaux entièrement supprimés avec trace (`PlanningService.agendaData`). Absent : aucun. */
  readonly deletedOccurrences?: readonly Occurrence[];
  /**
   * D-560 (22/11/2026), développé le 23/11/2026 : routines sans répétition (créneau unique, D-559) — leurs créneaux sont marqués
   * hors répétition (`addedSlot`). Absent : seuls les créneaux ajoutés à la main (`added`) le sont.
   */
  readonly singleSlotRoutines?: ReadonlySet<string>;
  /**
   * D-714 : liste calculée. Absent : toutes les cartes à leur placement D-553 (Séance exécutée à sa date réelle, parcours sous le
   * jour du créneau, hors planification compris) — calcul du Plan (frise à la date réelle, D-706), inchangé.
   */
  readonly view?: AgendaListView;
};

/**
 * Projections des Séances exécutées (recette du 23/11/2026) : une par instantané, calculée une seule fois (l'instantané, lu une
 * fois par le service, est le même objet d'un chargement à l'autre).
 */
const snapshotProjectionCache = new WeakMap<SessionSnapshot, SessionCatalogueProjection>();

export function executedProjections(
  snapshots: ReadonlyMap<string, SessionSnapshot>,
  categories: ReadonlyMap<string, CatalogueCategoryRef>,
): ReadonlyMap<string, SessionCatalogueProjection> {
  const result = new Map<string, SessionCatalogueProjection>();
  for (const [id, snapshot] of snapshots) {
    let projection = snapshotProjectionCache.get(snapshot);
    if (projection === undefined) {
      projection = projectSnapshotForCatalogue(snapshot, categories);
      snapshotProjectionCache.set(snapshot, projection);
    }
    result.set(id, projection);
  }
  return result;
}

/** Groupes de l'Agenda, par jour, dans l'ordre chronologique. */
export function buildAgendaGroups(input: AgendaBuildInput): Map<LocalDate, AgendaGroup[]> {
  const { occurrences, executions, projections, isPlannable, routineFilter, now } = input;
  const history = input.view === "history";
  const legacy = input.view === undefined;
  const executed = (execution: AgendaExecution | undefined) => (execution === undefined ? undefined : input.executionProjections?.get(execution.executionId));
  const byOccurrence = new Map<string, AgendaExecution[]>();
  for (const execution of executions) {
    if (execution.link === null) continue;
    const key = `${execution.link.routineId}|${execution.link.occurrenceKey}`;
    byOccurrence.set(key, [...(byOccurrence.get(key) ?? []), execution]);
  }
  const groups: AgendaGroup[] = [];
  // D-568 : « Rétablir » tant que la date n'est pas passée (comparaison au jour).
  const today = formatLocalDate(new Date(now));
  // D-560 (22/11/2026), développé le 23/11/2026 : créneau hors de la répétition (ajouté à la main ou créneau unique).
  const outsideRepetition = (occurrence: Occurrence) => occurrence.added === true || input.singleSlotRoutines?.has(occurrence.routineId) === true;
  /** Cartes « Supprimée » des Séances supprimées avec trace d'une occurrence, à l'heure prévue, dans l'ordre du créneau. */
  const traceCards = (occurrence: Occurrence, occurrenceKey: string, parcours: boolean): AgendaCard[] =>
    occurrence.sessions
      .flatMap((session, rank) => (session.deleted === true && isPlannable(session.sessionId) && projections.has(session.sessionId) ? [{ session, rank }] : []))
      .map(({ session, rank }, index) => {
        const projection = projections.get(session.sessionId);
        return {
          key: parcours ? `${occurrenceKey}|s${rank}` : occurrenceKey,
          planned: true,
          sessionId: session.sessionId,
          title: projection?.name ?? "",
          projection,
          day: occurrence.date,
          timeLabel: index === 0 ? formatAgendaTime(occurrence.time) : "—",
          sortTime: occurrence.time,
          duration: projection !== undefined ? sessionsDurationLabel([projection]) : "",
          status: "DELETED" as const,
          action: null,
          executed: false,
          occurrence,
          sessionIndex: rank,
          deleted: true,
          restorable: occurrence.date >= today,
          ...(outsideRepetition(occurrence) ? { addedSlot: true as const } : {}),
        };
      });

  for (const occurrence of occurrences) {
    if (routineFilter !== null && !routineFilter.has(occurrence.routineId)) continue;
    const occurrenceKey = `${occurrence.routineId}|${occurrence.key}`;
    const linked = byOccurrence.get(occurrenceKey) ?? [];
    // Rang dans la chaîne : séances jouées de l'occurrence, dans l'ordre (comme « Démarrer », D-534). D-718 : une Séance archivée
    // est sautée au lancement — elle n'a pas de rang (0) et ne décale pas celui des suivantes.
    const archivedAt = (sessionId: string) => input.isArchived?.(sessionId) === true && projections.has(sessionId);
    let rank = 0;
    const slots = occurrence.contents.map((content) => ({ content, sessionId: content.sessionId, position: archivedAt(content.sessionId) ? 0 : ++rank }));
    const matched = matchExecutions(slots, linked);
    const shown = slots
      .map((slot, index) => ({ ...slot, execution: matched[index] }))
      .filter((slot) => slot.execution !== undefined || (isPlannable(slot.sessionId) && projections.has(slot.sessionId)) || archivedAt(slot.sessionId));
    if (shown.length === 0) continue;
    // Statut du créneau pour les Séances non exécutées (D-536 point 5, D-540).
    const planned = occurrenceInstant(occurrence.date, occurrence.time).getTime();
    const slotStatus: AgendaStatus = planned >= now ? "UPCOMING" : occurrence.expired ? "EXPIRED" : "MISSED";
    // Parcours : occurrence à plusieurs Séances, désactivées comprises — une Séance supprimée seule laisse la ligne « Ⓟ » tant
    // qu'une carte reste (arbitrage 9).
    // Contre-recette du 23/11/2026 (constat i — Hermann : « Un parcours avec deux séances, une séance exécutée une fois sur deux.
    // Dans l'agenda, une fois sur deux on affiche le parcours avec deux séances, et une fois sur deux uniquement la séance. Il faut
    // afficher le parcours à chaque fois, une fois sur deux avec une séance et l'autre fois avec deux séances. ») : une routine à
    // plusieurs Séances est un parcours à chaque créneau, même réduit à une Séance par la rotation.
    const parcours = occurrence.sessions.length > 1 || input.parcoursRoutines?.has(occurrence.routineId) === true;
    const marked = outsideRepetition(occurrence);
    const active = shown
      .map(({ content, sessionId, position, execution }) =>
        execution === undefined && position === 0
          ? archivedCard({ occurrence, occurrenceKey, content, sessionId, projection: projections.get(sessionId), parcours, slotStatus })
          : plannedCard({ occurrence, occurrenceKey, content, sessionId, position, execution, projection: executed(execution) ?? projections.get(sessionId), parcours, slotStatus, now }),
      )
      .map((card) => (marked ? { ...card, addedSlot: true as const } : card));
    // D-568 / RM-276 : parcours — trace par Séance supprimée depuis l'Agenda, à son rang dans le créneau.
    const traces = parcours ? traceCards(occurrence, occurrenceKey, true) : [];
    const cards =
      traces.length === 0
        ? active
        : [...active, ...traces]
            .sort((a, b) => (a.sessionIndex ?? 0) - (b.sessionIndex ?? 0))
            .map((card, index) => (card.deleted === true ? { ...card, timeLabel: index === 0 ? formatAgendaTime(occurrence.time) : "—" } : card));
    if (legacy) {
      if (!parcours) {
        const card = cards[0]!;
        groups.push({ key: `${occurrenceKey}`, day: card.day, sortTime: card.sortTime, routineId: occurrence.routineId, parcours: false, cards });
        continue;
      }
      // Arbitrage 2 : les cartes d'un parcours restent groupées sous le jour du créneau, chacune à son heure.
      const grouped = cards.map((card) => ({ ...card, day: occurrence.date }));
      groups.push({ key: occurrenceKey, day: occurrence.date, sortTime: grouped[0]!.sortTime, routineId: occurrence.routineId, parcours: true, cards: grouped });
      continue;
    }
    if (history) {
      // D-714 : Historique — Séances exécutées (date réelle) et Séances expirées sans exécution (date prévue) ; ni Séance encore
      // exécutable, ni trace « Supprimée ».
      const past = active
        .filter((card) => card.executed || card.status === "EXPIRED")
        .map((card) => (card.executed && card.day < occurrence.date ? { ...card, plannedOn: occurrence.date } : card));
      if (past.length === 0) continue;
      if (!parcours) {
        const card = past[0]!;
        groups.push({ key: occurrenceKey, day: card.day, sortTime: card.sortTime, routineId: occurrence.routineId, parcours: false, cards: past });
        continue;
      }
      // Parcours : groupé au jour du lancement (première Séance exécutée), passage de minuit compris ; sans exécution, jour prévu.
      const launched = past.filter((card) => card.executed).sort((a, b) => (a.day === b.day ? (a.sortTime < b.sortTime ? -1 : 1) : a.day < b.day ? -1 : 1))[0];
      const day = launched?.day ?? occurrence.date;
      const grouped = past.map((card) => ({ ...card, day }));
      groups.push({ key: occurrenceKey, day, sortTime: launched?.sortTime ?? grouped[0]!.sortTime, routineId: occurrence.routineId, parcours: true, cards: grouped });
      continue;
    }
    // D-714 : Agenda — créneau à venir, ou passé encore exécutable (Séance à venir ou à rattraper) ; sinon, seules ses traces
    // « Supprimée » encore rétablissables restent (D-568). Chaque carte reste sous le jour du créneau, Séance seule comprise.
    // [Recette du 25/12/2026 (ligne d714-expire) : traces passées gardées dans l'Agenda — remplacé ; une trace dont la date est
    // passée n'est plus prévue (D-714) ; limite = celle de « Rétablir » (D-568), interprétation.]
    const pending = planned >= now || active.some((card) => !card.executed && (card.status === "UPCOMING" || card.status === "MISSED"));
    const listed = (pending ? cards : cards.filter((card) => card.deleted === true && card.restorable === true)).map((card) =>
      !card.executed
        ? card
        : card.day < occurrence.date
          ? { ...card, day: occurrence.date, doneOn: card.day, doneTime: card.sortTime, timeLabel: parcours && (card.position ?? 1) > 1 ? "—" : formatAgendaTime(occurrence.time) }
          : { ...card, day: occurrence.date },
    );
    if (listed.length === 0) continue;
    if (!parcours) {
      const card = listed[0]!;
      groups.push({ key: `${occurrenceKey}`, day: occurrence.date, sortTime: card.executed ? occurrence.time : card.sortTime, routineId: occurrence.routineId, parcours: false, cards: listed });
      continue;
    }
    // Arbitrage 2 : les cartes d'un parcours restent groupées sous le jour du créneau, chacune à son heure.
    groups.push({ key: occurrenceKey, day: occurrence.date, sortTime: occurrence.time, routineId: occurrence.routineId, parcours: true, cards: listed });
  }

  // D-568 / RM-276 : créneaux entièrement supprimés avec trace — carte grise à l'heure prévue ; parcours : toutes ses Séances
  // supprimées, le créneau entier apparaît supprimé (ligne « Ⓟ » et cartes). D-714 (recette du 25/12/2026) : Agenda — seulement
  // tant que la date n'est pas passée (« Rétablir », D-568) ; le Plan (sans `view`) garde toutes les traces (D-586).
  for (const occurrence of history ? [] : (input.deletedOccurrences ?? [])) {
    if (routineFilter !== null && !routineFilter.has(occurrence.routineId)) continue;
    if (input.view === "agenda" && occurrence.date < today) continue;
    const occurrenceKey = `${occurrence.routineId}|${occurrence.key}`;
    const parcours = occurrence.sessions.length > 1 || input.parcoursRoutines?.has(occurrence.routineId) === true;
    const cards = traceCards(occurrence, occurrenceKey, parcours);
    if (cards.length === 0) continue;
    groups.push({ key: occurrenceKey, day: occurrence.date, sortTime: occurrence.time, routineId: occurrence.routineId, parcours, cards: parcours ? cards : cards.slice(0, 1) });
  }

  // § 4 : Exécutions hors planification, à leur heure réelle ; masquées quand un filtre par routine est actif (§ 5).
  // D-714 : Historique seulement.
  if (routineFilter === null && !(input.view === "agenda")) {
    for (const execution of executions) {
      if (execution.link !== null || execution.businessStatus === null) continue;
      const { day, time } = localParts(execution.startedAt);
      const projection = executed(execution) ?? (execution.sessionId !== null ? projections.get(execution.sessionId) : undefined);
      groups.push({
        key: `free|${execution.executionId}`,
        day,
        sortTime: time,
        routineId: null,
        parcours: false,
        cards: [
          {
            key: `free|${execution.executionId}`,
            planned: false,
            sessionId: execution.sessionId,
            title: execution.sessionName !== "" ? execution.sessionName : (projection?.name ?? ""),
            projection,
            day,
            timeLabel: formatAgendaTime(time),
            sortTime: time,
            duration: realDuration(execution) ?? (projection !== undefined ? sessionsDurationLabel([projection]) : ""),
            status: BUSINESS_STATUS[execution.businessStatus],
            action: null,
            executed: true,
            executionId: execution.executionId,
          },
        ],
      });
    }
  }

  const byDay = new Map<LocalDate, AgendaGroup[]>();
  for (const group of groups) byDay.set(group.day, [...(byDay.get(group.day) ?? []), group]);
  // Ordre chronologique partout (Hermann, 23/12/2026). [Historique du plus récent au plus ancien — remplacé.]
  for (const list of byDay.values()) list.sort((a, b) => (a.sortTime === b.sortTime ? 0 : a.sortTime < b.sortTime ? -1 : 1));
  return byDay;
}

/**
 * D-718 : Séance archivée d'un créneau, non exécutée — grisée « archivée », aucune action ; elle ne se rattrape pas (expirée une fois
 * l'heure passée, choix technique : elle ne fait pas d'un jour passé un jour « À rattraper »). Heure « — » : la première Séance
 * jouée porte l'heure du créneau.
 */
function archivedCard({
  occurrence,
  occurrenceKey,
  content,
  sessionId,
  projection,
  parcours,
  slotStatus,
}: {
  readonly occurrence: Occurrence;
  readonly occurrenceKey: string;
  readonly content: OccurrenceContent;
  readonly sessionId: string;
  readonly projection: SessionCatalogueProjection | undefined;
  readonly parcours: boolean;
  readonly slotStatus: AgendaStatus;
}): AgendaCard {
  return {
    key: parcours ? `${occurrenceKey}|a${content.rank}` : occurrenceKey,
    planned: true,
    sessionId,
    projection,
    occurrence,
    position: 0,
    sessionIndex: content.rank,
    title: projection?.name ?? "",
    day: occurrence.date,
    timeLabel: parcours ? "—" : formatAgendaTime(occurrence.time),
    sortTime: occurrence.time,
    duration: projection !== undefined ? sessionsDurationLabel([projection]) : "",
    status: slotStatus === "UPCOMING" ? "UPCOMING" : "EXPIRED",
    action: null,
    executed: false,
    archived: true,
  };
}

function plannedCard({
  occurrence,
  occurrenceKey,
  content,
  sessionId,
  position,
  execution,
  projection,
  parcours,
  slotStatus,
  now,
}: {
  readonly occurrence: Occurrence;
  readonly occurrenceKey: string;
  readonly content: OccurrenceContent;
  readonly sessionId: string;
  readonly position: number;
  readonly execution: AgendaExecution | undefined;
  readonly projection: SessionCatalogueProjection | undefined;
  readonly parcours: boolean;
  readonly slotStatus: AgendaStatus;
  readonly now: number;
}): AgendaCard {
  const base = {
    // Routine à une Séance : clé de l’occurrence (identifiants inchangés) ; parcours : clé de l’occurrence et rang.
    key: parcours ? `${occurrenceKey}|${position}` : occurrenceKey,
    planned: true,
    sessionId,
    projection,
    occurrence,
    position,
    sessionIndex: content.rank,
  } as const;
  if (execution !== undefined && execution.businessStatus !== null) {
    // Séance exécutée : heure réelle de démarrage, à sa date réelle ; durée réelle ; nom de l'instantané.
    const { day, time } = localParts(execution.startedAt);
    return {
      ...base,
      title: execution.sessionName !== "" ? execution.sessionName : (projection?.name ?? ""),
      day,
      timeLabel: formatAgendaTime(time),
      sortTime: time,
      duration: realDuration(execution) ?? (projection !== undefined ? sessionsDurationLabel([projection]) : ""),
      status: BUSINESS_STATUS[execution.businessStatus],
      action: null,
      executed: true,
      executionId: execution.executionId,
    };
  }
  const estimated = projection !== undefined ? sessionsDurationLabel([projection]) : "";
  const common = {
    ...base,
    title: projection?.name ?? "",
    day: occurrence.date,
    // Première Séance : heure prévue ; Séance suivante non exécutée d'un parcours : « — » (jamais un vide ni une heure calculée).
    timeLabel: parcours && position > 1 ? "—" : formatAgendaTime(occurrence.time),
    sortTime: occurrence.time,
    duration: estimated,
    executed: false,
  };
  if (occurrence.started) {
    // Arbitrage 8 : créneau commencé — la Séance non exécutée se rattrape seule, jusqu'au créneau suivant, puis « Expirée ».
    const expired = occurrence.catchUpEnd !== undefined && now >= occurrence.catchUpEnd;
    return { ...common, status: expired ? "EXPIRED" : "MISSED", action: expired ? null : "CATCH_UP_ONE" };
  }
  // Créneau non commencé : la première Séance lance la chaîne ; les suivantes n'ont aucune action (arbitrage 5).
  if (slotStatus === "EXPIRED") return { ...common, status: "EXPIRED", action: null };
  return { ...common, status: slotStatus, action: position === 1 ? "START_CHAIN" : null };
}
