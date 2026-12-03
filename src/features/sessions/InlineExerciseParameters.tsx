import { useEffect, useRef, useState } from "react";
import { Keyboard, Pressable, StyleSheet, Text, View, type TextInput } from "react-native";

import { formatPrimeDuration } from "@/domain/activities/durationFormat";
import {
  EXECUTION_BOUNDS,
  numberTarget,
  seriesRowsOf,
  unsetTarget,
  validateForSave,
  type ExecutionParameters,
  type ExecutionParametersInput,
} from "@/domain/activities/ExecutionParameters";
import { effectiveParameters, openSheetDraft, setSeriesCount, setUniformTarget, type ExecutionSheetDraft } from "@/domain/activities/ExecutionParametersDraft";
import { cellDurationSeconds, cellIntegerValue, mmssDigitsOf } from "@/features/activities/cellEntry";
import { UNIFORM_DURATION_BOUNDS, UNIFORM_REPETITIONS_BOUNDS } from "@/features/activities/ExecutionParametersSheet";
import { KeyboardAccessoryBar, KeyboardAccessoryContext } from "@/features/activities/KeyboardAccessoryBar";
import { KeyboardField } from "@/features/activities/KeyboardField";
import { tableCellStyle, tableCellValueStyle } from "@/features/activities/sheetTable";
import type { KeyboardFrame } from "@/features/activities/useSheetKeyboard";
import type { SessionDraftExercise } from "@/domain/sessions/SessionDraft";
import { useDurationKeyboardFrame } from "@/features/sessions/CarrierDurationSheet";
import { strings } from "@/shared/i18n";
import { useReduceMotion } from "@/shared/ui/useReduceMotion";
import { colors, spacing, type } from "@/shared/ui/tokens";

/**
 * D-642 (DSF `DSF-CIRCUIT-CYCLE-LISTE-DEROULE-2026-12-02.md` §5 ; réponse de Hermann du 03/12/2026 : « Oui, dépliage en place ») — carte
 * d'exercice dépliée **dans la liste** de la Composition : plus de feuille ni de voile ; champs « Séries » et « Répétitions » (ou
 * « Durée » en mode Durée) saisis au clavier numérique iOS, barre Précédent / Suivant / Fermer du bloc « Clavier natif avec barre de
 * navigation » réutilisé tel quel (`KeyboardField` + `KeyboardAccessoryBar` rattachée, primitive native `InputAccessoryView`).
 *
 * Même source de vérité et mêmes règles que la feuille « Paramètres d'exécution » : Brouillon de feuille (`openSheetDraft`, N hérité
 * d'un Circuit de séries), transitions `setSeriesCount` / `setUniformTarget`, saisie des cellules (`cellIntegerValue`,
 * `cellDurationSeconds`), bornes de la Cible commune de la feuille (`UNIFORM_*_BOUNDS`), validation d'enregistrement
 * (`validateForSave`) puis application au brouillon de Séance par la règle du ✓ de la feuille (`withAppliedExerciseParameters`,
 * fournie par l'écran). Chaque sortie de champ applique sa valeur ; « Fermer » range le clavier (la carte reste dépliée, un nouveau
 * toucher de la carte la replie). Les autres paramètres (phases, charges, côtés, cadence, récupération…) restent dans la feuille
 * existante, ouverte par « Tous les paramètres ».
 *
 * Contenu remonté : si le champ saisi passe sous le clavier, la Composition défile de l'écart (`scrollBy`, même mécanisme que la
 * saisie en place des durées, `InlineDurationField`) ; l'écran réserve la hauteur du clavier sous la liste (`onKeyboardFrame`).
 */

type InlineField = "count" | "target";

/** Carte éligible à la saisie en place : Exercice complet, séries identiques, Mode Répétitions ou Durée (sinon : feuille). */
export function inlineParametersMode(parameters: ExecutionParametersInput): "REPETITIONS" | "DURATION" | null {
  if (parameters.series.kind !== "UNIFORM") return null;
  return parameters.mode === "REPETITIONS" || parameters.mode === "DURATION" ? parameters.mode : null;
}

const KEYBOARD_MARGIN = spacing[16];

export function InlineExerciseParameters({
  exercise,
  inheritedSeriesCount,
  baseline,
  onApply,
  onOpenSheet,
  onKeyboardFrame,
  scrollBy,
  testID,
}: {
  readonly exercise: SessionDraftExercise;
  /** N hérité d'un Circuit de séries : « Séries » affiché, non modifiable (règle de la feuille). */
  readonly inheritedSeriesCount: boolean;
  /** Ligne de base d'ouverture (AD-13), comme la feuille. */
  readonly baseline: ExecutionParametersInput | null;
  readonly onApply: (parameters: ExecutionParameters) => void;
  readonly onOpenSheet: () => void;
  readonly onKeyboardFrame: (frame: KeyboardFrame | null) => void;
  readonly scrollBy: (delta: number) => void;
  readonly testID: string;
}) {
  const t = strings.screens.composition.inlineParameters;
  const reduceMotion = useReduceMotion();
  const [draft, setDraft] = useState<ExecutionSheetDraft>(() => openSheetDraft(exercise.executionParameters, { inheritedSeriesCount }));
  const draftRef = useRef(draft);
  useEffect(() => {
    draftRef.current = draft;
  }, [draft]);
  const [active, setActive] = useState<InlineField | null>(null);
  const [text, setText] = useState("");
  const textRef = useRef("");
  const inputs = useRef<Partial<Record<InlineField, TextInput | null>>>({});
  const boxRef = useRef<View | null>(null);
  const keyboard = useDurationKeyboardFrame(active !== null);
  const parameters = effectiveParameters(draft);
  const mode = parameters.mode === "DURATION" ? "DURATION" : "REPETITIONS";
  const fields: readonly InlineField[] = inheritedSeriesCount ? ["target"] : ["count", "target"];

  useEffect(() => {
    onKeyboardFrame(keyboard);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- remontée du cadre seulement.
  }, [keyboard]);
  useEffect(() => () => onKeyboardFrame(null), [onKeyboardFrame]);
  // Ouverture : focus sur « Séries » (DSF §5, « Nombre de séries : clavier numérique »), sinon sur la Cible si N est hérité.
  useEffect(() => {
    const frame = requestAnimationFrame(() => inputs.current[fields[0]!]?.focus());
    return () => cancelAnimationFrame(frame);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- une fois, au dépliage.
  }, []);
  // Champ sous le clavier : la Composition remonte de l'écart (sinon rien ne bouge).
  useEffect(() => {
    if (keyboard === null) return undefined;
    const frame = requestAnimationFrame(() =>
      boxRef.current?.measureInWindow((_x, y, _width, height) => {
        const overlap = y + height + KEYBOARD_MARGIN - keyboard.screenY;
        if (overlap > 0) scrollBy(overlap);
      }),
    );
    return () => cancelAnimationFrame(frame);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- à l'ouverture du clavier.
  }, [keyboard?.screenY]);

  const valueOf = (field: InlineField, base: ExecutionSheetDraft): number | null => {
    if (field === "count") return base.count;
    const target = seriesRowsOf(effectiveParameters(base))[0]?.target;
    return target?.kind === "NUMBER" ? target.value : null;
  };
  const editTextOf = (field: InlineField, base: ExecutionSheetDraft): string => {
    const value = valueOf(field, base);
    if (value === null) return "";
    return field === "target" && mode === "DURATION" ? mmssDigitsOf(value) : String(value);
  };
  const displayOf = (field: InlineField): string => {
    const value = valueOf(field, draft);
    if (value === null) return "—";
    return field === "target" && mode === "DURATION" ? formatPrimeDuration(value) : String(value);
  };

  /** Sortie d'un champ : règles de la feuille (`applyScalar` pour « count » et « uniformTarget »), puis application au brouillon. */
  const leave = (field: InlineField, entered: string) => {
    const base = draftRef.current;
    let next = base;
    if (field === "count") {
      const value = cellIntegerValue(entered, EXECUTION_BOUNDS.seriesCount);
      if (value !== null && value !== base.count && !base.inheritedSeriesCount) next = setSeriesCount(base, value);
    } else {
      const value = mode === "DURATION" ? cellDurationSeconds(entered, UNIFORM_DURATION_BOUNDS) : cellIntegerValue(entered, UNIFORM_REPETITIONS_BOUNDS);
      const current = seriesRowsOf(effectiveParameters(base))[0]?.target;
      if (value === null) next = current === undefined || current.kind === "UNSET" ? base : setUniformTarget(base, unsetTarget());
      else if (!(current?.kind === "NUMBER" && current.value === value)) next = setUniformTarget(base, numberTarget(value));
    }
    if (next === base) return;
    draftRef.current = next;
    setDraft(next);
    const validated = validateForSave(effectiveParameters(next), baseline);
    if (validated.ok) onApply(validated.value);
  };

  const focusField = (field: InlineField) => inputs.current[field]?.focus();
  const index = active === null ? -1 : fields.indexOf(active);
  const bar = (
    <KeyboardAccessoryBar
      attached
      reduceMotion={reduceMotion}
      canPrevious={index > 0}
      canNext={index >= 0 && index < fields.length - 1}
      onPrevious={() => (index > 0 ? focusField(fields[index - 1]!) : undefined)}
      onNext={() => (index >= 0 && index < fields.length - 1 ? focusField(fields[index + 1]!) : undefined)}
      onClose={() => Keyboard.dismiss()}
    />
  );
  const accessory = { bar, withText: false };

  const field = (id: InlineField, label: string) => (
    <View style={styles.field} key={id}>
      <Text style={styles.label} numberOfLines={1}>
        {label}
      </Text>
      {id === "count" && inheritedSeriesCount ? (
        <Text style={[tableCellValueStyle, styles.readOnly]} testID={`${testID}-${id}-value`}>
          {displayOf(id)}
        </Text>
      ) : (
        <KeyboardField
          mode={id === "target" && mode === "DURATION" ? "cellDuration" : "cellInteger"}
          displayValue={displayOf(id)}
          editText={active === id ? text : editTextOf(id, draft)}
          active={active === id}
          onFocus={() => {
            const initial = editTextOf(id, draftRef.current);
            textRef.current = initial;
            setText(initial);
            setActive(id);
          }}
          onBlur={() => {
            leave(id, textRef.current);
            setActive((current) => (current === id ? null : current));
          }}
          onChangeText={(next) => {
            textRef.current = next;
            setText(next);
          }}
          inputRef={(input) => {
            inputs.current[id] = input;
          }}
          accessibilityLabel={label}
          style={tableCellStyle}
          valueStyle={tableCellValueStyle}
          testID={`${testID}-${id}`}
        />
      )}
    </View>
  );

  return (
    <KeyboardAccessoryContext.Provider value={accessory}>
      <View ref={boxRef} collapsable={false} style={styles.panel} testID={testID}>
        <View style={styles.fields}>
          {field("count", t.series)}
          {field("target", mode === "DURATION" ? t.duration : t.repetitions)}
        </View>
        <Pressable
          onPress={() => {
            Keyboard.dismiss();
            onOpenSheet();
          }}
          accessibilityRole="button"
          accessibilityHint={t.allParametersHint}
          hitSlop={spacing[8]}
          style={styles.more}
          testID={`${testID}-all-parameters`}
        >
          <Text style={styles.moreText}>{t.allParameters}</Text>
        </Pressable>
      </View>
    </KeyboardAccessoryContext.Provider>
  );
}

const styles = StyleSheet.create({
  panel: {
    gap: spacing[8],
    paddingTop: spacing[8],
  },
  fields: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[16],
  },
  field: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[8],
  },
  label: {
    ...type.label,
    color: colors.textLabel,
  },
  readOnly: {
    opacity: 0.6,
  },
  more: {
    alignSelf: "flex-start",
  },
  moreText: {
    ...type.body,
    color: colors.primary,
  },
});
