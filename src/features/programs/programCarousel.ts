import type { FeedbackFeeling } from "@/domain/feedback/ExecutionFeedbackRepository";
import { daysBetween, formatLocalDate, parseLocalDate } from "@/domain/planning/Routine";
import type { ProgramExecutionFeedback } from "@/domain/programs/ProgramRepository";
import { painColor } from "@/features/execution/beforeSession";
import { fillTemplate } from "@/features/activities/movementChoicePresentation";
import { strings } from "@/shared/i18n";

import { formatHour } from "./programPresentation";
import { averageFeeling, lastAverage } from "./trackingAverages";
import type { ProgramNextSession, ProgramProgress } from "./ProgramService";

/**
 * Carrousel des programmes actifs (D-721 ; DSF « Programmes actifs en carrousel » du 24/12/2026 §2 ; Figma « PROG 7g » `15825:29106`) :
 * calculs du cadre « Tableau de bord & suivi » et de « Prochaine séance ».
 */

const t = strings.programs.carousel;

/** DSF §2 : une colonne par séance récente, 8 au plus, la plus ancienne à gauche. */
export const CAROUSEL_MAX_COLUMNS = 8;
/** Hauteur de la rangée des colonnes (Figma : 20). */
export const CAROUSEL_COLUMNS_HEIGHT = 20;

/**
 * Prompt du 24/12/2026 (proposition du DSF §3) : couleur de chaque niveau du ressenti (cinq valeurs de l'échelle de douleur).
 * D-724 (Hermann, 29/12/2026) : « Ressenti — couleurs alignées sur l'échelle de douleur » — Très bien case 0, Bien case 2, Neutre case 5,
 * Mal case 7, Très mal case 10 ; même palette pour le surlignage du ressenti choisi en fin de séance. [Mal #E87030 — remplacé.]
 */
export const FEELING_COLORS: Readonly<Record<FeedbackFeeling, string>> = {
  VERY_GOOD: "#2EA85C",
  GOOD: "#80B74B",
  NEUTRAL: "#FACC33",
  BAD: "#EE8F31",
  VERY_BAD: "#DB332E",
};

/**
 * Ordre des niveaux pour la hauteur des colonnes du ressenti : de Très mal (plus basse) à Très bien (plus haute). [Interprétation : le DSF
 * dit « même présentation en colonnes » sans fixer le sens ; À CLARIFIER.]
 */
const FEELING_RANK: Readonly<Record<FeedbackFeeling, number>> = { VERY_BAD: 0, BAD: 1, NEUTRAL: 2, GOOD: 3, VERY_GOOD: 4 };

export type DashboardColumn = { readonly key: string; readonly height: number; readonly color: string };

export type DashboardTracking =
  | {
      readonly kind: "PAIN";
      /**
       * Moyenne des mesures des colonnes, à une décimale ; `null` : aucune. Hermann, 28/12/2026 (harmonisation avec le tableau de bord) :
       * même règle que le ressenti. [Dernière mesure — remplacé.]
       */
      readonly value: number | null;
      /** Dernière mesure moins la première colonne affichée ; `null` : moins de deux colonnes [interprétation]. */
      readonly evolution: number | null;
      readonly columns: readonly DashboardColumn[];
    }
  | {
      readonly kind: "FEELING";
      /**
       * Hermann, 28/12/2026 (harmonisation avec le tableau de bord) : « Ressenti : … » = moyenne du ressenti des 8 séances des colonnes,
       * libellé le plus proche (`averageFeeling`, commun à la tuile Ressenti). [Ressenti de la dernière séance — remplacé.]
       */
      readonly value: FeedbackFeeling | null;
      readonly columns: readonly DashboardColumn[];
    };

/** Colonne sans mesure : grise, à la hauteur minimale. */
const EMPTY_COLUMN = { height: 4, color: "#D9DEEC" } as const;

/**
 * Hermann, 24/12/2026 (mêmes blocs avant et après le début) : toujours huit colonnes ; celles qui n'ont pas encore de mesure sont grises,
 * à droite [interprétation].
 */
export function dashboardColumns(columns: readonly DashboardColumn[]): readonly (DashboardColumn & { readonly empty: boolean })[] {
  const missing = Math.max(0, CAROUSEL_MAX_COLUMNS - columns.length);
  return [...columns.map((column) => ({ ...column, empty: false })), ...Array.from({ length: missing }, (_, index) => ({ ...EMPTY_COLUMN, key: `empty-${index}`, empty: true }))];
}

/** Figma : 2 → 10,8 ; 5 → 18 (pente 2,4). Ramené à la rangée de 20 sur toute l'échelle : 0 → 4, 10 → 20 [interprétation]. */
export function painColumnHeight(value: number): number {
  return 4 + 1.6 * value;
}

export function feelingColumnHeight(feeling: FeedbackFeeling): number {
  return 4 + 4 * FEELING_RANK[feeling];
}

/** Bloc de droite : douleur si le programme la suit, sinon ressenti (DSF §2). */
export function dashboardTracking(painTracking: boolean, feedbacks: readonly ProgramExecutionFeedback[]): DashboardTracking {
  if (painTracking) {
    const measured = feedbacks.filter((item) => item.painAfter !== null).slice(-CAROUSEL_MAX_COLUMNS);
    const values = measured.map((item) => item.painAfter!);
    const last = values.length === 0 ? null : values[values.length - 1]!;
    return {
      kind: "PAIN",
      value: lastAverage(values),
      evolution: values.length < 2 ? null : last! - values[0]!,
      columns: measured.map((item) => ({ key: item.executionId, height: painColumnHeight(item.painAfter!), color: painColor(item.painAfter!) })),
    };
  }
  // Hermann, 01/01/2027 : ressenti retiré pour une séance arrêtée — séances sans ressenti écartées.
  const recent = feedbacks.flatMap((item) => (item.feeling === null ? [] : [{ executionId: item.executionId, feeling: item.feeling }])).slice(-CAROUSEL_MAX_COLUMNS);
  return {
    kind: "FEELING",
    value: averageFeeling(recent.map((item) => item.feeling)),
    columns: recent.map((item) => ({ key: item.executionId, height: feelingColumnHeight(item.feeling), color: FEELING_COLORS[item.feeling] })),
  };
}

/** Pastille d'évolution : verte si la douleur baisse, rouge si elle monte, grise si stable (DSF §2). */
export function evolutionTone(evolution: number): "DOWN" | "UP" | "STABLE" {
  return evolution < 0 ? "DOWN" : evolution > 0 ? "UP" : "STABLE";
}

/** « -3 pts », « +2 pts », « 0 pt ». */
export function evolutionLabel(evolution: number): string {
  const value = evolution > 0 ? `+${evolution}` : String(evolution);
  return fillTemplate(Math.abs(evolution) <= 1 ? t.evolutionOne : t.evolutionMany, { value });
}

/** « 23 % réalisé » : séances faites / prévues, arrondi ; rien de prévu : 0. */
export function progressPercent(progress: ProgramProgress): number {
  return progress.total === 0 ? 0 : Math.round((100 * progress.done) / progress.total);
}

/** « aujourd'hui à 8 h », « demain à 8 h », « lundi 5 janv. à 7 h 30 » (Figma : « demain à 8h00 » ; heure au format de l'application). */
export function nextSessionWhen(next: Pick<ProgramNextSession, "date" | "time">, now: Date): string {
  const time = formatHour(next.time);
  const days = daysBetween(formatLocalDate(now), next.date);
  if (days === 0) return fillTemplate(t.today, { time });
  if (days === 1) return fillTemplate(t.tomorrow, { time });
  const date = parseLocalDate(next.date);
  const p = strings.planning;
  const day = fillTemplate(p.dates.weekdayDayMonth, {
    weekday: p.weekdayNamesInSentence[(date.getDay() + 6) % 7]!,
    day: date.getDate() === 1 ? p.firstOfMonth : String(date.getDate()),
    month: p.monthsShort[date.getMonth()]!,
  });
  return fillTemplate(t.onDay, { day, time });
}
