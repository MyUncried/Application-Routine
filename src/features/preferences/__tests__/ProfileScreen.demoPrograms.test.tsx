import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { beforeEach, describe, expect, it, jest } from "@jest/globals";

import { createDefaultProfile, type Profile } from "@/domain/preferences/Profile";
import { ProfileScreen } from "@/features/preferences/ProfileScreen";
import type { ProfileService } from "@/features/preferences/ProfileService";
import { ProfileServiceContext } from "@/features/preferences/ProfileServiceContext";
import { strings } from "@/shared/i18n";
import { TestSafeAreaProvider } from "@/shared/ui/TestSafeAreaProvider";

/**
 * Programmes de démonstration (outil de développement, demande de Hermann du 28/12/2026) : bouton du Profil dans Routine BMAD seulement,
 * jamais en production. Écran et services réels ; seuls la variante et l'écriture sur la base de l'iPhone sont doublées.
 */
const focusEffectHarness: { effect: (() => (() => void) | void) | null } = { effect: null };
const mockPush = jest.fn();

jest.mock("expo-router", () => ({
  useFocusEffect: (effect: () => (() => void) | void) => {
    focusEffectHarness.effect = effect;
  },
  useRouter: () => ({ push: mockPush, navigate: mockPush }),
}));

/**
 * T7 : « aucune demande de permission système n'est faite depuis le
 * Profil ; un état « refusé » n'affiche jamais Notifications actif » —
 * seul le LECTEUR D'ÉTAT (jamais une demande réelle) est doublé ici, pour
 * piloter explicitement l'état refusé sans dépendre d'un module de
 * notifications réel (absent de cette tranche, `notificationPermission.ts`).
 */
const mockGetNotificationPermissionStatus = jest.fn<() => Promise<string>>(async () => "undetermined");
jest.mock("@/features/preferences/notificationPermission", () => ({
  getNotificationPermissionStatus: () => mockGetNotificationPermissionStatus(),
  isNotificationPermissionDenied: (status: string) => status === "denied",
}));

const mockAvailable = jest.fn(() => false);
jest.mock("@/features/programs/demo/demoAvailability", () => ({ isDemoProgramsAvailable: () => mockAvailable() }));
const mockRun = jest.fn<() => Promise<unknown>>(async () => ({ programs: [] }));
const mockRunAdherence = jest.fn<() => Promise<unknown>>(async () => ({ programs: [] }));
const mockRunCompletes = jest.fn<() => Promise<unknown>>(async () => ({ programs: [] }));
jest.mock("@/features/programs/demo/runDemoPrograms", () => ({
  runDemoPrograms: () => mockRun(),
  runAdherenceDemo: () => mockRunAdherence(),
  runCompletesDemo: () => mockRunCompletes(),
}));

function aProfile(overrides: Partial<Profile> = {}): Profile {
  return { ...createDefaultProfile("profile-1", "2026-01-01T00:00:00.000Z"), ...overrides };
}

function fakeProfileService(overrides: Partial<ProfileService> = {}): ProfileService {
  return {
    getProfile: jest.fn(async () => aProfile()),
    setDefault: jest.fn(async (_setting: unknown, _value: unknown) => aProfile()),
    setPreference: jest.fn(async (_preference: unknown, _value: unknown) => aProfile()),
    ...overrides,
  } as unknown as ProfileService;
}

async function renderScreen(service: ProfileService = fakeProfileService()) {
  render(
    <TestSafeAreaProvider>
      <ProfileServiceContext.Provider value={service}>
        <ProfileScreen />
      </ProfileServiceContext.Provider>
    </TestSafeAreaProvider>,
  );
  if (!focusEffectHarness.effect) {
    throw new Error("No useFocusEffect callback captured yet.");
  }
  await act(async () => {
    focusEffectHarness.effect?.();
  });
  await screen.findByTestId("profile-screen-body");
}

const t = strings.screens.profile;

describe("ProfileScreen — programmes de démonstration", () => {
  beforeEach(() => {
    mockAvailable.mockReset();
    mockRun.mockClear();
    mockRunAdherence.mockClear();
    mockRunCompletes.mockClear();
  });

  it("hors variante de développement (production) : aucun bouton ni groupe Développement", async () => {
    mockAvailable.mockReturnValue(false);
    await renderScreen();
    expect(screen.queryByTestId("profile-demo-programs")).toBeNull();
    expect(screen.queryByTestId("profile-group-demo")).toBeNull();
    expect(screen.queryByLabelText(t.demo.create)).toBeNull();
    expect(screen.queryByTestId("profile-demo-adherence")).toBeNull();
    expect(screen.queryByTestId("profile-demo-completes")).toBeNull();
  });

  it("Routine BMAD : « Créer les programmes de test Complètes » (31/12/2026) crée ce jeu seul, puis son message bref", async () => {
    mockAvailable.mockReturnValue(true);
    await renderScreen();
    expect(screen.getByLabelText(t.demo.completes.create)).toBeTruthy();
    await act(async () => {
      fireEvent.press(screen.getByTestId("profile-demo-completes"));
    });
    expect(mockRunCompletes).toHaveBeenCalledTimes(1);
    expect(mockRun).not.toHaveBeenCalled();
    expect(mockRunAdherence).not.toHaveBeenCalled();
    expect(await screen.findByText(t.demo.completes.done)).toBeTruthy();
  });

  it("Routine BMAD : « Créer un programme de démonstration » crée le jeu, puis un message bref", async () => {
    mockAvailable.mockReturnValue(true);
    await renderScreen();
    expect(screen.getByTestId("profile-group-demo")).toBeTruthy();
    expect(screen.getByLabelText(t.demo.create)).toBeTruthy();
    await act(async () => {
      fireEvent.press(screen.getByTestId("profile-demo-programs"));
    });
    expect(mockRun).toHaveBeenCalledTimes(1);
    expect(await screen.findByText(t.demo.done)).toBeTruthy();
  });

  it("Routine BMAD : « Créer les jeux de test Adhérence » (29/12/2026) crée ce jeu seul, puis son message bref", async () => {
    mockAvailable.mockReturnValue(true);
    await renderScreen();
    expect(screen.getByLabelText(t.demo.adherence.create)).toBeTruthy();
    await act(async () => {
      fireEvent.press(screen.getByTestId("profile-demo-adherence"));
    });
    expect(mockRunAdherence).toHaveBeenCalledTimes(1);
    expect(mockRun).not.toHaveBeenCalled();
    expect(await screen.findByText(t.demo.adherence.done)).toBeTruthy();
  });

  it("un seul jeu à la fois : pendant l'écriture des jeux Adhérence, aucun autre appui n'écrit", async () => {
    mockAvailable.mockReturnValue(true);
    let finish: (value: unknown) => void = () => undefined;
    mockRunAdherence.mockImplementationOnce(() => new Promise((resolve) => (finish = resolve)));
    await renderScreen();
    await act(async () => {
      fireEvent.press(screen.getByTestId("profile-demo-adherence"));
    });
    await act(async () => {
      fireEvent.press(screen.getByTestId("profile-demo-programs"));
      fireEvent.press(screen.getByTestId("profile-demo-adherence"));
    });
    expect(mockRunAdherence).toHaveBeenCalledTimes(1);
    expect(mockRun).not.toHaveBeenCalled();
    await act(async () => {
      finish({ programs: [] });
    });
    expect(await screen.findByText(t.demo.adherence.done)).toBeTruthy();
  });

  it("échec : message d'échec, sans plantage", async () => {
    mockAvailable.mockReturnValue(true);
    mockRun.mockRejectedValueOnce(new Error("disque plein"));
    const error = jest.spyOn(console, "error").mockImplementation(() => undefined);
    await renderScreen();
    await act(async () => {
      fireEvent.press(screen.getByTestId("profile-demo-programs"));
    });
    expect(await screen.findByText(t.demo.failed)).toBeTruthy();
    error.mockRestore();
  });
});
