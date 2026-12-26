import { act, fireEvent, render } from "@testing-library/react-native";
import { describe, expect, it, jest } from "@jest/globals";
import { StyleSheet } from "react-native";

import type { Routine } from "@/domain/planning/Routine";
import type { RoutineFilterChoice } from "@/features/planning/RoutineFilterSheet";
import { attachChoiceDimmed, ProgramAttachSheet } from "@/features/programs/ProgramAttachSheet";
import type { AttachChoice, ProgramService } from "@/features/programs/ProgramService";
import { pendingBoundedRoutineEdit, releaseBoundedRoutineEdit, takeProgramRoutineEdit, type AttachedRoutine, type ProgramRoutineChange } from "@/features/programs/programSheetRelay";
import { colors } from "@/shared/ui/tokens";

/**
 * Contre-recette du 23/11/2026 (c) — modale de rattachement d'un programme : la date d'une carte ouvre la planification en
 * modification ; le cadre est grisé si aucun créneau n'est disponible sur la période. La carte elle-même (`JournalRoutineCard`)
 * n'est pas exercée ici : recette sur iPhone nécessaire.
 */

type SheetProps = {
  readonly choices: readonly RoutineFilterChoice[];
  readonly onPressDate?: (choice: RoutineFilterChoice) => void;
  readonly dimmed?: (choice: RoutineFilterChoice) => boolean;
  readonly onValidate?: (ids: readonly string[]) => void;
};
const mockSheetProps: SheetProps[] = [];
jest.mock("@/features/planning/RoutineFilterSheet", () => ({
  RoutineFilterSheet: (props: SheetProps) => {
    mockSheetProps.push(props);
    return null;
  },
}));
jest.mock("@/features/sessions/useSessionCatalogue", () => ({
  useSessionCatalogue: () => ({ state: { status: "loading" }, reload: () => undefined }),
}));
jest.mock("expo-router", () => ({
  useFocusEffect: (effect: () => (() => void) | void) => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    (require("react") as typeof import("react")).useEffect(effect, []);
  },
}));

const routine = (id: string): Routine => ({ id, name: id }) as unknown as Routine;
const choice = (id: string, inside: number, outside: number, before = 0): AttachChoice =>
  ({ routine: routine(id), upcoming: inside + outside, period: { inside, outside, before } }) as AttachChoice;

describe("ProgramAttachSheet — contre-recette du 23/11/2026 (c)", () => {
  it("cadre grisé sans créneau sur la période", () => {
    expect(attachChoiceDimmed(choice("a", 0, 3))).toBe(true);
    expect(attachChoiceDimmed(choice("b", 0, 0))).toBe(true);
    expect(attachChoiceDimmed(choice("c", 2, 0))).toBe(false);
  });

  it("la date d'une carte ouvre la routine en modification ; grisé transmis à la modale partagée", async () => {
    const choices = [choice("a", 0, 2), choice("b", 4, 0)];
    const service = { attachChoices: jest.fn(async () => choices) } as unknown as ProgramService;
    const onEditRoutine = jest.fn();
    render(
      <ProgramAttachSheet
        service={service}
        request={{ kind: "attach", period: { start: "2030-08-01", end: "2030-09-30" }, excluded: new Set(), released: new Set(), programId: "p1", onRoutineChange: () => undefined, onAttach: () => undefined }}
        onClose={() => undefined}
        onEditRoutine={onEditRoutine}
      />,
    );
    await act(async () => {
      await Promise.resolve();
    });
    const props = mockSheetProps[mockSheetProps.length - 1]!;
    expect(props.choices).toEqual(choices);
    props.onPressDate?.(choices[1]!);
    expect(onEditRoutine).toHaveBeenCalledWith("b");
    expect(props.dimmed?.(choices[0]!)).toBe(true);
    expect(props.dimmed?.(choices[1]!)).toBe(false);
  });
});

describe("ProgramAttachSheet — lot 2 des programmes (D-635)", () => {
  const PERIOD = { start: "2030-08-01", end: "2030-09-30" } as const;
  async function open(choices: readonly AttachChoice[], extra: Partial<ProgramService> = {}) {
    const attached: (readonly AttachedRoutine[])[] = [];
    const changes: ProgramRoutineChange[] = [];
    const onClose = jest.fn();
    const onEditRoutine = jest.fn();
    const service = { attachChoices: jest.fn(async () => choices), ...extra } as unknown as ProgramService;
    const view = render(
      <ProgramAttachSheet
        service={service}
        request={{ kind: "attach", period: PERIOD, excluded: new Set(), released: new Set(), programId: "p1", onRoutineChange: (change) => changes.push(change), onAttach: (list) => attached.push(list) }}
        onClose={onClose}
        onEditRoutine={onEditRoutine}
      />,
    );
    await act(async () => {
      await Promise.resolve();
    });
    return { view, attached, changes, onClose, onEditRoutine, props: mockSheetProps[mockSheetProps.length - 1]! };
  }

  it("B04, B05, O6 : débordement des deux côtés — « Ajuster les dates » / « Annuler », nombres séparés ; Ajuster rend la routine avec la période", async () => {
    const { view, attached, onClose, props } = await open([choice("c", 2, 3, 1)]);
    act(() => props.onValidate?.(["c"]));
    expect(view.getByText("3 créneaux sont en dehors de la période de ce programme")).toBeTruthy();
    expect(view.getByText("1 avant le début, 2 après la fin")).toBeTruthy();
    expect(view.queryByText("Les garder dans le calendrier")).toBeNull();
    fireEvent.press(view.getByTestId("program-attach-outside-cancel"));
    expect(attached).toEqual([]);
    act(() => props.onValidate?.(["c"]));
    fireEvent.press(view.getByTestId("program-attach-outside-confirm"));
    expect(attached).toEqual([[{ routine: routine("c"), period: PERIOD }]]);
    expect(onClose).toHaveBeenCalled();
  });

  it("B21 : aucune séance dans la période — « Modifier les dates » ouvre la planification bornée ; l'enregistrement rattache", async () => {
    const routinesByIds = jest.fn(async () => [routine("a")]);
    const { view, attached, onClose, onEditRoutine, props } = await open([choice("a", 0, 2)], { routinesByIds } as unknown as Partial<ProgramService>);
    act(() => props.onValidate?.(["a"]));
    expect(view.getByText("Aucune séance de cette routine ne tombe dans le programme")).toBeTruthy();
    // Recette du lot 2 (11/12/2026) : « Modifier les dates » en bleu (action non destructive).
    expect(StyleSheet.flatten(view.getByTestId("program-attach-none-confirm").props.style).backgroundColor).toBe(colors.primary);
    fireEvent.press(view.getByTestId("program-attach-none-confirm"));
    expect(onEditRoutine).toHaveBeenCalledWith("a");
    const bounded = pendingBoundedRoutineEdit("a");
    expect(bounded?.period).toEqual(PERIOD);
    await act(async () => {
      bounded?.onSaved();
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(attached).toEqual([[{ routine: routine("a"), period: PERIOD }]]);
    expect(onClose).toHaveBeenCalled();
    releaseBoundedRoutineEdit("a");
    expect(pendingBoundedRoutineEdit("a")).toBeNull();
    takeProgramRoutineEdit("a");
  });

  it("D-716 (26/12/2026) : « Modifier les dates » — la coche de la planification valide la routine dans le brouillon du programme et la rattache, sans écriture", async () => {
    const { view, attached, changes, onClose, props } = await open([choice("a", 0, 2)]);
    act(() => props.onValidate?.(["a"]));
    fireEvent.press(view.getByTestId("program-attach-none-confirm"));
    const editing = takeProgramRoutineEdit("a");
    expect(editing?.programId).toBe("p1");
    const shown = { ...routine("a"), startDate: "2030-08-04" };
    const change: ProgramRoutineChange = { routineId: "a", isNew: false, draft: shown, routine: shown, levels: null, cycleLevels: false, keptCollisions: [] };
    act(() => editing?.onValidate(change));
    expect(changes).toEqual([change]);
    expect(attached).toEqual([[{ routine: shown, period: PERIOD }]]);
    expect(onClose).toHaveBeenCalled();
    releaseBoundedRoutineEdit("a");
  });
});
