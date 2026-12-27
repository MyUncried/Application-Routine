/**
 * Référentiels des dimensions de filtre des catalogues (D-722 / D-723, DSF « Filtres des catalogues en pastilles » § 5, demande de
 * Hermann du 27/12/2026 : « Référentiels alignés sur la spec : 18 spécialités en 4 familles et 14 matériels en 4 familles », zones en
 * 3 familles). Arbitrages de Hermann du 27/12/2026 (A, B, C) : rattachement PAR NOM des valeurs existantes, sans supprimer les valeurs
 * orphelines. Module pur : aucun accès aux données.
 *
 * - Spécialités : référentiel fixe (aucune saisie utilisateur). Les spécialités des catalogues importés y sont rattachées par nom
 *   (arbitrage A : HYROX → Hyrox, Pilates → Pilates, Yoga → Yoga, Rééducation / kinésithérapie → Kinésithérapie, CrossFit →
 *   Cross-training). Stretching : aucune des 18 ne convient sans inventer (pas de « Mobilité ») — laissé non rattaché (À clarifier).
 * - Matériel : les 14 emplacements, rattachés par nom aux matériels du référentiel `equipment` et au texte libre des fiches importées.
 * - Zones corporelles : familles Haut du corps, Tronc, Bas du corps ; rattachement par nom (clé sans casse ni accents), ce qui couvre
 *   aussi une zone de même nom créée par l'utilisateur.
 */

export type DimensionValue = { readonly id: string; readonly label: string };
export type DimensionGroup = { readonly id: string; readonly label: string; readonly values: readonly DimensionValue[] };

/** Clé de comparaison par nom : sans casse, accents, ponctuation ni espaces multiples. */
export function dimensionNameKey(raw: string): string {
  return raw
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[-_]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** DSF § 5 : 18 spécialités en 4 familles, dans l'ordre de la classification. */
export const SPECIALTY_GROUPS: readonly DimensionGroup[] = [
  {
    id: "force",
    label: "Disciplines de force & poids de corps",
    values: [
      { id: "musculation", label: "Musculation" },
      { id: "force-athletique", label: "Force athlétique" },
      { id: "calisthenie", label: "Calisthénie / Street workout" },
    ],
  },
  {
    id: "conditionnement",
    label: "Conditionnement & cardio",
    values: [
      { id: "fitness", label: "Fitness" },
      { id: "cross-training", label: "Cross-training" },
      { id: "hyrox", label: "Hyrox" },
      { id: "prepa-physique", label: "Prépa physique" },
    ],
  },
  {
    id: "sante",
    label: "Corps, santé & rééducation",
    values: [
      { id: "yoga", label: "Yoga" },
      { id: "pilates", label: "Pilates" },
      { id: "kinesitherapie", label: "Kinésithérapie" },
      { id: "postural-dos", label: "Postural & Dos" },
      { id: "sport-sante-senior", label: "Sport Santé / Senior" },
    ],
  },
  {
    id: "sports",
    label: "Sports spécifiques",
    values: [
      { id: "course-trail", label: "Course à pied / Trail" },
      { id: "cyclisme", label: "Cyclisme" },
      { id: "sports-raquette", label: "Sports de raquette" },
      { id: "sports-collectifs", label: "Sports collectifs" },
      { id: "sports-combat", label: "Sports de combat" },
      { id: "natation-glisse", label: "Natation / Glisse" },
    ],
  },
];

/** DSF § 5 : 14 matériels en 4 familles. Identifiants = ceux du référentiel `equipment` (fournis en 075, complétés en 078). */
export const EQUIPMENT_GROUPS: readonly DimensionGroup[] = [
  {
    id: "sans-materiel",
    label: "Sans matériel & supports",
    values: [
      { id: "poids-du-corps", label: "Poids du corps" },
      { id: "tapis", label: "Tapis / Sol" },
      { id: "banc", label: "Mur / Banc" },
    ],
  },
  {
    id: "poids-libres",
    label: "Poids libres",
    values: [
      { id: "halteres", label: "Haltères" },
      { id: "kettlebell", label: "Kettlebell" },
      { id: "barre", label: "Barre & disques" },
      { id: "medecine-ball", label: "Médecine ball" },
    ],
  },
  {
    id: "elastiques-suspension",
    label: "Élastiques & suspension",
    values: [
      { id: "elastique", label: "Élastiques" },
      { id: "sangles-trx", label: "Sangles (TRX)" },
      { id: "barre-de-traction", label: "Barre de traction" },
    ],
  },
  {
    id: "petit-materiel",
    label: "Petit matériel & cardio",
    values: [
      { id: "box", label: "Box / Step" },
      { id: "swiss-ball", label: "Swiss ball" },
      { id: "rouleau-balle", label: "Rouleau / Balle" },
      { id: "ergometre", label: "Ergomètre" },
    ],
  },
];

/** DSF § 5 : 13 zones en 3 familles ; valeurs repérées par leur nom (identifiants des zones : ceux du référentiel `body_zones`). */
export const BODY_ZONE_GROUPS: readonly { readonly id: string; readonly label: string; readonly names: readonly string[] }[] = [
  { id: "haut", label: "Haut du corps", names: ["Cou", "Épaules", "Bras", "Poignets et mains"] },
  { id: "tronc", label: "Tronc", names: ["Pectoraux", "Dos", "Abdos / Core"] },
  { id: "bas", label: "Bas du corps", names: ["Hanches et bassin", "Fessier", "Cuisses", "Genoux", "Jambes", "Chevilles et pieds"] },
];

/** Arbitrage C (Hermann, 27/12/2026) : zones ajoutées par la migration 078 (identifiants stables). */
export const ADDED_BODY_ZONES: readonly DimensionValue[] = [
  { id: "pectoraux", label: "Pectoraux" },
  { id: "abdos-core", label: "Abdos / Core" },
  { id: "fessier", label: "Fessier" },
];

const flat = (groups: readonly DimensionGroup[]) => groups.flatMap((group) => group.values);
export const SPECIALTIES: readonly DimensionValue[] = flat(SPECIALTY_GROUPS);
export const EQUIPMENT_SLOTS: readonly DimensionValue[] = flat(EQUIPMENT_GROUPS);

/** Ordre de la classification (rang d'une spécialité ; inconnue : après toutes). */
export function specialtyRank(id: string): number {
  const index = SPECIALTIES.findIndex((value) => value.id === id);
  return index < 0 ? Number.MAX_SAFE_INTEGER : index;
}

export function specialtyLabel(id: string): string {
  return SPECIALTIES.find((value) => value.id === id)?.label ?? id;
}

/** Arbitrage A : noms des spécialités importées rattachées à une spécialité dont le nom diffère. */
const SPECIALTY_ALIASES: Readonly<Record<string, string>> = {
  "reeducation / kinesitherapie": "kinesitherapie",
  "reeducation/kinesitherapie": "kinesitherapie",
  reeducation: "kinesitherapie",
  crossfit: "cross-training",
};

/** Spécialité des 18 d'une spécialité importée (son libellé) ; `null` : non rattachée (Stretching, valeur inconnue). */
export function specialtyIdForImported(label: string): string | null {
  const key = dimensionNameKey(label);
  const direct = SPECIALTIES.find((value) => dimensionNameKey(value.label) === key);
  return direct?.id ?? SPECIALTY_ALIASES[key] ?? null;
}

/**
 * Arbitrage B : noms rattachés à chaque emplacement de matériel — ses libellés, les matériels fournis en 075 (« Tapis », « Barre »,
 * « Élastique », « Banc », « Box », « Médecine-ball ») et leurs formes simples. Aucune équivalence de sens (« Rameur », « SkiErg »,
 * « Aucun » restent orphelins).
 */
const EQUIPMENT_ALIASES: Readonly<Record<string, readonly string[]>> = {
  "poids-du-corps": ["Poids du corps"],
  tapis: ["Tapis / Sol", "Tapis", "Sol"],
  banc: ["Mur / Banc", "Mur", "Banc"],
  halteres: ["Haltères", "Haltère"],
  kettlebell: ["Kettlebell", "Kettlebells"],
  barre: ["Barre & disques", "Barre", "Disques", "Barre et disques"],
  "medecine-ball": ["Médecine ball", "Médecine-ball"],
  elastique: ["Élastiques", "Élastique"],
  "sangles-trx": ["Sangles (TRX)", "Sangles", "TRX"],
  "barre-de-traction": ["Barre de traction"],
  box: ["Box / Step", "Box", "Step"],
  "swiss-ball": ["Swiss ball"],
  "rouleau-balle": ["Rouleau / Balle", "Rouleau", "Balle"],
  ergometre: ["Ergomètre"],
};

const EQUIPMENT_BY_KEY: ReadonlyMap<string, string> = new Map(
  Object.entries(EQUIPMENT_ALIASES).flatMap(([id, names]) => names.map((name) => [dimensionNameKey(name), id] as const)),
);

/** Emplacement des 14 d'un nom de matériel (référentiel `equipment`) ; `null` : orphelin. */
export function equipmentSlotOfName(name: string): string | null {
  return EQUIPMENT_BY_KEY.get(dimensionNameKey(name)) ?? null;
}

/**
 * Texte libre du matériel d'une fiche importée (« Barre ou haltères », « Tapis (facultatif) », « 2 kettlebells ») : le texte entier,
 * sinon chaque partie séparée par « , », « ; », « ou », « et », rattachée par nom une fois retirés les compléments entre parenthèses,
 * « facultatif » et un nombre en tête. Renvoie les emplacements trouvés et les parties orphelines.
 */
export function equipmentSlotsOfText(text: string): { readonly slots: readonly string[]; readonly orphans: readonly string[] } {
  const whole = equipmentSlotOfName(text);
  if (whole !== null) return { slots: [whole], orphans: [] };
  const slots: string[] = [];
  const orphans: string[] = [];
  for (const part of text.split(/[,;]| ou | et /i)) {
    const cleaned = part
      .replace(/\([^)]*\)/g, " ")
      .replace(/\bfacultati(f|ve)s?\b/gi, " ")
      .replace(/^\s*\d+\s+/, "")
      .trim();
    if (cleaned.length === 0) continue;
    const slot = equipmentSlotOfName(cleaned);
    if (slot === null) orphans.push(part.trim());
    else if (!slots.includes(slot)) slots.push(slot);
  }
  return { slots, orphans };
}

const ZONE_FAMILY_BY_KEY: ReadonlyMap<string, { readonly family: string; readonly rank: number }> = new Map(
  BODY_ZONE_GROUPS.flatMap((group, groupIndex) =>
    group.names.map((name, index) => [dimensionNameKey(name), { family: group.id, rank: groupIndex * 100 + index }] as const),
  ),
);

/**
 * Zones groupées par famille, dans l'ordre de la spécification. Une zone sans famille (créée par l'utilisateur sous un autre nom) est
 * proposée après les familles, dans un groupe sans titre (`id` « autres », libellé vide).
 */
export function groupBodyZones<Z extends { readonly id: string; readonly name: string }>(
  zones: readonly Z[],
): readonly { readonly id: string; readonly label: string; readonly values: readonly DimensionValue[] }[] {
  const ranked = zones.map((zone) => ({ zone, place: ZONE_FAMILY_BY_KEY.get(dimensionNameKey(zone.name)) ?? null }));
  const groups = BODY_ZONE_GROUPS.map((group) => ({
    id: group.id,
    label: group.label,
    values: ranked
      .filter((entry) => entry.place?.family === group.id)
      .sort((a, b) => a.place!.rank - b.place!.rank)
      .map(({ zone }) => ({ id: zone.id, label: zone.name })),
  }));
  const others = ranked.filter((entry) => entry.place === null).map(({ zone }) => ({ id: zone.id, label: zone.name }));
  return [...groups, ...(others.length > 0 ? [{ id: "autres", label: "", values: others }] : [])].filter((group) => group.values.length > 0);
}
