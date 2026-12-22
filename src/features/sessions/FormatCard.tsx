import { useRef, type ReactNode } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Reanimated from "react-native-reanimated";

import { MediaPreview, useMediaUriResolver, type MediaPreviewSource } from "@/features/activities/MediaPreview";
import { circuitRoleOf } from "@/domain/sessions/formats";
import { showsExecution, type FormatModelKey } from "@/domain/sessions/formatModels";
import { modelStateOfCircuit } from "@/domain/sessions/formatReedit";
import type { SessionDraftExercise } from "@/domain/sessions/SessionDraft";
import type { StructureCircuit } from "@/domain/sessions/structure";
import { formatOccurrenceCardPrescription } from "@/features/sessions/compositionPresentation";
import { formatModelColors, formatModelTint, FormatModelThumbnail } from "@/features/sessions/FormatsWindow";
import { RenameField, useCircuitCardsReveal } from "@/features/sessions/CircuitHeader";
import { occurrenceCardIncompleteSurface, occurrenceCardSurface } from "@/features/sessions/OccurrenceCard";
import { SettingsSurface } from "@/features/sessions/SettingsSurface";
import { CardRailXContext, RAIL_COLOR, RAIL_LEFT_IN_CARD, RAIL_WIDTH, snapToPixel } from "@/features/sessions/CompositionSequence";
import { formatPrimeDuration } from "@/domain/activities/durationFormat";
import { strings } from "@/shared/i18n";
import { colors, spacing, type } from "@/shared/ui/tokens";

/**
 * D-642 / D-645 (ex-D-628, réponses de Hermann du 03/12/2026 : « Non fait : le dépliage des formats dans la liste. Fais le ! » et recadrage
 * « Les écrans Figma de Composition sont la cible à développer tels qu'ils sont dessinés » ; Figma `13531:24258`, `13635:24341`,
 * `13531:24564`, `13705:24401`) — **carte de format** de la Composition : un format (Circuit issu d'un modèle) est une carte de la liste,
 * au rang d'un exercice, et non plus un en-tête de Circuit suivi des cartes de ses membres.
 *
 * - Ligne : vignette du format (motif existant de la fenêtre Formats), nom du format, résumé (« 3 tours · à la suite · 2 mouvements »,
 *   « Buy-in 50 rép. + 2 mouvements »), durée à droite (calcul existant de la Composition).
 * - Dessous : la barre de déroulé (mode « Déroulé », `CircuitFormatTimeline`, calcul existant) puis, dépliée, les réglages et les tableaux
 *   de l'écran du format rendus tels quels (`FormatModelScreen` en place), sur fond teinté de la couleur du format.
 *
 * Composant de présentation : aucune règle ni donnée propre (résumé lu dans l'état reconstruit par « Modifier le format »).
 */
export function formatCardSummary(model: FormatModelKey, circuit: StructureCircuit<SessionDraftExercise>): string {
  const t = strings.screens.composition.formatCard;
  const plural = (forms: { readonly one: string; readonly other: string }, count: number) => (count === 1 ? forms.one : forms.other).replace("{count}", String(count));
  const roles = circuit.exercises.map((exercise, index) => circuitRoleOf(exercise.format, index));
  const buyIns = circuit.exercises.filter((_, index) => roles[index] === "BUY_IN");
  const loopCount = circuit.exercises.length - buyIns.length - roles.filter((role) => role === "BUY_OUT").length;
  const movementsText = plural(t.movements, loopCount);
  // Audit Figma du 07/12/2026 (For time 13677:24309) : For time avec buy-in — « Buy-in · N tours · M mouvements ». [Avant : « Buy-in {prescription} + … », modèle de l'AMRAP — remplacé pour le For time.]
  if (buyIns[0] !== undefined && model === "FOR_TIME") return t.forTimeBuyIn.replace("{rounds}", plural(t.rounds, circuit.repeatCount)).replace("{movements}", movementsText);
  if (buyIns[0] !== undefined) return t.buyIn.replace("{prescription}", formatOccurrenceCardPrescription(buyIns[0])).replace("{movements}", movementsText);
  const parts: string[] = [];
  if (circuit.repeatCount > 1) parts.push(plural(t.rounds, circuit.repeatCount));
  try {
    const state = modelStateOfCircuit(model, circuit);
    // Audit Figma du 07/12/2026 (Progression 13844:24930) : Progression — « N séries · M mouvements », sans l'exécution. [Avant : « À la suite · 2 mouvements » — remplacé.]
    if (model === "PROGRESSION" && state.answers.seriesCount !== undefined) return [plural(t.series, state.answers.seriesCount), movementsText].join(" · ");
    const execution = state.answers.execution;
    if (execution !== undefined && showsExecution(model, state.movements)) {
      const label = strings.screens.formatModel.executions[execution];
      parts.push(parts.length === 0 ? label : label.charAt(0).toLowerCase() + label.slice(1));
    }
  } catch {
    // Reconstruction refusée : résumé sans l'exécution.
  }
  parts.push(movementsText);
  return parts.join(" · ");
}

/**
 * D-720 (Hermann, 20/12/2026 ; spec « Composition — formats dans le rail » §2 ; Figma « Format Tabata — paramètres globaux (tiroir) »
 * `15399:28277`, « For time — paramètres globaux » `15316:28139`, « Format Renforcement » `15470:28336`, « Death by » `15464:28331`,
 * « Superset » `15470:28070`) — pastilles sous le nom : séries ou tours, intervalle et pause (« 20″ / 10″ »), objectif du Renforcement
 * (« 15 rép. »), intervalle du Death by (« Toutes les 1′00″ »). Lues dans l'état reconstruit par « Modifier le format » ; aucune pastille
 * quand la valeur manque (AMRAP : aucune, Figma `14969:27214`). [Résumé texte « 3 tours · à la suite · 2 mouvements » sous le nom — remplacé.]
 */
export function formatCardChips(model: FormatModelKey, circuit: StructureCircuit<SessionDraftExercise>): readonly string[] {
  const t = strings.screens.composition.formatCard;
  const plural = (forms: { readonly one: string; readonly other: string }, count: number) => (count === 1 ? forms.one : forms.other).replace("{count}", String(count));
  let answers: ReturnType<typeof modelStateOfCircuit>["answers"] | null = null;
  try {
    answers = modelStateOfCircuit(model, circuit).answers;
  } catch {
    answers = null;
  }
  switch (model) {
    case "TABATA":
    case "INTERVALS_30_30":
    case "HIIT": {
      const chips: string[] = [];
      if (answers?.seriesCount !== undefined) chips.push(plural(t.series, answers.seriesCount));
      if (answers?.workSeconds !== undefined && answers.pauseSeconds !== undefined) {
        chips.push(t.intervalPause.replace("{work}", formatPrimeDuration(answers.workSeconds)).replace("{pause}", formatPrimeDuration(answers.pauseSeconds)));
      }
      return chips;
    }
    case "STRENGTH": {
      const chips: string[] = [];
      if (answers?.seriesCount !== undefined) chips.push(plural(t.series, answers.seriesCount));
      if (answers?.repetitions !== undefined) chips.push(t.repetitions.replace("{count}", String(answers.repetitions)));
      return chips;
    }
    case "PROGRESSION":
    case "UNTIL_FAILURE":
      return answers?.seriesCount !== undefined ? [plural(t.series, answers.seriesCount)] : [];
    case "DEATH_BY":
      return answers?.intervalSeconds !== undefined ? [t.every.replace("{interval}", formatPrimeDuration(answers.intervalSeconds))] : [];
    case "AMRAP":
      return [];
    default:
      return circuit.repeatCount > 1 ? [plural(t.rounds, circuit.repeatCount)] : [];
  }
}

export function FormatCard({
  model,
  title,
  summary,
  chips = [],
  duration,
  setting,
  settings,
  compact,
  expanded,
  onPress,
  onLongPress,
  timeline,
  children,
  wrapRow,
  incomplete = false,
  rename,
  testID,
}: {
  readonly model: FormatModelKey;
  readonly title: string;
  readonly summary: string;
  readonly duration: string;
  /**
   * Écart 4 tranché le 03/12/2026 (Figma `13531:24258`, `13677:24309`) : durée réglable du format porteur (Durée de l'AMRAP, Temps
   * limite du For time — « sans limite » sans plafond…), affichée en bleu et modifiable sur la carte par la case de saisie en place
   * existante (`editor`), branchée sur le même réglage que la carte dépliée. Absente : durée calculée, en noir.
   */
  readonly setting?: { readonly text: string; readonly onPress: () => void; readonly editor?: ReactNode; readonly accessibilityLabel?: string };
  /** D-720 §2 : pastilles sous le nom (`formatCardChips`) ; le résumé texte ne sert plus qu'à VoiceOver. */
  readonly chips?: readonly string[];
  /**
   * D-720 §2 (« La surface Réglages ouvre et ferme le tiroir global ; carte repliée, elle déplie et ouvre ») : surface de la couleur du
   * format derrière la durée, portant le signe Réglages. Présente : la durée (ou la valeur du réglage de durée, `setting.text`) s'y
   * affiche en noir et la valeur ne s'édite plus sur la carte (elle s'édite dans le tiroir global). [Durée réglable en bleu sur la
   * carte, case de saisie en place (écart 4 du 03/12/2026) — remplacé.]
   */
  readonly settings?: { readonly open: boolean; readonly onPress: () => void };
  /**
   * Spec D-720 §2 (22/12/2026, « Carte compacte (mouvements repliés) : en-tête inchangé […] ; dessous, la liste des mouvements en texte
   * gris et de petites photos (28 px, chevauchées, « +n » au-delà de trois) en bas à droite » ; Figma « Formats repliés — carte compacte
   * (proposition) » `15497:28233`) : mouvements du format, affichés sous l'en-tête quand la carte est repliée.
   */
  readonly compact?: readonly { readonly name: string; readonly media: MediaPreviewSource | null }[];
  /**
   * Mouvements affichés (appui sur la carte). Spec §2 du 22/12/2026 : « l'appui sur la carte ouvre et ferme uniquement les mouvements ;
   * la surface Réglages ouvre et ferme uniquement le tiroir global, sans agir sur la carte. Les deux états se combinent librement. »
   */
  readonly expanded: boolean;
  readonly onPress: () => void;
  readonly onLongPress?: () => void;
  /** Barre de déroulé (mode « Déroulé ») ; `null` sinon. */
  readonly timeline: ReactNode;
  /** Contenu déplié (réglages et tableaux du format). */
  readonly children?: ReactNode;
  /**
   * Recette du 04/12/2026 (Hermann, remarque e : « pour les formats toute la hauteur de la carte glisse à gauche, pour l’exercice libre
   * seul la zone de la synthèse de la carte glisse à gauche. Il faut que dans ce cas le comportement de l’exercice libre soit la règle ») :
   * enveloppe de la seule ligne de synthèse (glisser-pour-options) ; la barre de déroulé et la zone dépliée restent en place.
   */
  readonly wrapRow?: (row: ReactNode) => ReactNode;
  /**
   * Recette iPhone du 08/12/2026 (Hermann, autres remarques, f : « Format "Paramètres à compléter" : un liseré rouge doit faire le tour
   * du cadre du format, replié ou déployé ») : un mouvement du format a des paramètres à compléter — liseré rouge de la carte
   * d'exercice à compléter (`occurrenceCardIncompleteSurface`) autour de toute la carte, zone dépliée comprise ; teinte du format gardée.
   */
  readonly incomplete?: boolean;
  /**
   * Recette iPhone du 09/12/2026 (Hermann : « Dupliquer […] KO pour un Format, la carte n'est pas correctement affichée, je vois un ancien format ») : saisie en ligne du nom (Renommer, copie dupliquée) dans la
   * carte de format elle-même — même champ que l'en-tête de Circuit (`RenameField`), à la place du titre. [En-tête de Circuit d'origine
   * affiché à la place de la carte pendant la saisie — remplacé.]
   */
  readonly rename?: { readonly initial: string; readonly onSubmit: (name: string) => void };
  readonly testID: string;
}) {
  const t = strings.screens.composition.formatCard;
  const tint = formatModelColors(model).background;
  // Recette iPhone du 08/12/2026 (constat d, Hermann : « Ouverture et fermeture d'une carte ou d'un mouvement, tout format : le mouvement
  // d'apparition (du haut en bas) et de disparition (de bas en haut) doit se faire lentement » ; « le mouvement replier / déplier sont
  // comme pour un tiroir, le contenu apparaît et disparaît avec le tiroir ») : zone dépliée en tiroir (`useCircuitCardsReveal`), dernier
  // contenu gardé pendant le repli.
  // Spec §2 du 22/12/2026 : zone sous l'en-tête ouverte quand les mouvements OU le tiroir global sont ouverts (gestes indépendants).
  // [`expanded && children` (tiroir global seulement carte dépliée) — remplacé.]
  const open = children !== undefined && (expanded || settings?.open === true);
  const compactShown = settings !== undefined && !expanded && compact !== undefined && compact.length > 0;
  const lastChildrenRef = useRef<ReactNode>(children);
  if (open) lastChildrenRef.current = children;
  const drawer = useCircuitCardsReveal(!open, 0, 0, true, undefined, true);
  // Bord gauche du rail de la séance depuis le bord intérieur de la carte : moins le liseré, arrondi comme la mise en page.
  const railX = RAIL_LEFT_IN_CARD - snapToPixel(incomplete ? occurrenceCardIncompleteSurface.borderWidth : occurrenceCardSurface.borderWidth);
  const rowElement = (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      accessibilityRole="button"
      accessibilityLabel={`${title}, ${summary}, ${duration}`}
      accessibilityHint={expanded ? t.collapseHint : t.expandHint}
      accessibilityState={{ expanded }}
      // Recette du 04/12/2026 (remarque g de Hermann : « Composition de séance, glisser gauche : il faut un espace entre la carte du format
      // et le cadre des options ») : ligne glissée (`wrapRow`) teintée elle-même — l'écart qui la sépare des options découvre le fond, au
      // lieu de la teinte immobile de la carte.
      // Lot 51 du 06/12/2026 (remarque g de Hermann : « il manque l'arrondi en haut à droite du cadre de la carte déplacée à gauche ») :
      // la ligne glissée garde l'arrondi de la carte à sa droite (en haut ; en bas aussi quand elle est toute la carte, sans déroulé ni
      // zone dépliée). Au repos, ces arrondis épousent ceux de la carte.
      style={
        wrapRow === undefined
          ? styles.row
          : [
              styles.row,
              { backgroundColor: tint, borderTopRightRadius: ROW_RADIUS },
              timeline == null && !open && !compactShown ? { borderBottomRightRadius: ROW_RADIUS } : null,
            ]
      }
      testID={`${testID}-row`}
    >
      {settings !== undefined ? (
        // Hermann, 21/12 (D-720) : « Le rail doit relier le gabarit carré de l'illustration du for Time » — dans la Composition, le
        // rail de la séance entre dans la carte jusqu'au haut de l'illustration et repart de son bas (comme il relie les photos des
        // mouvements). [« le rail ne doit pas traverser la carte » (03/12/2026) : arrêt au bord haut de la carte — remplacé pour la carte
        // de format.]
        <View style={styles.thumbnailRail}>
          <View style={[styles.railPiece, styles.railPieceTop, { left: railX - spacing[4] }]} testID={`${testID}-rail-in`} />
          <FormatModelThumbnail model={model} testID={`${testID}-thumbnail`} />
          <View style={[styles.railPiece, styles.railPieceBottom, { left: railX - spacing[4] }]} testID={`${testID}-rail-out`} />
        </View>
      ) : (
        <FormatModelThumbnail model={model} testID={`${testID}-thumbnail`} />
      )}
      <View style={styles.texts}>
        {rename !== undefined ? (
          <RenameField initial={rename.initial} onSubmit={rename.onSubmit} style={styles.renameSlot} testID={`${testID}-rename`} />
        ) : (
          <Text style={styles.title} numberOfLines={1} testID={`${testID}-title`}>
            {title}
          </Text>
        )}
        {settings !== undefined ? (
          chips.length > 0 ? (
            <View style={styles.chips} testID={`${testID}-chips`}>
              {chips.map((chip, at) => (
                <View key={at} style={styles.chip} testID={`${testID}-chip-${at}`}>
                  <Text style={styles.chipText} numberOfLines={1}>
                    {chip}
                  </Text>
                </View>
              ))}
            </View>
          ) : null
        ) : (
          <Text style={styles.summary} numberOfLines={1} testID={`${testID}-summary`}>
            {summary}
          </Text>
        )}
      </View>
      {settings !== undefined ? (
        <SettingsSurface model={model} text={setting?.text ?? duration} open={settings.open} onPress={settings.onPress} testID={testID} />
      ) : setting === undefined ? (
        <Text style={styles.duration} numberOfLines={1} testID={`${testID}-duration`}>
          {duration}
        </Text>
      ) : (
        setting.editor ?? (
          <Pressable
            onPress={setting.onPress}
            accessibilityRole="button"
            {...(setting.accessibilityLabel !== undefined ? { accessibilityLabel: setting.accessibilityLabel } : {})}
            hitSlop={spacing[8]}
            testID={`${testID}-setting`}
          >
            {/* Hermann, 03/12/2026 : « Cadre "For Time" : écrire "Sans limite" et sur deux lignes ». [« sans limite », une ligne — remplacé.] */}
            {setting.text === strings.screens.composition.carrier.noLimit ? (
              <Text style={[styles.duration, styles.settingValue, styles.noLimit]} numberOfLines={2} testID={`${testID}-duration`}>
                {setting.text.replace(" ", "\n")}
              </Text>
            ) : (
              <Text style={[styles.duration, styles.settingValue]} numberOfLines={1} testID={`${testID}-duration`}>
                {setting.text}
              </Text>
            )}
          </Pressable>
        )
      )}
    </Pressable>
  );
  return (
    // Hermann, 03/12/2026 (affichage) : « Lorsque la carte d'un format est repliée, la couleur du fond doit rester celle de la couleur
    // du format » — teinte du format repliée comme dépliée [auparavant : fond blanc replié (`rowCollapsed`)].
    // Remarque g du 04/12/2026 : ligne glissée teintée elle-même ; le fond de la carte reste celui d'une carte sous la ligne (rendu au repos
    // inchangé : la ligne couvre la carte). [Teinte sur la carte dans tous les cas — remplacé pour la ligne glissée.]
    <View style={[styles.card, wrapRow === undefined ? { backgroundColor: tint } : null, incomplete ? styles.cardIncomplete : null]} testID={testID}>
      {wrapRow === undefined ? rowElement : wrapRow(rowElement)}
      {compactShown ? <CompactMovements movements={compact} testID={`${testID}-compact`} /> : null}
      {timeline}
      {/* Hermann, 03/12/2026 : « Appuyer dans la zone des paramètres globaux ne doit pas replier le format » — la zone dépliée garde
          les touchers non pris par ses contrôles (ils ne remontent plus jusqu'à l'appui du bloc, qui repliait le format). */}
      {drawer.mounted ? (
        // D-646 (ex-D-629, Hermann, 03/12/2026) : zone dépliée sur le jeton `params` du format (fond des paramètres) ; l'en-tête de la
        // carte garde la teinte `background` (décision du 03/12/2026 ci-dessus).
        <Reanimated.View style={drawer.style} onLayout={drawer.onLayout}>
          <Reanimated.View onLayout={drawer.onContentLayout} style={[drawer.contentStyle, drawer.contentAnimatedStyle]}>
            <View onStartShouldSetResponder={() => true} style={{ backgroundColor: formatModelTint(model).params }} testID={open ? `${testID}-expanded` : undefined}>
              <CardRailXContext.Provider value={railX}>{open ? children : lastChildrenRef.current}</CardRailXContext.Provider>
            </View>
          </Reanimated.View>
        </Reanimated.View>
      ) : null}
    </View>
  );
}

/**
 * D-720 §3 : réglage de durée du format porteur (Temps limite, Durée de chaque bloc, Durée de chaque tour) en tête du tiroir global —
 * libellé à gauche, valeur bleue modifiable à droite par la case de saisie en place existante (`editor`) ; dépassement EMOM en rouge.
 * Présentation provisoire en ligne : le gabarit en cadres de 173 × 76 relève du tiroir global (étape 2).
 */
export function FormatCarrierSettingRow({
  label,
  text,
  overflow = false,
  onPress,
  editor,
  accessibilityLabel,
  testID,
}: {
  readonly label: string;
  readonly text: string;
  readonly overflow?: boolean;
  readonly onPress: () => void;
  readonly editor?: ReactNode;
  readonly accessibilityLabel?: string;
  readonly testID: string;
}) {
  return (
    <View style={styles.carrierRow} testID={testID}>
      <Text style={styles.carrierLabel} numberOfLines={1}>
        {label}
      </Text>
      {editor ?? (
        <Pressable onPress={onPress} accessibilityRole="button" {...(accessibilityLabel !== undefined ? { accessibilityLabel } : {})} hitSlop={spacing[8]} testID={`${testID}-value`}>
          <Text style={[styles.carrierValue, overflow ? styles.carrierOverflow : null]} numberOfLines={1}>
            {text}
          </Text>
        </Pressable>
      )}
    </View>
  );
}

/**
 * Spec D-720 §2 (22/12/2026) — carte compacte, Figma `15503:28271` : zone blanche sous l'en-tête ; noms des mouvements en Inter 13 #666B78
 * séparés par « • », trois au plus puis « +n mouvements », sur 230 de large ; photos de 28 (rayon 7, liseré blanc de 1,5) chevauchées
 * (pas de 20), trois au plus puis le badge « +n » (fond blanc, liseré #D1D4DE, Inter Semi Bold 11 #111322), à 13 du bord droit.
 * Affichage seul : l'appui traverse jusqu'à la carte (ouvre les mouvements).
 */
function CompactMovements({ movements, testID }: { readonly movements: readonly { readonly name: string; readonly media: MediaPreviewSource | null }[]; readonly testID: string }) {
  const t = strings.screens.composition.formatCard;
  const resolveUri = useMediaUriResolver();
  const extra = movements.length - COMPACT_MAX;
  const names = movements.slice(0, COMPACT_MAX).map((movement) => movement.name);
  const text = extra > 0 ? [...names, extra === 1 ? t.moreMovementsOne : t.moreMovements.replace("{count}", String(extra))].join(" • ") : names.join(" • ");
  return (
    <View pointerEvents="none" style={styles.compact} testID={testID}>
      <Text style={styles.compactText} numberOfLines={2} testID={`${testID}-names`}>
        {text}
      </Text>
      <View style={styles.compactPhotos}>
        {movements.slice(0, COMPACT_MAX).map((movement, at) => (
          <View key={at} style={[styles.compactPhoto, at > 0 ? styles.compactOverlap : null]} testID={`${testID}-photo-${at}`}>
            {movement.media !== null ? (
              <MediaPreview uri={resolveUri(movement.media.uri)} isVideo={movement.media.isVideo} imageStyle={styles.compactPhotoFill} fallbackStyle={styles.compactPhotoFill} imageTestID={`${testID}-photo-${at}-image`} fallbackTestID={`${testID}-photo-${at}-fallback`} />
            ) : (
              <View style={[styles.compactPhotoFill, styles.compactPhotoEmpty]} />
            )}
          </View>
        ))}
        {extra > 0 ? (
          <View style={[styles.compactPhoto, styles.compactOverlap, styles.compactMore]} testID={`${testID}-more`}>
            <Text style={styles.compactMoreText}>{t.morePhotos.replace("{count}", String(extra))}</Text>
          </View>
        ) : null}
      </View>
    </View>
  );
}

const COMPACT_MAX = 3;

/** Lot 51 (remarque g) : arrondi intérieur de la carte (son rayon moins son filet), porté par la ligne glissée. */
const ROW_RADIUS = occurrenceCardSurface.borderRadius - occurrenceCardSurface.borderWidth;

const styles = StyleSheet.create({
  card: {
    ...occurrenceCardSurface,
    overflow: "hidden",
  },
  cardIncomplete: {
    borderWidth: occurrenceCardIncompleteSurface.borderWidth,
    borderColor: occurrenceCardIncompleteSurface.borderColor,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[12],
    padding: spacing[4],
    paddingRight: spacing[12],
  },
  // Morceaux du rail hors du flux : la carte garde ses marges autour de l'illustration ; ils s'arrêtent aux bords de la carte
  // (`overflow: hidden`) ou sous la zone qui suit (déroulé, zone dépliée, peints après).
  thumbnailRail: { position: "relative" },
  railPiece: { position: "absolute", width: RAIL_WIDTH, height: 1000, backgroundColor: RAIL_COLOR },
  railPieceTop: { bottom: "100%" },
  railPieceBottom: { top: "100%" },
  rowCollapsed: {
    backgroundColor: colors.background,
  },
  texts: {
    flex: 1,
    minWidth: 0,
    gap: spacing[4],
  },
  title: {
    ...type.compactCardTitle,
    color: colors.textPrimary,
  },
  // Champ du nom à la place du titre, sans agrandir la ligne.
  renameSlot: {
    minWidth: 0,
    minHeight: 0,
    alignSelf: "stretch",
  },
  summary: {
    fontFamily: "Inter_400Regular",
    fontWeight: "400",
    fontSize: 13,
    lineHeight: 16,
    color: colors.textSecondary,
  },
  duration: {
    ...type.compactCardTitle,
    color: colors.textPrimary,
  },
  settingValue: {
    color: colors.primary,
  },
  noLimit: {
    textAlign: "right",
  },
  // D-720 (Figma `15399:28323`) : pastille — fond #E3E8EC, rayon 10, marges 8 × 2, Inter 11 #3F434F ; écart de 6 entre pastilles.
  chips: {
    flexDirection: "row",
    gap: 6,
    overflow: "hidden",
  },
  chip: {
    backgroundColor: "#E3E8EC",
    borderRadius: 10,
    paddingHorizontal: spacing[8],
    paddingVertical: 2,
  },
  chipText: {
    fontFamily: "Inter_400Regular",
    fontWeight: "400",
    fontSize: 11,
    lineHeight: 13,
    color: "#3F434F",
  },
  // Carte compacte (Figma `15503:28271`) : zone de 50 sous l'en-tête de 58 ; texte à 13 du bord gauche et 9 du haut ; photos à 13 du bord.
  compact: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    backgroundColor: colors.background,
    minHeight: 50,
    paddingLeft: 13,
    paddingRight: 13,
    paddingTop: 9,
    paddingBottom: 9,
    gap: spacing[12],
  },
  compactText: {
    flex: 1,
    maxWidth: 230,
    alignSelf: "flex-start",
    fontFamily: "Inter_400Regular",
    fontWeight: "400",
    fontSize: 13,
    lineHeight: 16,
    color: "#666B78",
  },
  compactPhotos: { flexDirection: "row" },
  compactPhoto: {
    width: 28,
    height: 28,
    borderRadius: 7,
    borderWidth: 1.5,
    borderColor: colors.background,
    overflow: "hidden",
  },
  compactOverlap: { marginLeft: -8 },
  compactPhotoFill: { width: "100%", height: "100%" },
  compactPhotoEmpty: { backgroundColor: "#EEF0F6" },
  compactMore: {
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: "#D1D4DE",
    alignItems: "center",
    justifyContent: "center",
  },
  compactMoreText: {
    fontFamily: "Inter_600SemiBold",
    fontWeight: "600",
    fontSize: 11,
    lineHeight: 13,
    color: "#111322",
  },
  carrierRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    minHeight: 44,
    paddingHorizontal: spacing[12],
    gap: spacing[12],
  },
  carrierLabel: {
    flexShrink: 1,
    fontFamily: "Inter_500Medium",
    fontWeight: "500",
    fontSize: 14,
    lineHeight: 17,
    color: colors.textPrimary,
  },
  carrierValue: {
    ...type.compactCardTitle,
    color: colors.primary,
  },
  carrierOverflow: {
    color: colors.danger,
  },
});
