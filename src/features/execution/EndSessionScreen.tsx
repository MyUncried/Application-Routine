import { useRef, useState } from "react";
import { Image } from "expo-image";
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from "react-native";
import Svg, { Circle, Path, Rect } from "react-native-svg";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import {
  DISTANCE_UNIT_SYSTEMS,
  distanceInputText,
  parseDistanceInput,
  readableUnit,
  smallestUnit,
  systemOfUnit,
  toggledUnit,
  type DistanceUnit,
} from "@/domain/activities/distance";
import { painLinksMovements, STOP_REASONS, type StopReason } from "@/domain/feedback/ExecutionFeedbackRepository";
import { KeyboardAccessoryBar, KeyboardAccessoryContext } from "@/features/activities/KeyboardAccessoryBar";
import { KeyboardField } from "@/features/activities/KeyboardField";
import { MediaPreview, useMediaPreviewsReady, useMediaUriResolver } from "@/features/activities/MediaPreview";
import { AgendaStateIcon } from "@/features/planning/AgendaStatusIcon";
import { PlanningWheelPopover, type PopoverAnchor } from "@/features/planning/PlanningWheelPopover";
import { NumberWheelPicker } from "@/features/sessions/NumberWheelPicker";
import { strings } from "@/shared/i18n";
import { decimalSeparator, formatDistanceValue } from "@/shared/i18n/format";
import { PrimaryActionButton } from "@/shared/ui/PrimaryActionZone";

import {
  END_STATE_STYLE,
  enteredValueRows,
  formatRealDuration,
  isEditableCell,
  SESSION_FEELINGS,
  type CapturedValue,
  type EditedDistance,
  type EndState,
  type EnteredRow,
  type PainExercise,
  type SessionFeeling,
} from "./endSession";
import { FeelingFace } from "./FeelingFace";
import { EXEC_FONT } from "./executionFonts";
import { PainScale } from "./PainScale";
import { StopReasonTiles } from "./StopReasonTiles";
import { FadeText, FadeView } from "@/shared/ui/Fade";
import { HeaderGlassButton } from "@/shared/ui/HeaderCircleAction";
import { DrawerReveal } from "@/features/sessions/DrawerReveal";
import { FEELING_COLORS } from "@/features/programs/programCarousel";

/**
 * D-578 à D-581 / D-427 (décisions de Hermann du 27/11/2026) — écran de fin de séance (CE-UI-08), un seul écran à trois états :
 * terminée (vert), partielle (orange), arrêtée (rouge, statut `Interrompue`). Fond blanc opaque, voile blanc 50 % puis voile de
 * l'état à 35 %, sans aucun écran dessous (recette du 01/12/2026, constat c) ; pas de bouton Retour. [Posé au-dessus de l'écran
 * d'exécution rendu en fond par `ExecutionScreen` — remplacé le 01/12/2026.] Figma `1992:8718`,
 * `13441:48061`, `13441:48253` ; prompt `docs/PROMPT-CLAUDE-CODE-FIN-SEANCE-2026-11-27.md`.
 *
 * Un seul cadre (378, rayon 20, textes blancs) en trois zones séparées par un trait fin blanc à 22 % : statut (symbole de l'Agenda
 * de 44 pt à cheval sur le bord haut, titre, date et heure, durée réelle « 16’30’’ » et exercices terminés), « Valeurs saisies »
 * (répétitions dans un champ blanc modifiable ; [durées dans un cadre en pointillés non modifiable — retirées le 07/12/2026, D-665]), feedback (ressenti à cinq visages,
 * douleur 0–10 si l'option du Programme est active, commentaire facultatif avec bouton d'appareil photo natif). « Enregistrer » est le
 * Bouton primaire du Design system, hors du cadre, en bas d'écran, désactivé sans ressenti (et sans douleur quand elle est demandée,
 * D-427). Nom de la séance et liste détaillée des exercices retirés (D-578).
 *
 * Décisions de Hermann du 27/11/2026 : valeurs saisies conformes à Figma, une ligne par exercice, valeurs additionnées (« 5. Oui ») ;
 * photo (point 4) : une seule photo par séance, aperçu après la prise, « Reprendre » et « Supprimer » tant que la séance n'est pas
 * enregistrée ; copie privée à l'enregistrement (`SessionPhotoStore`) ; ligne « Sera partagée avec … » sous la photo seulement si
 * une relation la partage (`sessionPhotoRecipients`, vide tant que le module de relation n'existe pas) ; aucun bouton de partage.
 * Polices : Roboto Condensed (`EXEC_FONT`).
 * [À CLARIFIER : écrans « Ressenti sélectionné » non redessinés (sélection : fond blanc plein et contour épais, interprétation) ;
 * série sans valeur capturée : case vide non modifiable (lecture prudente).]
 * Valeurs par série (Figma « Valeurs par série » `13461:27870`, décision de Hermann du 27/11/2026) : une colonne par série (S1, S2,
 * S3 visibles, défilement horizontal au-delà), champs 68 × 34, texte 14 ; la valeur corrigée d'une série remplace sa valeur d'origine,
 * enregistrée par Enregistrer ; quitter sans enregistrer ne change rien ; aucun total, aucun report d'écart.
 * Recette iPhone du 01/12/2026 (constat h, Hermann : « seules les valeurs saisies manuellement par l'utilisateur à la fin d'un exercice
 * peuvent être modifiée, les autre ne sont affichées qu'en lecture ») : seule une série saisie dans une modale (Arrêt, Durée maximum,
 * fin de bloc ou de fenêtre) garde le champ blanc ; une série validée (Suivant, + Tour, Succès) montre la même valeur dans le cadre en
 * pointillés non modifiable des durées. [Toutes les répétitions modifiables — remplacé le 01/12/2026.]
 * Demande de Hermann du 08/12/2026 (D-665, CE-UI-08, conception Distance § 9) : zone en liste, une ligne par valeur saisie (Exercice,
 * Cycle, Série / Tour, Valeur saisie), répétitions et distances saisies à la main seulement (cases de mesure GPS incomplète comprises),
 * dans le champ clavier partagé (`KeyboardField`) et sa barre (`KeyboardAccessoryBar`, bouton d'unité pour une distance). [Titre
 * « Valeurs saisies » et colonnes S1, S2, S3 décrits ci-dessus — remplacés le 08/12/2026.]
 * D-723 (Hermann, 28/12/2026 : « relier la douleur à l'exercice […] un carrousel des photos des exercices en demandant de sélectionner
 * ceux qui sont concernés par le niveau de douleur. Il n'y aurait qu'un niveau par séance » ; Figma « P-Synthèse de séance — Terminée —
 * Douleur rattachée aux exercices (proposition) ») : douleur de 6 à 10 — sous l'échelle, dans le même cadre, sans modale, ligne « Quand
 * as-tu eu mal ? » avec le lien « À tous les exercices » et carrousel des exercices faits (sélection multiple, obligatoire : Enregistrer
 * désactivé sans exercice coché, sans message) ; douleur ramenée à 5 ou moins : carrousel retiré, sélection effacée. Repère de la douleur
 * notée avant la séance sous l'échelle (aucune présélection).
 */
const t = strings.execution.endSession;
const distanceLabels = strings.executionParameters.sheet.distance;
const WHITE_VEIL = "rgba(255, 255, 255, 0.5)";
/** Fond opaque sous les voiles (recette du 01/12/2026, constat c) : aucun écran visible derrière. */
const OPAQUE_BASE = "#FFFFFF";
const SEPARATOR = "rgba(255, 255, 255, 0.22)";
const COMMENT_MAX = 200;

export type EndSessionInput = {
  /** `null` : séance arrêtée, sans ressenti (Hermann, 01/01/2027 : « « Comment s'est passée la séance ? » (ressenti) : retiré pour une séance arrêtée. »). */
  readonly feeling: SessionFeeling | null;
  readonly comment: string | null;
  readonly painAfter: number | null;
  /** Photo prise (adresse temporaire de l'appareil photo) ; `null` : aucune. */
  readonly photoUri: string | null;
  /**
   * Répétitions corrigées (décisions de Hermann du 27/11/2026) : nouvelle valeur **par série** (`<occurrence>#<série>`), seulement pour
   * les séries modifiées. Un champ vidé garde la valeur d'origine.
   */
  readonly repetitions: Readonly<Record<string, number>>;
  /** Distances tapées (D-664), par série ; une case vidée ou mal saisie n'y figure pas (valeur d'origine gardée). */
  readonly distances: Readonly<Record<string, EditedDistance>>;
  /** D-710 : « Passer au palier N » activé ; appliqué à l'enregistrement. */
  readonly passLevel?: boolean;
  /**
   * D-723 : mouvements (identifiants de définition) des exercices cochés sous « Quand as-tu eu mal ? » ; présent seulement avec une
   * douleur de 6 à 10.
   */
  readonly painMovementIds?: readonly string[];
  /** D-733 : raisons données aux exercices écourtés ou passés (facultatives) ; présent seulement s'il y en a une. */
  readonly exerciseReasons?: readonly { readonly exerciseKey: string; readonly reason: StopReason }[];
  /** D-733 : effort de la séance (0–10), présent seulement avec l'option « Effort de la séance » du programme ; `null` : non renseigné. */
  readonly effort?: number | null;
  /** Hermann, 01/01/2027 : cause de l'arrêt choisie sur la synthèse d'abandon (facultative) ; présente seulement si elle est choisie. */
  readonly stopReason?: StopReason;
};

/** D-733 : valeurs de la roulette « Effort de la séance » (CR-10 de Foster, 0–10). */
const EFFORT_VALUES = Array.from({ length: 11 }, (_, index) => index);
/** Largeur de la roue : « 1 · Très très facile » écrit en entier. */
const EFFORT_WHEEL_WIDTH = 200;

export function EndSessionScreen({
  state,
  startedAt,
  now,
  durationMs,
  done,
  total,
  values,
  painOption,
  cameraAvailable,
  onTakePhoto,
  onDiscardPhoto = () => undefined,
  recipients = [],
  onSave,
  onDelete = async () => undefined,
  levelPass = null,
  painExercises = [],
  painBefore = null,
  shortenedExercises = [],
  effortOption = false,
}: {
  /**
   * D-733 (Hermann, 31/12/2026) : exercices écourtés ou passés (`shortenedExercisesOf`) — question facultative « Pourquoi as-tu écourté
   * <exercice> ? », choix en puces. Vide : aucune question.
   */
  readonly shortenedExercises?: readonly { readonly key: string; readonly name: string }[];
  /** D-733 : option « Effort de la séance » du programme (désactivée par défaut) — ligne roulette 0–10, à côté du ressenti. */
  readonly effortOption?: boolean;
  /** D-723 : exercices réellement faits dans la séance (`painExercisesOf`), proposés sous « Quand as-tu eu mal ? ». */
  readonly painExercises?: readonly PainExercise[];
  /** D-723 : douleur notée avant cette séance (`recordPainBefore`) ; `null` : aucun repère. */
  readonly painBefore?: number | null;
  /**
   * D-710 (Hermann, 18/12/2026) : routine en mode « Manuellement » avec un palier après le palier actif — dernière ligne de la carte,
   * « Passer au palier N », interrupteur éteint par défaut, ce qui change en gris ; appliqué à l'enregistrement. `null` : pas de ligne.
   */
  readonly levelPass?: { readonly rank: number; readonly detail: string } | null;
  readonly state: EndState;
  readonly startedAt: Date;
  readonly now: Date;
  readonly durationMs: number;
  readonly done: number;
  readonly total: number;
  readonly values: readonly CapturedValue[];
  /** Option douleur du Programme active (D-427) : échelle obligatoire, sans valeur par défaut ; sinon la rubrique disparaît. */
  readonly painOption: boolean;
  /** Appareil photo natif disponible dans ce build (`SESSION_CAMERA_IN_BUILD`). */
  readonly cameraAvailable: boolean;
  readonly onTakePhoto: () => Promise<string | null>;
  /** Photo remplacée (« Reprendre ») ou retirée (« Supprimer ») avant l'enregistrement : le fichier pris est effacé. */
  readonly onDiscardPhoto?: (uri: string) => void;
  /** Destinataires du partage automatique de la photo (règle de relation) ; vide : ligne « Sera partagée avec … » masquée. */
  readonly recipients?: readonly string[];
  /** Enregistrement ; une erreur garde l'écran, le choix et le commentaire (CE-UI-08 § 17). */
  readonly onSave: (input: EndSessionInput) => Promise<void>;
  /**
   * D-683, Hermann 11/12/2026 (« Synthèse : suppression d'une exécution ») : suppression de l'Exécution après confirmation par l'alerte native (« Annuler » / « Supprimer », rouge). Seules sorties
   * de l'écran : Enregistrer et Supprimer (pas de croix de fermeture).
   */
  readonly onDelete?: () => Promise<void>;
}) {
  const insets = useSafeAreaInsets();
  const style = END_STATE_STYLE[state];
  const [feeling, setFeeling] = useState<SessionFeeling | null>(null);
  const [pain, setPain] = useState<number | null>(null);
  const [comment, setComment] = useState("");
  // Hermann, 01/01/2027 (point 4) : « « Des commentaires ? » : replié derrière un lien « Ajouter un commentaire » » — séance arrêtée.
  const [commentOpen, setCommentOpen] = useState(false);
  const [passLevel, setPassLevel] = useState(false);
  // Brouillon des répétitions, par série ; rien n'est écrit avant Enregistrer (décision de Hermann du 27/11/2026). Recette du 01/12/2026
  // (constat h) : seulement les séries saisies à la main.
  const [repetitions, setRepetitions] = useState<Readonly<Record<string, string>>>(() =>
    Object.fromEntries(values.flatMap((value) => value.cells.flatMap((cell) => (isEditableCell(cell) ? [[cell.seriesKey, String(cell.value)] as const] : [])))),
  );
  // D-665 (Hermann, 07/12/2026) : seules les valeurs saisies à la main sont affichées ; `values` reste la source de l'enregistrement
  // (durées capturées conservées). Demande du 08/12/2026 : une ligne par valeur saisie (`enteredValueRows`).
  const rows = enteredValueRows(values);
  // Distances saisies (D-664) : texte du pavé décimal et unité de la case ; vide pour la case d'une mesure GPS incomplète.
  const [distances, setDistances] = useState<Readonly<Record<string, { readonly text: string; readonly unit: DistanceUnit }>>>(() =>
    Object.fromEntries(
      rows.flatMap((row) => {
        const distance = row.cell.distance ?? null;
        if (row.kind !== "DISTANCE" || distance === null) return [];
        const text = distance.origin === "GPS" ? "" : distanceInputText(distance.micrometres, distance.unit, decimalSeparator);
        return [[row.key, { text, unit: distance.unit }] as const];
      }),
    ),
  );
  // Case en saisie et entrées natives, pour les chevrons ⌃ ⌄ et « Fermer » de la barre du clavier.
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const [entryGeneration, setEntryGeneration] = useState(0);
  const inputs = useRef<Record<string, TextInput | null>>({});
  const [photo, setPhoto] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  // D-723 : exercices cochés (clé de l'exercice de la séance) ; effacés quand la douleur revient à 5 ou moins.
  const [painChecked, setPainChecked] = useState<ReadonlySet<string>>(() => new Set());
  // D-733 : raisons choisies (facultatives ; un nouvel appui sur la puce choisie la retire) et effort de la séance.
  const [reasons, setReasons] = useState<Readonly<Record<string, StopReason>>>({});
  const [stopReason, setStopReason] = useState<StopReason | null>(null);
  const [effort, setEffort] = useState<number | null>(null);
  const [effortWheel, setEffortWheel] = useState<{ readonly anchor: PopoverAnchor; readonly value: number } | null>(null);
  const effortField = useRef<View | null>(null);
  const openEffort = () => effortField.current?.measureInWindow((x, y, width, height) => setEffortWheel({ anchor: { x, y, width, height }, value: effort ?? 0 }));
  const toggleReason = (key: string, reason: StopReason) =>
    setReasons((current) => {
      const next = { ...current };
      if (next[key] === reason) delete next[key];
      else next[key] = reason;
      return next;
    });
  const resolveMediaUri = useMediaUriResolver();
  const painPhotos = painExercises.flatMap((exercise) => (exercise.photo === null ? [] : [{ uri: resolveMediaUri(exercise.photo.uri), isVideo: exercise.photo.isVideo }]));
  // Vignettes préparées dès l'ouverture (même cache que `MediaPreview`) : le carrousel apparaît avec ses photos ; rien n'attend ce résultat.
  useMediaPreviewsReady(painPhotos);
  const painLinked = painOption && painLinksMovements(pain) && painExercises.length > 0;
  const choosePain = (value: number) => {
    setPain(value);
    if (!painLinksMovements(value)) setPainChecked(new Set());
  };
  const togglePainExercise = (key: string) =>
    setPainChecked((current) => {
      const next = new Set(current);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  // « À tous les exercices » : coche tous les exercices ; un nouvel appui (tous cochés) les décoche tous.
  const allPainChecked = painExercises.length > 0 && painExercises.every((exercise) => painChecked.has(exercise.key));
  const togglePainAll = () => setPainChecked(allPainChecked ? new Set() : new Set(painExercises.map((exercise) => exercise.key)));
  const tooLong = comment.length > COMMENT_MAX;
  // D-723 (Hermann, 28/12/2026 : « si on suit la douleur c'est dans un but ») : de 6 à 10, au moins un exercice coché.
  // Hermann, 01/01/2027 : « La cause est obligatoire. » — séance arrêtée : Enregistrer attend le choix d'une cause. [Facultative — remplacé.]
  // Hermann, 01/01/2027 (« Écran de fin d'une séance arrêtée : ordre et allègement ») : « Enregistrer : visible et actif dès qu'une raison
  // est choisie (et la douleur si elle est suivie), pas affiché sinon. » — séance arrêtée : ni ressenti ni bouton grisé. [Ressenti exigé,
  // Enregistrer grisé tant qu'il manque — remplacé pour la séance arrêtée.]
  const stopped = state === "STOPPED";
  const complete =
    (stopped ? stopReason !== null : feeling !== null) && (!painOption || pain !== null) && (!painLinked || painChecked.size > 0) && !tooLong;
  const ready = complete && !saving;
  const buttonBottom = Math.max(insets.bottom - 10, 16);
  const sameDay = startedAt.toDateString() === now.toDateString();
  const day = sameDay ? t.today : startedAt.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });
  const when = `${day} · ${t.time(startedAt.getHours(), startedAt.getMinutes())}`;

  // Une seule photo par séance : une nouvelle prise remplace la précédente, dont le fichier est effacé.
  const capture = () => {
    if (!cameraAvailable || saving) return;
    void onTakePhoto().then((uri) => {
      if (uri === null) return;
      setPhoto((previous) => {
        if (previous !== null && previous !== uri) onDiscardPhoto(previous);
        return uri;
      });
    });
  };
  const discardPhoto = () => {
    if (photo === null || saving) return;
    onDiscardPhoto(photo);
    setPhoto(null);
  };

  // D-683, Hermann 11/12/2026 (« Synthèse : suppression d'une exécution ») : alerte native du système (pas de modale de l'application). Supprimer : photo prise effacée, puis suppression ; une
  // erreur garde l'écran intact (comme Enregistrer).
  const confirmDelete = () => {
    if (saving) return;
    Alert.alert(t.deleteTitle, undefined, [
      { text: t.deleteCancel, style: "cancel" },
      {
        text: t.deleteConfirm,
        style: "destructive",
        onPress: () => {
          setSaving(true);
          setFailed(false);
          onDelete().then(
            () => {
              if (photo !== null) onDiscardPhoto(photo);
            },
            () => {
              setSaving(false);
              setFailed(true);
            },
          );
        },
      },
    ]);
  };

  const editedRepetitions = (): Readonly<Record<string, number>> =>
    Object.fromEntries(
      values.flatMap((value) =>
        value.cells.flatMap((cell) => {
          const text = repetitions[cell.seriesKey] ?? "";
          if (!isEditableCell(cell) || text === "") return [];
          const next = Number(text);
          return Number.isInteger(next) && next !== cell.value ? [[cell.seriesKey, next] as const] : [];
        }),
      ),
    );

  // Distance lue dans son unité (RM-285) ; `null` : case vide ou saisie hors règles (décimales, bornes).
  const parsedDistance = (key: string): EditedDistance | null => {
    const draft = distances[key];
    if (draft === undefined || draft.text === "") return null;
    const parsed = parseDistanceInput(draft.text, draft.unit);
    return parsed.ok ? { micrometres: parsed.micrometres, unit: draft.unit } : null;
  };
  // Une case vidée ou mal saisie garde la valeur d'origine (comme les répétitions) [interprétation, À CLARIFIER].
  const editedDistances = (): Readonly<Record<string, EditedDistance>> =>
    Object.fromEntries(Object.keys(distances).flatMap((key) => {
      const parsed = parsedDistance(key);
      return parsed === null ? [] : [[key, parsed] as const];
    }));

  // Barre du clavier partagée (`KeyboardAccessoryBar`, rattachée au clavier natif) : chevrons ⌃ ⌄ entre les cases, « Fermer » ; bouton
  // d'unité pour une distance (toucher : autre unité du système de la case ; appui long : système métrique ou impérial — RM-285).
  const keys = rows.map((row) => row.key);
  const activeIndex = activeKey === null ? -1 : keys.indexOf(activeKey);
  const activeRow = activeIndex < 0 ? null : rows[activeIndex]!;
  const focusAt = (index: number) => {
    const key = keys[index];
    if (key !== undefined) inputs.current[key]?.focus();
  };
  const activeDistance = activeRow !== null && activeRow.kind === "DISTANCE" ? (distances[activeRow.key] ?? null) : null;
  const updateDistance = (key: string, update: (draft: { readonly text: string; readonly unit: DistanceUnit }) => { readonly text: string; readonly unit: DistanceUnit }) =>
    setDistances((current) => (current[key] === undefined ? current : { ...current, [key]: update(current[key]) }));
  const keyboardAccessory = {
    withText: false,
    bar: (
      <KeyboardAccessoryBar
        attached
        reduceMotion
        canPrevious={activeIndex > 0}
        canNext={activeIndex >= 0 && activeIndex < keys.length - 1}
        onPrevious={() => focusAt(activeIndex - 1)}
        onNext={() => focusAt(activeIndex + 1)}
        onClose={() => {
          if (activeKey !== null) inputs.current[activeKey]?.blur();
        }}
        distanceUnit={
          activeRow === null || activeDistance === null
            ? null
            : {
                label: activeDistance.unit,
                accessibilityLabel: distanceLabels.unitSpoken.replace("{unit}", activeDistance.unit),
                // Recette du 08/12/2026 (Hermann, autres remarques, a : « la valeur doit être convertie dans l'unité choisie ») : la longueur
                // tapée est convertie. [« Le nombre tapé garde sa valeur avec la nouvelle unité » (conception Distance § 3) — remplacé.]
                onPress: () => {
                  updateDistance(activeRow.key, (draft) => {
                    const unit = toggledUnit(systemOfUnit(draft.unit), draft.unit);
                    const parsed = draft.text === "" ? null : parseDistanceInput(draft.text, draft.unit);
                    if (parsed === null || !parsed.ok) return { ...draft, unit };
                    return { text: distanceInputText(parsed.micrometres, unit, decimalSeparator), unit };
                  });
                  setEntryGeneration((generation) => generation + 1);
                },
                // Appui long : la longueur tapée est convertie dans l'unité la plus lisible du système choisi (comme la modale).
                systems: DISTANCE_UNIT_SYSTEMS.map((system) => ({
                  key: system,
                  label: distanceLabels.systems[system],
                  selected: systemOfUnit(activeDistance.unit) === system,
                  onSelect: () => {
                    updateDistance(activeRow.key, (draft) => {
                      if (systemOfUnit(draft.unit) === system) return draft;
                      const parsed = draft.text === "" ? null : parseDistanceInput(draft.text, draft.unit);
                      if (parsed === null || !parsed.ok) return { ...draft, unit: smallestUnit(system) };
                      const unit = readableUnit(parsed.micrometres, system);
                      return { text: distanceInputText(parsed.micrometres, unit, decimalSeparator), unit };
                    });
                    setEntryGeneration((generation) => generation + 1);
                  },
                })),
              }
        }
      />
    ),
  };

  // Case « Valeur saisie » : champ clavier partagé (`KeyboardField`) — pavé numérique (répétitions) ou décimal (distance) ; la valeur est
  // affichée avec son unité (« 10 rép. », « 400 m », « 2,45 km »).
  const valueField = (row: EnteredRow) => {
    const common = {
      active: activeKey === row.key,
      onFocus: () => setActiveKey(row.key),
      onBlur: () => setActiveKey((current) => (current === row.key ? null : current)),
      inputRef: (input: TextInput | null) => {
        inputs.current[row.key] = input;
      },
      entryGeneration,
      style: styles.valueCell,
      valueStyle: styles.valueText,
    };
    if (row.kind === "DISTANCE") {
      const draft = distances[row.key] ?? { text: "", unit: row.cell.distance?.unit ?? "m" };
      const original = row.cell.distance ?? null;
      const parsed = parsedDistance(row.key);
      const invalid = draft.text !== "" && parsed === null;
      const display =
        parsed !== null
          ? formatDistanceValue(parsed.micrometres, parsed.unit)
          : invalid
            ? `${draft.text} ${draft.unit}`
            : original === null || original.origin === "GPS"
              ? ""
              : formatDistanceValue(original.micrometres, original.unit);
      return (
        <KeyboardField
          {...common}
          mode="cellDecimal"
          displayValue={display}
          spokenDisplayValue={display === "" ? t.distanceToEnter : display}
          editText={draft.text}
          invalid={invalid}
          onChangeText={(text) => updateDistance(row.key, (current) => ({ ...current, text }))}
          accessibilityLabel={t.distanceAt(row.name, row.step)}
          testID={`end-session-distance-${row.key}`}
        />
      );
    }
    const text = repetitions[row.key] ?? "";
    const shownValue = text === "" ? row.cell.value : Number(text);
    return (
      <KeyboardField
        {...common}
        mode="cellInteger"
        displayValue={shownValue === null ? "" : t.repetitionsValue(shownValue)}
        editText={text}
        onChangeText={(next) => setRepetitions((current) => ({ ...current, [row.key]: next }))}
        accessibilityLabel={t.repetitionsAt(row.name, row.step)}
        testID={`end-session-reps-${row.key}`}
      />
    );
  };

  const save = () => {
    if (!ready || (!stopped && feeling === null)) return;
    setSaving(true);
    setFailed(false);
    onSave({
      feeling: stopped ? null : feeling,
      comment: comment.trim() === "" ? null : comment,
      painAfter: painOption ? pain : null,
      photoUri: photo,
      repetitions: editedRepetitions(),
      distances: editedDistances(),
      ...(levelPass !== null ? { passLevel } : {}),
      // D-723 : mouvements (identifiant de définition, pas l'exercice de la séance) des exercices cochés, de 6 à 10 seulement.
      ...(effortOption ? { effort } : {}),
      ...(state === "STOPPED" && stopReason !== null ? { stopReason } : {}),
      ...(state !== "STOPPED" && Object.keys(reasons).length > 0 ? { exerciseReasons: shortenedExercises.flatMap((exercise) => (reasons[exercise.key] === undefined ? [] : [{ exerciseKey: exercise.key, reason: reasons[exercise.key]! }])) } : {}),
      ...(painLinked
        ? { painMovementIds: [...new Set(painExercises.flatMap((exercise) => (painChecked.has(exercise.key) && exercise.movementId !== null ? [exercise.movementId] : [])))] }
        : {}),
    }).then(
      () => setSaving(false),
      () => {
        setSaving(false);
        setFailed(true);
      },
    );
  };

  return (
    <View style={StyleSheet.absoluteFill} accessibilityViewIsModal testID={`end-session-${state}`}>
      {/* Recette iPhone du 01/12/2026 (Hermann, constat c : « il ne faut pas de fond d'écran derrière le voile (faire comme pour la page
          de démarrage) ») : fond blanc opaque sous les voiles, comme la version « séances suivantes » de l'écran « Avant la séance » ;
          plus aucun écran dessous. [Voiles posés sur l'écran d'exécution rendu en fond — remplacé le 01/12/2026.] */}
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: OPAQUE_BASE }]} testID="end-session-opaque-base" />
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: WHITE_VEIL }]} testID="end-session-white-veil" />
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: style.veil }]} testID="end-session-veil" />
      <KeyboardAvoidingView style={StyleSheet.absoluteFill} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView
          contentContainerStyle={[styles.scroll, { paddingTop: insets.top + 40, paddingBottom: buttonBottom + 48 + 24 }]}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive"
          testID="end-session-scroll"
        >
          <View style={[styles.card, { backgroundColor: style.card }]} testID="end-session-card">
            {/* D-683, Hermann 11/12/2026 (« Synthèse : suppression d'une exécution ») : corbeille en haut à droite du cadre, traits fins blancs (1,25), 24 × 24 dans un cercle de 40 blanc à 20 %,
                marges de 16 mesurées sur le cercle ; zone de toucher de 44. */}
            {/* Hermann, 29/12/2026 (recette vidéo, point 6) : « Bouton corbeille : même animation d'appui que le bouton croix, en gardant
                sa couleur et sa transparence actuelles » — même bouton en verre natif que la croix (`HeaderGlassButton`), verre sans
                teinte : le rond garde son blanc à 20 %. [`Pressable` sans effet d'appui — remplacé.] */}
            <HeaderGlassButton
              onPress={confirmDelete}
              disabled={saving}
              hitSlop={2}
              accessibilityRole="button"
              accessibilityLabel={t.delete}
              accessibilityState={{ disabled: saving }}
              style={styles.delete}
              glassTint={DELETE_GLASS_TINT}
              glassRadius={20}
              contentKey="trash"
              testID="end-session-delete"
            >
              <TrashGlyph />
            </HeaderGlassButton>
            <View style={styles.symbol} testID="end-session-symbol">
              <View style={styles.symbolScale}>
                <AgendaStateIcon kind={style.icon} accessibilityLabel={t.icon[state]} testID={`end-session-icon-${style.icon}`} />
              </View>
            </View>
            {/* Statut */}
            <Text style={styles.title} accessibilityRole="header" testID="end-session-title">
              {t.title[state]}
            </Text>
            <Text style={styles.when} testID="end-session-when">
              {when}
            </Text>
            <View style={styles.columns}>
              <View style={styles.column}>
                <Text style={styles.metric} testID="end-session-duration">
                  {formatRealDuration(durationMs)}
                </Text>
                <Text style={styles.metricLabel}>{t.duration.toLocaleUpperCase("fr-FR")}</Text>
              </View>
              <View style={styles.columnSeparator} />
              <View style={styles.column}>
                <Text style={styles.metric} testID="end-session-exercises">{`${done} / ${total}`}</Text>
                <Text style={styles.metricLabel}>{t.exercisesDone.toLocaleUpperCase("fr-FR")}</Text>
              </View>
            </View>
            <View style={styles.separator} />
            {/* Valeurs saisies — D-665 (07/12/2026) : absente (titres, lignes et séparateur compris) sans aucune valeur saisie à la main. */}
            {rows.length > 0 ? (
              <>
                {/* Demande de Hermann du 08/12/2026 (D-665, CE-UI-08 ; Figma « P-Synthèse de séance — Terminée — Valeurs par série », pour
                    tous les états de fin) : plus de titre « Valeurs saisies » ni de colonnes S1 / S2 / S3 ; une ligne de titres de colonnes
                    (Exercice sans titre, « Cycle », « Série / Tour », « Valeur saisie », centrés au-dessus de leur colonne), puis une ligne
                    par valeur saisie, dans l'ordre d'exécution. Bloc centré entre les deux séparateurs (marges égales) ; sa hauteur suit le
                    nombre de lignes. [Titre « Valeurs saisies », une ligne par exercice et une colonne par série S1, S2, S3 en défilement
                    horizontal (Figma `13461:27870`, 27/11/2026) — remplacé le 08/12/2026.] */}
                <KeyboardAccessoryContext.Provider value={keyboardAccessory}>
                  <View style={styles.valuesList} testID="end-session-values">
                    <View style={styles.valuesHeaderRow} testID="end-session-values-header">
                      <View style={styles.nameColumn} />
                      <Text style={[styles.columnLabel, styles.cycleColumn]} testID="end-session-column-cycle">
                        {t.columnCycle}
                      </Text>
                      <Text style={[styles.columnLabel, styles.stepColumn]} testID="end-session-column-step">
                        {t.columnStep}
                      </Text>
                      <Text style={[styles.columnLabel, styles.valueColumn]} testID="end-session-column-value">
                        {t.columnValue}
                      </Text>
                    </View>
                    {rows.map((row) => (
                      <View key={row.key} style={styles.valueRow} testID={`end-session-row-${row.key}`}>
                        <Text style={[styles.valueName, styles.nameColumn]} testID={`end-session-name-${row.key}`}>
                          {row.exerciseLabel ?? ""}
                        </Text>
                        <Text style={[styles.valueLabel, styles.cycleColumn]} testID={`end-session-cycle-${row.key}`}>
                          {row.cycleLabel ?? ""}
                        </Text>
                        <Text style={[styles.valueLabel, styles.stepColumn]} testID={`end-session-step-${row.key}`}>
                          {row.stepLabel ?? ""}
                        </Text>
                        <View style={styles.valueColumn}>{valueField(row)}</View>
                      </View>
                    ))}
                  </View>
                </KeyboardAccessoryContext.Provider>
                <View style={styles.separator} />
              </>
            ) : null}
            {/* Hermann, 01/01/2027 : « les options de cause d'arrêt doivent être présentées dans l'écran de synthèse d'abandon… » ; « Cinq
                causes ». Ordre et allègement (01/01/2027, point 1) : « « Pourquoi as-tu arrêté la séance ? » en premier, en pastilles
                compactes sur une ou deux lignes […], choix unique — à la place des grandes cartes ». [Blocs à symbole après la douleur —
                remplacé.] */}
            {stopped ? (
              <View testID="end-session-stop-reason">
                <Text style={styles.heading}>{t.stopQuestion}</Text>
                <StopReasonTiles value={stopReason} onChange={setStopReason} selectedColor={style.card} testID="end-session-stop-reason-tiles" />
              </View>
            ) : null}
            {/* Feedback — point 2 (01/01/2027) : ressenti retiré pour une séance arrêtée. */}
            {stopped ? null : (
              <>
            <Text style={styles.heading}>{t.feelingQuestion}</Text>
            <View style={styles.faces} accessibilityRole="radiogroup" accessibilityLabel={t.feelingQuestion} testID="end-session-feelings">
              {SESSION_FEELINGS.map((level) => {
                const selected = feeling === level;
                return (
                  <Pressable
                    key={level}
                    onPress={() => setFeeling(level)}
                    accessibilityRole="radio"
                    accessibilityLabel={t.feelings[level]}
                    accessibilityState={{ selected, checked: selected }}
                    style={[styles.face, selected ? [styles.faceSelected, { borderColor: "#FFFFFF" }] : null]}
                    testID={`end-session-feeling-${level}`}
                  >
                    {/* Hermann, 01/12/2026 : sélection plus clairement identifiée — « laisser le fond blanc et les traits noirs, mais
                        1. grossir un peu plus le symbole et 2. entourer les traits du symbole en jaune ». [Visage de la couleur de l’état,
                        même taille — remplacé.] */}
                    <FeelingFace feeling={level} color="#1C1C1E" {...(selected ? { size: 34, halo: FEELING_COLORS[level] } : {})} />
                  </Pressable>
                );
              })}
            </View>
              </>
            )}
            {effortOption ? (
              // D-733 : « Effort de la séance » (0–10, CR-10 de Foster), à côté du ressenti ; roulette native existante (popover des
              // sélecteurs, `PlanningWheelPopover`), chaque cran s'applique.
              <View style={styles.effortRow} testID="end-session-effort">
                <Text style={styles.passTitle}>{t.effortLabel}</Text>
                <Pressable
                  ref={effortField}
                  onPress={openEffort}
                  accessibilityRole="button"
                  accessibilityLabel={t.effortAccessibility(effort)}
                  style={styles.effortField}
                  testID="end-session-effort-field"
                >
                  <Text style={styles.effortValue}>{effort === null ? t.effortNone : t.effortValue(effort)}</Text>
                </Pressable>
              </View>
            ) : null}
            {painOption ? (
              <>
                <Text style={styles.heading}>{t.painLabel}</Text>
                <PainScale
                  value={pain}
                  onChange={choosePain}
                  label={t.painLabel}
                  outlined={state === "STOPPED"}
                  marker={painBefore}
                  {...(painBefore !== null ? { markerLabel: t.painBeforeMarker(painBefore) } : {})}
                  testID="end-session-pain-scale"
                />
                {/* D-723 (Hermann, 28/12/2026 ; Figma « P-Synthèse de séance — Terminée — Douleur rattachée aux exercices (proposition) ») :
                    de 6 à 10, sous l'échelle et dans le même cadre, sans modale.
                    Hermann, 29/12/2026 (recette vidéo, point 7) : « le cadre s'étend et se rétracte progressivement, de façon fluide, sans
                    changement brusque de taille ; le fondu des vignettes est synchronisé avec ce changement de hauteur (même durée, même
                    courbe) » — zone des cadres (`DrawerReveal`, mode `fade`). [Fondu standard seul, cadre redimensionné d'un coup — remplacé.] */}
                <DrawerReveal open={painLinked} fade testID="end-session-pain-exercises">
                  <View>
                    <View style={[styles.painWhenRow, painBefore !== null ? styles.painWhenRowAfterMarker : null]}>
                      <Text style={styles.painWhen}>{t.painWhen}</Text>
                      <Pressable onPress={togglePainAll} accessibilityRole="button" hitSlop={10} testID="end-session-pain-all">
                        <Text style={styles.painAll}>{t.painAllExercises}</Text>
                      </Pressable>
                    </View>
                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      style={styles.painCarousel}
                      contentContainerStyle={styles.painCarouselContent}
                      keyboardShouldPersistTaps="handled"
                      testID="end-session-pain-carousel"
                    >
                      {painExercises.map((exercise) => (
                        <PainExerciseItem
                          key={exercise.key}
                          exercise={exercise}
                          uri={exercise.photo === null ? null : resolveMediaUri(exercise.photo.uri)}
                          checked={painChecked.has(exercise.key)}
                          checkColor={style.card}
                          onPress={() => togglePainExercise(exercise.key)}
                        />
                      ))}
                    </ScrollView>
                  </View>
                </DrawerReveal>
              </>
            ) : null}
            {(state === "STOPPED" ? [] : shortenedExercises).map((exercise) => (
              // D-733 : question facultative par exercice écourté ou passé, mêmes choix que la raison d'arrêt, en puces.
              <View key={exercise.key} testID={`end-session-reason-${exercise.key}`}>
                <Text style={styles.heading}>{t.shortenedQuestion(exercise.name)}</Text>
                <View style={styles.reasonChips} accessibilityRole="radiogroup" accessibilityLabel={t.shortenedQuestion(exercise.name)}>
                  {STOP_REASONS.map((reason) => {
                    const selected = reasons[exercise.key] === reason;
                    return (
                      <Pressable
                        key={reason}
                        onPress={() => toggleReason(exercise.key, reason)}
                        accessibilityRole="radio"
                        accessibilityState={{ selected, checked: selected }}
                        style={[styles.reasonChip, selected ? styles.reasonChipSelected : null]}
                        testID={`end-session-reason-${exercise.key}-${reason}`}
                      >
                        <Text style={[styles.reasonChipText, selected ? { color: style.card } : null]}>{t.reasons[reason]}</Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            ))}
            {stopped && !commentOpen ? (
              // Point 4 (01/01/2027) : lien « Ajouter un commentaire » ; l'appareil photo reste à sa droite (photo conservée).
              <View style={styles.commentLinkRow} testID="end-session-comment-link-row">
                <Pressable onPress={() => setCommentOpen(true)} accessibilityRole="button" hitSlop={10} testID="end-session-comment-link">
                  <Text style={styles.commentLink}>{t.addComment}</Text>
                </Pressable>
                <Pressable
                  onPress={capture}
                  disabled={!cameraAvailable}
                  accessibilityRole="button"
                  accessibilityLabel={t.photo}
                  accessibilityState={{ disabled: !cameraAvailable }}
                  {...(cameraAvailable ? {} : { accessibilityHint: t.photoUnavailable })}
                  style={[styles.camera, { backgroundColor: style.card }, styles.cameraOnLink, cameraAvailable ? null : styles.cameraUnavailable]}
                  testID="end-session-camera"
                >
                  <CameraGlyph />
                </Pressable>
              </View>
            ) : (
              <FadeView testID="end-session-comment-block">
            <Text style={styles.heading}>{t.commentsQuestion}</Text>
            <View style={styles.commentField}>
              <TextInput
                autoFocus={stopped}
                value={comment}
                onChangeText={setComment}
                // Recette iPhone du 09/12/2026 (cahier, d578-commentaire, Hermann : « Au delà de 200 caratères il faut bloquer la saisie. ») : saisie bloquée à
                // 200 caractères. [Saisie libre, message et Enregistrer grisé au-delà — remplacé.]
                maxLength={COMMENT_MAX}
                placeholder={t.commentPlaceholder}
                placeholderTextColor="#7A7F7D"
                multiline
                accessibilityLabel={t.commentsQuestion}
                style={styles.commentInput}
                testID="end-session-comment"
              />
              <Pressable
                onPress={capture}
                disabled={!cameraAvailable}
                accessibilityRole="button"
                accessibilityLabel={t.photo}
                accessibilityState={{ disabled: !cameraAvailable }}
                {...(cameraAvailable ? {} : { accessibilityHint: t.photoUnavailable })}
                style={[styles.camera, { backgroundColor: style.card }, cameraAvailable ? null : styles.cameraUnavailable]}
                testID="end-session-camera"
              >
                <CameraGlyph />
              </Pressable>
            </View>
              </FadeView>
            )}
            {photo !== null ? (
              <FadeView style={styles.photoBlock} testID="end-session-photo">
                <Image source={{ uri: photo }} style={styles.photo} contentFit="cover" accessibilityLabel={t.photoTaken} testID="end-session-photo-preview" />
                <View style={styles.photoActions}>
                  <Pressable onPress={capture} accessibilityRole="button" accessibilityLabel={t.photoRetake} style={styles.photoAction} testID="end-session-photo-retake">
                    <Text style={styles.photoActionText}>{t.photoRetake}</Text>
                  </Pressable>
                  <Pressable onPress={discardPhoto} accessibilityRole="button" accessibilityLabel={t.photoDelete} style={styles.photoAction} testID="end-session-photo-delete">
                    <Text style={styles.photoActionText}>{t.photoDelete}</Text>
                  </Pressable>
                </View>
                {recipients.length > 0 ? (
                  <FadeText style={styles.note} testID="end-session-photo-recipients">
                    {t.photoSharedWith(recipients.join(", "))}
                  </FadeText>
                ) : null}
              </FadeView>
            ) : null}
            {tooLong ? (
              <FadeText style={styles.note} accessibilityLiveRegion="polite" testID="end-session-comment-too-long">
                {t.commentTooLong(comment.length)}
              </FadeText>
            ) : null}
            {levelPass !== null ? (
              <>
                <View style={styles.separator} />
                <View style={styles.passRow} testID="end-session-level-pass">
                  <View style={styles.passTexts}>
                    <Text style={styles.passTitle}>{t.passLevel(levelPass.rank)}</Text>
                    {levelPass.detail === "" ? null : <Text style={styles.passDetail}>{levelPass.detail}</Text>}
                  </View>
                  <Switch value={passLevel} onValueChange={setPassLevel} accessibilityLabel={t.passLevel(levelPass.rank)} testID="end-session-level-pass-switch" />
                </View>
              </>
            ) : null}
            {failed ? (
              <FadeText style={styles.note} accessibilityLiveRegion="assertive" testID="end-session-save-error">
                {t.saveError}
              </FadeText>
            ) : null}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
      {effortOption ? (
        <PlanningWheelPopover
          anchor={effortWheel?.anchor ?? null}
          columns={
            effortWheel === null
              ? []
              : [
                  {
                    values: EFFORT_VALUES,
                    selected: effortWheel.value,
                    onChange: (value) => {
                      setEffortWheel((wheel) => (wheel === null ? wheel : { ...wheel, value }));
                      setEffort(value);
                    },
                    // D-733 : valeurs de l'échelle CR-10 modifiée de Foster, avec leur libellé.
                    format: (value) => t.effortWheelValue(value, t.effortScale[value]),
                    width: EFFORT_WHEEL_WIDTH,
                    accessibilityLabel: t.effortAccessibility(effortWheel.value),
                    testID: "end-session-effort-wheel",
                  },
                ]
          }
          onDismiss={() => {
            if (effortWheel !== null) setEffort(effortWheel.value);
            setEffortWheel(null);
          }}
          android={
            effortWheel === null ? null : (
              <NumberWheelPicker
                value={effortWheel.value}
                targetBounds={{ min: 0, max: 10 }}
                accessibilityLabel={t.effortLabel}
                onCancel={() => setEffortWheel(null)}
                onValidate={(value) => {
                  setEffort(value);
                  setEffortWheel(null);
                }}
                cancelAccessibilityLabel={t.effortLabel}
                validateAccessibilityLabel={t.effortLabel}
              />
            )
          }
          testID="end-session-effort-popover"
        />
      ) : null}
      {stopped ? (
        // « pas affiché sinon » : apparaît en fondu dès que la séance arrêtée est complète (raison, douleur si suivie).
        complete || saving ? (
          <FadeView pointerEvents="box-none" style={StyleSheet.absoluteFill} testID="end-session-save-reveal">
            <PrimaryActionButton label={t.save} disabled={!ready} onPress={save} style={[styles.button, { bottom: buttonBottom }]} testID="end-session-save" />
          </FadeView>
        ) : null
      ) : (
        <PrimaryActionButton
          label={t.save}
          disabled={!ready}
          onPress={save}
          style={[styles.button, { bottom: buttonBottom }]}
          testID="end-session-save"
          {...(ready ? {} : { accessibilityLabel: `${t.save}. ${t.saveDisabledHint}` })}
        />
      )}
    </View>
  );
}

/** Corbeille (D-683) : traits blancs de 1,25 sur 24 × 24. */
function TrashGlyph() {
  return (
    <Svg width={24} height={24} viewBox="0 0 24 24">
      <Path d="M4 6.5 H20" stroke="#FFFFFF" strokeWidth={1.25} strokeLinecap="round" fill="none" />
      <Path d="M9.5 6.5 V4.75 Q9.5 4 10.25 4 H13.75 Q14.5 4 14.5 4.75 V6.5" stroke="#FFFFFF" strokeWidth={1.25} strokeLinejoin="round" fill="none" />
      <Path d="M6 6.5 L7 19 Q7.1 20 8.1 20 H15.9 Q16.9 20 17 19 L18 6.5" stroke="#FFFFFF" strokeWidth={1.25} strokeLinejoin="round" fill="none" />
      <Path d="M10 10 V16.5 M14 10 V16.5" stroke="#FFFFFF" strokeWidth={1.25} strokeLinecap="round" fill="none" />
    </Svg>
  );
}

/**
 * D-723 — exercice du carrousel « Quand as-tu eu mal ? » (Figma `16133:30586`) : photo 72 aux coins de 12 (premier média du mouvement,
 * `MediaPreview`, cadrée sur sa vue retenue), nom sur une ligne tronquée (11, blanc à 80 %, blanc coché) ; coché : contour blanc 3 et
 * coche (rond blanc 20, trait de la couleur du cadre) en haut à droite, en fondu. Un nouvel appui décoche.
 */
const PAIN_PHOTO = { width: 72, height: 72 };

function PainExerciseItem({
  exercise,
  uri,
  checked,
  checkColor,
  onPress,
}: {
  readonly exercise: PainExercise;
  readonly uri: string | null;
  readonly checked: boolean;
  readonly checkColor: string;
  readonly onPress: () => void;
}) {
  const testID = `end-session-pain-exercise-${exercise.key}`;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="checkbox"
      accessibilityLabel={exercise.name}
      accessibilityState={{ checked }}
      style={styles.painItem}
      testID={testID}
    >
      <View style={styles.painPhoto}>
        {uri !== null && exercise.photo !== null ? (
          <MediaPreview
            uri={uri}
            isVideo={exercise.photo.isVideo}
            imageStyle={PAIN_PHOTO}
            fallbackStyle={PAIN_PHOTO}
            crop={{ box: PAIN_PHOTO, view: exercise.photo.view }}
            imageTestID={`${testID}-photo`}
            fallbackTestID={`${testID}-photo-fallback`}
          />
        ) : null}
        {checked ? <View pointerEvents="none" style={styles.painPhotoChecked} testID={`${testID}-checked`} /> : null}
      </View>
      {checked ? (
        <FadeView pointerEvents="none" style={styles.painCheck} testID={`${testID}-check`}>
          <Svg width={12} height={12} viewBox="0 0 12 12">
            <Path d="M2.5 6.2L5 8.6L9.5 3.6" stroke={checkColor} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" fill="none" />
          </Svg>
        </FadeView>
      ) : null}
      <Text style={[styles.painName, checked ? styles.painNameChecked : null]} numberOfLines={1}>
        {exercise.name}
      </Text>
    </Pressable>
  );
}

function CameraGlyph() {
  return (
    <Svg width={20} height={20} viewBox="0 0 24 24">
      <Rect x={3} y={7} width={18} height={13} rx={3} stroke="#FFFFFF" strokeWidth={1.8} fill="none" />
      <Path d="M8.5 7 L10 4.5 H14 L15.5 7" stroke="#FFFFFF" strokeWidth={1.8} fill="none" strokeLinejoin="round" />
      <Circle cx={12} cy={13.5} r={3.4} stroke="#FFFFFF" strokeWidth={1.8} fill="none" />
    </Svg>
  );
}

/** Halo jaune du ressenti sélectionné (Hermann, 01/12/2026 : « en jaune par exemple ») — jaune système iOS. */
// D-724 (Hermann, 29/12/2026) : surlignage du ressenti choisi à la couleur de son niveau (`FEELING_COLORS`, alignée sur l'échelle de
// douleur). [Halo jaune #FFCC00 pour tous les niveaux — remplacé.]
/** Point 6 du 29/12/2026 : verre de la corbeille sans teinte — le rond garde son blanc à 20 %. */
const DELETE_GLASS_TINT = "rgba(255, 255, 255, 0)";

const styles = StyleSheet.create({
  // Demande de Hermann du 01/12/2026 : « centre verticalement le cadre de la séance terminée » — cadre centré entre le haut
  // (zone sûre + 40) et le bouton du bas, comme l’écran « Avant la séance ». [Ancré en bas (« flex-end ») — remplacé.]
  scroll: { paddingHorizontal: 12, flexGrow: 1, justifyContent: "center" },
  card: { borderRadius: 20, paddingHorizontal: 12, paddingTop: 34, paddingBottom: 16 },
  // D-683 : cercle de 40, marges de 16 en haut et à droite ; blanc à 20 % sur le cadre coloré (les trois cadres sont colorés).
  delete: { position: "absolute", top: 16, right: 16, width: 40, height: 40, borderRadius: 20, backgroundColor: "rgba(255, 255, 255, 0.2)", alignItems: "center", justifyContent: "center", zIndex: 1 },
  symbol: { position: "absolute", top: -22, alignSelf: "center", width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  symbolScale: { transform: [{ scale: 44 / 28 }] },
  // Hermann, 29/12/2026 (point 5) : « Même règle pour tout titre qui atteindrait la corbeille » — le titre, centré, s'arrête avant le
  // rond de la corbeille (16 + 40 du bord du cadre, 12 de marge intérieure, 4 d'écart), des deux côtés pour rester centré ; au-delà,
  // il passe à la ligne.
  title: { fontSize: 26, lineHeight: 32, ...EXEC_FONT.bold, color: "#FFFFFF", textAlign: "center", paddingHorizontal: 16 + 40 - 12 + 4 },
  when: { ...EXEC_FONT.regular, fontSize: 15, color: "rgba(255, 255, 255, 0.85)", textAlign: "center", marginTop: 2 },
  columns: { flexDirection: "row", marginTop: 18, alignItems: "stretch" },
  column: { flex: 1, alignItems: "center" },
  columnSeparator: { width: 1, backgroundColor: SEPARATOR },
  metric: { fontSize: 26, lineHeight: 32, ...EXEC_FONT.bold, color: "#FFFFFF", fontVariant: ["tabular-nums"] },
  metricLabel: { ...EXEC_FONT.regular, fontSize: 11, letterSpacing: 0.3, color: "rgba(255, 255, 255, 0.85)", marginTop: 2 },
  separator: { height: 1, backgroundColor: SEPARATOR, marginHorizontal: 12, marginVertical: 16 },
  heading: { fontSize: 18, lineHeight: 22, ...EXEC_FONT.bold, color: "#FFFFFF", marginTop: 8, marginBottom: 14 },
  // Demande de Hermann du 08/12/2026 — relevé Figma « P-Synthèse de séance — Terminée — Valeurs par série » (liste de 354 de large) :
  // titres de colonnes (texte 14 de haut) puis 12 d'écart ; lignes espacées de 4 ; colonnes centrées à 176,5 (Cycle) et 234,5
  // (Série / Tour) ; case « Valeur saisie » de 68 × 24 alignée à droite. [Grille S1 / S2 / S3 (cases 68 × 34) — remplacée le 08/12/2026.]
  valuesList: { gap: 4 },
  valuesHeaderRow: { flexDirection: "row", alignItems: "flex-end", marginBottom: 8 },
  valueRow: { flexDirection: "row", alignItems: "center", minHeight: 24 },
  nameColumn: { flex: 1 },
  cycleColumn: { width: 46, marginRight: 4, textAlign: "center" },
  stepColumn: { width: 63, marginRight: 19, textAlign: "center" },
  valueColumn: { width: 68, alignItems: "center", textAlign: "center" },
  columnLabel: { ...EXEC_FONT.regular, fontSize: 12, lineHeight: 14, color: "rgba(255, 255, 255, 0.85)" },
  valueName: { ...EXEC_FONT.regular, fontSize: 16, lineHeight: 19, color: "#FFFFFF" },
  valueLabel: { ...EXEC_FONT.regular, fontSize: 14, lineHeight: 16, color: "#FFFFFF" },
  valueCell: { width: 68, height: 24, borderRadius: 8, backgroundColor: "#FFFFFF", alignItems: "center", justifyContent: "center" },
  valueText: { fontSize: 14, ...EXEC_FONT.bold, color: "#1C1C1E", textAlign: "center", fontVariant: ["tabular-nums"] },
  faces: { flexDirection: "row", justifyContent: "space-between", marginBottom: 8 },
  face: { width: 62, height: 46, borderRadius: 12, backgroundColor: "rgba(255, 255, 255, 0.92)", alignItems: "center", justifyContent: "center", borderWidth: 3, borderColor: "transparent" },
  faceSelected: { backgroundColor: "#FFFFFF", transform: [{ scale: 1.08 }], boxShadow: "0px 3px 6px rgba(0, 0, 0, 0.35)" },
  commentField: { flexDirection: "row", alignItems: "center", backgroundColor: "rgba(255, 255, 255, 0.94)", borderRadius: 12, minHeight: 56, paddingLeft: 14, paddingRight: 8 },
  commentInput: { ...EXEC_FONT.regular, flex: 1, fontSize: 16, color: "#1C1C1E", paddingVertical: 10 },
  camera: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center", marginLeft: 8 },
  cameraUnavailable: { opacity: 0.45 },
  photoBlock: { marginTop: 12 },
  photo: { width: "100%", aspectRatio: 4 / 3, borderRadius: 12 },
  photoActions: { flexDirection: "row", gap: 12, marginTop: 10 },
  photoAction: { flex: 1, height: 40, borderRadius: 12, borderWidth: 1.5, borderColor: "#FFFFFF", alignItems: "center", justifyContent: "center" },
  photoActionText: { ...EXEC_FONT.bold, fontSize: 16, color: "#FFFFFF" },
  note: { ...EXEC_FONT.regular, fontSize: 14, color: "#FFFFFF", marginTop: 8 },
  // D-723 — relevé Figma « Douleur rattachée aux exercices (proposition) » : titre 18 gras et lien 13 souligné sur la même ligne de base,
  // lien aligné sur le bord droit de l'échelle ; carrousel 9 plus bas, jusqu'au bord du cadre (vignettes de 72 espacées de 12, nom 6 sous
  // la photo).
  painWhenRow: { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", marginTop: 16, marginBottom: 9 },
  // Repère de la douleur d'avant la séance présent : la place sous l'échelle est déjà réservée (`PainScale`).
  painWhenRowAfterMarker: { marginTop: 6 },
  painWhen: { fontSize: 18, lineHeight: 22, ...EXEC_FONT.bold, color: "#FFFFFF", flexShrink: 1 },
  commentLinkRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 8 },
  commentLink: { ...EXEC_FONT.regular, fontSize: 16, color: "#FFFFFF", textDecorationLine: "underline" },
  cameraOnLink: { borderWidth: 1, borderColor: "#FFFFFF" },
  painAll: { ...EXEC_FONT.regular, fontSize: 13, color: "#FFFFFF", textDecorationLine: "underline", marginLeft: 12 },
  painCarousel: { marginRight: -12, marginBottom: 4 },
  painCarouselContent: { gap: 12, paddingRight: 12 },
  painItem: { width: 72, alignItems: "center" },
  painPhoto: { width: 72, height: 72, borderRadius: 12, overflow: "hidden", backgroundColor: "rgba(255, 255, 255, 0.2)" },
  painPhotoChecked: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0, borderRadius: 12, borderWidth: 3, borderColor: "#FFFFFF" },
  painCheck: { position: "absolute", top: 4, right: 4, width: 20, height: 20, borderRadius: 10, backgroundColor: "#FFFFFF", alignItems: "center", justifyContent: "center" },
  painName: { ...EXEC_FONT.regular, fontSize: 11, lineHeight: 14, color: "rgba(255, 255, 255, 0.8)", width: 76, marginHorizontal: -2, marginTop: 6, textAlign: "center" },
  painNameChecked: { color: "#FFFFFF" },
  passRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  passTexts: { flex: 1, gap: 2 },
  // D-733 : ligne « Effort de la séance » (titre et valeur 0–10) et puces des raisons.
  effortRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12, marginTop: 8, marginBottom: 6 },
  effortField: { minWidth: 72, minHeight: 36, borderRadius: 10, backgroundColor: "rgba(255, 255, 255, 0.94)", alignItems: "center", justifyContent: "center", paddingHorizontal: 12 },
  effortValue: { ...EXEC_FONT.bold, fontSize: 16, color: "#1C1C1E" },
  reasonChips: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 6 },
  reasonChip: { borderRadius: 999, borderWidth: 1, borderColor: "#FFFFFF", paddingHorizontal: 12, paddingVertical: 6 },
  reasonChipSelected: { backgroundColor: "#FFFFFF" },
  reasonChipText: { ...EXEC_FONT.regular, fontSize: 14, color: "#FFFFFF" },
  passTitle: { fontSize: 18, lineHeight: 22, ...EXEC_FONT.bold, color: "#FFFFFF" },
  passDetail: { ...EXEC_FONT.regular, fontSize: 14, color: "rgba(255,255,255,0.8)" },
  button: { position: "absolute", left: 24, right: 24 },
});
