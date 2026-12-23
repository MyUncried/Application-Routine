import { describe, expect, it } from "@jest/globals";

import { firstDayOfShiftedMonth, formatAgendaMonth, formatAgendaTime, formatAgendaWeek, fittingZones, zonesLine, zonesMeasureText } from "@/features/planning/agendaFormat";

/** Formats de l'Agenda (D-533, DSF Agenda — Planning § 2 et § 5). */
describe("agendaFormat", () => {
  it("heure « 8h00 », « 14h30 », sans zéro initial", () => {
    expect(formatAgendaTime("08:00")).toBe("8h00");
    expect(formatAgendaTime("14:30")).toBe("14h30");
  });

  it("mois « Novembre 2026 » et semaine « du 16 au 22 »", () => {
    expect(formatAgendaMonth("2026-11-19")).toBe("Novembre 2026");
    expect(formatAgendaWeek("2026-11-16")).toBe("du 16 au 22");
    expect(formatAgendaWeek("2026-10-26")).toBe("du 26 au 1er novembre");
    expect(formatAgendaWeek("2026-06-01")).toBe("du 1er au 7");
  });

  it("changement de mois : premier jour du mois voisin, années comprises", () => {
    expect(firstDayOfShiftedMonth("2026-11-19", 1)).toBe("2026-12-01");
    expect(firstDayOfShiftedMonth("2026-12-31", 1)).toBe("2027-01-01");
    expect(firstDayOfShiftedMonth("2026-01-15", -1)).toBe("2025-12-01");
  });

  it("zones : toutes, ou les premières puis « + »", () => {
    expect(zonesLine([])).toBe("");
    expect(zonesLine(["Genou"])).toBe("Genou");
    expect(zonesLine(["Quadriceps", "Dos", "Hanches"])).toBe("Quadriceps, Dos, Hanches");
    expect(zonesLine(["Quadriceps", "Dos", "Hanches"], 2)).toBe("Quadriceps, Dos +");
  });

  it("zones : toutes celles qui tiennent, d'après la mesure (Hermann, 23/12/2026)", () => {
    const zones = ["Quadriceps", "Bas du dos", "Hanches", "Mollets"];
    const line = (text: string, width: number) => ({ text, width });
    expect(zonesMeasureText(zones)).toBe("Quadriceps, Bas\u00A0du\u00A0dos, Hanches, Mollets");
    expect(fittingZones(zones, [line("Quadriceps, Bas\u00A0du\u00A0dos, Hanches, Mollets", 190)], 210)).toBe(4);
    expect(fittingZones(zones, [line("Quadriceps, Bas\u00A0du\u00A0dos, Hanches, ", 150), line("Mollets", 42)], 170)).toBe(3);
    // La dernière ne débordait que sur la place réservée au « + ».
    expect(fittingZones(zones, [line("Quadriceps, Bas\u00A0du\u00A0dos, Hanches, ", 150), line("Mollets", 42)], 200)).toBe(4);
    expect(fittingZones(zones, [line("Quadri", 40), line("ceps, Bas\u00A0du\u00A0dos,", 40), line("Hanches", 40)], 54)).toBe(1);
  });
});
