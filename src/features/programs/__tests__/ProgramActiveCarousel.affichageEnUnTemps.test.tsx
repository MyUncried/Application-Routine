import { afterEach, describe, it, jest } from "@jest/globals";
import { act, render } from "@testing-library/react-native";

import { createDefaultProfile } from "@/domain/preferences/Profile";
import type { Program } from "@/domain/programs/Program";
import { DEFAULT_PHASE_THEME } from "@/domain/programs/phaseThemes";
import type { ProfileService } from "@/features/preferences/ProfileService";
import { ProfileServiceContext } from "@/features/preferences/ProfileServiceContext";
import { ProgramActiveCarousel } from "@/features/programs/ProgramActiveCarousel";
import type { ProgramCarouselSource, ProgramService, ProgramSummary } from "@/features/programs/ProgramService";
import { expectDisplayedInOneStep, recordDisplay } from "@/test-utils/displayInOneStep";

/**
 * Règle permanente « Affichage en un temps » (`.claude/rules/affichage-en-un-temps.md`) — constat de Hermann du 27/12/2026 sur les
 * catalogues (« Le contenu des écrans du catalogue des séances et des mouvements ne s'affichent pas en une fois, je pensais que c'était
 * réglé. ») ; même défaut relevé sur le carrousel des Programmes : à chaque montage (changement de segment, bascule Liste | Carrousel),
 * les cartes arrivaient sans format ni prochaine séance, puis complétées. Désormais : à froid, rien puis les cartes complètes ; données
 * déjà lues pour les mêmes programmes : complètes dès le premier rendu.
 */

const NOW = new Date(2030, 7, 10, 12, 0);
const TODAY = "2030-08-10";

const program: Program = {
  id: "p1",
  name: "Rééducation genou droit",
  objective: null,
  startDate: "2030-08-01",
  endDate: "2030-10-30",
  endFixed: false,
  painTracking: true,
  phaseTheme: DEFAULT_PHASE_THEME,
  durationUnit: null,
  format: "FREE",
  terminatedAt: null,
  createdAt: "2030-07-01T00:00:00.000Z",
  updatedAt: "2030-07-01T00:00:00.000Z",
};
const SUMMARIES: readonly ProgramSummary[] = [{ program, routineCount: 1, sessionCount: 2, phases: [], format: "FREE", progress: null }];
const SOURCE: ProgramCarouselSource = { details: () => ({ progress: { done: 1, total: 4 }, feedbacks: [], next: { date: "2030-08-11", time: "18:00", sessionName: "Mobilité genou" } }) };

function held<T>(value: T) {
  let release: () => void = () => undefined;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  return {
    release: () => release(),
    read: async () => {
      await gate;
      return value;
    },
  };
}

const tick = () =>
  act(async () => {
    await new Promise((resolve) => setImmediate(resolve));
  });

afterEach(() => {
  jest.useRealTimers();
});

function mount(service: ProgramService, profiles: ProfileService) {
  const display = recordDisplay();
  const view = render(
    display.wrap(
      <ProfileServiceContext.Provider value={profiles}>
        <ProgramActiveCarousel service={service} summaries={SUMMARIES} today={TODAY} topInset={0} bottomInset={0} onOpen={() => undefined} />
      </ProfileServiceContext.Provider>,
    ),
  );
  return { display, unmount: () => view.unmount() };
}

const FINAL = ["Rééducation genou droit", "Mobilité genou", { testID: "program-carousel-card-p1-format" }] as const;

describe("Carrousel des Programmes — affichage en un temps (27/12/2026)", () => {
  it("à froid : rien, puis les cartes complètes ; remonté (même liste lue) : complètes dès le premier rendu", async () => {
    jest.useFakeTimers({ now: NOW, doNotFake: ["nextTick", "setImmediate", "queueMicrotask"] });
    const source = held(SOURCE);
    const profile = held(createDefaultProfile("profile-1", NOW.toISOString()));
    const service = { carouselSource: source.read } as unknown as ProgramService;
    const profiles = { getProfile: profile.read } as unknown as ProfileService;
    const first = mount(service, profiles);
    for (let index = 0; index < 5; index += 1) await tick();
    profile.release();
    for (let index = 0; index < 5; index += 1) await tick();
    source.release();
    for (let index = 0; index < 5; index += 1) await tick();
    expectDisplayedInOneStep(first.display, { final: FINAL });
    first.unmount();

    const again = mount(service, { getProfile: async () => createDefaultProfile("profile-1", NOW.toISOString()), cachedProfile: () => createDefaultProfile("profile-1", NOW.toISOString()) } as unknown as ProfileService);
    for (let index = 0; index < 5; index += 1) await tick();
    expectDisplayedInOneStep(again.display, { final: FINAL, warm: true });
  });
});
