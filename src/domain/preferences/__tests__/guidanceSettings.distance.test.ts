import { describe, expect, it } from "@jest/globals";

import { parseGuidanceSettings, serializeGuidanceSettings, VOICE_ANNOUNCEMENTS } from "@/domain/preferences/guidanceSettings";

/** D-663, RM-290 : « Approche de l'objectif de distance », après les objectifs ; héritage Profil → Séance existant. */

describe("annonce d'approche de l'objectif de distance", () => {
  it("rangée après « Objectifs » (Figma « Profil — Préférences »)", () => {
    expect(VOICE_ANNOUNCEMENTS.indexOf("distanceApproach")).toBe(VOICE_ANNOUNCEMENTS.indexOf("objective") + 1);
  });

  it("guidage d'une Séance enregistré avant le lot : l'annonce est activée ; une valeur enregistrée est relue", () => {
    const before = JSON.stringify({ announcements: { session: true, names: true, phases: true, objective: false, pauses: true, sides: true, rounds: true }, events: {} });
    const parsed = parseGuidanceSettings(before)!;
    expect(parsed.announcements.distanceApproach).toBe(true);
    expect(parsed.announcements.objective).toBe(false);
    const off = { ...parsed, announcements: { ...parsed.announcements, distanceApproach: false } };
    expect(parseGuidanceSettings(serializeGuidanceSettings(off))!.announcements.distanceApproach).toBe(false);
  });
});
