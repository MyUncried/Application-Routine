/**
 * Référentiels des dimensions de filtre des catalogues (D-722 / D-723, DSF « Filtres des catalogues en pastilles » § 5, demande de
 * Hermann du 27/12/2026 : « Référentiels alignés sur la spec : 18 spécialités en 4 familles et 14 matériels en 4 familles », zones en
 * 3 familles). Arbitrages de Hermann du 27/12/2026 (A, B, C) : rattachement PAR NOM des valeurs existantes, sans supprimer les valeurs
 * orphelines. Module pur : aucun accès aux données.
 *
 * - Spécialités : référentiel fixe (aucune saisie utilisateur). Les spécialités des catalogues importés y sont rattachées par nom
 *   (arbitrage A : HYROX → Hyrox, Pilates → Pilates, Yoga → Yoga, Rééducation / kinésithérapie → Kinésithérapie, CrossFit →
 *   Cross-training). Stretching → Postural & Dos (Hermann, 27/12/2026 : « Ce n'est pas une spécialité, on doit rattacher les
 *   mouvements à l'une des spécialités », puis « Ok » à « Postural & Dos »). [« Stretching : aucune des 18 ne convient sans inventer
 *   (pas de « Mobilité ») — laissé non rattaché (À clarifier) » — remplacé le 27/12/2026.]
 * - Matériel : les 16 emplacements en 4 familles de la liste de Hermann du 27/12/2026 (recette), rattachés par nom aux matériels du
 *   référentiel `equipment` et au texte libre des fiches importées ; un matériel créé par l'utilisateur reste une valeur à part, en
 *   fin de liste et hors famille, comme les zones. [« les 14 emplacements » (D-724, arbitrage B) — remplacé le 27/12/2026.]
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

/** DSF § 5 : 19 spécialités en 5 familles, dans l'ordre de la classification. [« 18 spécialités en 4 familles » — remplacé le 02/01/2027, D-734.] */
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
  // D-734, compléments (Hermann, 02/01/2027) : « Spécialités en 5 familles (SPECIALTY_GROUPS) : « Sports d'endurance & plein air » :
  // Course à pied / Trail, Cyclisme, Natation, Glisse. « Sports d'opposition » : Sports collectifs, Sports de combat, Sports de
  // raquette. Remplace « Sports spécifiques ». « Natation / Glisse » est séparée en « Natation » et « Glisse » (ski, snowboard, surf). »
  // [« Sports spécifiques » : Course à pied / Trail, Cyclisme, Sports de raquette, Sports collectifs, Sports de combat, Natation /
  // Glisse — remplacé le 02/01/2027.]
  {
    id: "endurance",
    label: "Sports d'endurance & plein air",
    values: [
      { id: "course-trail", label: "Course à pied / Trail" },
      { id: "cyclisme", label: "Cyclisme" },
      { id: "natation", label: "Natation" },
      { id: "glisse", label: "Glisse" },
    ],
  },
  {
    id: "opposition",
    label: "Sports d'opposition",
    values: [
      { id: "sports-collectifs", label: "Sports collectifs" },
      { id: "sports-combat", label: "Sports de combat" },
      { id: "sports-raquette", label: "Sports de raquette" },
    ],
  },
];

/**
 * D-734, compléments (Hermann, 02/01/2027) : « Séances portant « Natation / Glisse » : les rattacher à « Natation ». » Identifiants
 * retirés du référentiel, rattachés à la lecture (liens `movement_specialties`, spécialités figées des séances) : aucune donnée
 * réécrite ; un nouvel enregistrement écrit l'identifiant rattaché.
 */
const SPECIALTY_ID_RENAMES: Readonly<Record<string, string>> = { "natation-glisse": "natation" };

/** Identifiant de spécialité à jour (ancien identifiant retiré : son rattachement). */
export function canonicalSpecialtyId(id: string): string {
  return SPECIALTY_ID_RENAMES[id] ?? id;
}

/** Liste d'identifiants de spécialité à jour, sans doublon, dans l'ordre d'origine. */
export function canonicalSpecialtyIds(ids: readonly string[]): readonly string[] {
  return [...new Set(ids.map(canonicalSpecialtyId))];
}

/**
 * Matériel : 16 valeurs en 4 familles, liste de Hermann du 27/12/2026 (recette), libellés exacts :
 * « Sans matériel & Supports : `Poids du corps` · `Tapis / Sol` · `Chaise / Banc / Mur` ; Poids libres & Charges : `Haltères` ·
 * `Kettlebell` · `Barre & Disques` · `Medecine ball / Sandbag` · `Traîneau (Sled)` ; Élastiques & Suspension : `Élastiques` ·
 * `Sangles (TRX)` · `Barre de traction` ; Petit matériel & Cardio : `Corde à sauter` · `Box / Step` · `Swiss ball` · `Rouleau / Balle` ·
 * `Ergomètre` ». Identifiants = ceux du référentiel `equipment` (fournis en 075, complétés en 078 et 079) ; une valeur fusionnée garde
 * l'identifiant de sa cible (« Chaise / Banc / Mur » : `banc` ; « Medecine ball / Sandbag » : `medecine-ball`).
 * [« 14 matériels en 4 familles » (Sans matériel & supports, Poids libres, Élastiques & suspension, Petit matériel & cardio ; « Mur /
 * Banc », « Barre & disques », « Médecine ball ») — remplacé le 27/12/2026.]
 */
export const EQUIPMENT_GROUPS: readonly DimensionGroup[] = [
  {
    id: "sans-materiel",
    label: "Sans matériel & Supports",
    values: [
      { id: "poids-du-corps", label: "Poids du corps" },
      { id: "tapis", label: "Tapis / Sol" },
      { id: "banc", label: "Chaise / Banc / Mur" },
    ],
  },
  {
    id: "poids-libres",
    label: "Poids libres & Charges",
    values: [
      { id: "halteres", label: "Haltères" },
      { id: "kettlebell", label: "Kettlebell" },
      { id: "barre", label: "Barre & Disques" },
      { id: "medecine-ball", label: "Medecine ball / Sandbag" },
      { id: "traineau", label: "Traîneau (Sled)" },
    ],
  },
  {
    id: "elastiques-suspension",
    label: "Élastiques & Suspension",
    values: [
      { id: "elastique", label: "Élastiques" },
      { id: "sangles-trx", label: "Sangles (TRX)" },
      { id: "barre-de-traction", label: "Barre de traction" },
    ],
  },
  {
    id: "petit-materiel",
    label: "Petit matériel & Cardio",
    values: [
      { id: "corde-a-sauter", label: "Corde à sauter" },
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

/**
 * Recette du 02/01/2027 (Hermann, D-734) : « des pastilles de zone se retrouvent en dehors des familles, les remplacer par l'une des
 * zones existantes ». Zones créées sous un autre nom (clé `dimensionNameKey`) → nom de la zone des familles qui les remplace
 * (`mergeAliasBodyZones`, au démarrage).
 */
export const BODY_ZONE_ALIASES: Readonly<Record<string, string>> = {
  main: "Poignets et mains",
  mains: "Poignets et mains",
  mollet: "Jambes",
  mollets: "Jambes",
  fessiers: "Fessier",
  quadriceps: "Cuisses",
  quadricep: "Cuisses",
  aducteur: "Cuisses",
  aducteurs: "Cuisses",
  adducteur: "Cuisses",
  adducteurs: "Cuisses",
};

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
  const canonical = canonicalSpecialtyId(id);
  const index = SPECIALTIES.findIndex((value) => value.id === canonical);
  return index < 0 ? Number.MAX_SAFE_INTEGER : index;
}

export function specialtyLabel(id: string): string {
  const canonical = canonicalSpecialtyId(id);
  return SPECIALTIES.find((value) => value.id === canonical)?.label ?? id;
}

/** Arbitrage A : noms des spécialités importées rattachées à une spécialité dont le nom diffère. */
const SPECIALTY_ALIASES: Readonly<Record<string, string>> = {
  "reeducation / kinesitherapie": "kinesitherapie",
  "reeducation/kinesitherapie": "kinesitherapie",
  reeducation: "kinesitherapie",
  crossfit: "cross-training",
  // Hermann, 27/12/2026 : Stretching « n'est pas une spécialité » → « Postural & Dos » (« Ok »).
  stretching: "postural-dos",
  // D-734, compléments (02/01/2027) : « Natation / Glisse » → « Natation ».
  "natation / glisse": "natation",
  "natation/glisse": "natation",
};

/** Spécialité des 18 d'une spécialité importée (son libellé) ; `null` : non rattachée (valeur inconnue). [« (Stretching, valeur inconnue) » — remplacé le 27/12/2026.] */
export function specialtyIdForImported(label: string): string | null {
  const key = dimensionNameKey(label);
  const direct = SPECIALTIES.find((value) => dimensionNameKey(value.label) === key);
  return direct?.id ?? SPECIALTY_ALIASES[key] ?? null;
}

/** Spécialités des 18 d'une liste de spécialités importées (leurs libellés), sans doublon ; non rattachées : ignorées. */
export function specialtyIdsOfImported(labels: readonly string[]): readonly string[] {
  return [...new Set(labels.flatMap((label) => specialtyIdForImported(label) ?? []))];
}

/**
 * Spécialités des 18 d'un Mouvement, règle unique des pastilles, des filtres et des spécialités des séances : celles saisies dans la
 * fiche d'un mouvement personnel (Hermann, 27/12/2026 : « Mouvements personnels […] ce sera renseigné manuellement », puis « Tu peux
 * lancer la saisie manuelle des spécialités des mouvements personnels dans la fiche mouvement. »), dans l'ordre de la classification ;
 * sans saisie, celles de sa fiche importée, rattachées par nom (`specialtyIdsOfImported`). [« Mouvements personnels : aucune (« Les
 * mouvements personnels restent sans spécialité ») » — remplacé le 27/12/2026.]
 */
export function movementSpecialtyIds(importedLabels: readonly string[], own: readonly string[] | undefined): readonly string[] {
  if (own !== undefined && own.length > 0) return [...canonicalSpecialtyIds(own)].sort((a, b) => specialtyRank(a) - specialtyRank(b));
  return specialtyIdsOfImported(importedLabels);
}

/**
 * Hermann, 27/12/2026 (« Faut-il afficher les 18 spécialités dans la ligne Spécialité de la fiche Mouvement […] ? » — « Oui ») :
 * libellés affichés des spécialités importées — celui de la spécialité des 18 rattachée (même correspondance que les filtres :
 * « HYROX » → « Hyrox », « Stretching » → « Postural & Dos »), sans doublon ; une valeur sans correspondance reste affichée telle
 * quelle. [Libellés importés bruts (« HYROX », « CrossFit », « Stretching ») — remplacé le 27/12/2026.]
 */
export function specialtyDisplayLabels(labels: readonly string[]): readonly string[] {
  return [...new Set(labels.map((label) => {
    const id = specialtyIdForImported(label);
    return id === null ? label : specialtyLabel(id);
  }))];
}

/**
 * Noms rattachés à chaque emplacement de matériel — ses libellés, les matériels fournis en 075 (« Tapis », « Barre », « Élastique »,
 * « Banc », « Box », « Médecine-ball ») et leurs formes simples (arbitrage B). Liste de Hermann du 27/12/2026 : les anciennes valeurs
 * fusionnées (« Mur / Banc » et « Chaise » → « Chaise / Banc / Mur » ; « Médecine ball » et « Sandbag » → « Medecine ball / Sandbag » ;
 * « Traîneau » → « Traîneau (Sled) ») et, par déduction de la liste (à confirmer par Hermann), « Rameur » et « SkiErg » → « Ergomètre »,
 * « Aucun » → « Poids du corps ». [« Aucune équivalence de sens (« Rameur », « SkiErg », « Aucun » restent orphelins) » — remplacé le
 * 27/12/2026.]
 */
const EQUIPMENT_ALIASES: Readonly<Record<string, readonly string[]>> = {
  "poids-du-corps": ["Poids du corps", "Aucun"],
  tapis: ["Tapis / Sol", "Tapis", "Sol"],
  banc: ["Chaise / Banc / Mur", "Mur / Banc", "Chaise", "Mur", "Banc"],
  halteres: ["Haltères", "Haltère"],
  kettlebell: ["Kettlebell", "Kettlebells"],
  barre: ["Barre & Disques", "Barre", "Disques", "Barre et disques"],
  "medecine-ball": ["Medecine ball / Sandbag", "Médecine ball", "Médecine-ball", "Sandbag"],
  traineau: ["Traîneau (Sled)", "Traîneau", "Sled"],
  elastique: ["Élastiques", "Élastique"],
  "sangles-trx": ["Sangles (TRX)", "Sangles", "TRX"],
  "barre-de-traction": ["Barre de traction"],
  "corde-a-sauter": ["Corde à sauter"],
  box: ["Box / Step", "Box", "Step"],
  "swiss-ball": ["Swiss ball"],
  "rouleau-balle": ["Rouleau / Balle", "Rouleau", "Balle"],
  ergometre: ["Ergomètre", "Rameur", "SkiErg"],
};

/**
 * Liste de Hermann du 27/12/2026 : valeurs fusionnées par la migration 079 dans leur cible (« Une fusion déplace les rattachements
 * vers la valeur cible, sans doublon, puis retire la valeur fusionnée »). Rameur, SkiErg et Aucun, déduits, ne sont pas fusionnés en
 * base : ils sont rattachés à la lecture seulement.
 */
export const EQUIPMENT_FUSIONS: readonly { readonly target: string; readonly names: readonly string[] }[] = [
  { target: "banc", names: ["Mur / Banc", "Chaise"] },
  { target: "medecine-ball", names: ["Médecine ball", "Sandbag"] },
  { target: "traineau", names: ["Traîneau"] },
];

const EQUIPMENT_BY_KEY: ReadonlyMap<string, string> = new Map(
  Object.entries(EQUIPMENT_ALIASES).flatMap(([id, names]) => names.map((name) => [dimensionNameKey(name), id] as const)),
);

/** Emplacement des 16 d'un nom de matériel (référentiel `equipment`) ; `null` : orphelin. */
export function equipmentSlotOfName(name: string): string | null {
  return EQUIPMENT_BY_KEY.get(dimensionNameKey(name)) ?? null;
}

/**
 * Valeur de filtre d'un matériel du référentiel : son emplacement, sinon (matériel créé par l'utilisateur) son propre identifiant —
 * « Les matériels créés par l'utilisateur sont conservés, en fin de liste et hors famille, comme les zones » (27/12/2026).
 */
export function equipmentValueOf(item: { readonly id: string; readonly name: string }): string {
  return equipmentSlotOfName(item.name) ?? item.id;
}

/** Matériels du référentiel sans emplacement (créés par l'utilisateur), dans l'ordre du référentiel. */
export function userEquipmentValues(equipment: readonly { readonly id: string; readonly name: string }[]): readonly DimensionValue[] {
  return equipment.filter((item) => equipmentSlotOfName(item.name) === null).map((item) => ({ id: item.id, label: item.name }));
}

/** Groupes du matériel : les 4 familles, puis les matériels créés par l'utilisateur dans un groupe sans titre (`autres`). */
export function groupEquipment(equipment: readonly { readonly id: string; readonly name: string }[]): readonly DimensionGroup[] {
  const others = userEquipmentValues(equipment);
  return others.length > 0 ? [...EQUIPMENT_GROUPS, { id: "autres", label: "", values: others }] : EQUIPMENT_GROUPS;
}

/**
 * Texte libre du matériel d'une fiche importée (« Barre ou haltères », « Tapis (facultatif) », « 2 kettlebells ») : le texte entier,
 * sinon chaque partie séparée par « , », « ; », « ou », « et », rattachée par nom une fois retirés les compléments entre parenthèses,
 * « facultatif » et un nombre en tête. Renvoie les emplacements trouvés et les parties orphelines.
 */
export function equipmentSlotsOfText(text: string): { readonly slots: readonly string[]; readonly orphans: readonly string[] } {
  const slots: string[] = [];
  const orphans: string[] = [];
  for (const part of equipmentPartsOfText(text)) {
    if (part.slot === null) orphans.push(part.text);
    else if (!slots.includes(part.slot)) slots.push(part.slot);
  }
  return { slots, orphans };
}

/** Parties d'un texte de matériel (même découpage que `equipmentSlotsOfText`), chacune telle qu'écrite, avec son emplacement (`null` : orpheline). */
export function equipmentPartsOfText(text: string): readonly { readonly text: string; readonly slot: string | null }[] {
  const whole = equipmentSlotOfName(text);
  if (whole !== null) return [{ text: text.trim(), slot: whole }];
  const parts: { text: string; slot: string | null }[] = [];
  for (const part of text.split(/[,;]| ou | et /i)) {
    const cleaned = part
      .replace(/\([^)]*\)/g, " ")
      .replace(/\bfacultati(f|ve)s?\b/gi, " ")
      .replace(/^\s*\d+\s+/, "")
      .trim();
    if (cleaned.length === 0) continue;
    parts.push({ text: part.trim(), slot: equipmentSlotOfName(cleaned) });
  }
  return parts;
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
