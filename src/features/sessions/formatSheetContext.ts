import { forTimeDurationRefused, roleChoices, setMemberRole } from "@/domain/sessions/circuitRoles";
import { forTimeRoleChangeLoss, seriesCountOf } from "@/domain/sessions/forTimeSeries";
import { isFormatModelKey, plannedWorkOfParameters, type FormatModelKey } from "@/domain/sessions/formatModels";
import { emomIntervalsOf, withEmomIntervals } from "@/domain/sessions/emomIntervals";
import { circuitOfExercise, replaceLayoutCircuitFormatSettings } from "@/domain/sessions/layoutOperations";
import { circuitRoleOf, PRECONFIGURATION_KEYS, type CircuitRole, type FormatSettings, type PreconfigurationKey } from "@/domain/sessions/formats";
import type { SessionDraft } from "@/domain/sessions/SessionDraft";
import type { FormatSheetContext, FormatSheetRow } from "@/features/activities/FormatSettingsFrame";
import { formatPhraseDuration } from "@/domain/activities/durationFormat";
import { strings } from "@/shared/i18n";

/**
 * PRE-9 (CE-FMT-04 ; référence Formats §3, §6, §10 à §12 ; mise à jour consolidée des écrans Formats du
 * 04/11/2026 §4.4, §6 bis 2) — réglages de Format présentés dans la modale d'un Exercice de la Composition,
 * selon son porteur : Exercice autonome (ou d'un Circuit standard) ou membre d'un Circuit porteur.
 * `undefined` : Exercice sans Format.
 */
export function formatSheetContextOf(
  draft: SessionDraft,
  exerciseId: string,
  update: (change: (current: SessionDraft) => SessionDraft) => void,
): Omit<FormatSheetContext, "onApply"> & { readonly onApply: FormatSheetContext["onApply"] } | undefined {
  const exercise = draft.exercises.find((candidate) => candidate.id === exerciseId);
  const format = exercise?.format ?? null;
  if (exercise === undefined || format === null) return undefined;
  const circuit = circuitOfExercise(draft.structure, exerciseId);
  const carrier = circuit !== undefined && (circuit.format ?? null) !== null ? circuit : undefined;
  const rows: FormatSheetRow[] = [];
  let role: FormatSheetContext["role"];
  let inheritedCapText: string | undefined;
  let emom: FormatSheetContext["emom"];
  let roleChangeLoss: FormatSheetContext["roleChangeLoss"];
  let seriesForRole: FormatSheetContext["seriesForRole"];
  // Recette du 17/11/2026 (Hermann, autres remarques, a : « je suis capable de créer un for time avec deux exercices en durée si j'entre les paramètres dans la composition de séance. Par contre le démarrage de la est bloqué ») ; règle du 05/11/2026 (n-charge-colonne : « Pour le seul exercice restant en Répétitions, l'option Durée est désactivée, avec un message court ») et du 16/11/2026 (mp-duree-refusee : « Il faut au moins un exercice en répétition sur les exercices en boucle »).
  const durationRefused = forTimeDurationRefused(draft, draft.structure, exerciseId);
  switch (format.key) {
    case "AMRAP":
      // D-608 (D-573 point 9, Hermann, 26/11/2026) : la ligne « Rôle » (Buy-in | Tour) figure dans toutes les modales AMRAP ; un AMRAP seul
      // est son unique tour (Tour, Buy-in indisponible).
      if (carrier === undefined) {
        role = { admitted: ["BUY_IN", "TOUR"], available: ["TOUR"], current: "TOUR" };
        rows.push("role", "duration", "increment");
      } else {
        const choices = roleChoices(draft, draft.structure, exerciseId);
        if (choices !== null) role = choices;
        rows.push("role", "increment");
      }
      break;
    case "FOR_TIME":
      if (carrier === undefined) rows.push("timeCap", "stopTarget");
      else {
        const choices = roleChoices(draft, draft.structure, exerciseId);
        // Même règle : le seul Exercice de la boucle en Répétitions ne passe ni en Buy-in ni en Buy-out (la boucle n'en aurait plus).
        if (choices !== null) role = durationRefused ? { ...choices, available: choices.available.filter((candidate) => candidate === "TOUR") } : choices;
        // Règles de Hermann du 14/11/2026, FT-6 : « À l'échec » n'est pas proposé en For time (« À l'objectif » seul).
        rows.push("role", "inheritedCap", "stopTarget");
        const cap = carrier.format?.settings.timeCapSeconds;
        inheritedCapText = typeof cap === "number" ? `≤ ${formatPhraseDuration(cap)}` : strings.executionParameters.format.noLimit;
        // Correction 2 de Hermann du 14/11/2026, règle 5 : valeurs retirées par un changement de Rôle, annoncées avant.
        roleChangeLoss = (nextRole, parameters) => {
          const lost = forTimeRoleChangeLoss(draft, exerciseId, nextRole, parameters);
          return { lost, kept: seriesCountOf(parameters) - lost };
        };
        // Précision de Hermann du 14/11/2026 (soir) : « le for Time a un nombre de tours. Dans la composition de séance si je transforme un exercice Buy In ou Buy Out en un exercice Tour, il doit héritier du nombre de Tours du circuit » : même ajustement que l'enregistrement du Rôle (`setMemberRole`), montré dans la modale dès le choix.
        seriesForRole = (nextRole, parameters) => {
          const placed = { ...draft, exercises: draft.exercises.map((candidate) => (candidate.id === exerciseId ? { ...candidate, executionParameters: parameters } : candidate)) };
          return setMemberRole(placed, exerciseId, nextRole).exercises.find((candidate) => candidate.id === exerciseId)?.executionParameters ?? parameters;
        };
        // [Demande du 14/11/2026 (soir) : séries ajoutées ou retirées pour tout le bloc, pertes annoncées — retiré le 14/11/2026,
        // recette m2 et m3 : « Les exercices de buy in (et de buy out) sont indépendants ».]
      }
      break;
    case "EMOM": {
      // Décisions de Hermann du 07/11/2026 (EMOM, points A2, A3, A5, A8, B, B9 ; Figma `8795:14588` et `8598:30515`) : « À l'échec » désactivé partout ; seul ou à la suite — Intervalle, Durée de l'exercice en lecture
      // seule, Récupération ; en alternance (Circuit standard alterné) — Récupération absente ; dans chaque intervalle
      // (Circuit porteur) — ni Intervalle, ni Durée de l'exercice, ni Récupération. Jamais de Pause (feuille).
      rows.push("stopTarget");
      if (carrier === undefined) {
        rows.push("interval", "durationReadOnly");
        if (circuit !== undefined && circuit.nature === "SERIES") rows.push("noRecovery");
        emom = { windowSeconds: null, othersWorkByRank: [] };
      } else {
        // D-607 (D-573 point 1, D-572 point 6, Hermann, 25-26/11/2026 ; Formats § 9.9, § 9.10) : dans la modale « Dans chaque
        // intervalle », l'intervalle partagé du Circuit est affiché et modifiable (par tour) ; la modification se répercute sur les
        // autres mouvements. [Ni Intervalle ni Durée de l'exercice dans cette modale (07/11/2026) — Intervalle remplacé.]
        rows.push("interval", "noRecovery");
        // Dans chaque intervalle : intervalle commun du Circuit, somme du travail prévu des membres.
        const window = carrier.format?.settings.windowSeconds;
        // Complément du 5 novembre 2026 (Hermann), §14 : somme des autres membres rang par rang.
        const members = carrier.exercises
          .filter((id) => id !== exerciseId)
          .map((id) => draft.exercises.find((candidate) => candidate.id === id))
          .filter((member) => member !== undefined);
        const ranks = Math.max(carrier.repeatCount, 1);
        const othersWorkByRank = Array.from({ length: ranks }, (_, rank) => members.reduce((sum, member) => sum + plannedWorkOfParameters(member.executionParameters, rank), 0));
        emom = {
          windowSeconds: typeof window === "number" ? window : 60,
          othersWorkByRank,
          sharedIntervals: emomIntervalsOf(carrier.format?.settings, "windowSeconds", ranks),
        };
      }
      break;
    }
    case "DEATH_BY":
      // Recette iPhone du 07/11/2026 (Figma « Death by — Modale exercice, standard » `8598:31210` et « …, dans chaque intervalle » `11373:20396` ; référence Formats §12 et §14) : Séries « Jusqu'à l'échec » pour l'Exercice autonome ; aucune ligne Séries dans un Circuit porteur.
      if (carrier === undefined) rows.push("seriesUntilFailure", "interval", "increment", "stopImposed");
      else if (carrier.nature === "SERIES") rows.push("interval", "increment", "stopImposed");
      else rows.push("increment", "stopImposed");
      break;
    default:
      break;
  }
  const settings = format.settings;
  return {
    key: format.key,
    rows,
    settings,
    ...(role !== undefined ? { role } : {}),
    ...(inheritedCapText !== undefined ? { inheritedCapText } : {}),
    ...(emom !== undefined ? { emom } : {}),
    ...(roleChangeLoss !== undefined ? { roleChangeLoss } : {}),
    ...(seriesForRole !== undefined ? { seriesForRole } : {}),
    ...(durationRefused ? { durationRefused } : {}),
    // [D-531 / RM-271 (19/11/2026) : À l'échec (Max) grisé pour un membre de la boucle d'un AMRAP de plusieurs mouvements — remplacé le
    // 25/11/2026 par D-607 (D-572 point 7, Hermann : « Condition d'arrêt « À l'échec » ou « À l'objectif » ; corriger « À l'échec » inactif
    // dans la modale ») : le choix est libre.]
    onApply: (next: FormatSettings, nextRole: CircuitRole | null, sharedIntervals?: readonly number[] | null) =>
      update((current) => {
        // D-607 : intervalles des tours partagés, reportés au Circuit porteur (donc à tous ses mouvements).
        const sharedCircuit = carrier === undefined ? undefined : circuitOfExercise(current.structure, exerciseId);
        const shared =
          sharedIntervals !== undefined && sharedIntervals !== null && sharedIntervals.length > 0 && sharedCircuit?.format?.key === "EMOM"
            ? replaceLayoutCircuitFormatSettings(current, sharedCircuit.id, withEmomIntervals(sharedCircuit.format.settings, "windowSeconds", sharedIntervals))
            : current;
        const withSettings: SessionDraft = {
          ...shared,
          exercises: shared.exercises.map((candidate) =>
            candidate.id === exerciseId && candidate.format !== undefined && candidate.format !== null
              ? { ...candidate, format: { key: candidate.format.key, settings: { ...next, ...rolePreserved(candidate.format.settings) } } }
              : candidate,
          ),
        };
        return nextRole === null ? withSettings : setMemberRole(withSettings, exerciseId, nextRole);
      }),
  };
}

/**
 * Ligne Séries de la modale comptée en tours (mission du 16/11/2026, écart b : « exercice en boucle : libellé « tours identiques /
 * variables » au lieu de « séries identiques / variables » » ; Décision de Hermann du 16/11/2026 (« la modale des paramètres d’exécution doit être la même qu’on l’ouvre de la composition de séance ou de l’écran d’un format, les effets de changement de rôle sont aussi identiques »)) : exercice en tour d'un For time ou d'un AMRAP joué en
 * alternance, ou membre d'un Superset. Sinon : séries.
 */
export function seriesWordingOf(draft: SessionDraft, exerciseId: string): "rounds" | "series" {
  const circuit = circuitOfExercise(draft.structure, exerciseId);
  // Constat a) de la recette du 18/11/2026 (Hermann, EMOM à plusieurs mouvements) : « Dans chaque intervalle » (Circuit porteur EMOM)
  // et « En alternance » (Circuit à séries alternées de membres EMOM), modale « X tours identiques / variables ». « À la suite » :
  // séries, inchangé.
  if (circuit !== undefined && circuit.exercises.length > 1 && emomRoundsCircuit(draft, circuit.nature, circuit.format?.key, exerciseId)) return "rounds";
  // Hermann, 11/12/2026 (For time, « modifier les intitulés (nombre de séries) et les titres de colonnes : Buy In / Buy Out : un mouvement : séries ; plusieurs mouvements : tour (les mouvements sont exécutés par tour et pas par serie) ; en boucle : tours ») : en boucle, tours ; buy-in ou buy-out à plusieurs mouvements, tours ; à un seul mouvement, séries.
  // [For time « À la suite » et buy-in / buy-out en séries — remplacés.]
  // For time à un seul mouvement (exercice formaté seul, sans circuit porteur) : en boucle, tours.
  const own = draft.exercises.find((candidate) => candidate.id === exerciseId);
  if (circuit === undefined && own?.format?.key === "FOR_TIME") return circuitRoleOf(own.format, 0) === "TOUR" ? "rounds" : "series";
  if (circuit?.format?.key === "FOR_TIME") {
    const roleOf = (id: string) => circuitRoleOf(draft.exercises.find((candidate) => candidate.id === id)?.format, circuit.exercises.indexOf(id));
    const role = roleOf(exerciseId);
    return role === "TOUR" || circuit.exercises.filter((id) => roleOf(id) === role).length > 1 ? "rounds" : "series";
  }
  if (circuit === undefined || circuit.nature !== "SERIES") return "series";
  if (circuit.originModel === "SUPERSET") return "rounds";
  const key = circuit.format?.key;
  if (key !== "AMRAP") return "series";
  const exercise = draft.exercises.find((candidate) => candidate.id === exerciseId);
  return exercise !== undefined && circuitRoleOf(exercise.format, circuit.exercises.indexOf(exerciseId)) === "TOUR" ? "rounds" : "series";
}

/**
 * EMOM à plusieurs mouvements compté en tours (constat a) du 18/11/2026) : Circuit porteur EMOM (« Dans chaque intervalle ») ou Circuit
 * à séries alternées dont l'Exercice est un EMOM (« En alternance »).
 */
function emomRoundsCircuit(draft: SessionDraft, nature: string, carrierKey: string | undefined, exerciseId: string): boolean {
  if (carrierKey === "EMOM") return true;
  if (nature !== "SERIES" || carrierKey !== undefined) return false;
  return draft.exercises.find((candidate) => candidate.id === exerciseId)?.format?.key === "EMOM";
}

/** Le Rôle n'est changé que par `setMemberRole` (replacement dans sa zone). */
function rolePreserved(settings: FormatSettings): FormatSettings {
  const kept: Record<string, FormatSettings[string]> = {};
  if (settings.circuitRole !== undefined) kept.circuitRole = settings.circuitRole;
  if (settings.passageOnce !== undefined) kept.passageOnce = settings.passageOnce;
  return kept;
}

/**
 * D-604 (Hermann, 25/11/2026 ; Formats § 9.7) : exercice d'un format à départ rapide (Tabata, 30/30, Renforcement, Progression, À l'échec,
 * Superset) — la modale des paramètres d'exécution ne présente que Charge et De chaque côté (nom du format dans le titre), et la ligne
 * Mode quand le format n'impose pas l'unité (`unitOpen`, interprétation à confirmer : sans elle, Renforcement, Progression, À l'échec et
 * Superset ne pourraient plus être complétés). Ouvert depuis l'écran du format : son modèle (`model`). Depuis la Composition : membre d'un
 * Circuit sans format porteur dont le modèle d'origine est un départ rapide. Un exercice seul issu d'un départ rapide ne garde aucune trace
 * de son modèle : il est traité comme un exercice libre.
 */
export function quickFormatOf(
  draft: SessionDraft,
  exerciseId: string,
  model?: string,
): { readonly name: string; readonly unitOpen: boolean; readonly key: PreconfigurationKey } | undefined {
  const named = (key: string | null | undefined) =>
    key !== null && key !== undefined && (PRECONFIGURATION_KEYS as readonly string[]).includes(key)
      ? { name: strings.screens.sessionModels.cards[key as PreconfigurationKey].title, unitOpen: key !== "TABATA" && key !== "INTERVALS_30_30" && key !== "HIIT", key: key as PreconfigurationKey }
      : undefined;
  if (model !== undefined) return named(model);
  const exercise = draft.exercises.find((candidate) => candidate.id === exerciseId);
  if (exercise === undefined || (exercise.format ?? null) !== null) return undefined;
  const circuit = circuitOfExercise(draft.structure, exerciseId);
  if (circuit === undefined || (circuit.format ?? null) !== null) return undefined;
  return named(circuit.originModel);
}

/**
 * D-606 (D-571 de la branche de documentation, Hermann, 25/11/2026 ; Formats § 9.8) : Exercice issu d'un format — membre d'un Circuit
 * qui porte son modèle d'origine (`originModel`). L'appui sur sa carte, dans la Composition, ouvre la page unique de ce format (réouverture
 * « Modifier le format », `circuitId`), et non plus la modale « Paramètres d'exécution ». `undefined` : exercice libre, ou exercice seul
 * issu d'un format (un seul mouvement, sans Circuit) — la page du format ne se rouvre aujourd'hui que depuis un Circuit (À CLARIFIER :
 * l'exercice seul garde la modale par contexte de D-604).
 */
export function formatOriginOf(draft: SessionDraft, exerciseId: string): { readonly model: FormatModelKey; readonly circuitId: string } | undefined {
  const circuit = circuitOfExercise(draft.structure, exerciseId);
  const model = circuit?.originModel ?? null;
  return circuit !== undefined && isFormatModelKey(model) ? { model, circuitId: circuit.id } : undefined;
}

/**
 * D-608 (D-573 point 7, Hermann, 26/11/2026 ; Formats § 9.10) : format dont la modale « Paramètres d'exécution » d'un Exercice prend la
 * couleur d'en-tête — modèle d'origine de son Circuit, sinon Format porteur de son Circuit ou de l'Exercice. `undefined` : exercice libre
 * ou membre d'un Circuit composé à la main (gris neutre).
 */
export function formatTintModelOf(draft: SessionDraft, exerciseId: string): FormatModelKey | undefined {
  const circuit = circuitOfExercise(draft.structure, exerciseId);
  const exercise = draft.exercises.find((candidate) => candidate.id === exerciseId);
  const key = circuit?.originModel ?? circuit?.format?.key ?? exercise?.format?.key ?? null;
  return isFormatModelKey(key) ? key : undefined;
}
