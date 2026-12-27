/**
 * Plan d'un dévoilement dans une zone qui défile (`RevealScrollView`) — calcul pur, sans React.
 *
 * Recette du 27/12/2026 (Hermann : « pourquoi on ne peut pas avoir un simple défilement fluide sur une modale ? », réponse « A. Fait un
 * composant propre ») : la hauteur de la zone visible et la position de défilement vont, d'un seul mouvement, d'un état de départ à un
 * état d'arrivée, au rythme exact du tiroir qui s'ouvre ou se ferme (même durée, même courbe). Les deux bornes respectant
 * « défilement ≤ contenu − zone visible », toute position intermédiaire la respecte aussi (combinaison des deux) : iOS ne ramène jamais
 * la position demandée, aucun rattrapage ni arrêt.
 */

/** Mesures courantes de la zone qui défile. */
export type RevealMetrics = {
  /** Position de défilement. */
  readonly offset: number;
  /** Hauteur de la zone visible. */
  readonly viewport: number;
  /** Hauteur du contenu. */
  readonly content: number;
};

/**
 * Départ et arrivée d'un dévoilement : hauteur de la zone visible et position de défilement. `layoutViewport` : hauteur réellement
 * posée pendant tout le mouvement (celle du tiroir ouvert) ; la position posée reste `fromOffset`.
 */
export type RevealPlan = {
  readonly layoutViewport: number;
  readonly fromViewport: number;
  readonly toViewport: number;
  readonly fromOffset: number;
  readonly toOffset: number;
};

const clamp = (value: number, low: number, high: number) => Math.min(Math.max(value, low), Math.max(low, high));

/**
 * Ouverture d'un tiroir de hauteur `height` : la ligne qui l'ouvre (`anchorY`, dans le contenu) vient en haut de la zone visible, le
 * tiroir entier visible dessous, dans la limite de ce que le contenu permet ; la zone visible grandit jusqu'à `maxViewport`.
 */
export function openingPlan(metrics: RevealMetrics, height: number, anchorY: number, maxViewport: number): RevealPlan {
  const content = metrics.content + height;
  const toViewport = Math.min(content, Math.max(maxViewport, 0));
  return {
    layoutViewport: toViewport,
    fromViewport: metrics.viewport,
    toViewport,
    fromOffset: metrics.offset,
    toOffset: clamp(anchorY, 0, content - toViewport),
  };
}

/**
 * Fermeture d'un tiroir de hauteur `height` : retour à la zone visible et à la position d'avant l'ouverture (`before`), bornées par
 * le contenu une fois le tiroir refermé et par `maxViewport`.
 */
export function closingPlan(metrics: RevealMetrics, height: number, before: RevealMetrics, maxViewport: number): RevealPlan {
  const content = Math.max(0, metrics.content - height);
  const toViewport = Math.min(before.viewport, content, Math.max(maxViewport, 0));
  return {
    layoutViewport: metrics.viewport,
    fromViewport: metrics.viewport,
    toViewport,
    fromOffset: metrics.offset,
    toOffset: clamp(before.offset, 0, content - toViewport),
  };
}

/** Position intermédiaire (progression `t`, déjà passée par la courbe, de 0 à 1). */
export function revealAt(plan: RevealPlan, t: number): { readonly viewport: number; readonly offset: number } {
  "worklet";
  return {
    viewport: plan.fromViewport + (plan.toViewport - plan.fromViewport) * t,
    offset: plan.fromOffset + (plan.toOffset - plan.fromOffset) * t,
  };
}

/** Plan au repos à l'arrivée : la position d'arrivée est posée, plus rien à décaler. */
export function settledPlan(plan: RevealPlan): RevealPlan {
  "worklet";
  return { layoutViewport: plan.layoutViewport, fromViewport: plan.toViewport, toViewport: plan.toViewport, fromOffset: plan.toOffset, toOffset: plan.toOffset };
}

/**
 * Déplacements à la progression `t`, la mise en page restant celle du tiroir ouvert pendant tout le mouvement (recette du 27/12/2026,
 * mesure : la mise en page recalculée à chaque image faisait tomber l'affichage à une image sur trois) :
 * - `lift` : décalage vers le bas du haut de la zone visible et de ce qui la surmonte (fond, en-tête) ; la zone paraît de la hauteur de
 *   l'instant, son bas ne bouge pas ;
 * - `shift` : décalage du contenu, qui montre la position de l'instant sans défiler (position posée : `fromOffset`).
 */
export function revealFrame(plan: RevealPlan, t: number): { readonly lift: number; readonly shift: number } {
  "worklet";
  const { viewport, offset } = revealAt(plan, t);
  const lift = plan.layoutViewport - viewport;
  return { lift, shift: lift - (offset - plan.fromOffset) };
}
