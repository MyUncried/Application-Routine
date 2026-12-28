/**
 * Dernier tableau de bord de programme ouvert (Hermann, 28/12/2026 : « Quand on appuie sur Suivi dans la barre de navigation, se connecter
 * au dernier tableau de bord ouvert. Ce ne sera pas la page cible mais cela va me faciliter la navigation pendant la conception »).
 * Aide provisoire de conception : mémoire de la session de l'application (non enregistrée) ; `null` : aucun tableau de bord ouvert.
 */
let lastProgramId: string | null = null;

export function rememberProgramDashboard(programId: string): void {
  if (programId !== "") lastProgramId = programId;
}

export function lastProgramDashboard(): string | null {
  return lastProgramId;
}
