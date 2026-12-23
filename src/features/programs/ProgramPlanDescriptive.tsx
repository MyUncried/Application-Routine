import { useEffect, useRef, useState, type ReactNode } from "react";
import * as Haptics from "expo-haptics";
import { Animated, Pressable, ScrollView, StyleSheet, Text, View, type LayoutChangeEvent, type NativeScrollEvent, type NativeSyntheticEvent } from "react-native";
import Svg, { Path } from "react-native-svg";

import { MediaPreview, useMediaUriResolver } from "@/features/activities/MediaPreview";
import type { ExercisePhoto } from "@/features/sessions/sessionExerciseVolumes";
import { PHASE_TEXT_LIGHT, phaseTextTone } from "@/domain/programs/phaseThemes";
import { strings } from "@/shared/i18n";
import { FadeView } from "@/shared/ui/Fade";
import { colors } from "@/shared/ui/tokens";

import { WeekScrollTracker } from "./dayStripLayout";

import { PhaseName } from "./PhaseName";
import { headingTravels, stickyTranslate, type StickyScroll } from "./stickyScroll";
import {
  phaseChangeLine,
  phaseLength,
  phaseRows,
  restCount,
  restLine,
  sessionsLine,
  volumeNumber,
  volumeText,
  volumeUnitLong,
  weekDates,
  weekShortTitle,
  weekStartShort,
  weekTitle,
  type DescriptivePhase,
  type DescriptivePlan,
  type DescriptiveWeek,
} from "./planDescription";

/**
 * Vues descriptives du plan — rendu (D-692, 13/12/2026, essai). Liste par semaine : Figma PROG 20d `14613:26230` ; tableau par phase :
 * PROG 20f `14615:26381`. Mesures recopiées dans la spec `_bmad-output/programmes-vues-descriptives/`. Aucune marque de réalisation,
 * aucun palier affiché.
 */

const t = strings.programs.plan.descriptive;
/** Figma PROG 20d et 20f. */
const GREY = "#737885";
const LIGHT = "#9EA3AD";
const SEPARATOR = "#E5E8ED";
const CURRENT = "#E8EBFF";

export type DescriptiveViewProps = {
  readonly plan: DescriptivePlan;
  readonly width: number;
  /** Nom affiché de chaque phase (phase sans nom : celui du programme, D-691). */
  readonly phaseNames: ReadonlyMap<string, string>;
  /** D-694 : couleur de chaque phase (thème du programme). */
  readonly phaseColors?: ReadonlyMap<string, string>;
  /** Semaine sur laquelle la vue se positionne (rang). */
  readonly anchorIndex: number;
  /** Position verticale de la semaine de référence dans la vue, une fois connue. */
  readonly onAnchor?: (y: number) => void;
  /** Toucher la photo d'un exercice : fiche de son Mouvement en modale iOS (Hermann, 13/12/2026). */
  readonly onOpenMovement?: (movementId: string) => void;
  /**
   * Liste : intertitres de phase figés sous la ligne de vue (Hermann, 13/12/2026). `start` : défilement auquel le haut de la liste
   * atteint le bas de la ligne de vue figée.
   */
  readonly sticky?: StickyScroll;
};

/** Intertitre de phase : 19 de texte et 10 jusqu'à la carte (Figma PROG 20d). */
export const HEADING_BLOCK = 29;

type OpenMovement = DescriptiveViewProps["onOpenMovement"];

function phaseTitle(names: ReadonlyMap<string, string>, phase: DescriptivePhase): string {
  return phase.phaseId === null ? "" : (names.get(phase.phaseId) ?? "");
}

function PhaseHeading({ plan, phase, names }: { readonly plan: DescriptivePlan; readonly phase: DescriptivePhase; readonly names: ReadonlyMap<string, string> }) {
  // Fond de la page sous l'intertitre et jusqu'à la carte : opaque quand l'intertitre est figé (les cartes passent dessous).
  return (
    <View style={styles.headingBlock}>
      <View style={styles.heading} testID={`program-plan-phase-heading-${phase.weeks[0]?.index ?? 0}`}>
        {/* Petites capitales, grande capitale initiale (Hermann, 13/12/2026). [Majuscules — remplacé.] */}
        <PhaseName name={phaseTitle(names, phase)} size={16} style={styles.headingName} numberOfLines={1} />
        <Text style={styles.headingLength}>{phaseLength(plan, phase)}</Text>
      </View>
    </View>
  );
}

type PhotoProps = {
  readonly photo: ExercisePhoto | null;
  readonly size: number;
  readonly testID: string;
  readonly name: string;
  readonly movementId: string | null;
  readonly onOpenMovement: OpenMovement;
};

/** Photo de l'exercice ; touchée, elle ouvre la fiche du Mouvement (Hermann, 13/12/2026). */
function Photo({ movementId, onOpenMovement, name, ...props }: PhotoProps) {
  const image = <PhotoImage {...props} />;
  if (movementId === null || onOpenMovement === undefined) return image;
  return (
    <Pressable
      onPress={() => onOpenMovement(movementId)}
      accessibilityRole="button"
      accessibilityLabel={t.openMovement.replace("{name}", name)}
      hitSlop={4}
      testID={`${props.testID}-open`}
    >
      {image}
    </Pressable>
  );
}

function PhotoImage({ photo, size, testID }: Pick<PhotoProps, "photo" | "size" | "testID">) {
  const resolveUri = useMediaUriResolver();
  const box = { width: size, height: size };
  if (photo === null) return <View style={[box, styles.photo, styles.photoEmpty]} testID={`${testID}-empty`} />;
  return (
    <View style={[box, styles.photo]}>
      <MediaPreview
        uri={resolveUri(photo.uri)}
        isVideo={photo.isVideo}
        imageStyle={box}
        fallbackStyle={[box, styles.photoEmpty]}
        crop={{ box, view: photo.view }}
        imageTestID={testID}
        fallbackTestID={`${testID}-fallback`}
      />
    </View>
  );
}

/** Position de la semaine de référence, rapportée une fois par semaine visée. */
function useAnchor(anchorKey: string, onAnchor: ((y: number) => void) | undefined) {
  const [y, setY] = useState<number | null>(null);
  const reported = useRef<string | null>(null);
  useEffect(() => {
    if (y === null || onAnchor === undefined || reported.current === anchorKey) return;
    reported.current = anchorKey;
    onAnchor(y);
  }, [y, anchorKey, onAnchor]);
  return (event: LayoutChangeEvent, shift = 0) => setY(event.nativeEvent.layout.y + shift);
}

// ——— Liste par semaine (PROG 20d) ———

function WeekCard({
  plan,
  week,
  color,
  phaseNames,
  onOpenMovement,
}: {
  readonly plan: DescriptivePlan;
  readonly week: DescriptiveWeek;
  readonly color?: string;
  readonly phaseNames?: ReadonlyMap<string, string>;
  readonly onOpenMovement: OpenMovement;
}) {
  const rest = restLine(week);
  // D-694 (PROG 20d) : la première ligne (« Semaine N », dates) prend la couleur de sa phase ; texte foncé ou blanc selon le contraste.
  const onDark = color !== undefined && phaseTextTone(color) === "LIGHT";
  return (
    <View style={styles.weekCard} testID={`program-plan-week-card-${week.index}`}>
      <View style={[styles.weekHeader, color === undefined ? null : { backgroundColor: color }]} testID={`program-plan-week-header-${week.index}`}>
        <Text style={[styles.weekTitle, onDark ? styles.onDarkPhase : null]}>{weekTitle(plan, week)}</Text>
        {week.current ? (
          <View style={styles.thisWeek} testID={`program-plan-week-current-${week.index}`}>
            <Text style={styles.thisWeekText}>{t.thisWeek}</Text>
          </View>
        ) : null}
        {/* Hermann, 13/12/2026 : pastille « Semaine prochaine », au format de « Cette semaine ». */}
        {week.next ? (
          <View style={styles.thisWeek} testID={`program-plan-week-next-${week.index}`}>
            <Text style={styles.thisWeekText}>{t.nextWeek}</Text>
          </View>
        ) : null}
        <Text style={[styles.weekDates, onDark ? styles.onDarkPhase : null]} numberOfLines={1}>
          {weekDates(week)}
        </Text>
      </View>
      {color === undefined ? <View style={styles.weekRule} /> : null}
      <View style={styles.weekRows}>
        {/* D-701 : semaine à cheval sur deux phases (période personnalisée) — ligne du changement, en tête de la carte. */}
        {week.phaseChanges.map((change) => (
          <Text key={change.date} style={styles.restLine} testID={`program-plan-week-${week.index}-phase-change`}>
            {phaseChangeLine(phaseNames?.get(change.phaseId) ?? "", change.date)}
          </Text>
        ))}
        {week.rows.map((row) => (
          <View key={row.key} style={styles.exerciseRow} testID={`program-plan-week-${week.index}-row-${row.key}`}>
            <Photo photo={row.photo} size={40} testID={`program-plan-week-${week.index}-photo-${row.key}`} name={row.name} movementId={row.movementId} onOpenMovement={onOpenMovement} />
            <View style={styles.exerciseText}>
              <Text style={styles.exerciseName} numberOfLines={1}>
                {row.name}
              </Text>
              <Text style={styles.exerciseSessions}>{sessionsLine(row.sessions)}</Text>
            </View>
            <Text style={row.changed ? styles.volumeChanged : styles.volume} testID={`program-plan-week-${week.index}-volume-${row.key}`}>
              {volumeText(plan, row)}
            </Text>
          </View>
        ))}
        {week.rows.length === 0 && rest === null ? <Text style={styles.restLine}>{t.noSession}</Text> : null}
        {rest === null ? null : (
          <Text style={styles.restLine} testID={`program-plan-week-rest-${week.index}`}>
            {rest}
          </Text>
        )}
      </View>
    </View>
  );
}

export function DescriptiveList({ plan, phaseNames, phaseColors, anchorIndex, onAnchor, onOpenMovement, sticky }: DescriptiveViewProps) {
  const anchorLayout = useAnchor(`LIST|${anchorIndex}`, onAnchor);
  // Haut de chaque intertitre et hauteur de la liste (intertitres figés) ; mesures dans un ordre quelconque.
  const [tops, setTops] = useState<readonly (number | undefined)[]>([]);
  const [listHeight, setListHeight] = useState(0);
  const measured = tops.length === plan.phases.length && tops.every((top) => top !== undefined) ? (tops as readonly number[]) : null;
  const travels = measured === null ? null : headingTravels(measured, HEADING_BLOCK, listHeight);
  // Position à l'ouverture : rien ne bouge si la semaine de référence est la première ; sinon, l'intertitre si elle ouvre sa phase,
  // sa carte autrement, placée sous l'intertitre figé.
  const items: ReactNode[] = [];
  plan.phases.forEach((phase, phaseIndex) => {
    const firstIndex = phase.weeks[0]?.index ?? 0;
    const headingAnchor = firstIndex === anchorIndex && anchorIndex > 0;
    const onHeadingLayout = (event: LayoutChangeEvent) => {
      const top = event.nativeEvent.layout.y;
      setTops((current) => {
        if (current[phaseIndex] === top && current.length === plan.phases.length) return current;
        const next = Array.from({ length: plan.phases.length }, (_, index) => current[index]);
        next[phaseIndex] = top;
        return next;
      });
      if (headingAnchor) anchorLayout(event);
    };
    // Hermann, 13/12/2026 : la ligne de phase se fige sous la ligne de vue, puis la suivante la pousse.
    const top = measured?.[phaseIndex];
    const travel = travels?.[phaseIndex];
    const transform = sticky === undefined || top === undefined || travel === undefined ? undefined : [{ translateY: stickyTranslate(sticky, top, travel) }];
    items.push(
      <Animated.View
        key={`h${firstIndex}`}
        style={[phaseIndex === 0 ? null : styles.phaseGap, styles.stickyHeading, transform === undefined ? null : { transform }]}
        onLayout={onHeadingLayout}
        testID={`program-plan-phase-sticky-${firstIndex}`}
      >
        <PhaseHeading plan={plan} phase={phase} names={phaseNames} />
      </Animated.View>,
    );
    phase.weeks.forEach((week, index) => {
      const cardAnchor = week.index === anchorIndex && firstIndex !== anchorIndex && anchorIndex > 0;
      items.push(
        <View key={`w${week.index}`} style={index === 0 ? null : styles.weekGap} onLayout={cardAnchor ? (event) => anchorLayout(event, -HEADING_BLOCK) : undefined}>
          <WeekCard plan={plan} week={week} color={week.phaseId === null ? undefined : phaseColors?.get(week.phaseId)} {...(phaseNames === undefined ? {} : { phaseNames })} onOpenMovement={onOpenMovement} />
        </View>,
      );
    });
  });
  return (
    <View style={styles.view} onLayout={(event) => setListHeight(event.nativeEvent.layout.height)} testID="program-plan-list">
      {items}
    </View>
  );
}

// ——— Tableau par phase (PROG 20f) ———

/**
 * Hermann, 13/12/2026 : « Affiche 4 [semaines] maximum, avec un petit triangle à droite de la dernière colonne sur la ligne d'en tête et
 * centré verticalement, on se déplace entre les semaine par glisser droite gauche fluide avec retour haptique à chaque colonne
 * déplacée ». Au plus 4 colonnes visibles ; au-delà, défilement horizontal colonne par colonne et place du triangle à droite.
 * [Colonnes de 38 jusqu'à ce que la colonne des exercices descende à 86, puis 34, toutes visibles tant qu'elles tiennent — remplacé.]
 */
export const TABLE_VISIBLE_WEEKS = 4;
/** Place du triangle, à droite de la dernière colonne visible. */
export const TABLE_MORE_WIDTH = 10;

/** Colonnes de 38 (34 si la colonne des exercices descendait sous 86) ; défilement au-delà de 4 semaines. */
export function tableGeometry(width: number, weeks: number): { readonly column: number; readonly name: number; readonly scroll: boolean } {
  const room = width - 50 - 12 - 2;
  const scroll = weeks > TABLE_VISIBLE_WEEKS;
  const shown = Math.min(weeks, TABLE_VISIBLE_WEEKS);
  const reserve = scroll ? TABLE_MORE_WIDTH : 0;
  const column = room - shown * 38 - reserve >= 86 ? 38 : 34;
  return { column, name: Math.max(86, room - shown * column - reserve), scroll };
}

/** Triangle « semaines suivantes » (Hermann, 13/12/2026), centré sur la ligne d'en-tête. */
function MoreWeeks({ visible, testID }: { readonly visible: boolean; readonly testID: string }) {
  return (
    <View style={styles.more} pointerEvents="none">
      {visible ? (
        <FadeView testID={testID}>
          <Svg width={5} height={8}>
            <Path d="M0 0 L5 4 L0 8 Z" fill={GREY} />
          </Svg>
        </FadeView>
      ) : null}
    </View>
  );
}

function PhaseTable({ plan, phase, width, names, color, onOpenMovement }: { readonly plan: DescriptivePlan; readonly phase: DescriptivePhase; readonly width: number; readonly names: ReadonlyMap<string, string>; readonly color?: string; readonly onOpenMovement: OpenMovement }) {
  // D-694 (PROG 20f) : en-tête de la carte teinté de la couleur de la phase ; texte foncé ou blanc selon le contraste.
  const onDark = color !== undefined && phaseTextTone(color) === "LIGHT";
  const rows = phaseRows(phase);
  const { column, name, scroll } = tableGeometry(width, phase.weeks.length);
  const currentAt = phase.weeks.findIndex((week) => week.current);
  const firstIndex = phase.weeks[0]?.index ?? 0;
  const columnsWidth = phase.weeks.length * column;
  const columns = (
    <View style={{ width: columnsWidth }}>
      {currentAt < 0 ? null : <View style={[styles.currentColumn, { left: currentAt * column + (column - Math.min(36, column + 2)) / 2, width: Math.min(36, column + 2) }]} testID={`program-plan-table-current-${phase.weeks[currentAt]!.index}`} />}
      <View style={[styles.tableHeader, styles.cells]}>
        {phase.weeks.map((week) => (
          <View key={week.index} style={[styles.headerCell, { width: column }]}>
            <Text style={week.current ? styles.headerWeekCurrent : [styles.headerWeek, onDark ? styles.onDarkPhase : null]}>{weekShortTitle(plan, week)}</Text>
            <Text style={[styles.headerDate, onDark && !week.current ? styles.onDarkPhase : null]}>{weekStartShort(week)}</Text>
          </View>
        ))}
      </View>
      <View style={styles.tableBody}>
        {rows.map((row) => (
          <View key={row.key} style={[styles.tableRow, styles.cells]}>
            {phase.weeks.map((week) => {
              const value = week.rows.find((candidate) => candidate.key === row.key);
              return (
                <Text key={week.index} style={[value === undefined ? styles.cellEmpty : value.changed ? styles.cellChanged : styles.cell, { width: column }]} testID={`program-plan-table-${week.index}-${row.key}`}>
                  {value === undefined ? t.none : volumeNumber(plan, value)}
                </Text>
              );
            })}
          </View>
        ))}
      </View>
      <View style={styles.tableFooter}>
        <View style={[styles.footerRow, styles.cells]}>
          {phase.weeks.map((week) => (
            <Text key={week.index} style={[styles.footerCell, { width: column }]} testID={`program-plan-table-sessions-${week.index}`}>
              {String(week.sessions)}
            </Text>
          ))}
        </View>
        <View style={[styles.footerRow, styles.cells]}>
          {phase.weeks.map((week) => (
            <Text key={week.index} style={[styles.footerCell, { width: column }]} testID={`program-plan-table-rest-${week.index}`}>
              {restCount(week)}
            </Text>
          ))}
        </View>
      </View>
    </View>
  );
  // Ouverture : la semaine en cours dans la dernière colonne visible (ou plus à gauche aux bornes).
  const lastFirst = Math.max(0, phase.weeks.length - TABLE_VISIBLE_WEEKS);
  const initialFirst = currentAt < 0 ? 0 : Math.max(0, Math.min(lastFirst, currentAt - (TABLE_VISIBLE_WEEKS - 1)));
  const initialX = initialFirst * column;
  const [shownFirst, setShownFirst] = useState(initialFirst);
  const [tracker] = useState(() => new WeekScrollTracker(initialX, column));
  useEffect(() => {
    tracker.configure(column, lastFirst, (index, touching) => {
      // Retour haptique à chaque colonne franchie pendant le geste (même retour que la frise au jour).
      if (touching) Haptics.selectionAsync().catch(() => undefined);
      setShownFirst(index);
    });
  }, [tracker, column, lastFirst]);
  const settle = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    setShownFirst(tracker.settle(event.nativeEvent.contentOffset.x));
  };
  return (
    <View style={styles.tableCard} testID={`program-plan-table-${firstIndex}`}>
      {color === undefined ? null : <View style={[styles.tableHeaderFill, { backgroundColor: color }]} testID={`program-plan-table-header-${firstIndex}`} />}
      <View style={[styles.namesColumn, { width: 50 + name + 2 }]}>
        {/* Hermann, 13/12/2026 : « mettre le nom de la phase et en dessous le nombre de semaines directement dans chaque tableau sur la
            première ligne d'en tête du tableau ». [Intertitre au-dessus du tableau — remplacé.] */}
        <View style={[styles.tableHeader, styles.headerPhase]} testID={`program-plan-phase-heading-${firstIndex}`}>
          <PhaseName name={phaseTitle(names, phase)} size={15} style={[styles.headerPhaseName, onDark ? styles.onDarkPhase : null]} numberOfLines={1} />
          <Text style={[styles.headerDate, onDark ? styles.onDarkPhase : null]} numberOfLines={1}>
            {phaseLength(plan, phase)}
          </Text>
        </View>
        <View style={styles.tableBody}>
          {rows.map((row) => (
            <View key={row.key} style={styles.tableRow}>
              <Photo photo={row.photo} size={30} testID={`program-plan-table-photo-${firstIndex}-${row.key}`} name={row.name} movementId={row.movementId} onOpenMovement={onOpenMovement} />
              <View style={[styles.tableName, { width: name }]}>
                <Text style={styles.tableNameText} numberOfLines={1}>
                  {row.name}
                </Text>
                <Text style={styles.tableUnit}>{volumeUnitLong(plan, row)}</Text>
              </View>
            </View>
          ))}
        </View>
        <View style={styles.tableFooter}>
          <View style={styles.footerRow}>
            <Text style={styles.footerLabel}>{t.footerSessions}</Text>
          </View>
          <View style={styles.footerRow}>
            <Text style={styles.footerLabel}>{t.footerRest}</Text>
          </View>
        </View>
      </View>
      {scroll ? (
        <>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentOffset={{ x: initialX, y: 0 }}
            // Défilement natif fluide, arrêt sur une colonne (plusieurs si le geste est rapide ou ample, comme la frise au jour).
            snapToInterval={column}
            disableIntervalMomentum={false}
            decelerationRate="normal"
            directionalLockEnabled
            scrollEventThrottle={16}
            onScrollBeginDrag={() => tracker.begin()}
            onScroll={(event) => tracker.move(event.nativeEvent.contentOffset.x)}
            onMomentumScrollEnd={settle}
            onScrollEndDrag={(event) => {
              if (Math.abs(event.nativeEvent.velocity?.x ?? 0) < 0.05) settle(event);
            }}
            style={[styles.columnsScroll, { width: TABLE_VISIBLE_WEEKS * column }]}
            testID={`program-plan-table-scroll-${firstIndex}`}
          >
            {columns}
          </ScrollView>
          <MoreWeeks visible={shownFirst < lastFirst} testID={`program-plan-table-more-${firstIndex}`} />
        </>
      ) : (
        columns
      )}
      <View style={[styles.tableRule, { top: 46 }]} pointerEvents="none" />
      <View style={[styles.tableRule, { top: 46 + 8 + rows.length * 38 }]} pointerEvents="none" />
    </View>
  );
}

export function DescriptiveTable({ plan, width, phaseNames, phaseColors, anchorIndex, onAnchor, onOpenMovement }: DescriptiveViewProps) {
  const anchorPhase = plan.phases.findIndex((phase) => phase.weeks.some((week) => week.index === anchorIndex));
  const anchorLayout = useAnchor(`TABLE|${anchorPhase}`, onAnchor);
  return (
    <View style={styles.view} testID="program-plan-table">
      {plan.phases.map((phase, index) => (
        <View key={phase.weeks[0]?.index ?? index} style={index === 0 ? null : styles.phaseGap} onLayout={index === anchorPhase && anchorIndex > 0 ? anchorLayout : undefined}>
          <PhaseTable plan={plan} phase={phase} width={width} names={phaseNames} color={phase.phaseId === null ? undefined : phaseColors?.get(phase.phaseId)} onOpenMovement={onOpenMovement} />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  // Figma : la vue commence 5 sous le contrôle de vue (343 → 348).
  view: { marginTop: 5 },
  // Intertitre : Inter Bold 16, interlettrage 0,64 ; carte 29 sous le haut de l'intertitre ; 16 entre une carte et l'intertitre suivant.
  heading: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", height: 19, gap: 8 },
  // 10 entre l'intertitre et la carte, sur le fond de la page (opaque une fois figé).
  headingBlock: { paddingBottom: HEADING_BLOCK - 19, backgroundColor: colors.catalogueProgramsBackground },
  // Intertitre figé au-dessus des cartes qui passent dessous.
  stickyHeading: { zIndex: 1 },
  headingName: { flexShrink: 1, fontFamily: "Inter_700Bold", fontWeight: "700", fontSize: 16, lineHeight: 19, letterSpacing: 0.64, color: colors.textPrimary },
  headingLength: { fontFamily: "Inter_400Regular", fontSize: 13, color: GREY },
  phaseGap: { marginTop: 16 },
  weekGap: { marginTop: 10 },
  photo: { borderRadius: 6, overflow: "hidden" },
  photoEmpty: { backgroundColor: SEPARATOR },
  // Liste (PROG 20d).
  weekCard: { backgroundColor: colors.background, borderRadius: 12, overflow: "hidden" },
  // « Semaine N » 12 sous le haut, repère à 11,5, dates à 13 (Figma).
  weekHeader: { flexDirection: "row", alignItems: "flex-start", height: 38, paddingHorizontal: 14, paddingTop: 12 },
  weekTitle: { fontFamily: "Inter_600SemiBold", fontWeight: "600", fontSize: 15, lineHeight: 18, color: colors.textPrimary },
  thisWeek: { marginTop: -0.5, marginLeft: 9, height: 19, borderRadius: 8, backgroundColor: CURRENT, paddingHorizontal: 7, justifyContent: "center" },
  thisWeekText: { fontFamily: "Inter_500Medium", fontWeight: "500", fontSize: 11, color: colors.primary },
  weekDates: { flex: 1, marginTop: 1, textAlign: "right", fontFamily: "Inter_400Regular", fontSize: 13, lineHeight: 16, color: GREY, marginLeft: 8 },
  weekRule: { height: 1, marginHorizontal: 14, backgroundColor: SEPARATOR },
  weekRows: { paddingTop: 9, paddingBottom: 12, paddingHorizontal: 14, gap: 10 },
  exerciseRow: { flexDirection: "row", alignItems: "center", height: 40 },
  exerciseText: { flex: 1, marginLeft: 10, alignSelf: "flex-start", paddingTop: 2 },
  exerciseName: { fontFamily: "Inter_400Regular", fontSize: 14, lineHeight: 17, color: colors.textPrimary },
  exerciseSessions: { marginTop: 2, fontFamily: "Inter_400Regular", fontSize: 12, lineHeight: 15, color: GREY },
  // Hermann, 13/12/2026 : « les durées / répétitions / distances à droite ne sont pas modifiables, donc en noir ». La valeur qui change
  // reste en demi-gras. [Gris ; bleu pour la valeur qui change (PROG 20d) — remplacé.]
  volume: { marginLeft: 8, fontFamily: "Inter_400Regular", fontSize: 13, color: colors.textPrimary },
  volumeChanged: { marginLeft: 8, fontFamily: "Inter_600SemiBold", fontWeight: "600", fontSize: 13, color: colors.textPrimary },
  restLine: { fontFamily: "Inter_400Regular", fontSize: 13, lineHeight: 16, color: LIGHT },
  // Tableau (PROG 20f).
  tableCard: { flexDirection: "row", backgroundColor: colors.background, borderRadius: 12, overflow: "hidden", paddingRight: 12 },
  namesColumn: { paddingLeft: 12 },
  columnsScroll: { flexGrow: 0 },
  // Triangle centré sur la ligne d'en-tête (46), à droite de la dernière colonne visible.
  more: { width: TABLE_MORE_WIDTH, height: 46, alignItems: "center", justifyContent: "center" },
  cells: { flexDirection: "row" },
  tableHeader: { height: 46 },
  tableHeaderFill: { position: "absolute", top: 0, left: 0, right: 0, height: 46 },
  onDarkPhase: { color: PHASE_TEXT_LIGHT },
  headerCell: { alignItems: "center", paddingTop: 10 },
  // Nom de la phase et durée dans la première cellule d'en-tête, sur les lignes du numéro et de la date des semaines.
  headerPhase: { paddingTop: 10 },
  // Hermann, 13/12/2026 : « Augmente un peu la taille des noms de phase » — 15. [13 — remplacé.] Paddings réduits de 1 : la ligne
  // de la durée reste à hauteur de la date des semaines.
  headerPhaseName: { marginTop: -1, fontFamily: "Inter_600SemiBold", fontWeight: "600", fontSize: 15, lineHeight: 18, color: colors.textPrimary },
  headerWeek: { fontFamily: "Inter_600SemiBold", fontWeight: "600", fontSize: 13, lineHeight: 16, color: colors.textPrimary },
  headerWeekCurrent: { fontFamily: "Inter_600SemiBold", fontWeight: "600", fontSize: 13, lineHeight: 16, color: colors.primary },
  headerDate: { marginTop: 1, fontFamily: "Inter_400Regular", fontSize: 10, lineHeight: 12, color: GREY },
  tableBody: { paddingTop: 8 },
  tableRow: { flexDirection: "row", height: 38 },
  tableName: { marginLeft: 8 },
  tableNameText: { fontFamily: "Inter_400Regular", fontSize: 13, lineHeight: 16, color: colors.textPrimary },
  tableUnit: { marginTop: 1, fontFamily: "Inter_400Regular", fontSize: 11, lineHeight: 13, color: GREY },
  cell: { paddingTop: 7, textAlign: "center", fontFamily: "Inter_400Regular", fontSize: 13, lineHeight: 16, color: colors.textPrimary },
  cellChanged: { paddingTop: 7, textAlign: "center", fontFamily: "Inter_600SemiBold", fontWeight: "600", fontSize: 13, lineHeight: 16, color: colors.primary },
  cellEmpty: { paddingTop: 7, textAlign: "center", fontFamily: "Inter_400Regular", fontSize: 13, lineHeight: 16, color: GREY },
  tableFooter: { paddingTop: 8, paddingBottom: 6 },
  footerRow: { flexDirection: "row", height: 20, alignItems: "flex-start" },
  footerLabel: { fontFamily: "Inter_400Regular", fontSize: 12, color: GREY },
  footerCell: { textAlign: "center", fontFamily: "Inter_400Regular", fontSize: 12, color: GREY },
  tableRule: { position: "absolute", left: 12, right: 12, height: 1, backgroundColor: SEPARATOR },
  currentColumn: { position: "absolute", top: 6, bottom: 6, borderRadius: 8, backgroundColor: CURRENT },
});
