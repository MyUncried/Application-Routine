/**
 * Règle « Animation des listes » (`.claude/rules/animation-des-listes.md`) — décision de Hermann du 27/12/2026. Proposition : « Une
 * règle écrite pour les animations des listes. Fondu commun quand le filtre ou la recherche change ; glissement réservé à l'ajout ou
 * au retrait d'une seule carte (duplication, archivage). Je l'appliquerais d'un coup aux listes des catalogues, de l'Agenda et du
 * Journal, au lieu de les corriger une par une quand tu les vois. » Réponse : « oui ». Puis : « Je veux une bonne fois pour toute une
 * transition standard. Ça change à chaque fois. »
 *
 * Clé de contenu d'une liste, pour `FadeOnKeyChange` : une même fonction pour toutes les listes, construite à partir de ce qui
 * change l'ensemble affiché (filtres, recherche, tri, segment ou compteur, vue). Les ensembles sont triés (ordre de sélection sans
 * effet), la recherche est prise sans espaces de bord. [Signature locale des filtres de `CatalogueScreen.tsx` (`filtersSignature`)
 * — remplacée.]
 *
 * Décision de Hermann du 28/12/2026 (question : « Recherche : la liste refait son fondu à chaque lettre tapée. On garde ça, ou bien la
 * liste se met à jour sans fondu pendant la frappe ? » ; réponse : « La liste se mets à jour sans fondu pendant la frappe, le cartes
 * disparaissent;, et les autres remontent ») : la recherche ne fait plus partie de la clé des listes à cartes animées une par une
 * (`useSearchListMotion`, `src/shared/ui/searchListMotion.tsx`). [Recherche dans la clé de toutes les listes — remplacé.]
 */
export type ListContentKeyParts = {
  /** Filtres de la liste (objet d'ensembles, de listes ou de valeurs simples). */
  readonly filters?: object | null;
  /**
   * Recherche saisie, À NE PASSER QUE pour une liste où les cartes ne peuvent pas s'animer une par une (paramètre explicite) : grille
   * des Mouvements (rangées natives de deux colonnes, une carte change de rangée), carrousel des Programmes (défilement horizontal
   * par page). Ailleurs, la recherche est animée carte par carte (`useSearchListMotion`) et n'entre pas dans la clé.
   */
  readonly query?: string;
  /** Tri choisi. */
  readonly sort?: string | null;
  /** Segment, statut ou compteur actif qui restreint l'ensemble. */
  readonly scope?: string | null;
  /** Vue (liste, grille, carrousel). */
  readonly view?: string | null;
};

export function listContentKey({ filters = null, query = "", sort = null, scope = null, view = null }: ListContentKeyParts): string {
  return [
    `f=${filters === null ? "" : filtersSignature(filters)}`,
    `q=${query.trim()}`,
    `s=${sort ?? ""}`,
    `c=${scope ?? ""}`,
    `v=${view ?? ""}`,
  ].join("|");
}

function valueSignature(value: unknown): string {
  if (value instanceof Set) return [...(value as Set<unknown>)].map(valueSignature).sort().join(",");
  if (Array.isArray(value)) return value.map(valueSignature).join(",");
  if (value instanceof Map) return [...(value as Map<unknown, unknown>)].map(([key, item]) => `${String(key)}=${valueSignature(item)}`).sort().join(",");
  if (value !== null && typeof value === "object") return `{${filtersSignature(value)}}`;
  return String(value);
}

function filtersSignature(filters: object): string {
  return Object.entries(filters)
    .sort(([left], [right]) => (left < right ? -1 : left > right ? 1 : 0))
    .map(([name, value]) => `${name}:${valueSignature(value)}`)
    .join(";");
}
