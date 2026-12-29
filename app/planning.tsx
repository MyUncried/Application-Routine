import { useLocalSearchParams } from "expo-router";

import type { ReplacedSlot } from "@/domain/planning/Routine";
import { PlanningScreen } from "@/features/planning/PlanningScreen";

/** `routineId|occurrenceKey|sessionId` (D-721) ; illisible : `null`. */
function parseReplacedSlot(value: string | undefined): ReplacedSlot | null {
  const parts = value?.split("|") ?? [];
  const [routineId, occurrenceKey, sessionId] = parts;
  return parts.length === 3 && routineId && occurrenceKey && sessionId ? { routineId, occurrenceKey, sessionId } : null;
}

/**
 * Planifier (CE-UI-04/05). Paramètres : `routineId` (modifier une Routine), `duplicateOf` (brouillon de duplication),
 * `sessionId` (Séance préremplie depuis le Catalogue), `date` (Planifié le prérempli depuis le Calendrier), `occurrenceKey` (avec
 * `routineId` : modifier cette seule occurrence depuis l'Agenda, D-536 du 20/11/2026).
 * Recette du 17/11/2026 (Hermann : « Ouvrir l'écran de Planification d'une séance / d'un parcours par une modale iOS ») :
 * feuille native iOS, comme la fiche d'un mouvement. [Modale plein écran — remplacée.]
 * Recette du 14/12/2026 (Hermann, constat h : « Ouvre la modale Planifier un parcours en plein écran ») : plein écran
 * (`app/_layout.tsx`). [Feuille native, détent plafonné sous le titre de l'écran du dessous — remplacée.]
 */
export default function PlanningRoute() {
  const params = useLocalSearchParams<{ routineId?: string; duplicateOf?: string; sessionId?: string; date?: string; occurrenceKey?: string; addTo?: string; programId?: string; replaces?: string; open?: string }>();
  const pick = (value: unknown) => (typeof value === "string" && value.length > 0 ? value : undefined);
  const routineId = pick(params.routineId);
  const duplicateOf = pick(params.duplicateOf);
  const sessionId = pick(params.sessionId);
  const date = pick(params.date);
  const occurrenceKey = pick(params.occurrenceKey);
  // D-554 : ajout d'un créneau à la routine `addTo` depuis le Plan (avec `date`).
  const addTo = pick(params.addTo);
  // PROG-CAT-01 (D-549) : « + Planifier une séance » depuis un programme.
  const programId = pick(params.programId);
  // D-721 (Hermann, 28/12/2026) : « Replanifier » depuis le tableau de bord — créneau manqué remplacé, `routineId|occurrenceKey|sessionId`.
  const replaces = parseReplacedSlot(pick(params.replaces));
  // D-728 (Hermann, 29/12/2026) : « Espacer les séances → » ouvre la planification de la routine, « avec la ligne Répétition dépliée ».
  const openRepetition = pick(params.open) === "repetition";
  return (
    <>
      <PlanningScreen
        params={{
          ...(routineId !== undefined ? { routineId } : {}),
          ...(duplicateOf !== undefined ? { duplicateOf } : {}),
          ...(sessionId !== undefined ? { sessionId } : {}),
          ...(date !== undefined ? { date } : {}),
          ...(occurrenceKey !== undefined ? { occurrenceKey } : {}),
          ...(addTo !== undefined ? { addTo } : {}),
          ...(programId !== undefined ? { programId } : {}),
          ...(replaces !== null && programId !== undefined ? { replaces } : {}),
          ...(openRepetition ? { openRepetition: true } : {}),
        }}
      />
    </>
  );
}
