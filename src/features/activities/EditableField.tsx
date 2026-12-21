import { useEffect, useMemo, useRef, useState, type ComponentProps, type ReactNode } from "react";
import { StyleSheet, type Insets, type TextInput } from "react-native";

import { KeyboardAccessoryBar, KeyboardAccessoryContext, type KeyboardAccessorySource } from "@/features/activities/KeyboardAccessoryBar";
import { KeyboardField, KeyboardFieldGrowContext } from "@/features/activities/KeyboardField";
import { tableCellStyle, tableCellValueStyle } from "@/features/activities/sheetTable";
import { spacing } from "@/shared/ui/tokens";
import { VALUE_FIELD_HEIGHT, VALUE_FIELD_RADIUS } from "@/shared/ui/valueField";
import { useReduceMotion } from "@/shared/ui/useReduceMotion";

/**
 * Champ éditable standard de KODJO, hors de la modale « Paramètres d'exécution » — recette du 16/12/2026, Hermann : « quand il y a un
 * focus sur un champ, le format "standard" n'est pas respecté (taille du liseré, taille du texte, la durée en format sexagésimal...), et
 * le comportement non plus (appui sur précédent / suivant), alors qu'il est utilisé dans tous les paramètres d'exécution. S'il n'y a
 * pas de composant qui définit ce format, crée-le maintenant pour qu'il soit réutilisable une bonne fois pour toutes, et que tous les
 * focus sur un champ éditable soient les mêmes. »
 *
 * Aucune règle nouvelle : assemblage des pièces de la référence (modale « Paramètres d'exécution ») —
 * - champ : `KeyboardField` en mode cellule (D-434 : aucune sélection native, curseur masqué, première frappe qui remplace) ;
 * - focus : standard unique `fieldFocus` (agrandissement, liseré fin, fond bleu pâle), activé par `KeyboardFieldGrowContext` ;
 * - gabarit : cellule des tableaux de la modale (`tableCellStyle`, `tableCellValueStyle`, largeur ajustée comme `keyboardCell`) ;
 * - barre native rattachée au clavier : Précédent / Suivant / Fermer (`KeyboardAccessoryBar`, comme `useSheetKeyboard`).
 *
 * Usage : `EditableFieldScope` autour des champs d'un écran (une barre, un ordre de champs) ; `EditableCell` pour chaque champ.
 * La modale « Paramètres d'exécution » garde son propre câblage (`useSheetKeyboard`), référence de ce standard.
 */

/** Précédent / Suivant dans un ordre de champs : identifiants voisins du champ actif. */
export function fieldSequence<Id>(order: readonly Id[], active: Id | null): { readonly previous: Id | null; readonly next: Id | null } {
  const index = active === null ? -1 : order.indexOf(active);
  if (index < 0) return { previous: null, next: null };
  return { previous: order[index - 1] ?? null, next: order[index + 1] ?? null };
}

/** Option de la barre (à gauche de Précédent), comme « Sans limite » des Formats. */
export type EditableFieldOption = { readonly label: string; readonly selected: boolean; readonly onPress: () => void; readonly testID: string };

export function EditableFieldScope({
  canPrevious,
  canNext,
  onPrevious,
  onNext,
  onClose,
  option = null,
  unitMenu = null,
  children,
}: {
  readonly canPrevious: boolean;
  readonly canNext: boolean;
  readonly onPrevious: () => void;
  readonly onNext: () => void;
  /** « Fermer » : applique la saisie et ferme le clavier. */
  readonly onClose: () => void;
  readonly option?: EditableFieldOption | null;
  /** D-713 : bouton d'unité de la barre (liste des unités, modèle « Distance : clavier numérique »), pour le champ en saisie. */
  readonly unitMenu?: ComponentProps<typeof KeyboardAccessoryBar>["unitMenu"];
  readonly children: ReactNode;
}) {
  const reduceMotion = useReduceMotion();
  const grow = useMemo(() => ({ reduceMotion }), [reduceMotion]);
  const bar: KeyboardAccessorySource = {
    withText: false,
    bar: (
      <KeyboardAccessoryBar
        attached
        reduceMotion={reduceMotion}
        canPrevious={canPrevious}
        canNext={canNext}
        onPrevious={onPrevious}
        onNext={onNext}
        onClose={onClose}
        option={option}
        unitMenu={unitMenu}
        animated
      />
    ),
  };
  return (
    <KeyboardFieldGrowContext.Provider value={grow}>
      <KeyboardAccessoryContext.Provider value={bar}>{children}</KeyboardAccessoryContext.Provider>
    </KeyboardFieldGrowContext.Provider>
  );
}

/** Champ éditable standard (cellule), focalisé à son ouverture si `autoFocus`. Identifiants : ceux de `KeyboardField`. */
export function EditableCell({
  mode,
  displayValue,
  editText,
  onChangeText,
  onDone,
  accessibilityLabel,
  autoFocus = false,
  invalid = false,
  hitSlop,
  inputRef,
  testID,
}: {
  readonly mode: "cellDuration" | "cellInteger" | "cellDecimal";
  readonly displayValue: string;
  readonly editText: string;
  readonly onChangeText: (text: string) => void;
  /** Sortie du champ : saisie appliquée par l'appelant. */
  readonly onDone: () => void;
  readonly accessibilityLabel: string;
  readonly autoFocus?: boolean;
  readonly invalid?: boolean;
  readonly hitSlop?: Insets;
  /** Entrée native (focus donné par l'appelant, Précédent / Suivant d'un champ préparé). */
  readonly inputRef?: (node: TextInput | null) => void;
  readonly testID: string;
}) {
  const input = useRef<TextInput | null>(null);
  const [focused, setFocused] = useState(false);
  useEffect(() => {
    if (autoFocus) input.current?.focus();
    // À l'ouverture seulement.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <KeyboardField
      mode={mode}
      displayValue={displayValue}
      editText={editText}
      active={focused}
      onFocus={() => setFocused(true)}
      onBlur={() => {
        setFocused(false);
        onDone();
      }}
      onChangeText={onChangeText}
      inputRef={(node) => {
        input.current = node;
        inputRef?.(node);
      }}
      accessibilityLabel={accessibilityLabel}
      invalid={invalid}
      {...(hitSlop !== undefined ? { hitSlop } : {})}
      style={[tableCellStyle, styles.cell]}
      valueStyle={tableCellValueStyle}
      testID={testID}
    />
  );
}

const styles = StyleSheet.create({
  // Gabarit des cellules clavier de la modale « Paramètres d'exécution » (`keyboardCell`) : largeur ajustée à la valeur.
  // Recette du 19/12/2026 (Hermann : « la taille du focus n'est pas conforme », vidéo du tableau des Formats en référence) : gabarit
  // de la cellule des tableaux des Formats (hauteur 24, rayon 10 des champs de valeur), valeur sur une ligne. [Gabarit des tableaux de
  // la modale (hauteur du champ, rayon 8) — remplacé.]
  cell: {
    width: "auto",
    alignSelf: "center",
    minHeight: VALUE_FIELD_HEIGHT,
    borderRadius: VALUE_FIELD_RADIUS,
    paddingHorizontal: spacing[12],
    flexShrink: 0,
  },
});
