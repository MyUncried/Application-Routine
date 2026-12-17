import { act, render, waitFor } from "@testing-library/react-native";
import { describe, expect, it, jest } from "@jest/globals";
import { useEffect, type ReactNode } from "react";
import { Text } from "react-native";

import { durationParameters } from "@/domain/activities/testing/executionParametersFixtures";
import { createDefaultProfile, type Profile } from "@/domain/preferences/Profile";
import type { Session } from "@/domain/sessions/Session";
import type { StructuredSession } from "@/domain/sessions/SessionRepository";
import { withStructure } from "@/domain/sessions/testing/structuredSession";
import { DEFAULT_SESSION_COLOR } from "@/domain/sessions/Session";
import { createEmptyDraft, createExerciseDraft } from "@/domain/sessions/SessionDraft";
import { ProfileServiceContext } from "@/features/preferences/ProfileServiceContext";
import type { ProfileService } from "@/features/preferences/ProfileService";
import type { LoadSessionForEditResult, SessionService } from "@/features/sessions/SessionService";
import { SessionDraftProvider } from "@/features/sessions/SessionDraftProvider";
import {
  useSessionDraft,
  type SessionDraftContextValue,
} from "@/features/sessions/SessionDraftContext";
import { SessionServiceContext } from "@/features/sessions/SessionServiceContext";

function Capture({ onRender }: { onRender: (value: SessionDraftContextValue) => void }) {
  const value = useSessionDraft();
  useEffect(() => {
    onRender(value);
  });
  return <Text>captured</Text>;
}

describe("SessionDraftProvider", () => {
  it("initializes with an empty draft (createEmptyDraft())", () => {
    let captured: SessionDraftContextValue | undefined;
    render(
      <SessionDraftProvider>
        <Capture onRender={(value) => (captured = value)} />
      </SessionDraftProvider>,
    );

    expect(captured?.draft).toEqual(createEmptyDraft());
  });

  it("updateDraft merges the provided patch into the current draft, without discarding other fields", () => {
    let captured!: SessionDraftContextValue;
    render(
      <SessionDraftProvider>
        <Capture onRender={(value) => (captured = value)} />
      </SessionDraftProvider>,
    );

    act(() => {
      captured.updateDraft({ name: "Séance simple" });
    });
    act(() => {
      captured.updateDraft({ color: "#E5484D" });
    });

    expect(captured.draft.name).toBe("Séance simple");
    expect(captured.draft.color).toBe("#E5484D");
  });

  it("PRE6-3.1 — updateDraft's functional form computes each patch from the CURRENT draft (successive calls in one batch never read a stale draft)", () => {
    let captured!: SessionDraftContextValue;
    render(
      <SessionDraftProvider>
        <Capture onRender={(value) => (captured = value)} />
      </SessionDraftProvider>,
    );

    act(() => {
      captured.updateDraft({ name: "Séance", tourRepeatCount: 1 });
      // Même lot, aucun rendu entre les appels : chaque fonction reçoit le résultat du précédent.
      captured.updateDraft((current) => ({ tourRepeatCount: (current.tourRepeatCount ?? 0) + 1 }));
      captured.updateDraft((current) => ({ tourRepeatCount: (current.tourRepeatCount ?? 0) + 1 }));
    });

    expect(captured.draft.tourRepeatCount).toBe(3);
    expect(captured.draft.name).toBe("Séance");
  });

  it("resetDraft restores exactly createEmptyDraft(), discarding every prior modification", () => {
    let captured!: SessionDraftContextValue;
    render(
      <SessionDraftProvider>
        <Capture onRender={(value) => (captured = value)} />
      </SessionDraftProvider>,
    );

    act(() => {
      captured.updateDraft({
        name: "Séance simple",
        color: "#E5484D",
        initialCountdownSeconds: 20,
        finalPhaseSeconds: 15,
        exercises: [{ ...createExerciseDraft("ex-1"), name: "Gainage", executionParameters: durationParameters(30) }],
      });
    });
    expect(captured.draft.name).toBe("Séance simple");

    act(() => {
      captured.resetDraft();
    });

    expect(captured.draft).toEqual(createEmptyDraft());
  });

  it("keeps updateDraft/resetDraft referentially stable across renders caused by a draft change", () => {
    const seenUpdateDraft = new Set<SessionDraftContextValue["updateDraft"]>();
    const seenResetDraft = new Set<SessionDraftContextValue["resetDraft"]>();
    let captured!: SessionDraftContextValue;

    render(
      <SessionDraftProvider>
        <Capture
          onRender={(value) => {
            captured = value;
            seenUpdateDraft.add(value.updateDraft);
            seenResetDraft.add(value.resetDraft);
          }}
        />
      </SessionDraftProvider>,
    );

    act(() => {
      captured.updateDraft({ name: "Séance simple" });
    });
    act(() => {
      captured.updateDraft({ name: "Autre nom" });
    });

    expect(seenUpdateDraft.size).toBe(1);
    expect(seenResetDraft.size).toBe(1);
  });

  it("persists the same draft across two renders of a descendant tree (no unmount in between)", () => {
    const renders: unknown[] = [];

    function Sibling() {
      const { draft } = useSessionDraft();
      renders.push(draft.name);
      return <Text>sibling</Text>;
    }

    const { rerender } = render(
      <SessionDraftProvider>
        <Sibling />
      </SessionDraftProvider>,
    );

    rerender(
      <SessionDraftProvider>
        <Sibling />
      </SessionDraftProvider>,
    );

    // Both renders saw the same (empty) draft name: the Provider's state was
    // never reset by the second render pass, since `SessionDraftProvider`
    // itself was never unmounted between the two `render`/`rerender` calls.
    expect(renders).toEqual(["", ""]);
  });
});

describe("SessionDraftProvider — mode modification (T01-S10)", () => {
  function aSession(overrides: Partial<Session> = {}): Session & StructuredSession {
    return withStructure({
      id: "session-42",
      ownerId: "usr_test",
      name: "Séance persistée",
      color: DEFAULT_SESSION_COLOR,
      status: "ACTIVE",
      initialCountdownSeconds: 12,
      finalPhaseSeconds: 7,
      createdAt: "2026-01-01T00:00:00.000Z",
      updatedAt: "2026-01-02T00:00:00.000Z",
      cycle: {
        id: "cycle-1",
        position: 1,
        repeatCount: 1,
        tour: {
          id: "tour-1",
          position: 1,
          repeatCount: 3,
          exercises: [
            {
              id: "act-1",
              type: "EXERCISE",
              structuralPosition: "IN_TOUR",
              position: 0,
              name: "Gainage",
              executionParameters: durationParameters(30, 1, 0),
              recoverySeconds: 0,
              instruction: null,
              bodyZoneIds: [],
            },
          ],
        },
      },
      categories: [],
      ...overrides,
    } as Session);
  }

  function newGetForEdit() {
    return jest.fn<(id: string) => Promise<LoadSessionForEditResult>>();
  }

  function makeService(getSessionForEdit: ReturnType<typeof newGetForEdit>) {
    return { getSessionForEdit } as unknown as SessionService;
  }

  function renderWithService(service: SessionService, capture: (value: SessionDraftContextValue) => void) {
    function Wrapper({ children }: { children: ReactNode }) {
      return (
        <SessionServiceContext.Provider value={service}>
          <SessionDraftProvider>{children}</SessionDraftProvider>
        </SessionServiceContext.Provider>
      );
    }
    return render(
      <Wrapper>
        <Capture onRender={capture} />
      </Wrapper>,
    );
  }

  it("hydrates the draft from the persisted session, keeping source id / tour repeat / activity ids, without writing", async () => {
    const getSessionForEdit = newGetForEdit();
    getSessionForEdit.mockResolvedValue({ status: "OK", session: aSession() });
    let captured!: SessionDraftContextValue;
    renderWithService(makeService(getSessionForEdit), (value) => (captured = value));

    act(() => {
      captured.hydrateFromSession?.("session-42");
    });

    await waitFor(() => expect(captured.editStatus).toBe("ready"));
    expect(captured.draft.sourceSessionId).toBe("session-42");
    // Modèle unique des Circuits (10/11/2026) : le compte du Circuit est relu dans la structure générale.
    expect(captured.draft.structure?.elements.find((element) => element.kind === "CIRCUIT")).toMatchObject({ circuit: { repeatCount: 3 } });
    expect(captured.draft.exercises.map((e) => e.id)).toEqual(["act-1"]);
    expect(getSessionForEdit).toHaveBeenCalledWith("session-42");
    // T01-S10 (CE-T01-S10-06) : le brouillon réhydraté sert de référence à
    // la garde de sortie.
    expect(captured.hydratedBaseline).toEqual(captured.draft);
  });

  it("reports NOT_FOUND for an unknown id and never leaves a demo draft", async () => {
    const getSessionForEdit = newGetForEdit();
    getSessionForEdit.mockResolvedValue({ status: "NOT_FOUND" });
    let captured!: SessionDraftContextValue;
    renderWithService(makeService(getSessionForEdit), (value) => (captured = value));

    act(() => {
      captured.hydrateFromSession?.("nope");
    });

    await waitFor(() => expect(captured.editStatus).toBe("not-found"));
    expect(captured.draft).toEqual(createEmptyDraft());
  });

  it("reports ARCHIVED for an archived session that cannot be read", async () => {
    const getSessionForEdit = newGetForEdit();
    getSessionForEdit.mockResolvedValue({ status: "ARCHIVED" });
    const getSessionForConsultation = jest.fn(async () => null);
    let captured!: SessionDraftContextValue;
    renderWithService({ getSessionForEdit, getSessionForConsultation } as unknown as SessionService, (value) => (captured = value));

    act(() => {
      captured.hydrateFromSession?.("archived-1");
    });

    await waitFor(() => expect(captured.editStatus).toBe("archived"));
    expect(getSessionForConsultation).toHaveBeenCalledWith("archived-1");
  });

  it("recette E (e5-12) : an archived session is rehydrated for read-only consultation", async () => {
    const getSessionForEdit = newGetForEdit();
    getSessionForEdit.mockResolvedValue({ status: "ARCHIVED" });
    const getSessionForConsultation = jest.fn(async () => aSession({ id: "archived-1", name: "Séance archivée" }));
    let captured!: SessionDraftContextValue;
    renderWithService({ getSessionForEdit, getSessionForConsultation } as unknown as SessionService, (value) => (captured = value));

    act(() => {
      captured.hydrateFromSession?.("archived-1");
    });

    await waitFor(() => expect(captured.editStatus).toBe("consulting"));
    expect(captured.draft.name).toBe("Séance archivée");
    expect(captured.draft.sourceSessionId).toBe("archived-1");
  });

  it("autres remarques du 17/12/2026, c : une Séance active ouverte avec consult s’ouvre en consultation seule ; sans, en modification", async () => {
    const getSessionForEdit = newGetForEdit();
    getSessionForEdit.mockResolvedValue({ status: "OK", session: aSession() });
    let captured!: SessionDraftContextValue;
    renderWithService({ getSessionForEdit } as unknown as SessionService, (value) => (captured = value));
    act(() => {
      captured.hydrateFromSession?.("session-1", { consult: true });
    });
    await waitFor(() => expect(captured.editStatus).toBe("consulting"));
    act(() => {
      captured.hydrateFromSession?.("session-2");
    });
    await waitFor(() => expect(captured.editStatus).toBe("ready"));
  });

  it("reports error on a technical failure and retryHydration re-runs the load", async () => {
    const getSessionForEdit = newGetForEdit();
    getSessionForEdit.mockRejectedValueOnce(new Error("db down"));
    getSessionForEdit.mockResolvedValueOnce({ status: "OK", session: aSession() });
    let captured!: SessionDraftContextValue;
    renderWithService(makeService(getSessionForEdit), (value) => (captured = value));

    act(() => {
      captured.hydrateFromSession?.("session-42");
    });
    await waitFor(() => expect(captured.editStatus).toBe("error"));

    act(() => {
      captured.retryHydration?.();
    });
    await waitFor(() => expect(captured.editStatus).toBe("ready"));
    expect(getSessionForEdit).toHaveBeenCalledTimes(2);
  });

  it("ignores the stale response of a superseded id (no draft contamination)", async () => {
    const getSessionForEdit = newGetForEdit();
    let resolveFirst!: (r: LoadSessionForEditResult) => void;
    getSessionForEdit.mockImplementationOnce(
      () => new Promise<LoadSessionForEditResult>((resolve) => (resolveFirst = resolve)),
    );
    getSessionForEdit.mockResolvedValueOnce({
      status: "OK",
      session: aSession({ id: "session-99", name: "La bonne" }),
    });
    let captured!: SessionDraftContextValue;
    renderWithService(makeService(getSessionForEdit), (value) => (captured = value));

    act(() => {
      captured.hydrateFromSession?.("session-42");
    });
    act(() => {
      captured.hydrateFromSession?.("session-99");
    });
    await waitFor(() => expect(captured.draft.sourceSessionId).toBe("session-99"));

    // La réponse tardive de session-42 arrive : elle ne doit rien écraser.
    await act(async () => {
      resolveFirst({ status: "OK", session: aSession({ id: "session-42", name: "La périmée" }) });
    });
    expect(captured.draft.sourceSessionId).toBe("session-99");
    expect(captured.editStatus).toBe("ready");
  });

  it("falls back to error when no SessionService is available", async () => {
    let captured!: SessionDraftContextValue;
    render(
      <SessionDraftProvider>
        <Capture onRender={(value) => (captured = value)} />
      </SessionDraftProvider>,
    );

    act(() => {
      captured.hydrateFromSession?.("session-42");
    });
    await waitFor(() => expect(captured.editStatus).toBe("error"));
  });
});

/**
 * V2-PRE-2 (plan §6.1/§6.3/§7, D-004/D-213, T18/T19) : un nouveau brouillon
 * de création reçoit Compte à rebours initial et Fin de séance depuis la
 * valeur COURANTE du Profil — jamais rederivée ensuite (« sans
 * rétroactivité »). `creationBaseline` expose ce brouillon réellement créé.
 */
describe("SessionDraftProvider — initialisation depuis le Profil (V2-PRE-2, D-213)", () => {
  function fakeProfileService(getProfile: () => Promise<Profile>): ProfileService {
    return { getProfile } as unknown as ProfileService;
  }

  function renderWithProfile(
    profileService: ProfileService,
    capture: (value: SessionDraftContextValue) => void,
  ) {
    function Wrapper({ children }: { children: ReactNode }) {
      return (
        <ProfileServiceContext.Provider value={profileService}>
          <SessionDraftProvider>{children}</SessionDraftProvider>
        </ProfileServiceContext.Provider>
      );
    }
    return render(
      <Wrapper>
        <Capture onRender={capture} />
      </Wrapper>,
    );
  }

  it("initializes a fresh creation draft's Compte à rebours initial / Fin de séance from the Profile's current values, and exposes them via creationBaseline", async () => {
    const profile = {
      ...createDefaultProfile("singleton", "2026-01-01T00:00:00.000Z"),
      sessionInitialCountdownSecondsDefault: 20,
      sessionFinalPhaseSecondsDefault: 15,
    };
    let captured!: SessionDraftContextValue;
    renderWithProfile(fakeProfileService(async () => profile), (value) => (captured = value));

    await waitFor(() => expect(captured.draft.initialCountdownSeconds).toBe(20));
    expect(captured.draft.finalPhaseSeconds).toBe(15);
    expect(captured.creationBaseline?.initialCountdownSeconds).toBe(20);
    expect(captured.creationBaseline?.finalPhaseSeconds).toBe(15);
  });

  it("never re-applies the Profile's values to a draft already modified by the user (no retroactivity)", async () => {
    let resolveProfile!: (profile: Profile) => void;
    const profileService = fakeProfileService(
      () => new Promise<Profile>((resolve) => (resolveProfile = resolve)),
    );
    let captured!: SessionDraftContextValue;
    renderWithProfile(profileService, (value) => (captured = value));

    act(() => {
      captured.updateDraft({ name: "Déjà modifié" });
    });

    await act(async () => {
      resolveProfile({
        ...createDefaultProfile("singleton", "2026-01-01T00:00:00.000Z"),
        sessionInitialCountdownSecondsDefault: 99,
        sessionFinalPhaseSecondsDefault: 88,
      });
      await Promise.resolve();
    });

    expect(captured.draft.name).toBe("Déjà modifié");
    expect(captured.draft.initialCountdownSeconds).not.toBe(99);
  });

  it("falls back to the Domain's canonical constants when no ProfileService is available (T19)", () => {
    let captured!: SessionDraftContextValue;
    render(
      <SessionDraftProvider>
        <Capture onRender={(value) => (captured = value)} />
      </SessionDraftProvider>,
    );

    expect(captured.draft).toEqual(createEmptyDraft());
    expect(captured.creationBaseline).toEqual(createEmptyDraft());
  });
});
