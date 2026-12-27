import { describe, expect, it } from "@jest/globals";

import { closingPlan, openingPlan, revealAt, revealFrame, settledPlan, type RevealPlan } from "../revealPlan";

// Recette du 27/12/2026 (réponse « A » à l'analyse du défilement) : zone visible et défilement menés d'un seul mouvement, sans que
// iOS ait jamais à ramener la position demandée (défilement ≤ contenu − zone visible à chaque instant).
const LIST = 300;

/** Contenu à la progression `t` : le tiroir s'ouvre (`grow` = +1) ou se ferme (−1) avec la même courbe. */
function feasibleAll(plan: RevealPlan, content0: number, grow: 1 | -1) {
  for (let step = 0; step <= 20; step += 1) {
    const t = step / 20;
    const { viewport, offset } = revealAt(plan, t);
    const content = content0 + grow * LIST * t;
    expect(offset).toBeGreaterThanOrEqual(-1e-9);
    expect(offset).toBeLessThanOrEqual(content - viewport + 1e-9);
    expect(viewport).toBeLessThanOrEqual(content + 1e-9);
  }
}

describe("revealPlan — ouverture", () => {
  it("carte qui grandit jusqu'à sa limite : la ligne vient en haut, la liste entière dessous", () => {
    // Contenu 500 entièrement visible (zone 500), limite 650 ; ligne du thème à 460.
    const plan = openingPlan({ offset: 0, viewport: 500, content: 500 }, LIST, 460, 650);
    expect(plan).toEqual({ layoutViewport: 650, fromViewport: 500, toViewport: 650, fromOffset: 0, toOffset: 150 });
    feasibleAll(plan, 500, 1);
  });

  it("ligne plus bas que ce que le contenu permet : défilement borné à la fin du contenu", () => {
    const plan = openingPlan({ offset: 40, viewport: 600, content: 1100 }, LIST, 708, 600);
    expect(plan.toOffset).toBe(708);
    const short = openingPlan({ offset: 40, viewport: 600, content: 700 }, LIST, 690, 600);
    expect(short.toOffset).toBe(400);
    feasibleAll(short, 700, 1);
  });

  it("tout tient dans la limite : la carte grandit, aucun défilement", () => {
    const plan = openingPlan({ offset: 0, viewport: 300, content: 300 }, LIST, 250, 800);
    expect(plan).toEqual({ layoutViewport: 600, fromViewport: 300, toViewport: 600, fromOffset: 0, toOffset: 0 });
  });
});

describe("revealPlan — fermeture", () => {
  it("retour à la zone et à la position d'avant l'ouverture", () => {
    const before = { offset: 0, viewport: 500, content: 500 };
    const plan = closingPlan({ offset: 150, viewport: 650, content: 800 }, LIST, before, 650);
    expect(plan).toEqual({ layoutViewport: 650, fromViewport: 650, toViewport: 500, fromOffset: 150, toOffset: 0 });
    feasibleAll(plan, 800, -1);
  });

  it("position d'avant bornée par le contenu refermé", () => {
    const plan = closingPlan({ offset: 400, viewport: 600, content: 1000 }, LIST, { offset: 500, viewport: 600, content: 700 }, 600);
    expect(plan.toOffset).toBe(100);
    feasibleAll(plan, 1000, -1);
  });
});

// Recette du 27/12/2026 (mesure : une image sur trois) : mise en page du tiroir ouvert posée une fois, mouvement par déplacements.
describe("revealPlan — déplacements", () => {
  it("ouverture : départ identique à l'état d'avant, arrivée sans décalage une fois la position posée", () => {
    const plan = openingPlan({ offset: 0, viewport: 500, content: 500 }, LIST, 460, 650);
    // Départ : haut de la zone 150 plus bas (zone de 500 sur 650 posés), contenu à sa position d'avant.
    expect(revealFrame(plan, 0)).toEqual({ lift: 150, shift: 150 });
    // Arrivée, avant de poser la position : contenu remonté de 150 (position 150 montrée depuis la position posée 0).
    expect(revealFrame(plan, 1)).toEqual({ lift: 0, shift: -150 });
    expect(revealFrame(settledPlan(plan), 1)).toEqual({ lift: 0, shift: 0 });
  });

  it("à chaque instant, le haut visible du contenu est la position de l'instant", () => {
    const plan = closingPlan({ offset: 400, viewport: 600, content: 1000 }, LIST, { offset: 500, viewport: 600, content: 700 }, 600);
    for (let step = 0; step <= 10; step += 1) {
      const t = step / 10;
      const { lift, shift } = revealFrame(plan, t);
      // Contenu montré en haut de la zone apparente = position posée − décalage du contenu + décalage du haut de la zone.
      expect(plan.fromOffset - shift + lift).toBeCloseTo(revealAt(plan, t).offset);
    }
  });
});
