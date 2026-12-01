import { afterEach, beforeEach, describe, expect, it, jest } from "@jest/globals";
import { act, fireEvent, render, screen } from "@testing-library/react-native";

import { PENDING_FINGERPRINT, setStartScreenBackendForTests, startScreenStore } from "@/features/execution/startScreenStore";
import { ProfileService } from "@/features/preferences/ProfileService";
import { ProfileServiceContext } from "@/features/preferences/ProfileServiceContext";
import { SessionGuidanceSheet } from "@/features/sessions/SessionGuidanceSheet";
import { migrateDatabase } from "@/infrastructure/database/migrateDatabase";
import { SqliteProfileRepository } from "@/infrastructure/database/repositories/SqliteProfileRepository";
import { NodeSqliteDatabase } from "@/infrastructure/database/testing/NodeSqliteDatabase";
import { TestSafeAreaProvider } from "@/shared/ui/TestSafeAreaProvider";

jest.mock("@/infrastructure/audio/ExecutionSounds", () => ({
  ExecutionSounds: class {
    play() {}
  },
}));

/**
 * Recette iPhone du 01/12/2026 (constat j, Hermann : « "Ne plus afficher cet écran" activé : il faut pouvoir le réactiver si besoin
 * dans le paramétrage de la séance ») : interrupteur « Afficher l’écran de démarrage de séance » dans la modale de paramétrage de la
 * Séance (bouton en haut à droite de la Composition), pour cette séance seulement, appliqué par « Valider ».
 */
async function renderSheet(sessionId: string | null) {
  const database = NodeSqliteDatabase.openInMemory();
  await migrateDatabase(database);
  const repository = new SqliteProfileRepository(database);
  const onApply = jest.fn();
  const onClose = jest.fn();
  render(
    <TestSafeAreaProvider>
      <ProfileServiceContext.Provider value={new ProfileService(repository)}>
        <SessionGuidanceSheet initial={undefined} onApply={onApply} onClose={onClose} sessionId={sessionId} />
      </ProfileServiceContext.Provider>
    </TestSafeAreaProvider>,
  );
  await act(async () => undefined);
  return { onApply, onClose };
}

const ROW = "session-guidance-showStartScreen";
const checked = () => screen.getByTestId(ROW).props.accessibilityState.checked as boolean;

describe("paramétrage de la séance — réaffichage de l'écran « Avant la séance » (recette du 01/12/2026, constat j)", () => {
  let file: string | null;
  beforeEach(() => {
    file = null;
    setStartScreenBackendForTests({ read: () => file, write: (content) => void (file = content) });
  });
  afterEach(() => setStartScreenBackendForTests());

  it("séance masquée par « Ne plus afficher cet écran » : interrupteur désactivé ; activé puis Valider, l'écran revient", async () => {
    startScreenStore.dismiss("s1", "EMPREINTE");
    const { onApply } = await renderSheet("s1");
    expect(screen.getByTestId("session-guidance-session")).toBeTruthy();
    expect(screen.getByTestId(ROW).props.accessibilityLabel).toBe("Afficher l’écran de démarrage de séance");
    expect(checked()).toBe(false);
    fireEvent.press(screen.getByTestId(ROW));
    expect(checked()).toBe(true);
    expect(startScreenStore.dismissedFingerprint("s1")).toBe("EMPREINTE");
    fireEvent.press(screen.getByTestId("session-guidance-apply"));
    expect(onApply).toHaveBeenCalledTimes(1);
    expect(startScreenStore.dismissedFingerprint("s1")).toBeNull();
    expect(startScreenStore.state().showStartScreen).toBe(true);
  });

  it("« Fermer » abandonne : la séance reste masquée", async () => {
    startScreenStore.dismiss("s1", "EMPREINTE");
    const { onClose } = await renderSheet("s1");
    fireEvent.press(screen.getByTestId(ROW));
    fireEvent.press(screen.getByTestId("session-guidance-close"));
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(startScreenStore.dismissedFingerprint("s1")).toBe("EMPREINTE");
  });

  it("seule la séance ouverte est concernée", async () => {
    startScreenStore.dismiss("s1", "E1");
    startScreenStore.dismiss("s2", "E2");
    await renderSheet("s1");
    fireEvent.press(screen.getByTestId(ROW));
    fireEvent.press(screen.getByTestId("session-guidance-apply"));
    expect(startScreenStore.dismissedFingerprint("s1")).toBeNull();
    expect(startScreenStore.dismissedFingerprint("s2")).toBe("E2");
  });

  it("séance affichée : désactivé puis Valider, masquée ; l'empreinte est relevée au lancement suivant", async () => {
    await renderSheet("s1");
    expect(checked()).toBe(true);
    fireEvent.press(screen.getByTestId(ROW));
    fireEvent.press(screen.getByTestId("session-guidance-apply"));
    expect(startScreenStore.dismissedFingerprint("s1")).toBe(PENDING_FINGERPRINT);
    expect(startScreenStore.resolvedDismissal("s1", "COMPOSITION")).toBe("COMPOSITION");
    expect(startScreenStore.dismissedFingerprint("s1")).toBe("COMPOSITION");
  });

  it("valeur inchangée : aucune écriture (une exclusion existante garde son empreinte)", async () => {
    startScreenStore.dismiss("s1", "EMPREINTE");
    await renderSheet("s1");
    fireEvent.press(screen.getByTestId(ROW));
    fireEvent.press(screen.getByTestId(ROW));
    fireEvent.press(screen.getByTestId("session-guidance-apply"));
    expect(startScreenStore.dismissedFingerprint("s1")).toBe("EMPREINTE");
  });

  it("création (séance non enregistrée) : pas de ligne", async () => {
    await renderSheet(null);
    expect(screen.queryByTestId("session-guidance-session")).toBeNull();
    expect(screen.queryByTestId(ROW)).toBeNull();
  });
});
