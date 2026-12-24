import { Image } from "expo-image";
import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";

import type { Silhouette } from "@/domain/preferences/Profile";
import { programPhase, type ProgramPhase } from "@/domain/programs/Program";
import { strings } from "@/shared/i18n";
import { colors } from "@/shared/ui/tokens";

import { PainTrackingSymbol } from "./PainTrackingSymbol";
import { ProgramCatalogueFrieze } from "./ProgramCatalogueFrieze";
import { formatName, formatPhoto } from "./ProgramNewScreen";
import { formatPeriod, programDurationLabel } from "./programPresentation";
import type { ProgramSummary } from "./ProgramService";

/**
 * Carte d'un programme dans le catalogue, « bloc photo en coin » (Figma PROG 7f `15819:29032` ; Hermann, 24/12/2026) : photo du format
 * en haut à gauche (statut, durée et, pour un programme en cours, séances faites / prévues et leur barre), nom, dates et format à droite,
 * frise des phases sur toute la largeur. Aussi dans « Rattacher un programme » (avec `accessory`) et « Partir d'un de mes programmes »
 * (Hermann, 24/12/2026 : « Oui »).
 */

const PHOTO_WIDTH = 120;
const PHOTO_HEIGHT = 84;
const SHADE_HEIGHT = 40;
const PROGRESS_WIDTH = 104;
/** Texte agrandi d'iOS : les textes posés sur la photo, de taille fixe, ne grandissent que jusqu'à ×1,2 ; ceux de droite suivent le réglage. */
const PHOTO_TEXT_SCALE = 1.2;

/** Statut sur la photo (Figma : En cours, À venir). « Terminé » n'est pas dessiné : gris neutre [interprétation]. */
const STATUS: Readonly<Record<ProgramPhase, { readonly background: string; readonly text: string }>> = {
  IN_PROGRESS: { background: "rgba(222, 245, 230, 0.6)", text: "#186E3C" },
  UPCOMING: { background: "rgba(226, 236, 252, 0.6)", text: "#244CAA" },
  TERMINATED: { background: "rgba(236, 238, 242, 0.6)", text: "#333840" },
};

type Props = {
  readonly summary: ProgramSummary;
  readonly today: string;
  /** Jeu de photos (D-704) ; `null` : jeu homme. */
  readonly silhouette: Silhouette | null;
  /** « Rattacher un programme » : bouton radio à droite, centré sur la hauteur de la photo ; les textes et le symbole de la douleur s'arrêtent avant lui. */
  readonly accessory?: ReactNode;
};

/** Place du bouton radio (20) et de son écart avec le contenu (12). */
const ACCESSORY_SPACE = 32;

export function ProgramCatalogueCard({ summary, today, silhouette, accessory }: Props) {
  const { program, format, progress, phases } = summary;
  const phase = programPhase(program, today);
  const id = `program-card-${program.id}`;
  const shadeId = `${id}-shade`;
  return (
    <View style={styles.card} testID={id}>
      <View style={styles.top}>
        <View style={styles.photo}>
          {/* Format inconnu (programme créé avant la migration 076) : photo et nom du programme libre. */}
          <Image source={formatPhoto(format ?? "FREE", silhouette)} style={StyleSheet.absoluteFill} contentFit="cover" accessible={false} testID={`${id}-photo`} />
          <Svg style={styles.shade} width={PHOTO_WIDTH} height={SHADE_HEIGHT}>
            <Defs>
              <LinearGradient id={shadeId} x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor="#000000" stopOpacity={0} />
                <Stop offset="1" stopColor="#000000" stopOpacity={0.65} />
              </LinearGradient>
            </Defs>
            <Rect x="0" y="0" width={PHOTO_WIDTH} height={SHADE_HEIGHT} fill={`url(#${shadeId})`} />
          </Svg>
          <View style={[styles.figures, progress === null ? styles.figuresAlone : null]}>
            <Text maxFontSizeMultiplier={PHOTO_TEXT_SCALE} style={styles.duration} testID={`${id}-duration`}>
              {programDurationLabel(program)}
            </Text>
            {progress === null ? null : <Text maxFontSizeMultiplier={PHOTO_TEXT_SCALE} style={styles.count} testID={`${id}-progress`}>{`${progress.done}/${progress.total}`}</Text>}
          </View>
          {progress === null ? null : (
            <View style={styles.track}>
              <View style={[styles.done, { width: (PROGRESS_WIDTH * progress.done) / progress.total }]} testID={`${id}-progress-bar`} />
            </View>
          )}
        </View>
        <View style={[styles.texts, accessory === undefined ? null : styles.textsWithAccessory]}>
          <Text style={[styles.name, program.painTracking ? styles.nameWithPain : null]} numberOfLines={1} testID={`${id}-name`}>
            {program.name}
          </Text>
          {/* Hermann, 24/12/2026 : « repositionner la pastille sur la deuxième ligne sous le nom du programme, on ne la voit pas où elle est »
              — statut devant les dates [sur la photo — remplacé]. */}
          <View style={styles.statusLine} testID={`${id}-status-line`}>
            <View style={[styles.status, { backgroundColor: STATUS[phase].background }]}>
              <Text style={[styles.statusText, { color: STATUS[phase].text }]} numberOfLines={1} testID={`${id}-status`}>
                {strings.programs.catalogue.phase[phase]}
              </Text>
            </View>
            <Text style={styles.period} numberOfLines={1} testID={`${id}-period`}>
              {formatPeriod(program)}
            </Text>
          </View>
          {/* Hermann, 24/12/2026 : « mets "Programme Libre" lorsqu'il n'y a pas de format » [ligne absente — remplacé]. */}
          <Text style={styles.format} numberOfLines={1} testID={`${id}-format`}>
            {formatName(format ?? "FREE")}
          </Text>
        </View>
        {program.painTracking ? (
          <View style={[styles.pain, accessory === undefined ? null : styles.painWithAccessory]} testID={`${id}-pain-place`}>
            <PainTrackingSymbol size={22} announced testID={`${id}-pain`} />
          </View>
        ) : null}
        {accessory === undefined ? null : (
          <View style={styles.accessory} pointerEvents="none" testID={`${id}-accessory`}>
            {accessory}
          </View>
        )}
      </View>
      {phases.length === 0 ? null : (
        <View style={styles.frieze}>
          <ProgramCatalogueFrieze programId={program.id} phases={phases} today={today} inProgress={phase === "IN_PROGRESS"} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  // Figma : 370 × 132, fond #F9FAFC, liseré 0,5 #CCD1E0, rayon 8, ombre 0 2 10 rgba(26,26,38,0.08). La photo porte son propre arrondi :
  // couper la carte (`overflow`) supprimerait l'ombre sur iPhone.
  card: {
    backgroundColor: colors.surfaceSubtle,
    borderRadius: 8,
    borderWidth: 0.5,
    borderColor: colors.cardsBorder,
    shadowColor: "#1A1A26",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 2,
  },
  top: { flexDirection: "row", alignItems: "flex-start", minHeight: PHOTO_HEIGHT },
  photo: { width: PHOTO_WIDTH, height: PHOTO_HEIGHT, borderTopLeftRadius: 7.5, borderBottomRightRadius: 8, overflow: "hidden" },
  shade: { position: "absolute", left: 0, bottom: 0 },
  statusLine: { marginTop: 4, flexDirection: "row", alignItems: "center", gap: 6 },
  status: { minHeight: 18, borderRadius: 9, paddingHorizontal: 8, justifyContent: "center", flexShrink: 0 },
  statusText: { fontFamily: "Inter_600SemiBold", fontWeight: "600", fontSize: 10, lineHeight: 12 },
  figures: { position: "absolute", left: 8, right: 8, bottom: 17, flexDirection: "row", justifyContent: "space-between" },
  figuresAlone: { bottom: 11 },
  duration: { fontFamily: "Inter_600SemiBold", fontWeight: "600", fontSize: 11, lineHeight: 13, color: "#FFFFFF" },
  count: { fontFamily: "Inter_500Medium", fontWeight: "500", fontSize: 11, lineHeight: 13, color: "#FFFFFF" },
  track: { position: "absolute", left: 8, bottom: 9, width: PROGRESS_WIDTH, height: 3, borderRadius: 1.5, backgroundColor: "rgba(255, 255, 255, 0.4)", overflow: "hidden" },
  done: { height: 3, borderRadius: 1.5, backgroundColor: "#FFFFFF" },
  texts: { flex: 1, paddingLeft: 12, paddingRight: 12, paddingTop: 12 },
  name: { fontFamily: "Inter_600SemiBold", fontWeight: "600", fontSize: 16, lineHeight: 19, color: colors.textPrimary },
  nameWithPain: { marginRight: 28 },
  period: { flexShrink: 1, fontFamily: "Inter_500Medium", fontWeight: "500", fontSize: 12, lineHeight: 15, color: "#9499A8" },
  format: { marginTop: 5, fontFamily: "Inter_500Medium", fontWeight: "500", fontSize: 12, lineHeight: 15, color: "#4D525C" },
  pain: { position: "absolute", right: 12, top: 10 },
  textsWithAccessory: { paddingRight: 12 + ACCESSORY_SPACE },
  painWithAccessory: { right: 12 + ACCESSORY_SPACE },
  accessory: { position: "absolute", right: 12, top: 0, height: PHOTO_HEIGHT, justifyContent: "center" },
  frieze: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 10 },
});
