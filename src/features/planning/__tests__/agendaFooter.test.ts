import { describe, expect, it } from "@jest/globals";

import type { AgendaCard } from "@/features/planning/agendaCards";
import { agendaFooter, cardProgramLabels, dayPrefix, dayToPlace, dateLabel, footerAccessibility } from "@/features/planning/agendaFooter";
import { cardDurationLabel, formatWeekLabel } from "@/features/planning/agendaFormat";

/** Bas de carte, en-têtes de jour et formats des listes Historique et Agenda (Hermann, 23/12/2026 ; Figma `15744:28825`). */

const TODAY = "2026-12-23";
const card = (patch: Partial<AgendaCard>) => ({ planned: true, executed: true, status: "COMPLETED", occurrence: { date: "2026-12-24", time: "08:00" }, ...patch }) as unknown as AgendaCard;
const program = { name: "Prépa Hyrox", phase: "Intensité" };
const footer = (cards: readonly AgendaCard[], of: typeof program | null = null, level = "") => agendaFooter({ cards, program: of, level });

describe("bas de carte", () => {
  it("programme › phase, puis palier, quel que soit le jour où la séance a été faite", () => {
    for (const patch of [{}, { plannedOn: "2026-12-24" }, { doneOn: "2026-12-23" }, { executed: false, status: "EXPIRED" as const }]) {
      expect(footer([card(patch)], program)).toEqual({ program: "Prépa Hyrox › Intensité", mention: null });
      expect(footer([card(patch)], program, "Palier 1/2")).toEqual({ program: "Prépa Hyrox › Intensité", mention: "Palier 1/2" });
      expect(footer([card(patch)], null, "Palier 1/2")).toEqual({ program: null, mention: "Palier 1/2" });
      expect(footer([card(patch)])).toBeNull();
    }
    expect(footer([card({ planned: false })])).toEqual({ program: null, mention: "Hors planification" });
    expect(footerAccessibility({ program: "Prépa Hyrox › Intensité", mention: "Palier 1/2" })).toBe("Prépa Hyrox, Intensité, Palier 1/2");
  });

  it("deuxième ligne : « Faite le » (Agenda) ou « Prévue le » (Historique), sans l'heure", () => {
    expect(dateLabel(card({ doneOn: "2026-12-23" }), TODAY)).toBe("Faite le 23 déc.");
    expect(dateLabel(card({ plannedOn: "2026-12-24" }), TODAY)).toBe("Prévue le 24 déc.");
    expect(dateLabel(card({}), TODAY)).toBe("");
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
