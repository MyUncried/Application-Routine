/**
 * Hermann, 30/12/2026 : « Noms de mouvements : tout texte entre parenthèses est retiré à l'affichage, systématiquement (ex. « Squats
 * sautés (haltères) » devient « Squats sautés »). Un seul utilitaire d'affichage, sans toucher à la donnée stockée. »
 * Affichage seulement : le nom enregistré, la recherche et les tris restent sur le nom complet. Un nom réduit à rien (tout entre
 * parenthèses) garde son texte d'origine, pour ne jamais afficher un nom vide.
 */
export function movementDisplayName(name: string): string {
  const shown = name
    .replace(/\s*\([^()]*\)/g, "")
    .replace(/\s{2,}/g, " ")
    .trim();
  return shown.length > 0 ? shown : name.trim();
}
