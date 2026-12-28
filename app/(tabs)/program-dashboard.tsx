import { useLocalSearchParams } from "expo-router";

import { ProgramDashboardScreen } from "@/features/programs/ProgramDashboardScreen";

/** Tableau de bord d'un programme (D-722, DSF du 28/12/2026) : écran de l'onglet Suivi, barre de navigation affichée. */
export default function ProgramDashboardRoute() {
  const params = useLocalSearchParams<{ programId?: string }>();
  return <ProgramDashboardScreen programId={typeof params.programId === "string" ? params.programId : ""} />;
}
