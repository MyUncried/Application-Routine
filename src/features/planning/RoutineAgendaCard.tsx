import { Image } from "expo-image";
import { useState, type ReactNode } from "react";
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from "react-native";

import type { AgendaFooter } from "@/features/planning/agendaFooter";
import { cardDurationLabel, fittingZones, zonesLine, zonesMeasureText } from "@/features/planning/agendaFormat";
import { AGENDA_ICON_SIZE, AGENDA_ICON_TOUCH, AgendaPlayButton, AgendaStateIcon } from "@/features/planning/AgendaStatusIcon";
import { SessionVisual } from "@/features/sessions/SessionCard";
import type { SessionCatalogueProjection } from "@/features/sessions/sessionCatalogueProjection";
import { strings } from "@/shared/i18n";
import { colors, fixedRadii, spacing, type } from "@/shared/ui/tokens";

/**
 * Cartes des listes Historique et Agenda (Hermann, 23/12/2026 ; Figma `15714:28800`, `15714:29221`, composants `15714:28398` et
 * `15714:28421`, cas du bas de carte `15744:28825`) :
 * - carte blanche, liseré fin, coins de 12, marges intérieures de 14 : photo de 64, nom, « **10h42** · 5 min », zones
 *   corporelles, icône d'état ronde de 28, puis un bas de carte d'une seule ligne quand il y a quelque chose à dire ;
 * - parcours : une seule carte pour toutes ses séances, rail gris du « Ⓟ » au milieu de la dernière photo, un repère par photo ;
 * - icône d'état : centrée sur toute la carte (« Pour les autres, une seule carte, centre le sur la carte ») ; dans un parcours,
 *   centrée entre la deuxième et la troisième ligne de sa séance.
 * [Rangée pleine largeur de 52, cadre teinté et traits de couleur selon l'état, chronomètre, chevron, pastille des zones (D-533,
 * D-553, D-599) — remplacés.]
 *
 * Conservé : trois zones tactiles sur toute la hauteur (recette du 20/11/2026) — à gauche, la photo ouvre la planification ; au
 * centre, les textes déploient ; à droite, l'action, sans effet quand ce n'est ni « Démarrer » ni « Rattraper ». Icônes d'état et
 * libellés d'accessibilité D-599 ; astérisque D-560 d'un créneau ajouté hors répétition.
 */

/** D-540 : `EXPIRED` — créneau manqué dont le délai de rattrapage est passé. */
/** D-568 / RM-276 : `DELETED` — occurrence (ou Séance de parcours) supprimée depuis l'Agenda, gardée comme trace. */
export type AgendaStatus = "UPCOMING" | "MISSED" | "EXPIRED" | "COMPLETED" | "PARTIAL" | "STOPPED" | "DELETED";

/** Points des jours, à la couleur de l'état (Figma `15714:28800`). */
export const AGENDA_STATUS_COLOR: Readonly<Record<AgendaStatus, string>> = {
  UPCOMING: colors.primary,
  MISSED: colors.agendaIconStopped,
  EXPIRED: colors.agendaIconMuted,
  COMPLETED: colors.agendaIconCompleted,
  PARTIAL: colors.agendaIconPartial,
  STOPPED: colors.agendaIconStopped,
  DELETED: colors.agendaIconMuted,
};

/** D-568 (Figma `12906:124`) : texte de la carte supprimée en gris. */
const DELETED_TEXT = "#8F949E";

const STATE_ICONS: Readonly<Partial<Record<AgendaStatus, { readonly kind: "COMPLETED" | "PARTIAL" | "STOPPED" | "EXPIRED" | "DELETED"; readonly label: string }>>> = {
  COMPLETED: { kind: "COMPLETED", label: strings.planning.calendar.status.completed },
  PARTIAL: { kind: "PARTIAL", label: strings.planning.calendar.status.partial },
  STOPPED: { kind: "STOPPED", label: strings.planning.calendar.status.stopped },
  EXPIRED: { kind: "EXPIRED", label: strings.planning.calendar.status.expired },
  DELETED: { kind: "DELETED", label: strings.planning.calendar.status.deleted },
};

const CALENDAR = require("../../../assets/icons/navigation-calendar.svg");
/** Texte agrandi : la carte suit jusqu'à 1,6 fois, au-delà les lignes restent lisibles sans écraser la rangée. */
const MAX_SCALE = 1.6;

const PADDING = spacing[14];
const PHOTO_SIZE = 64;
const PHOTO_TEXT_GAP = spacing[12];
const FOOTER_GAP = 10;
/** Retrait des séances d'un parcours et écart entre deux séances. */
const PARCOURS_INDENT = 28;
const PARCOURS_GAP = spacing[12];
const BADGE_SIZE = 18;
const DOT_SIZE = 8;
/** Place de « + » après la dernière zone affichée. */
const MORE_WIDTH = 14;
/** Parcours : centre de l'icône 12,5 sous le centre de la photo, au milieu des lignes 2 et 3. */
const PARCOURS_ICON_TOP = PHOTO_SIZE / 2 + 12.5 - AGENDA_ICON_TOUCH / 2;
/** Emplacement tactile de 44 centré sur l'icône de 28, dont le bord droit est à 14 du bord de la carte. */
const ICON_SLOT_RIGHT = PADDING - (AGENDA_ICON_TOUCH - AGENDA_ICON_SIZE) / 2;

/** Cadre blanc d'une séance seule ou d'un parcours ; le contenu qui glisse reste à l'intérieur. */
export function AgendaCardFrame({ children, testID }: { readonly children: ReactNode; readonly testID: string }) {
  return (
    <View style={styles.shadow} testID={testID}>
      <View style={styles.frame}>{children}</View>
    </View>
  );
}

/** Bas de carte, toujours sur une ligne : la date s'abrège quand elle ne tient pas, puis le nom du programme se tronque. */
export function AgendaCardFooter({ footer, testID }: { readonly footer: AgendaFooter; readonly testID: string }) {
  const { program, mention, shortMention } = footer;
  const full = mention === null ? null : program === null ? mention : ` · ${mention}`;
  const short = shortMention === null ? null : program === null ? shortMention : ` · ${shortMention}`;
  const [available, setAvailable] = useState(0);
  const [needed, setNeeded] = useState(0);
  const shortened = available > 0 && needed > available;
  return (
    <View style={styles.footer} onLayout={(event) => setAvailable(event.nativeEvent.layout.width)} testID={testID}>
      {program === null ? null : (
        <>
          <Image source={CALENDAR} style={styles.programIcon} tintColor={colors.textSecondary} accessible={false} testID={`${testID}-program-icon`} />
          <Text style={[styles.supporting, styles.program]} numberOfLines={1} maxFontSizeMultiplier={MAX_SCALE} testID={`${testID}-program`}>
            {program}
          </Text>
        </>
      )}
      {full === null ? null : (
        <Text style={[styles.detail, program === null ? styles.program : styles.mention]} numberOfLines={1} maxFontSizeMultiplier={MAX_SCALE} testID={`${testID}-mention`}>
          {shortened ? short : full}
        </Text>
      )}
      {full === null || full === short ? null : (
        // Largeur de la ligne complète, hors de la mise en page : elle décide de la date abrégée.
        <View style={styles.measure} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <View style={styles.measureLine} onLayout={(event) => setNeeded(event.nativeEvent.layout.width)} testID={`${testID}-measure`}>
            {program === null ? null : <View style={styles.programIcon} />}
            <Text style={styles.supporting} maxFontSizeMultiplier={MAX_SCALE}>
              {`${program ?? ""}${full}`}
            </Text>
          </View>
        </View>
      )}
    </View>
  );
}

/** Zones corporelles sur une ligne : la place disponible décide du nombre affiché, puis « + ». */
function ZonesLine({ zones, deleted, testID }: { readonly zones: readonly string[]; readonly deleted: boolean; readonly testID: string }) {
  const { fontScale } = useWindowDimensions();
  const [available, setAvailable] = useState(0);
  const [lines, setLines] = useState<readonly { readonly text: string; readonly width: number }[]>([]);
  const shown = available === 0 ? zones.length : fittingZones(zones, lines, available);
  return (
    <View style={styles.zones} onLayout={(event) => setAvailable(event.nativeEvent.layout.width)} testID={`${testID}-line`}>
      <Text style={[styles.detail, deleted ? styles.deletedText : null]} maxFontSizeMultiplier={MAX_SCALE} numberOfLines={1} testID={testID}>
        {zonesLine(zones, shown)}
      </Text>
      {zones.length === 1 ? null : (
        <View
          style={[styles.zonesMeasure, { right: MORE_WIDTH * Math.min(fontScale, MAX_SCALE) }]}
          pointerEvents="none"
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        >
          <Text style={styles.detail} maxFontSizeMultiplier={MAX_SCALE} onTextLayout={(event) => setLines(event.nativeEvent.lines)} testID={`${testID}-measure`}>
            {zonesMeasureText(zones)}
          </Text>
        </View>
      )}
    </View>
  );
}

export function RoutineAgendaCard({
  time,
  duration,
  name,
  projection,
  inParcours = false,
  timeMarked = false,
  done = "",
  startable = true,
  dimmed = false,
  zones,
  footer = null,
  status,
  expanded,
  onOpen,
  onToggleExpanded,
  onStart,
  testID,
}: {
  readonly time: string;
  readonly duration: string;
  readonly name: string;
  /** Séance (ou instantané exécuté) dont la photo est affichée. */
  readonly projection: SessionCatalogueProjection | undefined;
  /** Séance d'un parcours : sans bas de carte propre, icône entre les lignes 2 et 3. */
  readonly inParcours?: boolean;
  /** D-560 : créneau ajouté hors de la répétition — petite astérisque collée à l'heure. */
  readonly timeMarked?: boolean;
  /** « Faite le 23 déc. », après la durée, jamais tronqué. */
  readonly done?: string;
  /** D-553 (arbitrage 5) : faux — aucune action à droite (Séance suivante d'un parcours non lancé). */
  readonly startable?: boolean;
  /** Agenda, séance déjà faite avant son jour : photo et textes atténués, icône inchangée. */
  readonly dimmed?: boolean;
  /** Zones corporelles, sans doublon : toutes celles qui tiennent sur la ligne. */
  readonly zones: readonly string[];
  readonly footer?: AgendaFooter | null;
  readonly status: AgendaStatus;
  readonly expanded: boolean;
  /** Photo : ouvrir la planification. */
  readonly onOpen: () => void;
  /** Textes : déployer / replier. */
  readonly onToggleExpanded: () => void;
  /** Droite : Démarrer (occurrence non exécutée). */
  readonly onStart: () => void;
  readonly testID: string;
}) {
  const stateIcon = STATE_ICONS[status];
  const deleted = status === "DELETED" ? styles.deletedText : null;
  const strong = deleted ?? (dimmed ? styles.dimmedText : null);
  const faded = dimmed || status === "DELETED";
  const action = [styles.action, inParcours ? styles.actionInParcours : null];
  const durationLabel = cardDurationLabel(duration);
  return (
    <View style={styles.card} testID={testID}>
      <View style={styles.line}>
        <Pressable
          onPress={onOpen}
          accessibilityRole="button"
          accessibilityLabel={strings.planning.calendar.openRoutine}
          style={[inParcours ? styles.photoZoneInParcours : styles.photoZone, footer === null ? null : styles.aboveFooter]}
          testID={`${testID}-frame`}
        >
          <View style={[styles.photo, faded ? styles.photoFaded : null]} testID={`${testID}-photo`}>
            {projection === undefined ? null : <SessionVisual projection={projection} />}
          </View>
        </Pressable>
        <Pressable
          onPress={onToggleExpanded}
          accessibilityRole="button"
          accessibilityLabel={expanded ? strings.planning.calendar.collapseRoutine : strings.planning.calendar.expandRoutine}
          accessibilityState={{ expanded }}
          style={[styles.center, inParcours ? styles.centerInParcours : null, footer === null ? null : styles.aboveFooter]}
          testID={`${testID}-disclosure`}
        >
          <Text style={[styles.name, strong]} maxFontSizeMultiplier={MAX_SCALE} numberOfLines={1} testID={`${testID}-name`}>
            {name}
          </Text>
          <View style={styles.timeLine}>
            <Text style={[styles.time, strong]} maxFontSizeMultiplier={MAX_SCALE} numberOfLines={1} testID={`${testID}-time`}>
              {timeMarked
                ? [
                    time,
                    <Text key="mark" style={styles.timeMark} testID={`${testID}-time-mark`}>
                      *
                    </Text>,
                  ]
                : time}
            </Text>
            {durationLabel === "" ? null : (
              <Text style={[styles.supporting, styles.duration, deleted]} maxFontSizeMultiplier={MAX_SCALE} numberOfLines={1} testID={`${testID}-duration`}>
                {` · ${durationLabel}`}
              </Text>
            )}
            {done === "" ? null : (
              <Text style={[styles.supporting, styles.done, deleted]} maxFontSizeMultiplier={MAX_SCALE} numberOfLines={1} testID={`${testID}-done`}>
                {` · ${done}`}
              </Text>
            )}
          </View>
          {zones.length === 0 ? null : <ZonesLine key={zones.join("|")} zones={zones} deleted={status === "DELETED"} testID={`${testID}-detail`} />}
        </Pressable>
      </View>
      {footer === null ? null : (
        <Pressable onPress={onToggleExpanded} accessible={false} style={styles.footerZone} testID={`${testID}-footer-zone`}>
          <AgendaCardFooter footer={footer} testID={`${testID}-footer`} />
        </Pressable>
      )}
      <View style={styles.actionLayer} pointerEvents="box-none" testID={`${testID}-status-${status}`}>
        {stateIcon !== undefined ? (
          // Recette du 20/11/2026 : une icône autre que « Démarrer » n'ouvre rien.
          <Pressable onPress={() => undefined} accessible={false} style={action} testID={`${testID}-action-zone`}>
            <View style={styles.iconSlot}>
              <AgendaStateIcon kind={stateIcon.kind} accessibilityLabel={stateIcon.label} testID={`${testID}-status-icon`} />
            </View>
          </Pressable>
        ) : !startable ? (
          // D-553 (arbitrage 5) : on lance le parcours depuis sa première Séance ; zone droite sans effet.
          <Pressable onPress={() => undefined} accessible={false} style={[action, styles.actionEmpty]} testID={`${testID}-action-zone`} />
        ) : (
          <AgendaPlayButton
            onPress={onStart}
            accessibilityLabel={status === "MISSED" ? strings.planning.calendar.catchUp : strings.planning.calendar.start}
            style={StyleSheet.flatten(action)}
            testID={`${testID}-start`}
          />
        )}
      </View>
    </View>
  );
}

/** Rail d'un parcours sous le « Ⓟ », jusqu'à la première séance. À poser derrière l'en-tête, hors de ce qui glisse. */
export function ParcoursRailStart({ testID }: { readonly testID: string }) {
  return <View pointerEvents="none" style={[styles.rail, { top: PADDING + BADGE_SIZE, bottom: 0 }]} testID={testID} />;
}

/** Séance d'un parcours : rail (jusqu'au milieu de la photo pour la dernière) et repère au milieu de la photo. */
export function ParcoursStep({ last, children, testID }: { readonly last: boolean; readonly children: ReactNode; readonly testID: string }) {
  return (
    <View style={last ? null : styles.step} testID={testID}>
      <View pointerEvents="none" style={[styles.rail, last ? { top: 0, height: PHOTO_SIZE / 2 } : { top: 0, bottom: 0 }]} testID={`${testID}-rail`} />
      <View pointerEvents="none" style={styles.dot} testID={`${testID}-dot`} />
      <View style={styles.stepContent}>{children}</View>
    </View>
  );
}

const ACTION_WIDTH = ICON_SLOT_RIGHT + AGENDA_ICON_TOUCH;

const styles = StyleSheet.create({
  shadow: {
    borderRadius: fixedRadii[12],
    backgroundColor: colors.background,
    shadowColor: colors.movementCardShadow,
    shadowOpacity: 0.08,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  frame: {
    borderRadius: fixedRadii[12],
    borderWidth: 0.5,
    borderColor: colors.cardsBorder,
    backgroundColor: colors.background,
    overflow: "hidden",
  },
  // Fond blanc : la carte couvre ses actions glissées.
  card: { backgroundColor: colors.background },
  line: { flexDirection: "row", alignItems: "stretch" },
  photoZone: { paddingLeft: PADDING, paddingRight: PHOTO_TEXT_GAP, paddingVertical: PADDING },
  photoZoneInParcours: { paddingRight: PHOTO_TEXT_GAP },
  photo: { width: PHOTO_SIZE, height: PHOTO_SIZE, borderRadius: fixedRadii[8], backgroundColor: colors.surface, overflow: "hidden" },
  photoFaded: { opacity: 0.5 },
  center: { flex: 1, minHeight: PHOTO_SIZE, justifyContent: "center", paddingVertical: PADDING, paddingRight: PADDING + AGENDA_ICON_SIZE + PHOTO_TEXT_GAP },
  centerInParcours: { paddingVertical: 0 },
  aboveFooter: { paddingBottom: FOOTER_GAP },
  // Écarts de Figma : 7 sous le nom, 3 entre les lignes 2 et 3.
  name: { ...type.listCardTitle, lineHeight: undefined, color: colors.textPrimary },
  timeLine: { flexDirection: "row", alignItems: "baseline", marginTop: 7 },
  time: { ...type.supporting, lineHeight: undefined, fontFamily: "Inter_600SemiBold", fontWeight: "600", color: colors.textPrimary },
  // D-560 : plus petite que l'heure, même couleur.
  timeMark: { fontSize: 9 },
  duration: { flexShrink: 1 },
  done: { flexShrink: 0 },
  supporting: { ...type.supporting, lineHeight: undefined, color: colors.textSecondary },
  detail: { ...type.supporting, lineHeight: undefined, color: colors.agendaCardDetail },
  zones: { marginTop: 3 },
  zonesMeasure: { position: "absolute", left: 0, top: 0, opacity: 0 },
  deletedText: { color: DELETED_TEXT },
  dimmedText: { color: colors.textSecondary },
  footerZone: { paddingHorizontal: PADDING, paddingBottom: PADDING },
  footer: { flexDirection: "row", alignItems: "center" },
  programIcon: { width: 14, height: 14, marginRight: spacing[4] },
  program: { flexShrink: 1 },
  mention: { flexShrink: 0 },
  measure: { position: "absolute", left: 0, top: 0, width: 2000, height: 0, opacity: 0, overflow: "hidden" },
  measureLine: { position: "absolute", left: 0, top: 0, flexDirection: "row", alignItems: "center" },
  actionLayer: { position: "absolute", top: 0, right: 0, bottom: 0, width: ACTION_WIDTH },
  action: { flex: 1, justifyContent: "center", alignItems: "flex-end", paddingRight: ICON_SLOT_RIGHT },
  actionInParcours: { justifyContent: "flex-start", paddingTop: PARCOURS_ICON_TOP },
  actionEmpty: { paddingRight: 0 },
  iconSlot: { width: AGENDA_ICON_TOUCH, height: AGENDA_ICON_TOUCH, alignItems: "center", justifyContent: "center" },
  // Centre du « Ⓟ » de 18 posé à 14 du bord : x = 23.
  rail: { position: "absolute", left: PADDING + BADGE_SIZE / 2 - 0.5, width: 1, backgroundColor: colors.agendaParcoursRail },
  dot: {
    position: "absolute",
    left: PADDING + BADGE_SIZE / 2 - DOT_SIZE / 2,
    top: PHOTO_SIZE / 2 - DOT_SIZE / 2,
    width: DOT_SIZE,
    height: DOT_SIZE,
    borderRadius: DOT_SIZE / 2,
    backgroundColor: colors.agendaParcoursRail,
  },
  step: { paddingBottom: PARCOURS_GAP },
  stepContent: { marginLeft: PADDING + PARCOURS_INDENT },
});
