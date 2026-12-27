import { Image } from "expo-image";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View, type ImageSourcePropType } from "react-native";
import Animated, { ReduceMotion, useAnimatedStyle, useSharedValue, withSequence, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import type { Silhouette } from "@/domain/preferences/Profile";
import { isProgramFormatAvailable, PROGRAM_FORMATS, type ProgramFormat } from "@/domain/programs/programFormats";
import { cachedProfileOf } from "@/features/preferences/ProfileService";
import { useProfileService } from "@/features/preferences/ProfileServiceContext";
import { fillTemplate } from "@/features/activities/movementChoicePresentation";
import { strings } from "@/shared/i18n";
import { FixedHeader, ScreenShell } from "@/shared/ui/ScreenShell";
import { MOTION_MOVE_MS } from "@/shared/ui/motion";
import { colors } from "@/shared/ui/tokens";

const t = strings.programs.newProgram;

/**
 * D-704 (Hermann, 15/12/2026) : photos des formats — « deux jeux, homme et femme, selon la préférence « silhouette » du profil (chapitre
 * 06), jeu homme sans préférence » (Figma `14856:27076`).
 */
const PHOTOS: Readonly<Record<Silhouette, Readonly<Record<ProgramFormat, ImageSourcePropType>>>> = {
  femme: {
    FREE: require("../../../assets/programmes-formats/femme-libre.jpg"),
    RECOVERY: require("../../../assets/programmes-formats/femme-reprise.jpg"),
    BLOCKS: require("../../../assets/programmes-formats/femme-blocs.jpg"),
    DELOAD: require("../../../assets/programmes-formats/femme-decharge.jpg"),
    TARGET_DATE: require("../../../assets/programmes-formats/femme-objectif-date.jpg"),
  },
  homme: {
    FREE: require("../../../assets/programmes-formats/homme-libre.jpg"),
    RECOVERY: require("../../../assets/programmes-formats/homme-reprise.jpg"),
    BLOCKS: require("../../../assets/programmes-formats/homme-blocs.jpg"),
    DELOAD: require("../../../assets/programmes-formats/homme-decharge.jpg"),
    TARGET_DATE: require("../../../assets/programmes-formats/homme-objectif-date.jpg"),
  },
};

export function formatPhoto(format: ProgramFormat, silhouette: Silhouette | null): ImageSourcePropType {
  return PHOTOS[silhouette ?? "homme"][format];
}

/** Silhouette du profil (D-704) ; `null` tant qu'elle n'est pas lue, ou sans préférence (jeu homme). Relue quand `refresh` change. */
export function useProfileSilhouette(refresh?: unknown): Silhouette | null {
  const profiles = useProfileService();
  const [silhouette, setSilhouette] = useState<Silhouette | null>(null);
  useEffect(() => {
    let live = true;
    profiles.getProfile().then(
      (profile) => {
        if (live) setSilhouette(profile.silhouette);
      },
      () => undefined,
    );
    return () => {
      live = false;
    };
  }, [profiles, refresh]);
  return silhouette;
}

/**
 * Constat de Hermann du 27/12/2026 (« Le contenu des écrans du catalogue des séances et des mouvements ne s'affichent pas en une fois,
 * je pensais que c'était réglé. ») — règle « Affichage en un temps », appliquée au catalogue des Programmes (même défaut) : silhouette du
 * Profil prise en mémoire dès le premier rendu (`cachedProfile`), sinon lue ; `loaded` vrai une fois connue (ou en échec), pour que les
 * cartes n'affichent pas une photo par défaut remplacée ensuite. Relue à chaque `refresh`, comme `useProfileSilhouette`.
 */
export function useProfileSilhouetteState(refresh?: unknown): { readonly silhouette: Silhouette | null; readonly loaded: boolean } {
  const profiles = useProfileService();
  const [state, setState] = useState<{ readonly silhouette: Silhouette | null; readonly loaded: boolean }>(() => {
    const known = cachedProfileOf(profiles);
    return known === undefined ? { silhouette: null, loaded: false } : { silhouette: known.silhouette, loaded: true };
  });
  useEffect(() => {
    let live = true;
    profiles.getProfile().then(
      (profile) => {
        if (live) setState((current) => (current.loaded && current.silhouette === profile.silhouette ? current : { silhouette: profile.silhouette, loaded: true }));
      },
      () => {
        if (live) setState((current) => (current.loaded ? current : { ...current, loaded: true }));
      },
    );
    return () => {
      live = false;
    };
  }, [profiles, refresh]);
  return state;
}

const WHITE_DIAGONAL = require("../../../assets/programmes-formats/diagonale-blanche.svg");
const DIAGONALS: Readonly<Record<ProgramFormat, ImageSourcePropType>> = {
  FREE: require("../../../assets/programmes-formats/diagonale-violette.svg"),
  RECOVERY: require("../../../assets/programmes-formats/diagonale-verte.svg"),
  BLOCKS: require("../../../assets/programmes-formats/diagonale-verte.svg"),
  DELOAD: require("../../../assets/programmes-formats/diagonale-violette.svg"),
  TARGET_DATE: require("../../../assets/programmes-formats/diagonale-bleue.svg"),
};
const K_SYMBOL = require("../../../assets/programmes-formats/symbole-k.svg");
const COPY_ICON = require("../../../assets/programmes-formats/dupliquer.svg");

/** Frise schématique de chaque format (PROG 12) : couleurs du thème Doux, largeurs proportionnelles. */
type Chip = { readonly label: string; readonly width: number; readonly color?: string; readonly text?: string; readonly dashed?: boolean; readonly small?: boolean };
const LAVENDER = { color: "#E6E1FA", text: "#737091" };
const MINT = { color: "#D5F0E3", text: "#6A7884" };
const PEACH = { color: "#FCE3D3", text: "#7E717A" };
const FRIEZES: Readonly<Record<ProgramFormat, readonly Chip[]>> = {
  FREE: [{ label: t.freePhase, width: 70, ...LAVENDER }, { label: "+", width: 70, dashed: true }, { label: "+", width: 70, dashed: true }],
  // D-704 (20/12/2026, PROG 12) : Mobilité / Renfo. / Retour, à parts égales.
  RECOVERY: [
    { label: t.recoveryPhases[0]!, width: 70.667, ...LAVENDER },
    { label: t.recoveryPhases[1]!, width: 70.667, ...MINT },
    { label: t.recoveryPhases[2]!, width: 70.667, ...PEACH },
  ],
  BLOCKS: [
    { label: t.blocksPhases[0]!, width: 70.667, ...LAVENDER },
    { label: t.blocksPhases[1]!, width: 70.667, ...MINT },
    { label: t.blocksPhases[2]!, width: 70.667, ...PEACH },
  ],
  DELOAD: [0, 1, 2].flatMap(() => [
    { label: t.deloadLoad, width: 50.75, ...LAVENDER },
    { label: t.deloadShort, width: 16.917, ...MINT, small: true },
  ]),
  TARGET_DATE: [
    { label: t.targetDatePhases[0]!, width: 91, ...LAVENDER },
    { label: t.targetDatePhases[1]!, width: 63.7, ...MINT },
    { label: "", width: 27.3, ...PEACH },
  ],
};
const NAMES: Readonly<Record<ProgramFormat, { readonly name: string; readonly usage: string }>> = {
  FREE: { name: t.free, usage: t.freeUsage },
  RECOVERY: { name: t.recovery, usage: t.recoveryUsage },
  BLOCKS: { name: t.blocks, usage: t.blocksUsage },
  DELOAD: { name: t.deload, usage: t.deloadUsage },
  TARGET_DATE: { name: t.targetDate, usage: t.targetDateUsage },
};
const ORDER: readonly ProgramFormat[] = PROGRAM_FORMATS;
/** Opacité d'une entrée inactive (Figma, « Utiliser un modèle » : 45 %). */
const DISABLED_OPACITY = 0.45;

export function formatName(format: ProgramFormat): string {
  return NAMES[format].name;
}

/**
 * Page « Nouveau programme » (D-704, Figma PROG 12 `14841:27036`, liste retenue) — plein écran, croix à gauche, ouverte par « Créer un
 * programme ». Choisir un format ouvre l'écran du programme en création avec la carte de création du format ; « Partir d'un de mes
 * programmes » ouvre la liste des programmes à dupliquer. Hermann, 19/12/2026 : Blocs, Objectif date et « Utiliser un modèle »
 * affichés, grisés et inactifs.
 */
export function ProgramNewScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const silhouette = useProfileSilhouette();
  // Double toucher : une seule ouverture, réarmée au retour sur la page.
  const opening = useRef(false);
  // Hermann, 20/12/2026 : carte du format grossie avec une ombre à l'appui, jusqu'à l'apparition de la modale ; remise au retour.
  const [openedFormat, setOpenedFormat] = useState<ProgramFormat | null>(null);
  useFocusEffect(
    useCallback(() => {
      setOpenedFormat(null);
    }, []),
  );
  const open = (target: Parameters<typeof router.push>[0], format?: ProgramFormat) => {
    if (opening.current) return;
    opening.current = true;
    if (format !== undefined) setOpenedFormat(format);
    router.push(target);
    setTimeout(() => {
      opening.current = false;
    }, 600);
  };
  // Recette du 22/12/2026 (Hermann : « je ne veux rien voir de l'écran du format des programmes lorsque je ferme l'écran des
  // programmes. Rien. Juste la page des catalogues. ») : fermeture depuis l'écran du programme (paramètre `closeFade`), la page
  // devient transparente sous l'écran encore opaque ; seul le catalogue apparaît pendant le fondu.
  const { closeFade } = useLocalSearchParams<{ closeFade?: string }>();
  if (closeFade !== undefined) return <View style={styles.closing} testID="program-new-closing" />;
  return (
    <ScreenShell backgroundColor={colors.catalogueProgramsBackground}>
      <FixedHeader title={t.title} onBack={() => router.back()} backAccessibilityLabel={t.close} closeIcon />
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]} showsVerticalScrollIndicator={false} testID="program-new-list">
        {ORDER.map((format) => {
          const available = isProgramFormatAvailable(format);
          const { name, usage } = NAMES[format];
          return (
            <FormatPress key={format} held={openedFormat === format} testID={`program-new-format-${format}-press`}>
            {(pressIn, pressOut) => (
            <Pressable
              onPressIn={available ? pressIn : undefined}
              onPressOut={available ? pressOut : undefined}
              onPress={available ? () => open({ pathname: "/program-sheet", params: { format } }, format) : undefined}
              disabled={!available}
              accessibilityRole="button"
              accessibilityLabel={available ? `${name}, ${usage}` : fillTemplate(t.unavailable, { name })}
              accessibilityState={{ disabled: !available }}
              style={[styles.card, available ? null : styles.disabled]}
              testID={`program-new-format-${format}`}
            >
              <Image source={formatPhoto(format, silhouette)} style={styles.photo} contentFit="cover" accessible={false} testID={`program-new-format-${format}-photo`} />
              <Image source={WHITE_DIAGONAL} style={styles.whiteDiagonal} accessible={false} />
              <Image source={DIAGONALS[format]} style={styles.colorDiagonal} accessible={false} />
              <Text style={styles.cardTitle}>{name}</Text>
              <Text style={styles.cardUsage}>{usage}</Text>
              <View style={styles.frieze}>
                {FRIEZES[format].map((chip, index) => (
                  <View
                    key={index}
                    style={[styles.chip, { width: chip.width }, chip.dashed === true ? styles.chipDashed : { backgroundColor: chip.color }]}
                  >
                    <Text style={[chip.dashed === true ? styles.chipPlus : styles.chipLabel, chip.small === true ? styles.chipSmall : null, chip.text === undefined ? null : { color: chip.text }]} numberOfLines={1}>
                      {chip.label}
                    </Text>
                  </View>
                ))}
                {format === "TARGET_DATE" ? (
                  <View style={styles.flag}>
                    <Text style={styles.flagGlyph}>⚑</Text>
                    <Text style={styles.flagLabel}>{t.targetDateDay}</Text>
                  </View>
                ) : null}
              </View>
            </Pressable>
            )}
            </FormatPress>
          );
        })}
        <Text style={styles.section}>{t.startFrom.toUpperCase()}</Text>
        <View
          style={[styles.line, styles.disabled]}
          accessible
          accessibilityRole="button"
          accessibilityLabel={fillTemplate(t.unavailable, { name: t.template })}
          accessibilityState={{ disabled: true }}
          testID="program-new-template"
        >
          <View style={styles.kFrame}>
            <Image source={K_SYMBOL} style={styles.kSymbol} accessible={false} />
          </View>
          <View style={styles.lineText}>
            <Text style={styles.lineTitle}>{t.template}</Text>
            <Text style={styles.lineUsage}>{t.templateUsage}</Text>
          </View>
          <Text style={styles.chevron}>›</Text>
        </View>
        <Pressable
          onPress={() => open("/program-copy-source")}
          accessibilityRole="button"
          accessibilityLabel={`${t.copy}, ${t.copyUsage}`}
          style={styles.line}
          testID="program-new-copy"
        >
          <Image source={COPY_ICON} style={styles.copyIcon} accessible={false} />
          <View style={styles.lineText}>
            <Text style={styles.lineTitle}>{t.copy}</Text>
            <Text style={styles.lineUsage}>{t.copyUsage}</Text>
          </View>
          <Text style={styles.chevron}>›</Text>
        </Pressable>
      </ScrollView>
    </ScreenShell>
  );
}

const CARD_HEIGHT = 124;
const PHOTO_WIDTH = 104;
/**
 * Hermann, 20/12/2026 (« on ne sait pas qu'on a appuyé, il faudrait une animation sur la carte, qu'elle grossisse avec un effet ombre » ;
 * réponse : « ×1,03 + ombre ») ; recette du 20/12/2026 (« il faut que la carte grossisse et revienne à sa taille juste après, et garde son
 * ombre jusqu'à l'apparition de la modale ») : au contact du doigt, la carte grossit (×1,03) puis revient aussitôt à sa taille, chaque
 * mouvement en `MOTION_MOVE_MS` ; son ombre apparaît et reste tant que la modale s'ouvre (`held`), et s'efface si on relâche sans
 * ouvrir. [Carte gardée grossie jusqu'à la modale — remplacé.] Ombre portée par un cadre extérieur (la carte rogne son contenu).
 */
function FormatPress({ held, testID, children }: { readonly held: boolean; readonly testID: string; readonly children: (pressIn: () => void, pressOut: () => void) => ReactNode }) {
  const grown = useSharedValue(0);
  const shadow = useSharedValue(0);
  const timing = { duration: MOTION_MOVE_MS, reduceMotion: ReduceMotion.System };
  const shadowTo = (value: number) => {
    shadow.value = withTiming(value, timing);
  };
  useEffect(() => {
    shadowTo(held ? 1 : 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [held]);
  const style = useAnimatedStyle(() => ({
    transform: [{ scale: 1 + 0.03 * grown.value }],
    shadowOpacity: 0.18 * shadow.value,
  }));
  return (
    <Animated.View style={[styles.lift, style]} testID={testID}>
      {children(
        () => {
          grown.value = withSequence(withTiming(1, timing), withTiming(0, timing));
          shadowTo(1);
        },
        () => {
          if (!held) shadowTo(0);
        },
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  closing: { flex: 1 },
  // Sans fond propre : les cartes grisées gardent leur transparence sur le fond de la page.
  lift: { borderRadius: 16, shadowColor: "#000000", shadowOffset: { width: 0, height: 6 }, shadowRadius: 12, shadowOpacity: 0 },
  content: { paddingHorizontal: 24, paddingTop: 16, gap: 10 },
  card: { height: CARD_HEIGHT, borderRadius: 16, backgroundColor: "#FFFFFF", overflow: "hidden" },
  disabled: { opacity: DISABLED_OPACITY },
  photo: { position: "absolute", right: 0, top: 0, width: PHOTO_WIDTH, height: CARD_HEIGHT },
  whiteDiagonal: { position: "absolute", right: PHOTO_WIDTH - 22, top: 0, width: 22, height: CARD_HEIGHT },
  colorDiagonal: { position: "absolute", right: PHOTO_WIDTH - 28, top: 0, width: 28, height: CARD_HEIGHT },
  cardTitle: { position: "absolute", left: 16, top: 14, width: 218, fontFamily: "Inter_600SemiBold", fontWeight: "600", fontSize: 16, color: "#141414" },
  cardUsage: { position: "absolute", left: 16, top: 38, width: 218, fontFamily: "Inter_400Regular", fontWeight: "400", fontSize: 12, color: "#737380" },
  frieze: { position: "absolute", left: 16, top: 82, flexDirection: "row", gap: 4 },
  chip: { height: 26, borderRadius: 6, alignItems: "center", justifyContent: "center" },
  chipDashed: { borderWidth: 1, borderStyle: "dashed", borderColor: "#B2B2C7" },
  chipLabel: { fontFamily: "Inter_600SemiBold", fontWeight: "600", fontSize: 10 },
  chipSmall: { fontSize: 9 },
  chipPlus: { fontFamily: "Inter_600SemiBold", fontWeight: "600", fontSize: 14, color: "#B2B2C7" },
  flag: { width: 30, alignItems: "center", marginTop: 2 },
  flagGlyph: { fontFamily: "Inter_400Regular", fontSize: 17, color: "#0508E5" },
  flagLabel: { fontFamily: "Inter_600SemiBold", fontWeight: "600", fontSize: 9, color: "#0508E5" },
  section: { marginTop: 6, marginLeft: 4, fontFamily: "Inter_600SemiBold", fontWeight: "600", fontSize: 12, color: "#737380" },
  line: { height: 64, borderRadius: 16, backgroundColor: "#FFFFFF", flexDirection: "row", alignItems: "center", paddingLeft: 14, paddingRight: 16, gap: 12 },
  kFrame: { width: 36, height: 36, borderRadius: 10, backgroundColor: "#F2EBFF", alignItems: "center", justifyContent: "center" },
  kSymbol: { width: 20, height: 20 },
  copyIcon: { width: 36, height: 36 },
  lineText: { flex: 1, gap: 3 },
  lineTitle: { fontFamily: "Inter_600SemiBold", fontWeight: "600", fontSize: 15, color: "#141414" },
  lineUsage: { fontFamily: "Inter_400Regular", fontWeight: "400", fontSize: 12, color: "#737380" },
  chevron: { fontFamily: "Inter_400Regular", fontSize: 22, color: "#737380" },
});
