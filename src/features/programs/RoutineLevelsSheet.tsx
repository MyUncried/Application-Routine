import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ActionSheetIOS, ActivityIndicator, Alert, Animated, Platform, Pressable, ScrollView, StyleSheet, Text, View, type StyleProp, type TextInput, type TextStyle, type ViewStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import type { EligibleParameter } from "@/domain/planning/levelApplication";
import type { LocalDate } from "@/domain/planning/Routine";
import type { TrackedParameter } from "@/domain/planning/RoutineLevelRepository";
import { LevelMatrixError, type LevelNature, type RoutineLevel } from "@/domain/planning/routineLevels";
import { MediaPreview, useMediaUriResolver } from "@/features/activities/MediaPreview";
import { KeyboardAccessoryBar, KeyboardAccessoryContext, type KeyboardAccessorySource } from "@/features/activities/KeyboardAccessoryBar";
import { KeyboardField } from "@/features/activities/KeyboardField";
import { fillTemplate } from "@/features/activities/movementChoicePresentation";
import type { LevelTriggerRequest } from "@/features/programs/LevelTriggerSheet";
import { strings } from "@/shared/i18n";
import { catalogueColors } from "@/shared/ui/catalogueContext";
import { KodjoIcon } from "@/shared/ui/KodjoIcon";
import { NativeSheetTop } from "@/shared/ui/SheetFixedTop";
import { colors, spacing } from "@/shared/ui/tokens";
import { useReduceMotion } from "@/shared/ui/useReduceMotion";

import {
  addLevel,
  deleteLevel,
  draftOf,
  findEligible,
  matrixInput,
  referenceValues,
  setLevelValue,
  setNature,
  setPassValue,
  setTracked,
  trackedKey,
  type LevelMatrixDraft,
  type TrackedChoice,
} from "./levelMatrixDraft";
import {
  formatLevelValue,
  formatPassValue,
  isMatrixParameter,
  levelsSubtitle,
  levelTrend,
  editText,
  levelPhaseIndexOf,
  natureChoices,
  parameterLabel,
  parameterName,
  parseEditText,
  parsePassText,
  passEditText,
  passRowLabel,
  passUnitOf,
  storedValue,
  valueEntryMode,
  type ValueEntryMode,
} from "./levelMatrixPresentation";
import { formatDayMonth } from "./programPresentation";
import type { RoutineLevelEditor, RoutineLevelService } from "./RoutineLevelService";

/**
 * Paliers d'une routine — matrice (lot 5, étape 5C ; CE-PROG-04 ; Figma PROG 14 `13973:25338`) et paramètres suivis (PROG 14b
 * `13993:25406`) ; plan détaillé § 4. Feuille native (✕ / titre / coche), zone de contexte du catalogue des programmes.
 * - « Passer au palier suivant » : règle de passage (feuille d'actions native) ; transition de phase si le programme a des phases.
 * - Matrice : libellés fixes à gauche, colonnes qui défilent horizontalement (au-delà de 4 paliers) ; référence en lecture seule,
 *   palier actif sur fond lavande « actif », paliers passés grisés et en lecture seule ; ▲ ▼ ou « modifié », sans couleur.
 * - Toucher une valeur ouvre la roue native (REWORK06) ; toucher l'en-tête d'un palier : insérer après, supprimer (sauf actif et passés).
 * - « + Paramètre » ouvre « Paramètres suivis » ; « + Ajouter un palier » ajoute en fin.
 * Rien n'est écrit avant la coche (`saveMatrix`, point d'écriture : consolidation, nature datée du jour, premier palier).
 * [Section « Planification » de la maquette (répétition, grille) : lot 6 — absente.]
 */
const t = strings.programs.levels;
/**
 * Recette du 14/12/2026 (Hermann) : référence et paliers alignés à droite quel que soit leur nombre ; « 3 paliers + la
 * référence présentés simultanément au maximum, au delà le tableau déroule » (colonnes élargies en conséquence) ;
 * référence en gris et figée pendant le défilement ; lignes des exercices sur toute la largeur, non bornées par les
 * colonnes ; ligne « Passer au palier suivant » juste au-dessus de la ligne « Passage après ».
 * Recette du 14/12/2026, suite (Hermann) : « Passer au palier suivant » à la taille des autres textes ; « Marquer une séparation avec le
 * tableau, deux cadres distincts » ; « Remonter le cadre du tableau » (tableau en haut, cadre du passage dessous) ; « Sortir "Actif" de
 * la cellule » (au-dessus du tableau) ; « + Paramètre », intitulés des paliers et noms des mouvements plus grands. Le cadre du passage
 * et la mention « actif » suivent le défilement des paliers (même décalage, fil natif).
 */
const LABEL_WIDTH = 128;
const VISIBLE_LEVELS = 3;
const MIN_COLUMN_WIDTH = 46;
const REF_BACKGROUND = "#EEF0F4";
const ROW_HEIGHT = 34;
const GROUP_HEIGHT = 42;
const HEADER_HEIGHT = 32;
const PASS_HEIGHT = 44;
const ACTIVE_BACKGROUND = "#EAEAFF";
const HEADER_BAND = "#F5F7FA";
const RULE = "#E3E6EE";
const MUTED = "#9499A8";
const SECONDARY = "#595E66";
const PHOTO = "#EEF0F6";

type ParameterRow = { readonly kind: "PARAMETER"; readonly key: string; readonly parameter: TrackedParameter; readonly eligible: EligibleParameter | undefined };
type MatrixRow = { readonly kind: "GROUP"; readonly key: string; readonly name: string; readonly photo: EligibleParameter["photo"] } | ParameterRow;

/** Photo de l'exercice dans le gabarit (premier média, comme le plan du programme) ; gabarit vide sans média. */
function ElementPhoto({ photo, testID }: { readonly photo: EligibleParameter["photo"]; readonly testID: string }) {
  const resolveUri = useMediaUriResolver();
  const box = { width: 32, height: 32 };
  if (photo == null) return <View style={styles.photo} testID={`${testID}-empty`} />;
  return (
    <View style={styles.photo}>
      <MediaPreview
        uri={resolveUri(photo.uri)}
        isVideo={photo.isVideo}
        imageStyle={box}
        fallbackStyle={styles.photo}
        crop={{ box, view: photo.view }}
        imageTestID={testID}
        fallbackTestID={`${testID}-fallback`}
      />
    </View>
  );
}

function elementName(parameter: Pick<EligibleParameter, "elementKind" | "elementName">): string {
  return parameter.elementName ?? (parameter.elementKind === "CYCLE" ? t.cycle : t.circuit);
}

const choiceOf = (parameter: Pick<TrackedParameter, "sessionId" | "elementId" | "parameterKey">) => trackedKey(parameter as TrackedChoice);

/** Lignes de la matrice : paramètres suivis dans l'ordre des séances et des éléments, groupés par élément. */
export function matrixRows(editor: RoutineLevelEditor, parameters: readonly TrackedParameter[]): MatrixRow[] {
  const order = new Map<string, number>();
  let rank = 0;
  for (const session of editor.sessions) {
    for (const eligible of session.parameters) order.set(trackedKey({ sessionId: session.sessionId, elementId: eligible.elementId, parameterKey: eligible.parameterKey }), (rank += 1));
  }
  const rankOf = (parameter: TrackedParameter) => order.get(choiceOf(parameter)) ?? 1e9 + parameter.position;
  const sorted = [...parameters].sort((a, b) => rankOf(a) - rankOf(b));
  const rows: MatrixRow[] = [];
  let group: string | null = null;
  for (const parameter of sorted) {
    const eligible = findEligible(editor, parameter);
    const groupKey = `${parameter.sessionId}|${parameter.elementId}`;
    if (groupKey !== group) {
      group = groupKey;
      rows.push({ kind: "GROUP", key: groupKey, name: eligible === undefined ? t.none_value : elementName(eligible), photo: eligible?.photo ?? null });
    }
    rows.push({ kind: "PARAMETER", key: parameter.id, parameter, eligible });
  }
  return rows;
}

/**
 * Valeur de passage en cours de saisie au clavier (Hermann, 14/12/2026 : « Tu peux passer Passage après au clavier aussi »).
 * [Remplace la roue en popover du passage (5C).]
 */
type PassEdit = { readonly levelId: string; readonly unit: "DAY" | "WEEK" | "SESSION"; readonly text: string };

function applyPassEdit(draft: LevelMatrixDraft, edit: PassEdit): LevelMatrixDraft {
  const parsed = parsePassText(edit.text, edit.unit);
  return parsed === null ? draft : setPassValue(draft, edit.levelId, parsed.value, parsed.unit);
}

/**
 * Valeur d'un palier en cours de saisie au clavier (Hermann, 14/12/2026 : « Utiliser le clavier plutôt que les modales pour la
 * modification des valeurs de palier »). Appliquée en quittant la cellule (autre cellule, touche hors du clavier, coche) ; une saisie
 * vide ou invalide laisse la valeur inchangée. [Remplace la roue en popover des valeurs (5C) ; la roue reste pour « Passage après ».]
 */
type CellEdit = { readonly key: string; readonly levelId: string; readonly parameterId: string; readonly eligible: EligibleParameter; readonly text: string };

function applyEdit(draft: LevelMatrixDraft, cell: CellEdit): LevelMatrixDraft {
  const number = parseEditText(cell.eligible, cell.text);
  return number === null ? draft : setLevelValue(draft, cell.levelId, cell.parameterId, storedValue(cell.eligible, number));
}

/**
 * Recette du 16/12/2026 (Hermann : « pourquoi cette régression avec un focus qui montre les barres de sélection verticales alors que cela
 * a été abandonné pour Kodjo ? Ne peux-tu pas réutiliser le complètement du clavier déjà utilisé dans la solution ? ») : cellule en saisie
 * = champ clavier de KODJO (`KeyboardField` en mode cellule, D-434 : aucune sélection native ni poignée, curseur masqué, première frappe
 * qui remplace la valeur), focalisé à l'ouverture, avec la barre native rattachée au clavier (« Fermer » ; Précédent et Suivant
 * indisponibles), comme la saisie en place des durées de la Composition (`InlineDurationField`). [`TextInput` visible, texte
 * sélectionné au focus (constat j du 15/12/2026) — remplacé.]
 */
function LevelEntryCell({
  mode,
  displayValue,
  editText: initialText,
  onChangeText,
  onDone,
  accessibilityLabel,
  option = null,
  style,
  valueStyle,
  testID,
}: {
  readonly mode: ValueEntryMode;
  readonly displayValue: string;
  readonly editText: string;
  readonly onChangeText: (text: string) => void;
  /** Sortie du champ (« Fermer », autre cellule, coche) : saisie appliquée. */
  readonly onDone: () => void;
  readonly accessibilityLabel: string;
  readonly option?: { readonly label: string; readonly selected: boolean; readonly onPress: () => void; readonly testID: string } | null;
  readonly style: StyleProp<ViewStyle>;
  readonly valueStyle: StyleProp<TextStyle>;
  readonly testID: string;
}) {
  const reduceMotion = useReduceMotion();
  const input = useRef<TextInput | null>(null);
  const [active, setActive] = useState(false);
  useEffect(() => {
    input.current?.focus();
  }, []);
  const bar: KeyboardAccessorySource = {
    withText: false,
    bar: (
      <KeyboardAccessoryBar
        attached
        reduceMotion={reduceMotion}
        canPrevious={false}
        canNext={false}
        onPrevious={() => undefined}
        onNext={() => undefined}
        onClose={() => input.current?.blur()}
        option={option}
        animated
      />
    ),
  };
  return (
    <KeyboardAccessoryContext.Provider value={bar}>
      <KeyboardField
        mode={mode}
        displayValue={displayValue}
        editText={initialText}
        active={active}
        onFocus={() => setActive(true)}
        onBlur={() => {
          setActive(false);
          onDone();
        }}
        onChangeText={onChangeText}
        inputRef={(node) => {
          input.current = node;
        }}
        accessibilityLabel={accessibilityLabel}
        style={style}
        valueStyle={valueStyle}
        testID={testID}
      />
    </KeyboardAccessoryContext.Provider>
  );
}

type ActionOption = { readonly label: string; readonly destructive?: boolean; readonly onPress: () => void };

/** Feuille d'actions native (iOS) ; alerte native ailleurs. */
function showActions(title: string, options: readonly ActionOption[]) {
  if (Platform.OS === "ios") {
    const labels = [...options.map((option) => option.label), t.cancel];
    const destructive = options.findIndex((option) => option.destructive === true);
    ActionSheetIOS.showActionSheetWithOptions(
      { title, options: labels, cancelButtonIndex: labels.length - 1, ...(destructive >= 0 ? { destructiveButtonIndex: destructive } : {}) },
      (index) => options[index]?.onPress(),
    );
    return;
  }
  Alert.alert(title, undefined, [
    ...options.map((option) => ({ text: option.label, onPress: option.onPress, style: option.destructive === true ? ("destructive" as const) : ("default" as const) })),
    { text: t.cancel, style: "cancel" as const },
  ]);
}

export function RoutineLevelsSheet({
  service,
  routineId,
  today,
  now,
  newId,
  onClose,
  onChooseTrigger,
}: {
  readonly service: RoutineLevelService;
  readonly routineId: string;
  readonly today: LocalDate;
  readonly now: () => string;
  readonly newId: () => string;
  readonly onClose: () => void;
  /** Ouvre la feuille « Paliers déclenchés » (constat d du 15/12/2026). */
  readonly onChooseTrigger: (request: LevelTriggerRequest) => void;
}) {
  const insets = useSafeAreaInsets();
  const palette = catalogueColors("programs");
  const [editor, setEditor] = useState<RoutineLevelEditor | null>(null);
  const [draft, setDraft] = useState<LevelMatrixDraft | null>(null);
  const [page, setPage] = useState<"MATRIX" | "TRACKED">("MATRIX");
  const [saving, setSaving] = useState(false);
  const [passEdit, setPassEdit] = useState<PassEdit | null>(null);
  const [cellEdit, setCellEdit] = useState<CellEdit | null>(null);
  const [matrixWidth, setMatrixWidth] = useState(0);
  const [scrollX] = useState(() => new Animated.Value(0));
  const followX = useMemo(() => Animated.multiply(scrollX, -1), [scrollX]);
  /*
   * Recette du 15/12/2026 (Hermann : « Les colonnes du tableau des critères de palier ne sont plus synchronisées avec les paliers eux
   * mêmes […] nombre, déplacement de colonnes, valeur des critères ») : le décalage suivi hors du pilote natif — la valeur est connue de
   * JS, aucun rendu (palier ajouté, supprimé, valeur saisie) ne remet la bande du passage à zéro pendant que le tableau reste défilé ;
   * décalage ramené dans les bornes quand la largeur des paliers change. [Animated.event avec `useNativeDriver: true` — remplacé.]
   */
  const levelsScroll = useRef<ScrollView>(null);
  // [Recette du 15/12/2026, constat j : texte sélectionné au focus (`setSelection`) — remplacé le 16/12/2026 par le champ clavier de
  // KODJO (`LevelEntryCell`) : la première frappe remplace la valeur, sans sélection native.]
  const levelsOffset = useRef(0);
  const onLevelsScroll = useMemo(() => Animated.event([{ nativeEvent: { contentOffset: { x: scrollX } } }], { useNativeDriver: false }), [scrollX]);
  useEffect(() => {
    const id = scrollX.addListener(({ value }) => {
      levelsOffset.current = value;
    });
    return () => scrollX.removeListener(id);
  }, [scrollX]);

  useEffect(() => {
    let alive = true;
    void service.editor(routineId, today).then((loaded) => {
      if (!alive || loaded === null) return;
      setEditor(loaded);
      setDraft(draftOf(loaded, today));
    });
    return () => {
      alive = false;
    };
  }, [service, routineId, today]);

  const references = useMemo(() => (editor === null || draft === null ? new Map<string, unknown>() : referenceValues(editor, draft.parameters)), [editor, draft]);

  const save = useCallback(async () => {
    if (draft === null || saving) return;
    setSaving(true);
    // Saisie en cours : appliquée avant l'enregistrement (la coche peut être touchée clavier ouvert).
    const edited = cellEdit === null ? draft : applyEdit(draft, cellEdit);
    const final = passEdit === null ? edited : applyPassEdit(edited, passEdit);
    setCellEdit(null);
    setPassEdit(null);
    setDraft(final);
    try {
      await service.saveMatrix(routineId, matrixInput(final), now());
      onClose();
    } catch {
      setSaving(false);
      Alert.alert(t.saveFailed);
    }
  }, [draft, cellEdit, passEdit, saving, service, routineId, now, onClose]);

  const update = (change: (current: LevelMatrixDraft) => LevelMatrixDraft) => setDraft((current) => (current === null ? current : change(current)));

  if (editor === null || draft === null) {
    return (
      <View style={[styles.loading, { backgroundColor: palette.background }]} testID="routine-levels-loading">
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  if (page === "TRACKED") {
    return (
      <TrackedParametersPage
        editor={editor}
        draft={draft}
        onCancel={() => setPage("MATRIX")}
        onConfirm={(selection) => {
          update((current) => setTracked(current, selection, { newId, today, reference: (choice) => findEligible(editor, choice)?.reference }));
          setPage("MATRIX");
        }}
      />
    );
  }

  const activeRank = draft.levels.find((level) => level.id === draft.activeId)?.position ?? null;
  const subtitle = levelsSubtitle({
    programName: editor.programName,
    activeRank,
    activeSince: editor.activeSince === null ? null : formatDayMonth(editor.activeSince),
  });
  const rows = matrixRows(editor, draft.parameters);
  const columns: readonly (RoutineLevel | "REF")[] = ["REF", ...draft.levels];
  const lastId = draft.levels[draft.levels.length - 1]?.id ?? null;
  const columnWidth = matrixWidth === 0 ? 60 : Math.max(MIN_COLUMN_WIDTH, Math.floor((matrixWidth - LABEL_WIDTH) / (VISIBLE_LEVELS + 1)));
  const scrollWidth = Math.min(draft.levels.length, VISIBLE_LEVELS) * columnWidth;
  // Lignes des exercices, pleine largeur, posées par-dessus les colonnes.
  const rowTops: number[] = [];
  let rowTop = HEADER_HEIGHT;
  for (const row of rows) {
    rowTops.push(rowTop);
    rowTop += row.kind === "GROUP" ? GROUP_HEIGHT : ROW_HEIGHT;
  }

  // Recette du 15/12/2026, constat d : feuille « Paliers déclenchés » avec ✕ à gauche (`LevelTriggerSheet`). [Feuille d'actions
  // iOS (`showActions`) avec « Annuler » en bas — remplacée.]
  const chooseNature = () =>
    onChooseTrigger({ choices: natureChoices(editor.hasPhases), selected: draft.nature, onChoose: (nature: LevelNature) => update((current) => setNature(current, nature)) });

  const levelActions = (level: RoutineLevel) => {
    const options: ActionOption[] = [{ label: t.insertAfter, onPress: () => update((current) => addLevel(current, newId(), level.id, references)) }];
    if (!draft.protectedIds.has(level.id)) {
      options.push({
        label: t.removeLevel,
        destructive: true,
        onPress: () =>
          update((current) => {
            try {
              return deleteLevel(current, level.id);
            } catch (error) {
              if (error instanceof LevelMatrixError) return current;
              throw error;
            }
          }),
      });
    }
    showActions(fillTemplate(t.levelActions, { rank: String(level.position) }), options);
  };


  const cellValue = (row: ParameterRow, column: RoutineLevel | "REF") =>
    column === "REF" ? references.get(row.parameter.id) : draft.values.get(column.id)?.get(row.parameter.id);

  const matrixColumn = (column: RoutineLevel | "REF", index: number) => {
    const isRef = column === "REF";
    const active = !isRef && column.id === draft.activeId;
    const past = !isRef && draft.pastIds.has(column.id);
    const valueStyle = isRef ? styles.valueReference : past ? styles.valuePast : styles.valueEditable;
    return (
      <View key={isRef ? "ref" : column.id} style={[{ width: columnWidth }, isRef ? styles.columnReference : null, active ? styles.columnActive : null]} testID={isRef ? "levels-column-ref" : `levels-column-${column.position}`}>
        <Pressable
          style={[styles.columnHeader, isRef ? styles.columnReference : null]}
          disabled={isRef}
          onPress={isRef ? undefined : () => levelActions(column)}
          accessibilityRole={isRef ? undefined : "button"}
          testID={isRef ? "levels-header-ref" : `levels-header-${column.position}`}
        >
          <Text style={[styles.headerText, active ? styles.headerActive : null]}>{isRef ? t.reference : fillTemplate(t.levelColumn, { rank: String(column.position) })}
            {active ? <Text testID="levels-active-mark">{t.activeMark}</Text> : null}
          </Text>
        </Pressable>
        {rows.map((row) => {
          if (row.kind === "GROUP") return <View key={row.key} style={styles.groupSpacer} />;
          const eligible = row.eligible;
          const value = cellValue(row, column);
          const trend = isRef || eligible === undefined ? null : levelTrend(eligible, cellValue(row, columns[index - 1]!), value);
          const editable = !isRef && !past && eligible !== undefined;
          const key = `${row.parameter.id}|${isRef ? "ref" : column.id}`;
          const cellTestID = `levels-cell-${row.parameter.id}-${isRef ? "ref" : column.position}`;
          if (cellEdit?.key === key && eligible !== undefined && !isRef) {
            return (
              <View key={key} style={[styles.valueCell, styles.valueEditing]} testID={cellTestID}>
                <LevelEntryCell
                  mode={valueEntryMode(eligible)}
                  displayValue={formatLevelValue(eligible, value)}
                  editText={cellEdit.text}
                  onChangeText={(text) => setCellEdit((current) => (current?.key === key ? { ...current, text } : current))}
                  onDone={() => commitEdit(key)}
                  accessibilityLabel={fillTemplate(t.wheel, { label: parameterLabel(eligible), value: formatLevelValue(eligible, value) })}
                  style={styles.valueInput}
                  valueStyle={[styles.value, styles.valueEditable]}
                  testID={`levels-input-${row.parameter.id}-${column.position}`}
                />
              </View>
            );
          }
          return (
            <Pressable
              key={key}
              style={styles.valueCell}
              disabled={!editable}
              onPress={() => {
                if (eligible === undefined || isRef) return;
                if (eligible.parameterKey === "MOVEMENT") {
                  // Niveau du mouvement (C46) : un autre niveau de sa famille, par la feuille d'actions native ; reporté à droite.
                  if (cellEdit !== null) commitEdit(cellEdit.key);
                  showActions(
                    t.movementLevelTitle,
                    (eligible.movementLevels ?? []).map((level) => ({
                      label: fillTemplate(t.movementLevelOption, { rank: String(level.rank), name: level.name }),
                      onPress: () => update((current) => setLevelValue(current, column.id, row.parameter.id, level.id)),
                    })),
                  );
                  return;
                }
                setCellEdit((current) => {
                  if (current !== null) update((base) => applyEdit(base, current));
                  return { key, levelId: column.id, parameterId: row.parameter.id, eligible, text: editText(eligible, value ?? references.get(row.parameter.id)) };
                });
              }}
              testID={cellTestID}
            >
              <Text style={[styles.value, valueStyle]} numberOfLines={1}>
                {eligible === undefined ? t.none_value : formatLevelValue(eligible, value)}
                {trend === "UP" || trend === "DOWN" ? <Text style={styles.trend}>{trend === "UP" ? " ▲" : " ▼"}</Text> : null}
              </Text>
              {trend === "CHANGED" ? <Text style={styles.modified}>{t.modified}</Text> : null}
            </Pressable>
          );
        })}
      </View>
    );
  };

  /** Cellule « Passage après » d'une colonne (cadre du passage, sous le tableau). */
  const passColumn = (column: RoutineLevel | "REF") => {
    const isRef = column === "REF";
    const active = !isRef && column.id === draft.activeId;
    const past = !isRef && draft.pastIds.has(column.id);
    const valueStyle = past ? styles.valuePast : styles.valueEditable;
    const passUnit = isRef ? null : passUnitOf(draft.nature, column);
    const passEditable = !isRef && !past && passUnit !== null && column.id !== lastId;
    const testID = `levels-pass-${isRef ? "ref" : column.position}`;
    const frame = [{ width: columnWidth }, isRef ? styles.columnReference : null, active ? styles.columnActive : null];
    if (draft.nature === "PHASE_TRANSITION") {
      // Critère calculé : nom de la phase du palier, en petit, non modifiable (Hermann, 14/12/2026).
      const index = isRef ? null : levelPhaseIndexOf({ levelPhaseIndex: editor.levelPhaseIndex, todayPhaseIndex: editor.todayPhaseIndex, phaseCount: editor.phaseNames.length }, draft.levels, draft.activeId, column);
      return (
        <View key={isRef ? "ref" : column.id} style={frame}>
          <View style={styles.passCell} testID={testID}>
            <Text style={[styles.phaseName, past ? styles.valuePast : null]} numberOfLines={2}>
              {index === null ? t.none_value : fillTemplate(t.passPhase, { name: editor.phaseNames[index] ?? "" })}
            </Text>
          </View>
        </View>
      );
    }
    if (!isRef && passEdit?.levelId === column.id) {
      return (
        <View key={column.id} style={frame}>
          <View style={[styles.passCell, styles.valueEditing]} testID={testID}>
            <LevelEntryCell
              mode="cellInteger"
              displayValue={formatPassValue(draft.nature, column, false)}
              editText={passEdit.text}
              onChangeText={(text) => setPassEdit((current) => (current?.levelId === column.id ? { ...current, text } : current))}
              onDone={() => commitPassEdit(column.id)}
              accessibilityLabel={passRowLabel(draft.nature) ?? t.passAfter}
              // Unité d'une durée (jours ou semaines) : option de la barre du clavier, le clavier numérique n'ayant pas de lettres.
              // [Suffixe tapé (« 10 j », « 2 sem. ») au clavier `numbers-and-punctuation` — remplacé le 16/12/2026.]
              option={
                passEdit.unit === "SESSION"
                  ? null
                  : {
                      label: t.passInDays,
                      selected: passEdit.unit === "DAY",
                      onPress: () => setPassEdit((current) => (current?.levelId === column.id && current.unit !== "SESSION" ? { ...current, unit: current.unit === "DAY" ? "WEEK" : "DAY" } : current)),
                      testID: "levels-pass-unit-days",
                    }
              }
              style={styles.valueInput}
              valueStyle={[styles.value, styles.valueEditable]}
              testID={`levels-pass-input-${column.position}`}
            />
          </View>
        </View>
      );
    }
    return (
      <View key={isRef ? "ref" : column.id} style={frame}>
        <Pressable
          style={styles.passCell}
          disabled={!passEditable}
          onPress={() => {
            if (isRef || passUnit === null) return;
            if (cellEdit !== null) commitEdit(cellEdit.key);
            setPassEdit((current) => {
              if (current !== null) update((base) => applyPassEdit(base, current));
              return { levelId: column.id, unit: passUnit, text: passEditText(column) };
            });
          }}
          testID={testID}
        >
          <Text style={[styles.value, isRef ? styles.valuePast : valueStyle]} numberOfLines={1}>
            {isRef ? t.none_value : formatPassValue(draft.nature, column, column.id === lastId)}
          </Text>
        </Pressable>
      </View>
    );
  };

  /** Bande alignée sur les paliers et décalée avec leur défilement (mention « actif », cellules du passage). */
  const followLevels = (render: (level: RoutineLevel) => React.ReactNode, testID: string) => (
    <View style={{ width: scrollWidth, overflow: "hidden" }} testID={testID}>
      <Animated.View style={[styles.columns, { transform: [{ translateX: followX }] }]}>{draft.levels.map(render)}</Animated.View>
    </View>
  );

  /** Fin de la saisie d'une valeur de passage : appliquée, clavier refermé. */
  const commitPassEdit = (levelId: string) => {
    setPassEdit((current) => {
      if (current === null || current.levelId !== levelId) return current;
      update((base) => applyPassEdit(base, current));
      return null;
    });
  };

  /** Fin de la saisie d'une cellule : valeur appliquée (et reportée sur les paliers suivants), clavier refermé. */
  const commitEdit = (key: string) => {
    setCellEdit((current) => {
      if (current === null || current.key !== key) return current;
      update((base) => applyEdit(base, current));
      return null;
    });
  };


  return (
    <View style={[styles.sheet, { backgroundColor: palette.background }]} testID="routine-levels-sheet">
      <NativeSheetTop
        title={t.title}
        onClose={onClose}
        closeAccessibilityLabel={t.cancel}
        validate={{ onPress: () => void save(), enabled: !saving, accessibilityLabel: t.save }}
        headerBackground={palette.background}
        bandColor={palette.context}
        band={
          <View style={styles.band}>
            <Text style={styles.routineName} numberOfLines={1} testID="routine-levels-name">
              {editor.routineName}
            </Text>
            <Text style={styles.subtitle} testID="routine-levels-subtitle">
              {subtitle}
            </Text>
          </View>
        }
        renderScroll={(topHeight) => (
          <ScrollView
            contentContainerStyle={[styles.content, { paddingTop: topHeight + spacing[8], paddingBottom: insets.bottom + spacing[24] }]}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="interactive"
            automaticallyAdjustKeyboardInsets
            testID="routine-levels-scroll"
          >
            {/* Palier actif : astérisque à côté de son titre, expliquée dans la légende (Hermann, 14/12/2026). [Remplace la mention « actif » au-dessus du tableau.] */}
            <View
              style={[styles.card, styles.matrix]}
              onLayout={(event) => setMatrixWidth(event.nativeEvent.layout.width)}
              testID="routine-levels-matrix"
            >
              <View style={styles.matrixColumns}>
                <View style={styles.labels}>
                  <Pressable style={styles.labelHeader} onPress={() => setPage("TRACKED")} accessibilityRole="button" testID="routine-levels-add-parameter">
                    <Text style={styles.addParameter}>{t.addParameter}</Text>
                  </Pressable>
                  {rows.map((row) =>
                    row.kind === "GROUP" ? (
                      <View key={row.key} style={styles.groupSpacer} />
                    ) : (
                      <View key={row.key} style={styles.labelCell}>
                        <Text style={styles.label} numberOfLines={1}>
                          {row.eligible === undefined ? t.none_value : parameterLabel(row.eligible)}
                        </Text>
                      </View>
                    ),
                  )}
                </View>
                {matrixColumn("REF", 0)}
                <Animated.ScrollView
                  horizontal
                  style={{ width: scrollWidth, flexGrow: 0 }}
                  showsHorizontalScrollIndicator={false}
                  bounces={draft.levels.length > VISIBLE_LEVELS}
                  onScroll={onLevelsScroll}
                  scrollEventThrottle={16}
                  ref={levelsScroll}
                  onContentSizeChange={(contentWidth: number) => {
                    // Paliers retirés ou zone élargie : le décalage ne dépasse jamais la fin ; tableau et passage recalés ensemble.
                    const max = Math.max(0, contentWidth - scrollWidth);
                    if (levelsOffset.current <= max) return;
                    levelsOffset.current = max;
                    scrollX.setValue(max);
                    levelsScroll.current?.scrollTo({ x: max, animated: false });
                  }}
                  testID="routine-levels-columns"
                >
                  <View style={styles.columns}>{draft.levels.map((level, index) => matrixColumn(level, index + 1))}</View>
                </Animated.ScrollView>
              </View>
              {rows.map((row, index) =>
                row.kind === "GROUP" ? (
                  <View key={`group-${row.key}`} style={[styles.groupRow, { top: rowTops[index] }]} pointerEvents="none" testID={`levels-group-${row.key}`}>
                    <ElementPhoto photo={row.photo} testID={`levels-photo-${row.key}`} />
                    <Text style={styles.groupName} numberOfLines={1}>
                      {row.name}
                    </Text>
                  </View>
                ) : null,
              )}
            </View>
            <View style={styles.card} testID="routine-levels-pass-card">
              <View style={styles.natureRow} testID="routine-levels-nature-row">
                <Text style={styles.natureText}>{t.passNext}</Text>
                <Pressable
                  style={styles.chip}
                  onPress={chooseNature}
                  accessibilityRole="button"
                  accessibilityLabel={`${t.passNext}, ${t.natureChoices[draft.nature]}`}
                  testID="routine-levels-nature"
                >
                  <Text style={styles.chipText}>{t.natureChoices[draft.nature]}</Text>
                  <KodjoIcon name="control-chevron-down" size={12} tintColor={colors.primary} />
                </Pressable>
              </View>
              {passRowLabel(draft.nature) === null ? null : (
                <View style={styles.passRow} testID="routine-levels-pass-row">
                  <View style={[styles.labels, styles.passLabelCell]}>
                    <Text style={styles.passLabel}>{passRowLabel(draft.nature)}</Text>
                  </View>
                  {passColumn("REF")}
                  {followLevels((level) => passColumn(level), "routine-levels-pass-follow")}
                </View>
              )}
            </View>
            {rows.length === 0 ? <Text style={styles.empty}>{t.empty}</Text> : null}
            <Text style={styles.legend}>{t.legend}</Text>
            <Pressable
              style={[styles.card, styles.addLevel]}
              onPress={() => update((current) => addLevel(current, newId(), null, references))}
              accessibilityRole="button"
              testID="routine-levels-add-level"
            >
              <Text style={styles.addLevelText}>{t.addLevel}</Text>
            </Pressable>
          </ScrollView>
        )}
      />
    </View>
  );
}

/** « Paramètres suivis » (PROG 14b) : séances, puis éléments repliables ; réglages éligibles dans l'ordre du référentiel ; coche bleue. */
function TrackedParametersPage({
  editor,
  draft,
  onCancel,
  onConfirm,
}: {
  readonly editor: RoutineLevelEditor;
  readonly draft: LevelMatrixDraft;
  readonly onCancel: () => void;
  readonly onConfirm: (selection: readonly TrackedChoice[]) => void;
}) {
  const insets = useSafeAreaInsets();
  const palette = catalogueColors("programs");
  const [selected, setSelected] = useState<ReadonlySet<string>>(() => new Set(draft.parameters.map(choiceOf)));
  const [open, setOpen] = useState<ReadonlySet<string>>(new Set());
  const flip = (set: ReadonlySet<string>, key: string) => {
    const next = new Set(set);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    return next;
  };
  const sessions = editor.sessions.map((session) => {
    const elements: { key: string; name: string; parameters: EligibleParameter[] }[] = [];
    for (const parameter of session.parameters.filter(isMatrixParameter)) {
      const key = `${session.sessionId}|${parameter.elementId}`;
      const last = elements[elements.length - 1];
      if (last?.key === key) last.parameters.push(parameter);
      else elements.push({ key, name: elementName(parameter), parameters: [parameter] });
    }
    return { sessionId: session.sessionId, name: session.name, elements };
  });
  const keyOf = (sessionId: string, parameter: EligibleParameter) => trackedKey({ sessionId, elementId: parameter.elementId, parameterKey: parameter.parameterKey });
  const confirm = () => {
    const selection: TrackedChoice[] = [];
    for (const session of editor.sessions) {
      for (const parameter of session.parameters) {
        if (selected.has(keyOf(session.sessionId, parameter))) selection.push({ sessionId: session.sessionId, elementId: parameter.elementId, parameterKey: parameter.parameterKey });
      }
    }
    onConfirm(selection);
  };
  return (
    <View style={[styles.sheet, { backgroundColor: palette.background }]} testID="routine-levels-tracked">
      <NativeSheetTop
        title={t.trackedTitle}
        onClose={onCancel}
        closeAccessibilityLabel={t.trackedCancel}
        validate={{ onPress: confirm, enabled: true, accessibilityLabel: t.trackedSave }}
        headerBackground={palette.background}
        bandColor={palette.context}
        band={
          <View style={styles.band}>
            <Text style={styles.routineName} numberOfLines={1}>
              {editor.routineName}
            </Text>
            <Text style={styles.subtitle}>{t.trackedSubtitle}</Text>
          </View>
        }
        renderScroll={(topHeight) => (
          <ScrollView contentContainerStyle={[styles.content, { paddingTop: topHeight + spacing[8], paddingBottom: insets.bottom + spacing[24] }]}>
            {sessions.map((session) => (
              <View key={session.sessionId} style={styles.trackedSection}>
                <Text style={styles.sessionName}>{session.name}</Text>
                {session.elements.map((element) => {
                  const expanded = open.has(element.key);
                  const chosen = element.parameters.filter((parameter) => selected.has(keyOf(session.sessionId, parameter)));
                  return (
                    <View key={element.key} style={[styles.card, styles.elementCard]}>
                      <Pressable
                        style={styles.elementRow}
                        onPress={() => setOpen((current) => flip(current, element.key))}
                        accessibilityRole="button"
                        accessibilityState={{ expanded }}
                        testID={`tracked-element-${element.key}`}
                      >
                        <ElementPhoto photo={element.parameters[0]?.photo ?? null} testID={`tracked-photo-${element.key}`} />
                        <View style={styles.elementText}>
                          <Text style={styles.elementName} numberOfLines={1}>
                            {element.name}
                          </Text>
                          <Text style={styles.elementSummary} numberOfLines={1}>
                            {chosen.length === 0 ? t.trackedNone : chosen.map(parameterName).join(", ")}
                          </Text>
                        </View>
                        <KodjoIcon name={expanded ? "control-chevron-up" : "control-chevron-down"} size={14} tintColor={SECONDARY} />
                      </Pressable>
                      {expanded
                        ? element.parameters.map((parameter, index) => {
                            const key = keyOf(session.sessionId, parameter);
                            const checked = selected.has(key);
                            return (
                              <Pressable
                                key={key}
                                style={[styles.parameterRow, index > 0 ? styles.parameterRule : null]}
                                onPress={() => setSelected((current) => flip(current, key))}
                                accessibilityRole="checkbox"
                                accessibilityState={{ checked }}
                                testID={`tracked-parameter-${key}`}
                              >
                                <Text style={styles.parameterName}>{parameterName(parameter)}</Text>
                                {checked ? <Text style={styles.check}>✓</Text> : null}
                              </Pressable>
                            );
                          })
                        : null}
                    </View>
                  );
                })}
              </View>
            ))}
          </ScrollView>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  sheet: { flex: 1 },
  loading: { flex: 1, alignItems: "center", justifyContent: "center" },
  band: { paddingHorizontal: spacing[16], gap: spacing[8] },
  routineName: { fontFamily: "Inter", fontWeight: "600", fontSize: 20, color: colors.textPrimary },
  subtitle: { fontFamily: "Inter", fontWeight: "500", fontSize: 14, color: "#666C7E" },
  content: { paddingHorizontal: spacing[16], gap: spacing[12] },
  card: { backgroundColor: "white", borderRadius: 12, overflow: "hidden" },
  cardText: { fontFamily: "Inter", fontSize: 15, color: colors.textPrimary },
  chip: { flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: ACTIVE_BACKGROUND, borderRadius: 8, paddingLeft: 10, paddingRight: 8, paddingVertical: 4 },
  chipText: { fontFamily: "Inter", fontWeight: "600", fontSize: 13, color: colors.primary },
  matrix: {},
  matrixColumns: { flexDirection: "row" },
  labels: { flex: 1, minWidth: LABEL_WIDTH },
  groupSpacer: { height: GROUP_HEIGHT },
  groupRow: { position: "absolute", left: 0, right: 0, height: GROUP_HEIGHT, flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 12, backgroundColor: "white", borderTopWidth: 1, borderTopColor: RULE },
  natureRow: { height: PASS_HEIGHT, flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingLeft: 12, paddingRight: 6 },
  natureText: { fontFamily: "Inter", fontSize: 13, color: colors.textPrimary },
  passRow: { flexDirection: "row", borderTopWidth: 1, borderTopColor: RULE },
  passLabelCell: { height: PASS_HEIGHT, justifyContent: "center", paddingLeft: 12 },
  labelHeader: { height: HEADER_HEIGHT, backgroundColor: HEADER_BAND, justifyContent: "center", paddingLeft: 12, borderBottomWidth: 1, borderBottomColor: RULE },
  addParameter: { fontFamily: "Inter", fontWeight: "500", fontSize: 13, color: colors.primary },
  photo: { width: 32, height: 32, borderRadius: 8, overflow: "hidden", backgroundColor: PHOTO },
  groupName: { flex: 1, fontFamily: "Inter", fontWeight: "600", fontSize: 15, color: colors.textPrimary },
  labelCell: { height: ROW_HEIGHT, justifyContent: "center", paddingLeft: 12, borderTopWidth: 1, borderTopColor: RULE },
  label: { fontFamily: "Inter", fontSize: 13, color: colors.textPrimary },
  passCell: { height: PASS_HEIGHT, alignItems: "center", justifyContent: "center" },
  passLabel: { fontFamily: "Inter", fontWeight: "600", fontSize: 13, color: colors.textPrimary },
  phaseName: { fontFamily: "Inter", fontSize: 10, color: SECONDARY, textAlign: "center", paddingHorizontal: 2 },
  columns: { flexDirection: "row" },
  columnReference: { backgroundColor: REF_BACKGROUND },
  columnActive: { backgroundColor: ACTIVE_BACKGROUND },
  columnHeader: { height: HEADER_HEIGHT, alignItems: "center", justifyContent: "center", backgroundColor: HEADER_BAND, borderBottomWidth: 1, borderBottomColor: RULE },
  headerText: { fontFamily: "Inter", fontSize: 13, color: "#4A4A52" },
  headerActive: { fontWeight: "600", color: colors.primary },
  valueCell: { height: ROW_HEIGHT, alignItems: "center", justifyContent: "center", borderTopWidth: 1, borderTopColor: RULE },
  value: { fontFamily: "Inter", fontSize: 12, textAlign: "center" },
  valueReference: { color: colors.textPrimary },
  valuePast: { fontWeight: "600", color: MUTED },
  valueEditable: { fontWeight: "700", color: colors.primary },
  valueEditing: { backgroundColor: "white", borderWidth: 1.5, borderColor: colors.primary, borderRadius: 6 },
  valueInput: { alignSelf: "stretch", flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 2 },
  trend: { fontWeight: "400", fontSize: 9, color: SECONDARY },
  modified: { fontFamily: "Inter", fontSize: 8, color: SECONDARY },
  legend: { fontFamily: "Inter", fontSize: 11, color: SECONDARY },
  empty: { fontFamily: "Inter", fontSize: 13, color: SECONDARY },
  addLevel: { height: PASS_HEIGHT, justifyContent: "center", paddingLeft: 12 },
  addLevelText: { fontFamily: "Inter", fontWeight: "500", fontSize: 15, color: colors.primary },
  trackedSection: { gap: spacing[8] },
  sessionName: { fontFamily: "Inter", fontWeight: "600", fontSize: 17, color: colors.textPrimary },
  elementCard: { paddingHorizontal: 12 },
  elementRow: { minHeight: 52, flexDirection: "row", alignItems: "center", gap: 8 },
  elementText: { flex: 1 },
  elementName: { fontFamily: "Inter", fontWeight: "600", fontSize: 15, color: colors.textPrimary },
  elementSummary: { fontFamily: "Inter", fontSize: 12, color: SECONDARY },
  parameterRow: { minHeight: 44, flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginLeft: 40 },
  parameterRule: { borderTopWidth: 1, borderTopColor: RULE },
  parameterName: { fontFamily: "Inter", fontSize: 15, color: colors.textPrimary },
  check: { fontSize: 18, color: colors.primary },
});
