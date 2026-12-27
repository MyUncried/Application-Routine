import { afterEach, describe, it, jest } from "@jest/globals";
import { act, render } from "@testing-library/react-native";

import type { AccountLink, AccountService } from "@/domain/account/AccountService";
import type { PersonalLibrary } from "@/domain/catalogue/personalLibrary";
import { createDefaultProfile, type Profile } from "@/domain/preferences/Profile";
import { AccountServiceContext } from "@/features/account/AccountServiceContext";
import type { LibraryServices } from "@/features/catalogue/useLibraryServices";
import { ProfileEditScreen } from "@/features/preferences/ProfileEditScreen";
import type { ProfileService } from "@/features/preferences/ProfileService";
import { ProfileServiceContext } from "@/features/preferences/ProfileServiceContext";
import { TestSafeAreaProvider } from "@/shared/ui/TestSafeAreaProvider";
import { noteDatabaseWrite, resetDatabaseWriteTrackingForTests, trackDatabaseWrites } from "@/shared/utils/writeVersion";
import { expectDisplayedInOneStep, recordDisplay } from "@/test-utils/displayInOneStep";

/**
 * Règle permanente « Affichage en un temps » (`.claude/rules/affichage-en-un-temps.md`, Hermann, 27/12/2026 : « Ne peux tu pas appliquer
 * des principes d'affichage et des tests automatiques sur ce sujet ? » ; « Tu peux lancer l'inventaire ») — lot 1, Profil, onglet Compte :
 * identité, section Compte et Bibliothèques arrivent ensemble, jamais l'une après l'autre.
 */

jest.mock("expo-router", () => {
  const actual = jest.requireActual("expo-router") as object;
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const ReactActual = require("react") as typeof import("react");
  return {
    ...actual,
    useRouter: () => ({ push: jest.fn(), back: jest.fn(), replace: jest.fn() }),
    useFocusEffect: (callback: () => void | (() => void)) => {
      ReactActual.useEffect(() => callback(), [callback]);
    },
  };
});
jest.mock("@/features/preferences/profilePhoto", () => ({
  pickAndCopyProfilePhoto: jest.fn(),
  deletePreviousProfilePhoto: jest.fn(),
  profilePhotoFileExists: () => false,
}));
const mockLibraryServices: { current: { services: LibraryServices | null; error: string | null; pending: boolean } } = {
  current: { services: null, error: null, pending: false },
};
jest.mock("@/features/catalogue/useLibraryServices", () => ({ useLibraryServices: () => mockLibraryServices.current }));

afterEach(() => {
  resetDatabaseWriteTrackingForTests();
});

const PROFILE: Profile = { ...createDefaultProfile("profile-1", "2026-12-27T08:00:00.000Z"), displayName: "Ada Lovelace" };
const LINK: AccountLink = {
  authUserId: "u1",
  provider: "apple",
  providerSubject: "s1",
  email: "ada@example.com",
  emailIsPrivateRelay: false,
  givenName: "Ada",
  familyName: "Lovelace",
  catalogueId: null,
  linkedAt: "2026-12-01T00:00:00.000Z",
} as AccountLink;
const MINE: readonly PersonalLibrary[] = [
  { libraryId: "lib-1", authorId: "u1", title: "Mes gainages", movementIds: ["m1", "m2"], createdAt: "2026-12-01T00:00:00.000Z", updatedAt: "2026-12-01T00:00:00.000Z" },
];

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

function mount(profile: ProfileService, account: AccountService) {
  const display = recordDisplay();
  const view = render(
    display.wrap(
      <TestSafeAreaProvider>
        <ProfileServiceContext.Provider value={profile}>
          <AccountServiceContext.Provider value={account}>
            <ProfileEditScreen />
          </AccountServiceContext.Provider>
        </ProfileServiceContext.Provider>
      </TestSafeAreaProvider>,
    ),
  );
  return { display, unmount: () => view.unmount() };
}

/** État final : section Compte (nom du compte) et Bibliothèques personnelles. */
const FINAL = [{ testID: "account-section" }, "Ada Lovelace", "Mes gainages", { testID: "profile-libraries" }] as const;
const CONTENT = { within: "profile-edit-body" } as const;

function libraries(mine: () => Promise<readonly PersonalLibrary[]>) {
  return {
    libraries: { installed: async () => [], interrupted: async () => [] },
    personal: { list: mine },
  } as unknown as LibraryServices;
}

describe("Profil, onglet Compte — affichage en un temps (27/12/2026)", () => {
  it("à froid : identité, Compte et Bibliothèques arrivent ensemble, quel que soit l'ordre des lectures", async () => {
    const profile = held(PROFILE);
    const link = held(LINK);
    const mine = held(MINE);
    mockLibraryServices.current = { services: libraries(mine.read), error: null, pending: false };
    const { display } = mount({ getProfile: profile.read } as unknown as ProfileService, { getLink: link.read } as unknown as AccountService);
    for (let i = 0; i < 5; i += 1) await tick();
    profile.release();
    for (let i = 0; i < 5; i += 1) await tick();
    link.release();
    for (let i = 0; i < 5; i += 1) await tick();
    mine.release();
    for (let i = 0; i < 10; i += 1) await tick();
    expectDisplayedInOneStep(display, { final: FINAL, ...CONTENT });
  });

  it("à chaud (Profil en mémoire, onglet déjà ouvert sans écriture depuis) : tout dès le premier rendu ; après une écriture : en un temps", async () => {
    trackDatabaseWrites();
    mockLibraryServices.current = { services: libraries(async () => MINE), error: null, pending: false };
    const profile = { getProfile: async () => PROFILE, cachedProfile: () => PROFILE } as unknown as ProfileService;
    const account = { getLink: async () => LINK } as unknown as AccountService;
    const first = mount(profile, account);
    for (let i = 0; i < 10; i += 1) await tick();
    first.unmount();
    const second = mount(profile, account);
    for (let i = 0; i < 10; i += 1) await tick();
    expectDisplayedInOneStep(second.display, { final: FINAL, warm: true, ...CONTENT });
    second.unmount();
    noteDatabaseWrite();
    const third = mount(profile, account);
    for (let i = 0; i < 10; i += 1) await tick();
    expectDisplayedInOneStep(third.display, { final: FINAL, ...CONTENT });
  });
});
