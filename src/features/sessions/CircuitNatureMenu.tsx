import {
  Button as SwiftUIButton,
  Host,
  Image as SwiftUIImage,
  Menu,
  Text as SwiftUIText,
} from "@expo/ui/swift-ui";
import {
  accessibilityLabel as swiftUIAccessibilityLabel,
  accessibilityValue as swiftUIAccessibilityValue,
  contentShape as swiftUIContentShape,
  frame as swiftUIFrame,
  shapes as swiftUIShapes,
} from "@expo/ui/swift-ui/modifiers";
import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { AccessibilityInfo, Platform, Pressable, StyleSheet, Text, View } from "react-native";

import { CIRCUIT_NATURES, type CircuitNature } from "@/domain/sessions/circuit";
import { AnchoredPanel, type AnchoredPanelPlacement } from "@/features/activities/AnchoredPanel";
import { strings } from "@/shared/i18n";
import { KodjoIcon } from "@/shared/ui/KodjoIcon";
import { colors, fixedRadii, spacing, type } from "@/shared/ui/tokens";

/**
 * Repli Android / web — valeurs d'intégration locales (`NON VÉRIFIABLE` : Figma ne dessine que
 * le rendu iOS, menu natif) : largeur fixe du panneau (un panneau absolu sans largeur se
 * mesurerait sur son hôte), cible 44 du déclencheur et de chaque option.
 */
const PANEL_WIDTH = 280;
const TOUCH_TARGET = 44;
const CHECK_SIZE = 24;

/** Écart entre le bas de l'en-tête du Circuit et le panneau (Android / web). */
export const CIRCUIT_NATURE_PANEL_GAP = spacing[4];

/** Nom accessible d'une option : libellé et sous-texte (CE-CIR-01), comme l'Enchaînement de la Feuille. */
export function circuitNatureOptionAccessibilityLabel(nature: CircuitNature): string {
  const option = strings.screens.composition.circuit.nature.options[nature];
  return `${option.title}, ${option.subtitle}`;
}

/** iOS : titre, sous-titre (description) et, pour la nature courante, la coche. */
function natureOptionLabel(option: CircuitNature, selected: boolean) {
  const { title, subtitle } = strings.screens.composition.circuit.nature.options[option];
  const texts = [<SwiftUIText key="title">{title}</SwiftUIText>, <SwiftUIText key="subtitle">{subtitle}</SwiftUIText>];
  return selected ? [...texts, <SwiftUIImage key="check" systemName="checkmark" />] : texts;
}

function natureAccessibilityValue(nature: CircuitNature): string {
  return strings.screens.composition.circuit.nature.options[nature].title;
}

export type CircuitNatureMenuProps = {
  /** Nature courante : option cochée, valeur annoncée. */
  readonly nature: CircuitNature;
  /** Rendu du déclencheur : la pastille d'unité (dessin seul, sans rôle accessible). */
  readonly trigger: ReactNode;
  /**
   * PRE-6 story 7.9 (j6d-5) — iOS : texte du déclencheur (« tours », « série »…). Le libellé du
   * `Menu` natif est une vue React Native hébergée (`RNHostView matchContents` dans `Host
   * matchContents`) : le `Host` impose à Yoga la taille de son contenu SwiftUI, et ce contenu suit la
   * taille de la vue hébergée — une boucle circulaire. Un texte qui S'ALLONGE (« tours » → « séries »,
   * « tour » → « tours », police agrandie) est mis en page dans l'ancienne largeur et tronqué
   * (« sér… ») : la vue ne grandit pas, l'hôte non plus ; un texte qui raccourcit se réduit. À chaque
   * changement de cette clé (texte de l'unité et échelle de police), l'hôte natif est remonté
   * (`key`) et remesuré au nouveau contenu, comme au premier affichage.
   * [Depuis le constat du 03/12/2026, le déclencheur n'est plus hébergé dans le libellé (voir `NativeNatureMenu`) : la boucle
   * décrite ci-dessus n'existe plus ; la clé ne fait que remonter l'hôte, posé par-dessus le déclencheur.]
   */
  readonly triggerLayoutKey?: string;
  /** Android / web : panneau ouvert (état `expanded` du déclencheur). */
  readonly isOpen: boolean;
  /** Android / web : demande d'ouverture du panneau par l'écran. */
  readonly onOpen: () => void;
  /** Android / web : second toucher du déclencheur, fermeture sans choix. */
  readonly onClose: () => void;
  /** iOS : option choisie dans le menu natif (y compris la nature courante, que l'écran ignore). */
  readonly onSelect: (nature: CircuitNature) => void;
  /**
   * Demande de focus VoiceOver / TalkBack sur la pastille, incrémentée par l'écran seulement
   * quand l'utilisateur ferme le choix (ou le dialogue de perte) — jamais quand un dialogue
   * s'ouvre, que la sortie commence ou que l'écran perd le premier plan. 0 : aucune demande.
   */
  readonly focusRequest: number;
  readonly testID: string;
};

/**
 * Déclencheur du choix de nature du Circuit (PRE-6 story 3.2, CE-CIR-01, CIR-10, Figma
 * `8328:34805`) : la pastille d'unité seule. Deux options « Circuit de tours » / « Circuit de
 * séries », la nature courante cochée ; aucune troisième option. PRE-9 B.1a (D-451, complément du
 * 28/10 ; RM-027) : le déclencheur est l'adjectif de nature de l'en-tête (« groupées » /
 * « alternées ») ; options « Séries groupées » / « Séries alternées ».
 *
 * - iOS (primitives natives, AGENTS.md) : `Menu` SwiftUI d'`@expo/ui`, hébergé par `Host` et
 *   `RNHostView`, même mécanisme que l'Enchaînement de la Feuille (`SideOrderMenu` de
 *   `ExecutionParametersSheet.tsx`) : un `Button` SwiftUI par option, coche `checkmark` sur la
 *   courante. Le sous-texte est porté par le nom accessible de l'option (comme l'Enchaînement) :
 *   le `Button` d'`@expo/ui` n'expose pas de sous-titre avec une icône système [complété par la
 *   recette du 29/10, ent-3 : le sous-texte est AUSSI affiché, en sous-titre natif — libellé du
 *   `Button` composé de deux `Text` et de la coche en `Image`]. Un toucher
 *   extérieur ferme le menu sans rien choisir. PRE-6 story 7.3 : la pastille reste le déclencheur,
 *   entre le nombre et le + du stepper toujours affiché [remplacé par PRE-9 B.1a : l'adjectif].
 * - Android et web : bouton « Nature du circuit » (cible 44) ; le panneau `CircuitNaturePanel`
 *   est hébergé par l'écran dans un parent qui le contient entièrement (sur Android, un toucher
 *   hors des limites du parent n'atteint pas ses enfants).
 */
export function CircuitNatureMenu(props: CircuitNatureMenuProps) {
  const focusRef = useRef<View>(null);
  const lastRequestRef = useRef(props.focusRequest);
  useEffect(() => {
    if (props.focusRequest === lastRequestRef.current) return;
    lastRequestRef.current = props.focusRequest;
    if (focusRef.current) AccessibilityInfo.sendAccessibilityEvent(focusRef.current, "focus");
  }, [props.focusRequest]);

  if (Platform.OS === "ios") {
    return <NativeNatureMenu {...props} focusRef={focusRef} />;
  }
  return <NatureTrigger {...props} focusRef={focusRef} />;
}

type WithFocusRef = CircuitNatureMenuProps & { readonly focusRef: RefObject<View | null> };

/*
 * Constat de Hermann du 03/12/2026 (« Quand j'ouvre la séance il y a des bugs d'affichage au niveau du circuit […]. Cela se remet en
 * place en cliquant quelque part sur l'écran en général. » ; captures : « Séries groupées » dessiné sur la première carte du Circuit ou
 * sur le titre « Circuit ») : le déclencheur était dessiné DANS le libellé du menu natif (`RNHostView matchContents`). La vue React
 * Native hébergée y est posée par SwiftUI (conteneur d'`@expo/ui`, recalé seulement à sa propre mise en page), puis repositionnée par
 * React Native à chaque mise à jour de sa mise en page : elle reste décalée jusqu'à la passe SwiftUI suivante (un toucher). Même cause
 * et même remède que « De chaque côté » (recette du 29/11, `NativeSideOrderMenu`) : le déclencheur est dessiné par React Native, à sa
 * place dans l'en-tête ; l'hôte du menu natif est posé par-dessus, à sa taille, avec un libellé SwiftUI vide qui en prend toute la
 * surface au toucher (`frame`, `contentShape`). Le menu reste le menu natif iOS. [Libellé du menu = `RNHostView matchContents`
 * hébergeant le déclencheur — remplacé.]
 */
function NativeNatureMenu({ nature, trigger, triggerLayoutKey, onSelect, testID, focusRef }: WithFocusRef) {
  const t = strings.screens.composition.circuit.nature;
  const [size, setSize] = useState<{ readonly width: number; readonly height: number } | null>(null);
  return (
    // Cible du focus rendu : le conteneur du menu natif (VoiceOver se pose sur son élément).
    <View
      ref={focusRef}
      collapsable={false}
      onLayout={(event) => {
        const { width, height } = event.nativeEvent.layout;
        setSize((current) => (current !== null && current.width === width && current.height === height ? current : { width, height }));
      }}
      testID={`${testID}-focus`}
    >
      <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" testID={`${testID}-trigger`}>
        {trigger}
      </View>
      {/* Story 7.9 : hôte remonté quand le texte du déclencheur change (voir `triggerLayoutKey`). */}
      <Host key={triggerLayoutKey} style={StyleSheet.absoluteFill} testID={testID}>
        <Menu
          label={
            <SwiftUIText
              modifiers={[
                ...(size === null ? [] : [swiftUIFrame({ width: size.width, height: size.height })]),
                swiftUIContentShape(swiftUIShapes.rectangle()),
              ]}
            >
              {" "}
            </SwiftUIText>
          }
          modifiers={[swiftUIAccessibilityLabel(t.accessibilityLabel), swiftUIAccessibilityValue(natureAccessibilityValue(nature))]}
        >
          {CIRCUIT_NATURES.map((option) => (
            // PRE-9, recette iPhone du 29/10 (ent-3, Hermann : « Il manque la description. S'assurer
            // que la description est écrite plus petit par rapport au titre. ») : libellé composé de
            // deux `Text` SwiftUI — dans un `Menu`, iOS rend le premier en titre et le second en
            // sous-titre, plus petit et secondaire (rendu natif) ; la coche est une `Image` système.
            <SwiftUIButton
              key={option}
              modifiers={[swiftUIAccessibilityLabel(circuitNatureOptionAccessibilityLabel(option))]}
              onPress={() => onSelect(option)}
              testID={`${testID}-${option}`}
            >
              {natureOptionLabel(option, option === nature)}
            </SwiftUIButton>
          ))}
        </Menu>
      </Host>
    </View>
  );
}

function NatureTrigger({ nature, trigger, isOpen, onOpen, onClose, testID, focusRef }: WithFocusRef) {
  const t = strings.screens.composition.circuit.nature;
  return (
    <Pressable
      ref={focusRef}
      onPress={isOpen ? onClose : onOpen}
      accessibilityRole="button"
      accessibilityLabel={t.accessibilityLabel}
      accessibilityValue={{ text: natureAccessibilityValue(nature) }}
      accessibilityState={{ expanded: isOpen }}
      style={styles.trigger}
      testID={testID}
    >
      <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {trigger}
      </View>
    </Pressable>
  );
}

export type CircuitNaturePanelProps = {
  readonly nature: CircuitNature;
  /** Position dans le repère de l'hôte, qui doit contenir tout le panneau. */
  readonly placement: AnchoredPanelPlacement;
  /** Toucher extérieur ou échappement : fermeture sans choix, aucune mutation. */
  readonly onDismiss: () => void;
  readonly onSelect: (nature: CircuitNature) => void;
  readonly testID: string;
};

/**
 * Android et web : `AnchoredPanel` existant avec les deux options (libellé et sous-texte
 * affichés, coche `state-selected` sur la courante), aligné à droite sous la pastille.
 */
export function CircuitNaturePanel({ nature, placement, onDismiss, onSelect, testID }: CircuitNaturePanelProps) {
  const t = strings.screens.composition.circuit.nature;
  return (
    <AnchoredPanel placement={placement} onDismiss={onDismiss} style={styles.panel} testID={testID}>
      {CIRCUIT_NATURES.map((option) => {
        const selected = option === nature;
        return (
          <Pressable
            key={option}
            onPress={() => onSelect(option)}
            accessibilityRole="button"
            accessibilityLabel={circuitNatureOptionAccessibilityLabel(option)}
            accessibilityState={{ selected }}
            style={styles.option}
            testID={`${testID}-${option}`}
          >
            <View style={styles.optionText}>
              <Text style={styles.optionTitle}>{t.options[option].title}</Text>
              <Text style={styles.optionSubtitle}>{t.options[option].subtitle}</Text>
            </View>
            <View style={styles.check}>
              {selected ? (
                <KodjoIcon name="state-selected" size={CHECK_SIZE} tintColor={colors.primary} testID={`${testID}-${option}-check`} />
              ) : null}
            </View>
          </Pressable>
        );
      })}
    </AnchoredPanel>
  );
}

const styles = StyleSheet.create({
  // Cible 44 sans changer le dessin : la ligne du compteur fait déjà 44 de haut.
  trigger: {
    minWidth: TOUCH_TARGET,
    minHeight: TOUCH_TARGET,
    alignItems: "center",
    justifyContent: "center",
  },
  panel: {
    width: PANEL_WIDTH,
    backgroundColor: colors.background,
    borderRadius: fixedRadii[12],
    paddingVertical: spacing[4],
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.16,
    shadowRadius: 24,
    elevation: 8,
  },
  option: {
    minHeight: TOUCH_TARGET,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[8],
    paddingHorizontal: spacing[12],
    paddingVertical: spacing[6],
  },
  optionText: {
    flex: 1,
    gap: spacing[2],
  },
  optionTitle: {
    ...type.editableValue,
    color: colors.textPrimary,
  },
  optionSubtitle: {
    ...type.supporting,
    color: colors.textSecondary,
  },
  check: {
    width: CHECK_SIZE,
    height: CHECK_SIZE,
  },
});
