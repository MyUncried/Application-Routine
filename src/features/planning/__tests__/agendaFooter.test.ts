import { describe, expect, it } from "@jest/globals";

import type { AgendaCard } from "@/features/planning/agendaCards";
import { agendaFooter, cardProgramLabels, dayPrefix, dayToPlace, doneLabel } from "@/features/planning/agendaFooter";
import { cardDurationLabel, formatWeekLabel } from "@/features/planning/agendaFormat";

/** Bas de carte, en-têtes de jour et formats des listes Historique et Agenda (Hermann, 23/12/2026 ; Figma `15744:28825`). */

const TODAY = "2026-12-23";
const card = (patch: Partial<AgendaCard>) => ({ planned: true, executed: true, status: "COMPLETED", occurrence: { date: "2026-12-24", time: "08:00" }, ...patch }) as unknown as AgendaCard;
const program = { name: "Prépa Hyrox", phase: "Phase Intensité" };
const footer = (cards: readonly AgendaCard[], parcours = false, of: typeof program | null = null) => agendaFooter({ cards, parcours, program: of, today: TODAY });

describe("bas de carte", () => {
  it("séance d'un programme faite comme prévu : programme et phase ; en avance : programme et date", () => {
    expect(footer([card({})], false, program)).toEqual({ program: "Prépa Hyrox · Phase Intensité", mention: null, shortMention: null });
    expect(footer([card({ plannedOn: "2026-12-24" })], false, program)).toEqual({ program: "Prépa Hyrox", mention: "Prévue le jeu. 24 déc. à 8h00", shortMention: "Prévue 24 déc." });
  });

  it("hors programme : date en avance, rien comme prévu ; hors planification ; expirée sans mention", () => {
    expect(footer([card({ plannedOn: "2026-12-24" })])?.mention).toBe("Prévue le jeu. 24 déc. à 8h00");
    expect(footer([card({})])).toBeNull();
    expect(footer([card({ planned: false })])?.mention).toBe("Hors planification");
    expect(footer([card({ executed: false, status: "EXPIRED" })])).toBeNull();
    expect(footer([card({ executed: false, status: "EXPIRED" })], false, program)).toEqual({ program: "Prépa Hyrox · Phase Intensité", mention: null, shortMention: null });
  });

  it("palier : après le programme et la phase, avant la date ; seul hors programme", () => {
    const at = (patch: Partial<AgendaCard>, of: typeof program | null) => agendaFooter({ cards: [card(patch)], parcours: false, program: of, level: "Palier 2", today: TODAY });
    expect(at({}, program)).toEqual({ program: "Prépa Hyrox · Phase Intensité", mention: "Palier 2", shortMention: "Palier 2" });
    expect(at({ plannedOn: "2026-12-24" }, program)).toEqual({ program: "Prépa Hyrox", mention: "Palier 2 · Prévue le jeu. 24 déc. à 8h00", shortMention: "Palier 2 · Prévue 24 déc." });
    expect(at({}, null)).toEqual({ program: null, mention: "Palier 2", shortMention: "Palier 2" });
  });

  it("Agenda : « Faite le » sans l'heure, pour la deuxième ligne ; bas de carte inchangé ; parcours prévu plus tard", () => {
    const first = card({ doneOn: "2026-12-23", doneTime: "08:18" });
    expect(doneLabel(first, TODAY)).toBe("Faite le 23 déc.");
    expect(doneLabel(card({}), TODAY)).toBe("");
    expect(footer([first])).toBeNull();
    expect(footer([first], false, program)?.program).toBe("Prépa Hyrox · Phase Intensité");
    expect(footer([first, card({ executed: false, status: "UPCOMING" })], true)).toBeNull();
    expect(footer([card({ plannedOn: "2026-12-24" }), card({ plannedOn: "2026-12-24" })], true)?.mention).toBe("Prévu le jeu. 24 déc. à 8h00");
  });

  it("phase : sans nom propre, déjà nommée « Phase … », ou jour hors du programme", () => {
    const of = (name: string) => ({ name: "Prépa Hyrox", startDate: "2026-12-01", endDate: "2026-12-31", phases: [{ name, start: "2026-12-01", days: 31 }] });
    expect(cardProgramLabels(of("Intensité"), TODAY)).toEqual(program);
    expect(cardProgramLabels(of("Phase 2"), TODAY)?.phase).toBe("Phase 2");
    expect(cardProgramLabels(of("Prépa Hyrox"), TODAY)?.phase).toBeNull();
    expect(cardProgramLabels(of("Intensité"), "2027-01-02")).toBeNull();
    expect(cardProgramLabels(undefined, TODAY)).toBeNull();
  });
});

describe("jours, semaine et durées", () => {
  it("préfixe du jour", () => {
    expect(dayPrefix(TODAY, TODAY, true)).toBe("Aujourd’hui");
    expect(dayPrefix("2026-12-22", TODAY, false)).toBe("Hier");
    expect(dayPrefix("2026-12-22", TODAY, true)).toBe("À rattraper");
    expect(dayPrefix("2026-12-24", TODAY, false)).toBe("Demain");
    expect(dayPrefix("2026-12-20", TODAY, false)).toBe("");
  });

  it("semaine : « Semaine du 21 au 27 déc. »", () => {
    expect(formatWeekLabel("2026-12-21", TODAY)).toBe("Semaine du 21 au 27 déc.");
    expect(formatWeekLabel("2026-12-28", TODAY)).toBe("Semaine du 28 au 3 janv. 2027");
  });

  it("jour placé en tête : le premier rempli à partir du jour choisi ; Historique sans séance après : le dernier avant", () => {
    const days = ["2026-12-21", "2026-12-22", "2026-12-23", "2026-12-24"];
    const filled = (...list: string[]) => (day: string) => list.includes(day);
    for (const history of [false, true]) expect(dayToPlace(days, "2026-12-22", filled("2026-12-21", "2026-12-23"), history)).toBe("2026-12-23");
    expect(dayToPlace(days, TODAY, filled("2026-12-21", "2026-12-22"), true)).toBe("2026-12-22");
    expect(dayToPlace(days, TODAY, filled("2026-12-21", "2026-12-22"), false)).toBeUndefined();
  });

  it("durées des cartes", () => {
    expect(["5′00″", "2′09″", "45″", "1h\u00A015′", "≈ 6′00″", "Sans limite", ""].map(cardDurationLabel)).toEqual(["5 min", "2 min 09", "45 s", "1h15", "≈ 6 min", "Sans limite", ""]);
  });
});
