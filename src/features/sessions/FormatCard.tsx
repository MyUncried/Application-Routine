import { useRef, type ReactNode } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Reanimated from "react-native-reanimated";

import { circuitRoleOf } from "@/domain/sessions/formats";
import { showsExecution, type FormatModelKey } from "@/domain/sessions/formatModels";
import { modelStateOfCircuit } from "@/domain/sessions/formatReedit";
import type { SessionDraftExercise } from "@/domain/sessions/SessionDraft";
import type { StructureCircuit } from "@/domain/sessions/structure";
import { formatOccurrenceCardPrescription } from "@/features/sessions/compositionPresentation";
import { formatModelColors, formatModelTint, FormatModelThumbnail } from "@/features/sessions/FormatsWindow";
import { RenameField, useCircuitCardsReveal } from "@/features/sessions/CircuitHeader";
import { occurrenceCardIncompleteSurface, occurrenceCardSurface } from "@/features/sessions/OccurrenceCard";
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

export function FormatCard({
  model,
  title,
  summary,
  duration,
  setting,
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
  const open = expanded && children !== undefined;
  const lastChildrenRef = useRef<ReactNode>(children);
  if (open) lastChildrenRef.current = children;
  const drawer = useCircuitCardsReveal(!open, 0, 0, true, undefined, true);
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
              timeline == null && !(expanded && children !== undefined) ? { borderBottomRightRadius: ROW_RADIUS } : null,
            ]
      }
      testID={`${testID}-row`}
    >
      <FormatModelThumbnail model={model} testID={`${testID}-thumbnail`} />
      <View style={styles.texts}>
        {rename !== undefined ? (
          <RenameField initial={rename.initial} onSubmit={rename.onSubmit} style={styles.renameSlot} testID={`${testID}-rename`} />
        ) : (
          <Text style={styles.title} numberOfLines={1} testID={`${testID}-title`}>
            {title}
          </Text>
        )}
        <Text style={styles.summary} numberOfLines={1} testID={`${testID}-summary`}>
          {summary}
        </Text>
      </View>
      {setting === undefined ? (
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
      {timeline}
      {/* Hermann, 03/12/2026 : « Appuyer dans la zone des paramètres globaux ne doit pas replier le format » — la zone dépliée garde
          les touchers non pris par ses contrôles (ils ne remontent plus jusqu'à l'appui du bloc, qui repliait le format). */}
      {drawer.mounted ? (
        // D-646 (ex-D-629, Hermann, 03/12/2026) : zone dépliée sur le jeton `params` du format (fond des paramètres) ; l'en-tête de la
        // carte garde la teinte `background` (décision du 03/12/2026 ci-dessus).
        <Reanimated.View style={drawer.style} onLayout={drawer.onLayout}>
          <Reanimated.View onLayout={drawer.onContentLayout} style={[drawer.contentStyle, drawer.contentAnimatedStyle]}>
            <View onStartShouldSetResponder={() => true} style={{ backgroundColor: formatModelTint(model).params }} testID={open ? `${testID}-expanded` : undefined}>
              {open ? children : lastChildrenRef.current}
            </View>
          </Reanimated.View>
        </Reanimated.View>
      ) : null}
    </View>
  );
}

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
});
