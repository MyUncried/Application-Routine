import { act, fireEvent, render, screen, within } from "@testing-library/react-native";
import { describe, expect, it, jest } from "@jest/globals";
import { StyleSheet } from "react-native";

import * as filterSheetRelay from "@/features/activities/filterSheetRelay";
import { PlanningSelection } from "@/features/planning/PlanningSelection";
import { EMPTY_SESSION_FILTERS } from "@/features/sessions/sessionCatalogueFilters";
import type { SessionCatalogueProjection } from "@/features/sessions/sessionCatalogueProjection";
import { CONTEXT_BAND_FADE_HEIGHT } from "@/shared/ui/ScreenShell";
import { TestSafeAreaProvider } from "@/shared/ui/TestSafeAreaProvider";
import { expectNoCardMotion, listFadeKey } from "@/test-utils/listFade";

/**
 * « Catalogue des séances » de la planification — recette du 17/11/2026 : case ronde, numéro d'ordre de sélection en
 * blanc sur fond bleu ; durée sur la troisième ligne de la carte.
 */

const mockPush = jest.fn();
jest.mock("expo-router", () => ({ useRouter: () => ({ push: mockPush, back: jest.fn() }) }));

const projection = (id: string, name: string): SessionCatalogueProjection =>
  ({
    id,
    name,
    status: "ACTIVE",
    duration: { kind: "EXACT", seconds: 600 },
    forTimeBound: false,
    categories: [],
    visual: { kind: "FORMAT", format: "TABATA" },
    mosaic: [],
    movementNames: [],
    formatNames: [],
    circuitCount: 1,
    exerciseCount: 2,
    incomplete: false,
    toVerify: false,
  }) as unknown as SessionCatalogueProjection;

describe("PlanningSelection", () => {
  // Hermann, 27/12/2026 (« A ») : Format réel — une séance est retenue si un de ses mouvements est joué dans un format choisi.
  it("filtre Format : HIIT choisi → seules les séances dont un mouvement est en HIIT restent", async () => {
    const sheet = jest.spyOn(filterSheetRelay, "requestFilterSheet");
    const withFormat = (id: string, name: string, format: string) =>
      ({ ...projection(id, name), movements: [{ key: `${id}-m`, name: "m", volume: null, image: null, format }] }) as unknown as SessionCatalogueProjection;
    render(
      <TestSafeAreaProvider>
        <PlanningSelection
          sessions={[withFormat("a", "Alpha", "HIIT"), withFormat("b", "Bravo", "FREE")]}
          loading={false}
          failed={false}
          initial={[]}
          onCancel={jest.fn()}
          onValidate={jest.fn()}
        />
      </TestSafeAreaProvider>,
    );
    const opened = listFadeKey("planning-selection-list-fade");
    fireEvent.press(screen.getByTestId("catalogue-filter-action"));
    const request = sheet.mock.calls.at(-1)![0];
    if (request.kind !== "sessions") throw new Error(request.kind);
    await act(async () => {
      request.onApply({ ...EMPTY_SESSION_FILTERS, movementFormats: new Set(["HIIT"]) }, ["HIIT"]);
    });
    sheet.mockRestore();
    expect(within(screen.getByTestId("planning-selection-list")).queryAllByTestId(/^planning-selection-[ab]$/).map((node) => node.props.testID)).toEqual(["planning-selection-a"]);
    // Règle « Animation des listes » (Hermann, 27/12/2026) : changement d'ensemble = un seul fondu commun, aucune carte animée.
    expect(listFadeKey("planning-selection-list-fade")).not.toBe(opened);
    expectNoCardMotion("planning-selection-list-fade", /^planning-selection-[ab]$/);
  });

  it("numérote les séances cochées dans l'ordre de sélection ; décocher renumérote", () => {
    const onValidate = jest.fn();
    render(
      <TestSafeAreaProvider>
        <PlanningSelection
          sessions={[projection("a", "Alpha"), projection("b", "Bravo"), projection("c", "Charlie")]}
          loading={false}
          failed={false}
          initial={[]}
          onCancel={jest.fn()}
          onValidate={onValidate}
        />
      </TestSafeAreaProvider>,
    );
    fireEvent.press(screen.getByTestId("planning-selection-c"));
    fireEvent.press(screen.getByTestId("planning-selection-a"));
    expect(screen.getByTestId("planning-selection-c-checked")).toHaveTextContent("1");
    expect(screen.getByTestId("planning-selection-a-checked")).toHaveTextContent("2");
    fireEvent.press(screen.getByTestId("planning-selection-c"));
    expect(screen.getByTestId("planning-selection-a-checked")).toHaveTextContent("1");
    fireEvent.press(screen.getByTestId("screen-header-validate"));
    expect(onValidate).toHaveBeenCalledWith(["a"]);
  });

  it("« Changer » : les séances choisies sont figées au-dessus de la liste, dans l'ordre ; décocher les rend à la liste", () => {
    render(
      <TestSafeAreaProvider>
        <PlanningSelection
          sessions={[projection("a", "Alpha"), projection("b", "Bravo"), projection("c", "Charlie")]}
          loading={false}
          failed={false}
          initial={["c", "a"]}
          onCancel={jest.fn()}
          onValidate={jest.fn()}
        />
      </TestSafeAreaProvider>,
    );
    const pinnedIds = () =>
      within(screen.getByTestId("planning-selection-pinned"))
        .queryAllByTestId(/^planning-selection-[abc]$/)
        .map((node) => node.props.testID as string);
    expect(pinnedIds()).toEqual(["planning-selection-c", "planning-selection-a"]);
    expect(within(screen.getByTestId("planning-selection-list")).queryAllByTestId(/^planning-selection-[abc]$/).map((node) => node.props.testID)).toEqual(["planning-selection-b"]);
    fireEvent.press(screen.getByTestId("planning-selection-c"));
    expect(pinnedIds()).toEqual(["planning-selection-a"]);
    fireEvent.press(screen.getByTestId("planning-selection-a"));
    expect(screen.queryByTestId("planning-selection-pinned")).toBeNull();
  });

  // Recette du 25/12/2026 (Hermann : « quand on sélectionne une ou plusieurs séances, on voit encore des séances défiler dans un espace
  // entre les séances sélectionnées et la zone de contexte »). Une suite verte ne valide pas le rendu.
  it("zone figée opaque jusque sous la part fondue de la zone de contexte ; séances toujours à 8 sous la zone", () => {
    render(
      <TestSafeAreaProvider>
        <PlanningSelection sessions={[projection("a", "Alpha"), projection("b", "Bravo")]} loading={false} failed={false} initial={["a"]} onCancel={jest.fn()} onValidate={jest.fn()} />
      </TestSafeAreaProvider>,
    );
    const style = StyleSheet.flatten(screen.getByTestId("planning-selection-pinned").props.style);
    expect(style.marginTop).toBe(-CONTEXT_BAND_FADE_HEIGHT);
    expect(style.paddingTop).toBe(CONTEXT_BAND_FADE_HEIGHT + 8);
    expect(style.backgroundColor).toEqual(expect.any(String));
    expect(style.backgroundColor).not.toBe("transparent");
  });
});

describe("PlanningSelection — photo d'une séance (Hermann, 14/12/2026)", () => {
  it("toucher une image de la mosaïque ouvre la séance en lecture seule (17/12/2026, c), sans cocher la séance ; le reste de la carte coche", () => {
    mockPush.mockClear();
    const withPhotos = {
      ...projection("a", "Alpha"),
      mosaic: [
        { key: "mvt-squat", uri: "file:///squat.jpg", isVideo: false, view: null },
        { key: "occurrence:x", uri: "file:///old.jpg", isVideo: false, view: null },
      ],
    } as SessionCatalogueProjection;
    render(
      <TestSafeAreaProvider>
        <PlanningSelection sessions={[withPhotos]} loading={false} failed={false} initial={[]} onCancel={jest.fn()} onValidate={jest.fn()} />
      </TestSafeAreaProvider>,
    );
    fireEvent.press(screen.getByTestId("session-card-a-mosaic-cell-0"));
    // Autres remarques du 17/12/2026, c : la Séance en consultation seule. [Fiche du Mouvement — remplacé.]
    expect(mockPush).toHaveBeenCalledWith({ pathname: "/composition", params: { sessionId: "a", consult: "1", presentation: "modal" } });
    expect(screen.getByTestId("planning-selection-a-unchecked")).toBeTruthy();
    // Ancienne occurrence sans Mouvement : pas de fiche.
    expect(screen.getByTestId("session-card-a-mosaic-cell-1").props.onClick).toBeUndefined();
    fireEvent.press(screen.getByTestId("planning-selection-a"));
    expect(screen.getByTestId("planning-selection-a-checked")).toBeTruthy();
    expect(mockPush).toHaveBeenCalledTimes(1);
  });
});
