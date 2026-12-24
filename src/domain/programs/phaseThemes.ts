/**
 * Couleurs des phases par thème (D-694 ; Hermann, 13/12/2026). Planche Figma « Thèmes de couleurs des phases » (14656:26238).
 *
 * - Thème choisi par programme, « Doux » par défaut ; 6 couleurs ordonnées par thème.
 * - La phase de rang n prend la couleur n ; la couleur suit l'ordre des phases (redistribuée à l'ajout, à la suppression, au
 *   déplacement) ; au-delà de 6 phases, le thème reprend au début (phase 7 = couleur 1). Pas de choix manuel.
 * - Texte posé sur une couleur de phase : foncé ou blanc, celui qui donne le meilleur contraste.
 *
 * Source unique de la couleur d'une phase pour tous les écrans.
 */

export const PHASE_THEMES = ["DOUX", "NATURE", "OCEAN", "BLEU", "VIOLET", "ROSE", "SAUGE", "ARDOISE", "TERRACOTTA"] as const;
export type PhaseTheme = (typeof PHASE_THEMES)[number];
export const DEFAULT_PHASE_THEME: PhaseTheme = "DOUX";

export const PHASE_THEME_COLORS: Readonly<Record<PhaseTheme, readonly [string, string, string, string, string, string]>> = {
  DOUX: ["#E6E1FA", "#D5F0E3", "#FCE3D3", "#D7E9F8", "#F4EBCF", "#F7DCE6"],
  NATURE: ["#D3E2CC", "#BFD6AE", "#E8D2BC", "#EEE5D0", "#C3DDD7", "#DCDBB4"],
  OCEAN: ["#D3E6F5", "#B9D6EC", "#B0DAD8", "#CDCAF0", "#A4C8E2", "#9ED1CD"],
  BLEU: ["#E8EDFC", "#D3DEFA", "#B9CBF5", "#9CB4EE", "#7C99E3", "#5B7BD6"],
  VIOLET: ["#EFEAFB", "#E0D6F7", "#CDBEF1", "#B6A2E8", "#9D84DC", "#8166CD"],
  ROSE: ["#FCEEF3", "#F8DCE7", "#F2C3D5", "#EAA6C0", "#DF88AA", "#CF6A93"],
  SAUGE: ["#EAF2E6", "#D8E8D0", "#C2DAB6", "#A9CA99", "#8FB87C", "#739F62"],
  ARDOISE: ["#EEF0F3", "#DFE3E9", "#CBD1DA", "#B3BBC8", "#98A2B3", "#7D889B"],
  TERRACOTTA: ["#FBEDE6", "#F6DACB", "#EEC2AA", "#E4A687", "#D78A66", "#C46E4A"],
};

export function isPhaseTheme(value: unknown): value is PhaseTheme {
  return typeof value === "string" && (PHASE_THEMES as readonly string[]).includes(value);
}

/** Couleur de la phase de rang `index` (depuis 0) : couleur `index + 1` du thème, reprise au début après la 6e. */
export function phaseColor(theme: PhaseTheme, index: number): string {
  const colors = PHASE_THEME_COLORS[theme];
  const at = ((Math.trunc(index) % colors.length) + colors.length) % colors.length;
  return colors[at]!;
}

/** Thèmes d'une seule teinte, du plus clair au plus soutenu (planche D-694) ; les autres ont six couleurs différentes. */
export const MONOCHROME_PHASE_THEMES: ReadonlySet<PhaseTheme> = new Set(["BLEU", "VIOLET", "ROSE", "SAUGE", "ARDOISE", "TERRACOTTA"]);

/**
 * Cycles avec allègement (Hermann, 24/12/2026) : « la couleur des cycles d'allègement doit être celle du cycle de charge mais en plus
 * clair […] si c'est un thème avec des couleurs différentes, alors chaque cycle de charge à sa couleur, et l'allégement à la même couleur
 * en plus clair, si c'est un thème de couleur monochrome il faut choisir une couleur pour le cycle de charge et une couleur plus claire
 * pour l'allègement. » [Une couleur par phase, allègements compris (D-694) — remplacé pour ce format.]
 * Choix [interprétation] : thème monochrome, charge = 4e couleur, allègement = 2e ; autre thème, allègement = couleur de la charge
 * mêlée à 50 % de blanc.
 */
const MONOCHROME_LOAD_INDEX = 3;
const MONOCHROME_DELOAD_INDEX = 1;
const DELOAD_WHITE_SHARE = 0.5;

/** Version plus claire d'une couleur de phase : mélange avec du blanc. */
export function phaseLightColor(hex: string, whiteShare = DELOAD_WHITE_SHARE): string {
  const hexOf = (value: number) => Math.round(value + (255 - value) * whiteShare).toString(16).padStart(2, "0").toUpperCase();
  return `#${channels(hex).map(hexOf).join("")}`;
}

/**
 * Couleur de chaque phase, dans l'ordre donné des phases. `roles` : rôle des phases d'un programme « Cycles avec allègement » (D-711) ;
 * dès qu'une phase en a un, les charges prennent les couleurs du thème dans l'ordre et chaque allègement la couleur plus claire de la
 * charge qui le précède.
 */
export function phaseColorMap(theme: PhaseTheme, phaseIds: readonly string[], roles?: ReadonlyMap<string, "LOAD" | "DELOAD">): ReadonlyMap<string, string> {
  const map = new Map<string, string>();
  if (roles === undefined || roles.size === 0) {
    for (const id of phaseIds) if (!map.has(id)) map.set(id, phaseColor(theme, map.size));
    return map;
  }
  const monochrome = MONOCHROME_PHASE_THEMES.has(theme);
  let loads = 0;
  let lastLoad: string | null = null;
  for (const id of phaseIds) {
    if (map.has(id)) continue;
    if (roles.get(id) === "DELOAD") {
      map.set(id, monochrome ? phaseColor(theme, MONOCHROME_DELOAD_INDEX) : phaseLightColor(lastLoad ?? phaseColor(theme, loads)));
      continue;
    }
    lastLoad = monochrome ? phaseColor(theme, MONOCHROME_LOAD_INDEX) : phaseColor(theme, loads);
    loads += 1;
    map.set(id, lastLoad);
  }
  return map;
}

/** Rôles « charge / allègement » des phases de réglages (D-711), pour `phaseColorMap`. */
export function phaseCycleRoles(settings: readonly { readonly phases: readonly { readonly id: string; readonly cycle?: "LOAD" | "DELOAD" }[] }[]): ReadonlyMap<string, "LOAD" | "DELOAD"> {
  const roles = new Map<string, "LOAD" | "DELOAD">();
  for (const setting of settings) for (const phase of setting.phases) if (phase.cycle !== undefined) roles.set(phase.id, phase.cycle);
  return roles;
}

/** Texte foncé de référence (planche D-694 : #141414 sur les couleurs claires) ; blanc sur les plus soutenues. */
export const PHASE_TEXT_DARK = "#141414";
export const PHASE_TEXT_LIGHT = "#FFFFFF";

function channels(hex: string): readonly [number, number, number] {
  const value = hex.replace("#", "");
  return [0, 2, 4].map((at) => parseInt(value.slice(at, at + 2), 16)) as unknown as readonly [number, number, number];
}

function relativeLuminance(hex: string): number {
  const [r, g, b] = channels(hex).map((channel) => {
    const c = channel / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as unknown as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrastRatio(a: string, b: string): number {
  const [light, dark] = [relativeLuminance(a), relativeLuminance(b)].sort((x, y) => y - x) as [number, number];
  return (light + 0.05) / (dark + 0.05);
}

/** Texte posé sur une couleur de phase : « DARK » ou « LIGHT », celui qui contraste le plus (rapport WCAG). */
export function phaseTextTone(background: string): "DARK" | "LIGHT" {
  return contrastRatio(background, PHASE_TEXT_LIGHT) > contrastRatio(background, PHASE_TEXT_DARK) ? "LIGHT" : "DARK";
}

export function phaseTextColor(background: string): string {
  return phaseTextTone(background) === "LIGHT" ? PHASE_TEXT_LIGHT : PHASE_TEXT_DARK;
}

/**
 * Version foncée, ton sur ton, d'une couleur de phase : hachures des repos du calendrier (PROG 21 : #E8D2BC → #9C7A5B). Même teinte,
 * saturation × 0,55, luminosité 0,48 au plus (et toujours 0,2 sous celle de la couleur).
 */
export function phaseDarkColor(hex: string): string {
  const [r, g, b] = channels(hex).map((channel) => channel / 255) as unknown as [number, number, number];
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  let h = 0;
  if (d !== 0) {
    if (max === r) h = 60 * (((g - b) / d) % 6);
    else if (max === g) h = 60 * ((b - r) / d + 2);
    else h = 60 * ((r - g) / d + 4);
  }
  if (h < 0) h += 360;
  const nl = Math.max(0.2, Math.min(0.48, l - 0.2));
  const ns = s * 0.55;
  const c = (1 - Math.abs(2 * nl - 1)) * ns;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = nl - c / 2;
  const [rr, gg, bb] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  const hexOf = (value: number) => Math.round((value + m) * 255).toString(16).padStart(2, "0").toUpperCase();
  return `#${hexOf(rr)}${hexOf(gg)}${hexOf(bb)}`;
}

/**
 * D-638 (Hermann, 14/12/2026 ; DSF Routines — couleurs des programmes § 2) : teinte la plus foncée d'un programme — barres de la
 * bande de l'en-tête et traits épais des cartes de la vue Routines. Même teinte que la couleur donnée, saturation max(saturation,
 * 60 %), luminosité 28 % (« Préparation trail », Océan : #D3E6F5 → #1A4D74 ; « Rééducation genou », Nature : #D3E2CC → #38721D).
 */
export function phaseDeepColor(hex: string): string {
  const [r, g, b] = channels(hex).map((channel) => channel / 255) as unknown as [number, number, number];
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  let h = 0;
  if (d !== 0) {
    if (max === r) h = 60 * (((g - b) / d) % 6);
    else if (max === g) h = 60 * ((b - r) / d + 2);
    else h = 60 * ((r - g) / d + 4);
  }
  if (h < 0) h += 360;
  const nl = 0.28;
  const ns = Math.max(s, 0.6);
  const c = (1 - Math.abs(2 * nl - 1)) * ns;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = nl - c / 2;
  const [rr, gg, bb] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  const hexOf = (value: number) => Math.round((value + m) * 255).toString(16).padStart(2, "0").toUpperCase();
  return `#${hexOf(rr)}${hexOf(gg)}${hexOf(bb)}`;
}
