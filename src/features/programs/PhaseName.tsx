import { Text, type StyleProp, type TextStyle } from "react-native";

import { appLocaleTag } from "@/shared/i18n/locale";

/**
 * Nom d'une phase en petites capitales, la première lettre en grande capitale (Hermann, 13/12/2026 : « Écrire le nom des phases en
 * petite capitale (Grande capitale pour la première lettre) sur les quatre vues »).
 *
 * Inter, la police de l'application, n'a pas de petites capitales (aucune fonction OpenType `smcp` ni `c2sc`) : `fontVariant:
 * ["small-caps"]` resterait sans effet. Les petites capitales sont donc des capitales à {@link SMALL_CAPS_SCALE} de la taille du texte.
 */
export const SMALL_CAPS_SCALE = 0.8;

/** Grande capitale initiale et reste en capitales (petites capitales à l'affichage). */
export function smallCapsParts(name: string): { readonly initial: string; readonly rest: string } {
  const letters = [...name];
  return { initial: (letters[0] ?? "").toLocaleUpperCase(appLocaleTag), rest: letters.slice(1).join("").toLocaleUpperCase(appLocaleTag) };
}

type PhaseNameProps = {
  readonly name: string;
  /** Taille du texte (grande capitale) ; les petites capitales en prennent {@link SMALL_CAPS_SCALE}. */
  readonly size: number;
  readonly style?: StyleProp<TextStyle>;
  readonly numberOfLines?: number;
  readonly testID?: string;
  /** Nom complet lu par VoiceOver quand `name` n'en est qu'une partie (calendrier : nom continué la semaine suivante). */
  readonly label?: string;
};

export function PhaseName({ name, size, style, numberOfLines, testID, label }: PhaseNameProps) {
  const { initial, rest } = smallCapsParts(name);
  return (
    <Text style={style} numberOfLines={numberOfLines} accessibilityLabel={label ?? name} testID={testID}>
      {initial}
      <Text style={{ fontSize: Math.round(size * SMALL_CAPS_SCALE * 10) / 10 }}>{rest}</Text>
    </Text>
  );
}
