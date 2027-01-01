import { useState, type ReactNode } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Svg, { Circle, Line, Rect, Text as SvgText } from "react-native-svg";

import type { StopReason } from "@/domain/feedback/ExecutionFeedbackRepository";
import { parseLocalDate, type LocalDate } from "@/domain/planning/Routine";
import { fillTemplate } from "@/features/activities/movementChoicePresentation";
import { strings } from "@/shared/i18n";
import { decimalSeparator } from "@/shared/i18n/format";
import { appLocaleTag } from "@/shared/i18n/locale";
import { Fade } from "@/shared/ui/Fade";
import { KodjoIcon } from "@/shared/ui/KodjoIcon";
import { colors } from "@/shared/ui/tokens";

import {
  OBSERVATION_SESSIONS,
  RECENT_UNFINISHED,
  type CompletionExercise,
  type CompletionStatus,
  type CompletionTrack,
  type DurationCard,
  type FatigueCard,
  type FatigueWeekday,
  type PainCard,
  type ProgramCompletions,
  type ProgressionCard,
  type UnfinishedEntry,
  type ZoneStats,
} from "./programCompletions";
import { AdherenceAction, Card, CumulRing, dashboardStyles, type AdherenceActionLink, type RingItem } from "./ProgramDashboardScreen";
import { formatDayMonth } from "./programPresentation";

/**
 * Écran Complètes du tableau de bord (D-729 ; DSF « Tableau de bord d'un programme » § 11 ; demande de Hermann du 31/12/2026 ; Figma
 * « Programme · Suivi — Complètes (proposition 3 — visuels) » `16348:31344`, états « sous le seuil » `16346:31310` et « action en
 * observation » `16465:31378`). Cartes dans l'ordre : Nature, Tolérance et douleur, Durée, Progression, Fatigue, Séances non terminées.
 * « Une seule action à la fois » : seule la première carte en alerte porte ses liens et la pastille « Priorité ». Calculs :
 * `programCompletions.ts` (module pur). Aucune modale (FORBIDDEN) : les liens ouvrent les écrans de réglage existants.
 */

const t = strings.programs.dashboard.completes;
const weekdayLetters = strings.planning.weekdayLetters;
const weekdayNames = strings.planning.weekdayNamesInSentence;
/** Pastille d'un jour de séance de la semaine type (34 pt). */
const DAY_PASTILLE = 34;

const BLUE = colors.primary;
/** Frise : « bleu = terminée, #F3C08A = partielle, #E58C26 = abandonnée ». */
const PARTIAL = "#F3C08A";
const ABANDONED = "#E58C26";
/** Orange des séances interrompues (nuages, grille) : orange du manqué, réservé aux arrêts sur cet écran. */
const STOPPED = "#E58C26";
const MISSED_TEXT = colors.missedText;
/** « Fatigue #8E5CD9, Douleur #D9467A, Pas le temps #5B7DB1, Trop difficile #1F9E89, Autre #8C6A55 ». */
const REASON_COLORS: Readonly<Record<StopReason, string>> = { FATIGUE: "#8E5CD9", PAIN: "#D9467A", NO_TIME: "#5B7DB1", TOO_HARD: "#1F9E89", OTHER: "#8C6A55" };
const FAMILY_BAR = "#2A9DC4";
/** Zones de la douleur : « ≤ 5 gris #F4F5F8 ; > 5 #FDF0E1 avec textes #B45309 ». */
const ZONE_LOW = "#F4F5F8";
const ZONE_HIGH = "#FDF0E1";
/** Pastille « Priorité » : « #0508E5, texte blanc » ; « En observation » : « #EDF3FF / #2451BE ». */
const PRIORITY_PILL = "#0508E5";
const OBSERVING_PILL = "#EDF3FF";
const OBSERVING_TEXT = "#2451BE";
const TEXT = "#172031";
const TEXT_SECONDARY = "#566173";
const NOTE_TEXT = "#949EAD";
const GRID = "#E2E5EC";
const EMPTY_CELL = "#E9EBF1";
/** DSF § 11 : anneau « Raison déclarée » de 64 pt, style du Cumul. */
const REASON_RING_SIZE = 64;
/** Pourcentages de l'anneau des raisons en plus petit, trou central réduit (Hermann, 01/01/2027). */
const REASON_LABEL_SIZE = 8;
const REASON_RING_HOLE = 0.2;
const DOT = 7;

const ratioText = (value: number) => value.toFixed(1).replace(".", decimalSeparator).replace(`${decimalSeparator}0`, "");
const countText = (count: number, one: string, many: string) => fillTemplate(count === 1 ? one : many, { count: String(count) });

/** « Lun. 28 déc. » */
function weekdayDate(date: LocalDate): string {
  const weekday = parseLocalDate(date).toLocaleDateString(appLocaleTag, { weekday: "short" });
  return `${weekday.charAt(0).toUpperCase()}${weekday.slice(1)} ${formatDayMonth(date)}`;
}

/** Complément du nom (élision devant une voyelle ou un h). */
function ofSubject(subject: string): string {
  return fillTemplate(/^[aeiouyh\u00e0\u00e2\u00e4\u00e9\u00e8\u00ea\u00eb\u00ee\u00ef\u00f4\u00f6\u00f9\u00fb\u00fc\u0153]/i.test(subject) ? t.ofSubjectElided : t.ofSubject, { subject });
}

export type CompletesActionRequest = {
  readonly track: CompletionTrack;
  readonly action: string;
  readonly subject: string;
  readonly open: () => void;
};

export type CompletesNavigation = {
  /** Matrice des paliers de la routine. */
  readonly openLevels: (routineId: string) => void;
  /** Composition de la séance (paramètres d'exécution, remplacement d'un mouvement). */
  /** Composition de la séance ; `revealExerciseId` : exercice amené à l'écran et mis en évidence (« Changer de mouvement → »). */
  readonly openComposition: (sessionId: string, revealExerciseId?: string) => void;
  /** Planification de la routine, réglage de la répétition (espacement). */
  readonly openRepetition: (routineId: string) => void;
  /** Séance réalisée : jour de la séance dans le calendrier (carte de la séance réalisée). */
  readonly openSession: (entry: UnfinishedEntry) => void;
  /** Options du programme (« Suivre la douleur pour comprendre ces arrêts → »). */
  readonly openProgramOptions: () => void;
};

/** Pastille et état de la carte selon la priorité et l'observation. */
type CardState = { readonly kind: "PRIORITY" } | { readonly kind: "OBSERVING" } | { readonly kind: "SECONDARY"; readonly text: string };

function cardState(completions: ProgramCompletions, track: CompletionTrack): CardState {
  if (completions.observation !== null)
    return completions.observation.track === track ? { kind: "OBSERVING" } : { kind: "SECONDARY", text: fillTemplate(t.waiting, { track: t.trackOf[completions.observation.track] }) };
  if (completions.priority === track) return { kind: "PRIORITY" };
  return { kind: "SECONDARY", text: fillTemplate(t.priorityFirst, { track: completions.priority === null ? "" : t.tracks[completions.priority] }) };
}

export function ProgramCompletesView({
  completions,
  width,
  navigation,
  onAction,
}: {
  readonly completions: ProgramCompletions;
  /** Largeur intérieure des cartes (tracés). */
  readonly width: number;
  readonly navigation: CompletesNavigation;
  /** Action prioritaire appliquée : enregistrée (horodatée), puis écran de réglage ouvert. */
  readonly onAction: (request: CompletesActionRequest) => void;
}) {
  const shown = (track: CompletionTrack) => completions.shown.includes(track);
  /*
   * Hermann, 01/01/2027 (D-729, DSF § 11) : les quatre analyses sont toujours présentes, à leur place. Dépliées d'office si elles
   * signalent un écart net ou si une action est en observation sur leur piste ; sinon repliées, verdict sur une ligne grise.
   * Sous le seuil : repliées avec « Pas encore assez de séances pour comparer ». [Pistes sans signal masquées et regroupées dans
   * « Rien de marquant côté … » — remplacé.]
   */
  const neutral = completions.neutral;
  const many = neutral !== null && neutral.unfinished >= NEUTRAL_MANY_MIN && neutral.unfinished * 3 >= neutral.realized;
  const painQuiet = completions.pain === null ? null : completions.pain.axis === "FEELING" ? t.feelingQuiet : t.painQuiet;
  return (
    <View style={dashboardStyles.column} testID="program-dashboard-completes">
      {neutral === null ? null : (
        <View style={local.neutral} testID="program-dashboard-completes-neutral">
          <Text style={local.neutralText}>
            {`${fillTemplate(neutral.unfinished <= 1 ? t.neutralHeadOne : t.neutralHead, { count: String(neutral.unfinished), total: String(neutral.realized) })} ${many ? t.neutralMany : t.neutralFew}`}
          </Text>
        </View>
      )}
      <NatureCard completions={completions} />
      {completions.pain === null ? (
        <NotEnoughTrack title={t.painTitle} testID="program-dashboard-completes-pain-quiet" />
      ) : shown("PAIN") ? (
        <PainTrackCard pain={completions.pain} completions={completions} navigation={navigation} onAction={onAction} width={width} />
      ) : (
        <PainTrackCard pain={completions.pain} completions={completions} navigation={navigation} onAction={onAction} width={width} quiet={painQuiet ?? t.painQuiet} />
      )}
      {completions.duration === null ? (
        <NotEnoughTrack title={t.durationTitle} testID="program-dashboard-completes-duration-quiet" />
      ) : (
        <DurationTrackCard duration={completions.duration} completions={completions} navigation={navigation} onAction={onAction} width={width} {...(shown("DURATION") ? {} : { quiet: t.durationQuiet })} />
      )}
      {completions.progression === null ? (
        <NotEnoughTrack title={t.progressionTitle} testID="program-dashboard-completes-progression-quiet" />
      ) : (
        <ProgressionTrackCard progression={completions.progression} completions={completions} navigation={navigation} onAction={onAction} width={width} {...(shown("PROGRESSION") ? {} : { quiet: t.progressionQuiet })} />
      )}
      {completions.fatigue === null ? (
        <NotEnoughTrack title={t.fatigueTitle} testID="program-dashboard-completes-fatigue-quiet" />
      ) : (
        <FatigueTrackCard fatigue={completions.fatigue} completions={completions} navigation={navigation} onAction={onAction} width={width} {...(shown("RHYTHM") ? {} : { quiet: t.fatigueQuiet })} />
      )}
      {completions.suggestPainTracking ? (
        <Pressable onPress={navigation.openProgramOptions} accessibilityRole="link" hitSlop={8} testID="program-dashboard-completes-track-pain">
          <Text style={[dashboardStyles.adherenceActionLink, local.trackPain]}>{t.trackPain}</Text>
        </Pressable>
      ) : null}
      <UnfinishedList list={completions.list} onOpen={navigation.openSession} />
    </View>
  );
}

/** Sous le seuil : « C'est beaucoup, … » si N/M ≥ 1/3 et N ≥ 2 (Hermann, 01/01/2027). */
const NEUTRAL_MANY_MIN = 2;

/**
 * Carte d'analyse repliable (Hermann, 01/01/2027, D-729) : titre et chevron à droite ; repliée, verdict sur une ligne grise ;
 * dépliée, graphique et constat, sans pied d'action ni pastille. Un toucher déplie ou replie ; état non mémorisé (repliée à
 * chaque ouverture de l'écran). Contenu en fondu (règle générale des mouvements).
 */
function CollapsibleTrack({ title, verdict, testID, children }: { readonly title: string; readonly verdict: string; readonly testID: string; readonly children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <Card testID={testID}>
      <Pressable
        onPress={() => setOpen((value) => !value)}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel={title}
        hitSlop={8}
        style={local.titleRow}
        testID={`${testID}-toggle`}
      >
        <Text style={dashboardStyles.cardTitle}>{title}</Text>
        <KodjoIcon name={open ? "control-chevron-up" : "control-chevron-down"} tintColor={TEXT_SECONDARY} />
      </Pressable>
      {open ? (
        <Fade style={local.collapsibleBody} testID={`${testID}-body`}>
          {children}
        </Fade>
      ) : (
        <Fade>
          <Text style={local.verdict} testID={`${testID}-verdict`}>
            {verdict}
          </Text>
        </Fade>
      )}
    </Card>
  );
}

/** Analyse sans données (sous le seuil) : repliée, « Pas encore assez de séances pour comparer », dépliable, sans action. */
function NotEnoughTrack({ title, testID }: { readonly title: string; readonly testID: string }) {
  return (
    <CollapsibleTrack title={title} verdict={t.notEnough} testID={testID}>
      <Text style={local.constat}>{t.notEnough}</Text>
    </CollapsibleTrack>
  );
}

/** Titre d'une carte de piste et sa pastille (« Priorité » pleine, ou « En observation »), à droite du titre. */
function TrackTitle({ title, state, testID }: { readonly title: string; readonly state: CardState; readonly testID: string }) {
  return (
    <View style={local.titleRow}>
      <Text style={dashboardStyles.cardTitle}>{title}</Text>
      {state.kind === "PRIORITY" ? (
        <View style={[local.pill, { backgroundColor: PRIORITY_PILL }]} testID={`${testID}-priority`}>
          <Text style={[local.pillText, { color: "#FFFFFF" }]}>{t.priority}</Text>
        </View>
      ) : state.kind === "OBSERVING" ? (
        <View style={[local.pill, { backgroundColor: OBSERVING_PILL }]} testID={`${testID}-observing`}>
          <Text style={[local.pillText, { color: OBSERVING_TEXT }]}>{t.observing}</Text>
        </View>
      ) : null}
    </View>
  );
}

/**
 * Pied d'une carte de piste : liens (piste prioritaire), observation en cours (« <Action> le <date>. On observe les 6 prochaines
 * séances… » + « Encore N séances »), ou constat + mention grise sans lien.
 */
function TrackFooter({
  completions,
  state,
  text,
  links,
  children,
  testID,
}: {
  readonly completions: ProgramCompletions;
  readonly state: CardState;
  readonly text: string;
  readonly links: readonly AdherenceActionLink[];
  /** Piste prioritaire : entrées sous la phrase (exercices désignés de la douleur), dans le même pied. */
  readonly children?: ReactNode;
  readonly testID: string;
}) {
  if (state.kind === "PRIORITY")
    return children === undefined ? (
      <AdherenceAction text={text} links={links} testID={`${testID}-action`} />
    ) : (
      <View style={dashboardStyles.adherenceAction} testID={`${testID}-action`}>
        <KodjoIcon name="dashboard-suggestion" />
        <View style={dashboardStyles.adherenceActionTexts}>
          <Text style={dashboardStyles.adherenceActionText}>{text}</Text>
          {children}
        </View>
      </View>
    );
  if (state.kind === "OBSERVING" && completions.observation !== null) {
    const observation = completions.observation;
    const label = t.appliedActions[`${observation.track}_${observation.action}` as keyof typeof t.appliedActions] ?? "";
    return (
      <View style={dashboardStyles.adherenceAction} testID={`${testID}-observation`}>
        <KodjoIcon name="dashboard-suggestion" />
        <View style={dashboardStyles.adherenceActionTexts}>
          <Text style={dashboardStyles.adherenceActionText}>
            {fillTemplate(t.observationFooter, {
              action: fillTemplate(label, { subject: observation.subject, ofSubject: ofSubject(observation.subject) }),
              date: formatDayMonth(observation.appliedAt.slice(0, 10) as LocalDate),
              count: String(OBSERVATION_SESSIONS),
              // « 24 déc. » finit déjà par un point : pas de second point avant « On observe ».
            }).replace(/\.\.(?=\s)/, ".")}
          </Text>
          <Text style={local.remaining} testID={`${testID}-remaining`}>
            {countText(observation.remaining, t.remainingOne, t.remainingMany)}
          </Text>
        </View>
      </View>
    );
  }
  return (
    <View style={local.secondary}>
      <Text style={dashboardStyles.adherenceActionText}>{text}</Text>
      {state.kind === "SECONDARY" ? (
        <Text style={local.secondaryNote} testID={`${testID}-secondary`}>
          {state.text}
        </Text>
      ) : null}
    </View>
  );
}

function NatureCard({ completions }: { readonly completions: ProgramCompletions }) {
  const strip = (status: CompletionStatus) => (status === "COMPLETED" ? BLUE : status === "PARTIAL" ? PARTIAL : ABANDONED);
  const reasons: RingItem[] = completions.reasons.map((item) => ({ key: item.reason, name: t.reasons[item.reason], value: item.count, missed: 0, color: REASON_COLORS[item.reason] }));
  // Raisons en pourcentage des séances à raison déclarée (Hermann, 01/01/2027). [Valeurs absolues — remplacé.]
  const reasonTotal = reasons.reduce((sum, item) => sum + item.value, 0);
  const percentOf = (value: number) => (reasonTotal === 0 ? 0 : Math.round((value / reasonTotal) * 100));
  return (
    <Card testID="program-dashboard-completes-nature">
      <Text style={dashboardStyles.cardTitle}>{t.natureTitle}</Text>
      {/* Phrase « N séances non terminées sur M » retirée (Hermann, 01/01/2027) : la frise et sa légende portent les nombres. */}
      <View style={local.strip} testID="program-dashboard-completes-strip">
        {completions.strip.map((status, index) => (
          <View key={index} style={[local.stripCell, { backgroundColor: strip(status) }]} />
        ))}
      </View>
      <View style={local.legendRow}>
        <Legend color={BLUE} text={countText(completions.completed, t.legendCompletedOne, t.legendCompleted)} />
        <Legend color={PARTIAL} text={countText(completions.partial, t.legendPartialOne, t.legendPartial)} />
        <Legend color={ABANDONED} text={countText(completions.abandoned, t.legendAbandonedOne, t.legendAbandoned)} />
      </View>
      <View style={[local.natureBlocks, local.natureBlocksAfterLegend]}>
        <View style={local.natureBlock} testID="program-dashboard-completes-reasons">
          <Text style={local.blockTitle}>{t.reasonTitle}</Text>
          {reasons.length === 0 ? (
            <Text style={local.note}>{t.reasonNone}</Text>
          ) : (
            <View style={dashboardStyles.ringRow}>
              <CumulRing items={reasons} size={REASON_RING_SIZE} label={(value) => `${percentOf(value)}\u202F%`}
                labelSize={REASON_LABEL_SIZE}
                hole={REASON_RING_HOLE}
                testID="program-dashboard-completes-reason-ring"
              />
              <View style={dashboardStyles.ringLegend}>
                {reasons.map((item) => (
                  <View key={item.key} style={dashboardStyles.ringLegendItem} testID={`program-dashboard-completes-reason-${item.key}`}>
                    <View style={[dashboardStyles.ringDot, { backgroundColor: item.color }]} />
                    {/* Légende au style des familles gestuelles (nom 11 régulier), sans pourcentage (Hermann, 01/01/2027). */}
                    <Text style={[local.familyName, { flex: 1 }]} numberOfLines={1}>
                      {item.name}
                    </Text>
                  </View>
                ))}
              </View>
            </View>
          )}
        </View>
        <View style={local.natureRule} />
        <View style={local.natureBlock} testID="program-dashboard-completes-families">
          <Text style={local.blockTitle}>{t.familyTitle}</Text>
          {completions.families.length === 0 ? (
            <Text style={local.note}>{t.familyNone}</Text>
          ) : (
            completions.families.map((family) => (
              <View key={family.key} style={local.familyRow} testID={`program-dashboard-completes-family-${family.key}`}>
                <View style={local.familyLine}>
                  {/* Compte des séances interrompues aligné à droite, contre le pourcentage (Hermann, 01/01/2027). */}
                  <Text style={[local.familyName, { flex: 1 }]} numberOfLines={1}>
                    {family.label}
                  </Text>
                  <Text style={local.familyRatio}>{fillTemplate(t.familyRatio, { failed: String(family.failed), total: String(family.total) })}</Text>
                  <Text style={[local.familyRate, local.familyRateColumn]}>{fillTemplate(strings.programs.dashboard.tilePercent, { value: String(family.percent) })}</Text>
                </View>
                <View style={local.familyBar}>
                  <View style={[local.familyBarFill, { width: `${family.percent}%` }]} />
                </View>
              </View>
            ))
          )}
        </View>
      </View>
    </Card>
  );
}

function Legend({ color, text, outline = false, fit = false }: { readonly color: string; readonly text: string; readonly outline?: boolean; readonly fit?: boolean }) {
  return (
    <View style={[local.legendItem, fit ? local.legendItemFit : null]}>
      <View style={[local.legendDot, outline ? { borderWidth: 1.5, borderColor: color } : { backgroundColor: color }]} />
      {/* fit : texte sur une ligne, réduit si la place manque (légende Tolérance et douleur tenue sur deux lignes). */}
      <Text style={[local.legendText, fit ? local.legendTextFit : null]} {...(fit ? { numberOfLines: 1, adjustsFontSizeToFit: true, minimumFontScale: 0.75 } : {})}>
        {text}
      </Text>
    </View>
  );
}

/** Pas d'empilement : l'anneau « douleur +2 » (rayon DOT/2 + 1,5, trait 1) tient sans chevaucher son voisin. */
const CLOUD_STEP = DOT + 4;
/** Hauteur maximale d'une pile : au-delà, 5 points puis « +N » (proposition de Hermann du 01/01/2027). */
const CLOUD_MAX_ROWS = 6;

/** Plus haute pile des deux zones : les deux nuages partagent la même hauteur et la même ligne de base. */
function cloudLayout(zones: readonly ZoneStats[]): { readonly rows: number } {
  let highest = 1;
  for (const zone of zones) {
    const counts = new Map<number, number>();
    for (const point of zone.points) counts.set(point.value, (counts.get(point.value) ?? 0) + 1);
    highest = Math.max(highest, ...counts.values());
  }
  // Une seule pile par niveau, centrée sur sa colonne (retour de Hermann du 01/01/2027). [Deux colonnes au-delà de 6 séances — remplacé.]
  return { rows: Math.min(highest, CLOUD_MAX_ROWS) };
}

/** Nuage de points d'une zone : un point par séance, empilés par niveau. */
function ZoneCloud({
  zone,
  from,
  to,
  width,
  layout,
  ticks,
  testID,
}: {
  readonly zone: ZoneStats;
  readonly from: number;
  readonly to: number;
  readonly width: number;
  readonly layout: { readonly rows: number };
  /** Graduations sous le nuage : un niveau de douleur par colonne. */
  readonly ticks: boolean;
  readonly testID: string;
}) {
  // Par niveau : séances interrompues puis terminées avec écart ≥ 2 en bas de pile, pour qu'elles ne soient jamais résumées dans « +N ».
  const ringed = (point: ZoneStats["points"][number]) => point.rise && !point.interrupted;
  const weight = (point: ZoneStats["points"][number]) => (point.painStop ? 0 : point.interrupted ? 1 : ringed(point) ? 2 : 3);
  const byLevel = new Map<number, ZoneStats["points"][number][]>();
  for (const point of zone.points) byLevel.set(point.value, [...(byLevel.get(point.value) ?? []), point]);
  const placed: (ZoneStats["points"][number] & { readonly row: number })[] = [];
  const more: { readonly value: number; readonly count: number }[] = [];
  for (const [value, points] of byLevel) {
    const sorted = [...points].sort((a, b) => weight(a) - weight(b));
    const shown = sorted.length > CLOUD_MAX_ROWS ? CLOUD_MAX_ROWS - 1 : sorted.length;
    sorted.slice(0, shown).forEach((point, row) => placed.push({ ...point, row }));
    if (shown < sorted.length) more.push({ value, count: sorted.length - shown });
  }
  const height = layout.rows * CLOUD_STEP + 8;
  // Échelle régulière : chaque niveau occupe une colonne de même largeur, son point centré dessus (retour de Hermann du 01/01/2027).
  const levels = Array.from({ length: to - from + 1 }, (_, index) => from + index);
  const slot = width / levels.length;
  const x = (value: number) => (value - from + 0.5) * slot;
  const y = (row: number) => height - 2 - row * CLOUD_STEP - CLOUD_STEP / 2;
  return (
    <View>
    <Svg width={width} height={height} testID={testID}>
      {/* Grille légère : cadre du graphique et séparation des colonnes (Hermann, 01/01/2027). Trait noir translucide, lisible sur les deux fonds de zone. */}
      {ticks ? (
        <>
          <Rect x={0.5} y={0.5} width={width - 1} height={height - 1} fill="none" stroke="#000000" strokeOpacity={0.1} strokeWidth={1} />
          {levels.slice(1).map((_, index) => (
            <Line key={`col-${index}`} x1={(index + 1) * slot} x2={(index + 1) * slot} y1={0.5} y2={height - 0.5} stroke="#000000" strokeOpacity={0.07} strokeWidth={1} />
          ))}
        </>
      ) : null}
      {placed.map((point, index) => (
        <Circle key={index} cx={x(point.value)} cy={y(point.row)} r={DOT / 2} fill={point.painStop ? STOPPED : point.interrupted ? PARTIAL : BLUE} />
      ))}
      {placed
        // Anneau : séances terminées dont l'écart de douleur est ≥ 2 sur la séance (Hermann, 01/01/2027). [Toute séance, interrompues comprises — remplacé.]
        .filter(ringed)
        .map((point, index) => (
          <Circle key={`rise-${index}`} cx={x(point.value)} cy={y(point.row)} r={DOT / 2 + 1.5} fill="none" stroke={STOPPED} strokeWidth={1} />
        ))}
      {more.map((entry) => (
        <SvgText key={`more-${entry.value}`} x={x(entry.value)} y={y(CLOUD_MAX_ROWS - 1) + 3.5} fontSize={10} fontFamily="Inter_600SemiBold" fill={TEXT_SECONDARY} textAnchor="middle">
          {`+${entry.count}`}
        </SvgText>
      ))}
    </Svg>
    {ticks ? (
      <View style={local.ticks} testID={`${testID}-ticks`}>
        {levels.map((level) => (
          <Text key={level} style={[local.tickText, { width: slot }]}>
            {level}
          </Text>
        ))}
      </View>
    ) : null}
    </View>
  );
}

function PainTrackCard({
  pain,
  completions,
  navigation,
  onAction,
  width,
  quiet,
}: {
  readonly pain: PainCard;
  readonly completions: ProgramCompletions;
  readonly navigation: CompletesNavigation;
  readonly onAction: (request: CompletesActionRequest) => void;
  readonly width: number;
  /** Carte sans signal : repliable, verdict gris (D-729, Hermann 01/01/2027). */
  readonly quiet?: string;
}) {
  const state = cardState(completions, "PAIN");
  const feeling = pain.axis === "FEELING";
  // Douleur : 11 niveaux (0 à 10) de même largeur, 6 dans la zone ≤ 5, 5 dans la zone > 5 ; ressenti : deux moitiés.
  const slot = (width - 8 - 2 * 16) / 11;
  const zoneWidth = (high: boolean) => (feeling ? (width - 8) / 2 : (high ? 5 : 6) * slot + 16);
  const layout = cloudLayout([pain.low, pain.high]);
  const zone = (stats: ZoneStats, high: boolean) => (
    <View style={[local.zone, { backgroundColor: high ? ZONE_HIGH : ZONE_LOW, width: zoneWidth(high) }]} testID={`program-dashboard-completes-pain-${high ? "high" : "low"}`}>
      <Text style={[local.zoneRate, high ? { color: MISSED_TEXT } : null]}>{fillTemplate(t.zoneRate, { percent: String(stats.percent) })}</Text>
      <Text style={[local.zoneCount, high ? { color: MISSED_TEXT } : null]}>
        {fillTemplate(stats.interrupted === 1 ? t.zoneCountOne : t.zoneCount, { count: String(stats.interrupted), total: String(stats.total) })}
      </Text>
      <ZoneCloud
        zone={stats}
        from={high ? (feeling ? 3 : 6) : 0}
        to={high ? (feeling ? 4 : 10) : feeling ? 2 : 5}
        width={zoneWidth(high) - 16}
        layout={layout}
        ticks={!feeling}
        testID={`program-dashboard-completes-pain-${high ? "high" : "low"}-cloud`}
      />
      {/* Graduations 0 à 10 sous chaque colonne, nom de la zone dessous (retour de Hermann du 01/01/2027). [Axe « 0 · Douleur ≤ 5 · 5 · Douleur > 5 · 10 » sous les zones — remplacé.] */}
      {/* « Douleur > 5 » de la couleur de « Douleur ≤ 5 » (Hermann, 01/01/2027). [En noir — remplacé.] */}
      <Text style={[local.zoneLabel, high && feeling ? { color: MISSED_TEXT } : null]}>{feeling ? (high ? t.feelingHigh : t.feelingLow) : high ? t.painHigh : t.painLow}</Text>
    </View>
  );
  const finding =
    pain.mode === "EXCEPTION" && pain.exception !== null
      ? fillTemplate(t.painExceptionText, { value: String(pain.exception.pain), exercise: pain.exception.exerciseName })
      : pain.ratio !== null && pain.alert
        ? fillTemplate(feeling ? t.feelingRatio : t.painRatio, { ratio: ratioText(pain.ratio) })
        : t.painNoGap;
  // Pied : « N séances arrêtées, dont M pour douleur. » après la phrase (Hermann, 01/01/2027, DSF § 11).
  const stops = pain.low.interrupted + pain.high.interrupted;
  const painStops = [...pain.low.points, ...pain.high.points].filter((point) => point.painStop).length;
  const stopsText = stops === 0 ? null : fillTemplate(stops === 1 ? t.painStopsOne : t.painStops, { count: String(stops), pain: String(painStops) });
  const footer = stopsText === null ? finding : `${finding} ${stopsText}`;
  const body =
      pain.mode === "EXCEPTION" && pain.exception !== null ? (
        <View style={local.exception} testID="program-dashboard-completes-pain-exception">
          <View style={local.familyLine}>
            <Text style={local.exceptionTitle}>{fillTemplate(t.painExceptionTitle, { exercise: pain.exception.exerciseName })}</Text>
            <Text style={[local.exceptionValue, { color: MISSED_TEXT }]}>{fillTemplate(t.painTag, { value: String(pain.exception.pain) })}</Text>
          </View>
          <Text style={local.note}>
            {fillTemplate(t.painExceptionLine, {
              date: weekdayDate(pain.exception.date),
              routine: pain.exception.sessionName,
              status: pain.exception.status === "INTERRUPTED" ? t.statusAbandoned : t.statusPartial,
            })}
          </Text>
        </View>
      ) : (
        <>
          <View style={local.zones}>
            {zone(pain.low, false)}
            {zone(pain.high, true)}
          </View>
          {/* Légende sur deux lignes (Hermann, 01/01/2027). [« Séances · terminées · interrompues · douleur +2 sur la séance » — remplacé.] */}
          <View style={local.legendRows}>
            {/* Deux lignes exactement (Hermann, 01/01/2027 : « Mettre la troisième ligne sur la deuxième ligne »). */}
            <View style={local.legendLine}>
              <Legend fit color={BLUE} text={t.painLegendDone} />
              {feeling ? null : <Legend fit color={STOPPED} outline text={t.painLegendRise} />}
            </View>
            <View style={local.legendLine}>
              <Legend fit color={STOPPED} text={t.painLegendPainStop} />
              <Legend fit color={PARTIAL} text={t.painLegendOtherStop} />
            </View>
          </View>
        </>
      );
  if (quiet !== undefined)
    return (
      <CollapsibleTrack title={t.painTitle} verdict={quiet} testID="program-dashboard-completes-pain-quiet">
        {body}
        <Text style={local.constat}>{stopsText === null ? quiet : `${quiet} ${stopsText}`}</Text>
      </CollapsibleTrack>
    );
  return (
    <Card testID="program-dashboard-completes-pain">
      <TrackTitle title={t.painTitle} state={state} testID="program-dashboard-completes-pain" />
      {body}
      <TrackFooter completions={completions} state={state} text={footer} links={[]} testID="program-dashboard-completes-pain">
        {pain.exercises.length === 0 ? undefined : (
        <View style={local.exerciseEntries}>
          {pain.exercises.map((entry) => (
            <View key={entry.key} style={local.exerciseEntry} testID={`program-dashboard-completes-pain-exercise-${entry.key}`}>
              <Text style={local.exerciseEntryText}>
                <Text style={local.exerciseEntryName}>{entry.name}</Text>
                {fillTemplate(entry.sessions === 1 ? t.painExerciseSessionsOne : t.painExerciseSessions, { session: entry.sessionName, count: String(entry.sessions) })}
              </Text>
              <View style={dashboardStyles.adherenceActionLinks}>
                <Pressable
                  accessibilityRole="link"
                  hitSlop={8}
                  onPress={() =>
                    onAction({
                      track: "PAIN",
                      action: "TARGET",
                      subject: entry.name,
                      // « Réduire la cible → » : routine à paliers → matrice des paliers ; sinon paramètres d'exécution dans la séance.
                      open: () => (entry.routineHasLevels ? navigation.openLevels(entry.routineId) : navigation.openComposition(entry.sessionId)),
                    })
                  }
                  testID={`program-dashboard-completes-pain-exercise-${entry.key}-target`}
                >
                  <Text style={dashboardStyles.adherenceActionLink}>{t.reduceTarget}</Text>
                </Pressable>
                <Pressable
                  accessibilityRole="link"
                  hitSlop={8}
                  // Réponse de Hermann du 31/12/2026 : « Changer de mouvement → » ouvre la composition défilée jusqu'à l'exercice, mis en évidence brièvement. [« Variante plus facile → » — remplacé.]
                  onPress={() => onAction({ track: "PAIN", action: "VARIANT", subject: entry.name, open: () => navigation.openComposition(entry.sessionId, entry.exerciseKey) })}
                  testID={`program-dashboard-completes-pain-exercise-${entry.key}-variant`}
                >
                  <Text style={dashboardStyles.adherenceActionLink}>{t.easierVariant}</Text>
                </Pressable>
              </View>
            </View>
          ))}
        </View>
        )}
      </TrackFooter>
    </Card>
  );
}

const DURATION_HEIGHT = 150;
const DURATION_LEFT = 26;
const DURATION_BOTTOM = 18;

function DurationTrackCard({
  duration,
  completions,
  navigation,
  onAction,
  width,
  quiet,
}: {
  readonly duration: DurationCard;
  readonly completions: ProgramCompletions;
  readonly navigation: CompletesNavigation;
  readonly onAction: (request: CompletesActionRequest) => void;
  readonly width: number;
  /** Carte sans signal : repliable, verdict gris (D-729, Hermann 01/01/2027). */
  readonly quiet?: string;
}) {
  const state = cardState(completions, "DURATION");
  const quarter = 15 * 60;
  const max = Math.max(3 * quarter, Math.ceil(Math.max(0, ...duration.points.map((point) => point.planned)) / quarter) * quarter);
  const plotWidth = width - DURATION_LEFT;
  const plotHeight = DURATION_HEIGHT - DURATION_BOTTOM;
  const x = (seconds: number) => DURATION_LEFT + (seconds / max) * plotWidth;
  const y = (seconds: number) => plotHeight - (seconds / max) * plotHeight;
  const ticks = Array.from({ length: Math.floor(max / quarter) }, (_, index) => (index + 1) * quarter);
  const capMinutes = duration.capSeconds === null ? null : Math.round(duration.capSeconds / 60);
  const finding = duration.pattern === "CAP" && capMinutes !== null ? fillTemplate(t.durationCapText, { minutes: String(capMinutes) }) : t.durationEndText;
  const sessionId = duration.sessionId;
  const links: AdherenceActionLink[] =
    sessionId === null
      ? []
      : duration.pattern === "CAP" && capMinutes !== null
        ? [
            {
              label: fillTemplate(t.durationCapLink, { minutes: String(capMinutes) }),
              onPress: () => onAction({ track: "DURATION", action: "CAP", subject: String(capMinutes), open: () => navigation.openComposition(sessionId) }),
              testID: "program-dashboard-completes-duration-cap",
            },
          ]
        : [
            {
              label: t.durationEndLink,
              onPress: () => onAction({ track: "DURATION", action: "END", subject: "", open: () => navigation.openComposition(sessionId) }),
              testID: "program-dashboard-completes-duration-end",
            },
          ];
  const body = (
    <>
      <Text style={local.note}>{t.durationY}</Text>
      <Svg width={width} height={DURATION_HEIGHT} testID="program-dashboard-completes-duration-chart">
        {ticks.map((tick) => (
          <Line key={`grid-${tick}`} x1={DURATION_LEFT} x2={width} y1={y(tick)} y2={y(tick)} stroke={GRID} strokeWidth={StyleSheet.hairlineWidth} />
        ))}
        {[0, ...ticks].map((tick) => (
          <SvgText key={`y-${tick}`} x={DURATION_LEFT - 4} y={y(tick) + 3} fontSize={9} fill={TEXT_SECONDARY} textAnchor="end" fontFamily="Inter_500Medium">
            {fillTemplate(t.durationMinutes, { minutes: String(tick / 60) })}
          </SvgText>
        ))}
        {ticks.map((tick) => (
          <SvgText key={`x-${tick}`} x={x(tick)} y={DURATION_HEIGHT - 4} fontSize={9} fill={TEXT_SECONDARY} textAnchor="middle" fontFamily="Inter_500Medium">
            {fillTemplate(t.durationMinutes, { minutes: String(tick / 60) })}
          </SvgText>
        ))}
        {/* Diagonale pointillée « fin de séance ». */}
        <Line x1={x(0)} y1={y(0)} x2={x(max)} y2={y(max)} stroke={NOTE_TEXT} strokeWidth={1} strokeDasharray="3 3" />
        <SvgText x={x(max) - 4} y={y(max) + 12} fontSize={9} fill={NOTE_TEXT} textAnchor="end" fontFamily="Inter_500Medium">
          {t.durationEnd}
        </SvgText>
        {duration.capSeconds === null ? null : (
          <>
            <Line x1={DURATION_LEFT} x2={width} y1={y(duration.capSeconds)} y2={y(duration.capSeconds)} stroke={STOPPED} strokeWidth={1} strokeDasharray="4 3" testID="program-dashboard-completes-duration-cap-mark" />
            <SvgText x={DURATION_LEFT + 4} y={y(duration.capSeconds) - 4} fontSize={9} fill={MISSED_TEXT} fontFamily="Inter_600SemiBold">
              {fillTemplate(t.durationCapMark, { minutes: String(capMinutes) })}
            </SvgText>
          </>
        )}
        {duration.points.map((point, index) => (
          <Circle key={index} cx={x(point.planned)} cy={y(point.stop)} r={DOT / 2} fill={point.interrupted ? STOPPED : BLUE} fillOpacity={point.interrupted ? 1 : 0.35} />
        ))}
      </Svg>
      <Text style={[local.note, { textAlign: "right" }]}>{t.durationX}</Text>
      <View style={local.legendRow}>
        <Text style={local.legendText}>{t.durationLegend}</Text>
        <Legend color={BLUE} text={t.durationLegendDone} />
        <Legend color={STOPPED} text={`${t.durationLegendStopped} ${t.durationLegendNote}`} />
      </View>
    </>
  );
  if (quiet !== undefined)
    return (
      <CollapsibleTrack title={t.durationTitle} verdict={quiet} testID="program-dashboard-completes-duration-quiet">
        {body}
        <Text style={local.constat}>{quiet}</Text>
      </CollapsibleTrack>
    );
  return (
    <Card testID="program-dashboard-completes-duration">
      <TrackTitle title={t.durationTitle} state={state} testID="program-dashboard-completes-duration" />
      {body}
      <TrackFooter completions={completions} state={state} text={finding} links={links} testID="program-dashboard-completes-duration" />
    </Card>
  );
}

function ProgressionTrackCard({
  progression,
  completions,
  navigation,
  onAction,
  width,
  quiet,
}: {
  readonly progression: ProgressionCard;
  readonly completions: ProgramCompletions;
  readonly navigation: CompletesNavigation;
  readonly onAction: (request: CompletesActionRequest) => void;
  readonly width: number;
  /** Carte sans signal : repliable, verdict gris (D-729, Hermann 01/01/2027). */
  readonly quiet?: string;
}) {
  const state = cardState(completions, "PROGRESSION");
  const action = progression.action;
  const finding =
    action?.kind === "LEVEL"
      ? fillTemplate(t.progressionLevelText, { rank: String(action.rank + 1) })
      : action?.kind === "TARGET"
        ? fillTemplate(t.progressionTargetText, { exercise: action.exerciseName })
        : t.progressionTogether;
  const links: AdherenceActionLink[] =
    action === null
      ? []
      : action.kind === "LEVEL"
        ? [
            {
              label: fillTemplate(t.levelBack, { rank: String(action.rank) }),
              onPress: () => onAction({ track: "PROGRESSION", action: "LEVEL", subject: String(action.rank), open: () => navigation.openLevels(action.routineId) }),
              testID: "program-dashboard-completes-progression-level",
            },
          ]
        : [
            {
              label: t.reduceTarget,
              onPress: () =>
                onAction({
                  track: "PROGRESSION",
                  action: "TARGET",
                  subject: action.exerciseName,
                  open: () => (action.routineHasLevels ? navigation.openLevels(action.routineId) : navigation.openComposition(action.sessionId)),
                }),
              testID: "program-dashboard-completes-progression-target",
            },
          ];
  const label = { TARGET: t.factorTarget, LOAD: t.factorLoad, LEVEL: t.factorLevel } as const;
  const barWidth = width - 8;
  const body = (
    <>
      <Text style={local.note}>{t.progressionNote}</Text>
      {progression.factors.map((factor) => {
        const base = factor.factor === "LEVEL" ? fillTemplate(t.factorLevelValue, { rank: String(factor.base.rank ?? ""), percent: String(factor.base.percent) }) : fillTemplate(t.factorUnchanged, { percent: String(factor.base.percent) });
        const raised = factor.factor === "LEVEL" ? fillTemplate(t.factorLevelValue, { rank: String(factor.raised.rank ?? ""), percent: String(factor.raised.percent) }) : fillTemplate(t.factorRaised, { percent: String(factor.raised.percent) });
        const from = 4 + (factor.base.percent / 100) * barWidth;
        const to = 4 + (factor.raised.percent / 100) * barWidth;
        return (
          <View key={factor.factor} style={local.factor} testID={`program-dashboard-completes-factor-${factor.factor}`}>
            <View style={local.familyLine}>
              <Text style={local.familyName}>{label[factor.factor]}</Text>
              {factor.ratio === null ? null : <Text style={[local.familyRate, { color: MISSED_TEXT }]}>{fillTemplate(t.factorRatio, { ratio: ratioText(factor.ratio) })}</Text>}
            </View>
            <Svg width={width} height={14}>
              <Line x1={4} x2={width - 4} y1={7} y2={7} stroke={GRID} strokeWidth={2} />
              <Line x1={from} x2={to} y1={7} y2={7} stroke={STOPPED} strokeWidth={2} />
              <Circle cx={from} cy={7} r={4.5} fill={BLUE} />
              <Circle cx={to} cy={7} r={4.5} fill={STOPPED} />
            </Svg>
            <View style={local.familyLine}>
              <Text style={local.note}>{base}</Text>
              <Text style={[local.note, { color: MISSED_TEXT }]}>{raised}</Text>
            </View>
          </View>
        );
      })}
      <Text style={local.note}>{t.progressionTogether}</Text>
      <Text style={local.note}>{t.excludedNoTime}</Text>
    </>
  );
  if (quiet !== undefined)
    return (
      <CollapsibleTrack title={t.progressionTitle} verdict={quiet} testID="program-dashboard-completes-progression-quiet">
        {body}
        <Text style={local.constat}>{quiet}</Text>
      </CollapsibleTrack>
    );
  return (
    <Card testID="program-dashboard-completes-progression">
      <TrackTitle title={t.progressionTitle} state={state} testID="program-dashboard-completes-progression" />
      {body}
      <TrackFooter completions={completions} state={state} text={finding} links={links} testID="program-dashboard-completes-progression" />
    </Card>
  );
}

function FatigueTrackCard({
  fatigue,
  completions,
  navigation,
  onAction,
  width,
  quiet,
}: {
  readonly fatigue: FatigueCard;
  readonly completions: ProgramCompletions;
  readonly navigation: CompletesNavigation;
  readonly onAction: (request: CompletesActionRequest) => void;
  readonly width: number;
  /** Carte sans signal : repliable, verdict gris (D-729, Hermann 01/01/2027). */
  readonly quiet?: string;
}) {
  const state = cardState(completions, "RHYTHM");
  const routineId = fatigue.routineId;
  const links: AdherenceActionLink[] =
    routineId === null
      ? []
      : [{ label: t.fatigueLink, onPress: () => onAction({ track: "RHYTHM", action: "SPACE", subject: "", open: () => navigation.openRepetition(routineId) }), testID: "program-dashboard-completes-fatigue-space" }];
  // Semaine type L…D (Hermann, 01/01/2027, DSF § 11). [Grille des semaines S1… et légende terminées / interrompues / manque de temps — remplacées.]
  const slot = width / 7;
  const alertDay = fatigue.days.find((day) => day.alert) ?? null;
  const footerText =
    alertDay === null || alertDay.index === 0
      ? t.fatigueText
      : fillTemplate(t.fatigueDayText, { day: weekdayNames[alertDay.index]!, previous: weekdayNames[(alertDay.index + 6) % 7]! });
  const pastille = (day: FatigueWeekday) =>
    day.usual ? (
      <View style={[local.dayPastille, day.alert ? local.dayPastilleAlert : null]} testID={`program-dashboard-completes-fatigue-day-${day.index + 1}${day.alert ? "-alert" : ""}`}>
        <Text style={[local.dayPastilleText, day.alert ? { color: MISSED_TEXT } : null]}>{fillTemplate(t.fatigueDayCount, { stops: String(day.interrupted), sessions: String(day.sessions) })}</Text>
      </View>
    ) : (
      <View style={local.dayDot} testID={`program-dashboard-completes-fatigue-day-${day.index + 1}-none`} />
    );
  const body = (
    <>
      <Text style={local.note}>{t.fatigueWeekMention}</Text>
      <View testID="program-dashboard-completes-fatigue-week">
        <View style={local.weekLetters}>
          {fatigue.days.map((day) => (
            <Text key={day.index} style={[local.weekLetter, { width: slot }]}>
              {weekdayLetters[day.index]}
            </Text>
          ))}
        </View>
        <View style={local.weekRow}>
          {fatigue.days
            .filter((day) => day.afterSession)
            .map((day) =>
              day.index === 0 ? (
                // Dimanche → lundi : la bande part du bord droit après le dimanche et reprend au bord gauche avant le lundi (bords droits).
                <View key="band-1" style={StyleSheet.absoluteFill} pointerEvents="none" testID="program-dashboard-completes-fatigue-band-1">
                  <View style={[local.weekBand, local.weekBandFromEdge, { left: 0, width: slot / 2 + DAY_PASTILLE / 2 }]} />
                  <View style={[local.weekBand, local.weekBandToEdge, { left: 6.5 * slot - DAY_PASTILLE / 2, width: slot / 2 + DAY_PASTILLE / 2 }]} />
                </View>
              ) : (
                <View
                  key={`band-${day.index}`}
                  style={[local.weekBand, { left: (day.index - 0.5) * slot - DAY_PASTILLE / 2, width: slot + DAY_PASTILLE }]}
                  testID={`program-dashboard-completes-fatigue-band-${day.index + 1}`}
                />
              ),
            )}
          {fatigue.days.map((day) => (
            <View key={day.index} style={[local.weekSlot, { width: slot }]}>
              {pastille(day)}
            </View>
          ))}
        </View>
        <View style={local.weekLetters}>
          {fatigue.days.map((day) => (
            <Text key={day.index} style={[local.weekAfter, { width: slot }]} numberOfLines={2}>
              {day.afterSession ? t.fatigueAfterSession : ""}
            </Text>
          ))}
        </View>
      </View>
      <Text style={local.note}>{t.fatigueNote}</Text>
      <View style={local.pair}>
        <View style={local.pairItem} testID="program-dashboard-completes-fatigue-rested">
          <Text style={local.pairValue}>{fillTemplate(t.fatiguePercent, { percent: String(fatigue.rested.percent) })}</Text>
          <Text style={local.note}>{t.fatigueRested}</Text>
        </View>
        <View style={local.pairItem} testID="program-dashboard-completes-fatigue-veille">
          <Text style={[local.pairValue, { color: MISSED_TEXT }]}>{fillTemplate(t.fatiguePercent, { percent: String(fatigue.previousDay.percent) })}</Text>
          <Text style={local.note}>
            {t.fatigueVeille}
            {fatigue.ratio === null ? "" : fillTemplate(t.fatigueRatio, { ratio: ratioText(fatigue.ratio) })}
          </Text>
        </View>
      </View>
    </>
  );
  if (quiet !== undefined)
    return (
      <CollapsibleTrack title={t.fatigueTitle} verdict={quiet} testID="program-dashboard-completes-fatigue-quiet">
        {body}
        <Text style={local.constat}>{quiet}</Text>
      </CollapsibleTrack>
    );
  return (
    <Card testID="program-dashboard-completes-fatigue">
      <TrackTitle title={t.fatigueTitle} state={state} testID="program-dashboard-completes-fatigue" />
      {body}
      <TrackFooter completions={completions} state={state} text={footerText} links={links} testID="program-dashboard-completes-fatigue" />
    </Card>
  );
}

function amount(value: number, mode: CompletionExercise["mode"]): string {
  return mode === "DURATION" ? fillTemplate(t.unitSeconds, { value: String(value) }) : fillTemplate(t.unitRepetitions, { value: String(value) });
}

function UnfinishedRow({ entry, onOpen }: { readonly entry: UnfinishedEntry; readonly onOpen: () => void }) {
  const exercise = entry.exercise;
  const tags = [
    entry.levelTag === null ? null : entry.levelTag.order === 1 ? fillTemplate(t.levelTagFirst, { rank: String(entry.levelTag.rank) }) : fillTemplate(t.levelTag, { order: String(entry.levelTag.order), rank: String(entry.levelTag.rank) }),
    entry.painAfter === null ? null : fillTemplate(t.painTag, { value: String(entry.painAfter) }),
    entry.feeling === null ? null : fillTemplate(t.feelingTag, { feeling: strings.execution.endSession.feelings[entry.feeling] }),
    entry.reason === null ? null : fillTemplate(t.reasonTag, { reason: t.reasons[entry.reason] }),
  ].filter((tag): tag is string => tag !== null);
  const doneLine =
    exercise === null || exercise.done === null || exercise.planned === null
      ? null
      : `${fillTemplate(entry.status === "INTERRUPTED" ? t.doneStopped : t.donePartial, { done: String(exercise.done), target: amount(exercise.planned, exercise.mode) })}${
          entry.previousLevelTarget === null || entry.levelTag === null ? "" : fillTemplate(t.previousLevel, { rank: String(entry.levelTag.rank - 1), target: amount(entry.previousLevelTarget, exercise.mode) })
        }`;
  return (
    <Pressable onPress={onOpen} accessibilityRole="button" style={local.listRow} testID={`program-dashboard-completes-list-${entry.executionId}`}>
      <View style={local.listTexts}>
        <View style={local.familyLine}>
          <Text style={local.listHeader} numberOfLines={1}>
            {fillTemplate(t.listHeader, { date: weekdayDate(entry.date), routine: entry.sessionName })}
          </Text>
          <Text style={[local.listStatus, { color: entry.status === "INTERRUPTED" ? MISSED_TEXT : TEXT_SECONDARY }]}>{entry.status === "INTERRUPTED" ? t.statusTagAbandoned : t.statusTagPartial}</Text>
        </View>
        {exercise === null ? null : <Text style={local.listExercise}>{[exercise.name, ...exercise.families.map((family) => family.label), ...(exercise.category === null ? [] : [exercise.category])].join(" · ")}</Text>}
        {doneLine === null ? null : <Text style={local.note}>{doneLine}</Text>}
        {tags.length === 0 ? null : (
          <View style={local.tags}>
            {tags.map((tag) => (
              <View key={tag} style={local.tag}>
                <Text style={local.tagText}>{tag}</Text>
              </View>
            ))}
          </View>
        )}
      </View>
      <KodjoIcon name="chevron-aller" />
    </Pressable>
  );
}

function UnfinishedList({ list, onOpen }: { readonly list: readonly UnfinishedEntry[]; readonly onOpen: (entry: UnfinishedEntry) => void }) {
  const [all, setAll] = useState(false);
  const shown = all ? list : list.slice(0, RECENT_UNFINISHED);
  return (
    <Card testID="program-dashboard-completes-list">
      <Text style={dashboardStyles.cardTitle}>{t.listTitle}</Text>
      {shown.map((entry, index) => (
        <View key={entry.executionId} style={index === 0 ? null : dashboardStyles.adherenceSeparator}>
          <UnfinishedRow entry={entry} onOpen={() => onOpen(entry)} />
        </View>
      ))}
      <Text style={dashboardStyles.adherenceNote}>{all ? t.listAll : t.listRecent}</Text>
      {list.length > RECENT_UNFINISHED ? (
        <Pressable onPress={() => setAll(!all)} accessibilityRole="button" hitSlop={8} testID="program-dashboard-completes-list-toggle">
          <Fade>
            <Text style={dashboardStyles.adherenceActionLink}>{all ? t.listCollapse : fillTemplate(t.listSeeAll, { count: String(list.length) })}</Text>
          </Fade>
        </Pressable>
      ) : null}
    </Card>
  );
}

const semiBold = { fontFamily: "Inter_600SemiBold", fontWeight: "600" } as const;
const medium = { fontFamily: "Inter_500Medium", fontWeight: "500" } as const;

const local = StyleSheet.create({
  titleRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  pill: { borderRadius: 999, paddingHorizontal: 8, paddingVertical: 3 },
  pillText: { ...semiBold, fontSize: 10 },
  headline: { ...semiBold, fontSize: 14, color: TEXT },
  strip: { flexDirection: "row", gap: 2, height: 10 },
  stripCell: { flex: 1, borderRadius: 2 },
  legendRows: { gap: 4 },
  legendRow: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: 12, rowGap: 4 },
  legendItem: { flexDirection: "row", alignItems: "center", gap: 5 },
  legendLine: { flexDirection: "row", alignItems: "center", columnGap: 10 },
  legendItemFit: { flexShrink: 1 },
  legendTextFit: { flexShrink: 1 },
  legendDot: { width: 8, height: 8, borderRadius: 4 },
  legendText: { ...medium, fontSize: 10, color: TEXT_SECONDARY },
  natureBlocks: { flexDirection: "row", gap: 10 },
  natureBlocksAfterLegend: { marginTop: 8 },
  natureBlock: { flex: 1, gap: 6 },
  natureRule: { width: StyleSheet.hairlineWidth, backgroundColor: GRID },
  blockTitle: { ...semiBold, fontSize: 11, color: TEXT },
  note: { fontFamily: "Inter_400Regular", fontSize: 10, color: TEXT_SECONDARY },
  familyRow: { gap: 3 },
  familyLine: { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", gap: 6 },
  familyName: { fontFamily: "Inter_400Regular", fontSize: 11, color: TEXT, flexShrink: 1 },
  familyRatio: { fontFamily: "Inter_400Regular", fontSize: 10, color: TEXT_SECONDARY },
  familyRate: { ...semiBold, fontSize: 11, color: TEXT },
  /** Colonne du pourcentage de largeur fixe : les comptes « 1 / 9 » s'alignent d'une ligne à l'autre. */
  familyRateColumn: { minWidth: 28, marginLeft: -2, textAlign: "right" },
  familyBar: { height: 4, borderRadius: 2, backgroundColor: EMPTY_CELL, overflow: "hidden" },
  familyBarFill: { height: 4, borderRadius: 2, backgroundColor: FAMILY_BAR },
  zones: { flexDirection: "row", gap: 8 },
  zone: { borderRadius: 8, padding: 8, gap: 2 },
  zoneRate: { ...semiBold, fontSize: 18, color: TEXT, textAlign: "center" },
  // 8 sous la phrase « N séances interrompues sur M », avant la grille (Hermann, 01/01/2027).
  zoneCount: { fontFamily: "Inter_400Regular", fontSize: 10, color: TEXT_SECONDARY, textAlign: "center", marginBottom: 8 },
  zoneLabel: { ...medium, fontSize: 10, color: TEXT_SECONDARY, textAlign: "center" },
  axis: { flexDirection: "row", justifyContent: "space-between" },
  ticks: { flexDirection: "row" },
  tickText: { ...medium, fontSize: 9, color: TEXT_SECONDARY, textAlign: "center" },
  axisText: { ...medium, fontSize: 9, color: TEXT_SECONDARY },
  exception: { gap: 4 },
  exceptionTitle: { ...semiBold, fontSize: 13, color: TEXT, flexShrink: 1 },
  exceptionValue: { ...semiBold, fontSize: 12 },
  exerciseEntries: { gap: 8 },
  exerciseEntry: { gap: 4 },
  exerciseEntryText: { fontFamily: "Inter_400Regular", fontSize: 12, color: TEXT_SECONDARY },
  exerciseEntryName: { ...semiBold, color: TEXT },
  secondary: { gap: 4, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: GRID, paddingTop: 10 },
  secondaryNote: { ...medium, fontSize: 11, color: NOTE_TEXT },
  remaining: { ...semiBold, fontSize: 12, color: OBSERVING_TEXT },
  verdict: { ...medium, fontSize: 12, color: NOTE_TEXT },
  constat: { ...medium, fontSize: 12, color: TEXT_SECONDARY },
  collapsibleBody: { gap: 10 },
  trackPain: { paddingHorizontal: 4 },
  neutral: { borderRadius: 9, backgroundColor: "#F4F5F8", padding: 12 },
  neutralText: { ...medium, fontSize: 12, color: TEXT_SECONDARY },
  factor: { gap: 2 },
  weekLetters: { flexDirection: "row" },
  weekLetter: { ...medium, fontSize: 10, color: TEXT_SECONDARY, textAlign: "center", marginBottom: 4 },
  weekRow: { flexDirection: "row", height: DAY_PASTILLE, alignItems: "center" },
  weekSlot: { alignItems: "center", justifyContent: "center" },
  weekBandFromEdge: { borderTopLeftRadius: 0, borderBottomLeftRadius: 0 },
  weekBandToEdge: { borderTopRightRadius: 0, borderBottomRightRadius: 0 },
  weekBand: { position: "absolute", top: 0, height: DAY_PASTILLE, borderRadius: DAY_PASTILLE / 2, backgroundColor: "#FDF1E4" },
  weekAfter: { ...medium, fontSize: 9, color: MISSED_TEXT, textAlign: "center", marginTop: 3 },
  dayPastille: { width: DAY_PASTILLE, height: DAY_PASTILLE, borderRadius: DAY_PASTILLE / 2, backgroundColor: "#EDF0FF", alignItems: "center", justifyContent: "center" },
  dayPastilleAlert: { backgroundColor: "#FCE3C8", borderWidth: 1.5, borderColor: STOPPED },
  dayPastilleText: { ...semiBold, fontSize: 11, color: PRIORITY_PILL },
  dayDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: "#DCDFE6" },
  pair: { flexDirection: "row", gap: 12 },
  pairItem: { flex: 1, gap: 2 },
  pairValue: { ...semiBold, fontSize: 16, color: TEXT },
  listRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  listTexts: { flex: 1, gap: 3 },
  listHeader: { ...semiBold, fontSize: 12, color: TEXT, flexShrink: 1 },
  listStatus: { ...semiBold, fontSize: 11 },
  listExercise: { fontFamily: "Inter_400Regular", fontSize: 11, color: TEXT },
  tags: { flexDirection: "row", flexWrap: "wrap", gap: 4 },
  tag: { borderRadius: 999, backgroundColor: "#F0F4FA", paddingHorizontal: 7, paddingVertical: 2 },
  tagText: { ...medium, fontSize: 10, color: TEXT_SECONDARY },
});
