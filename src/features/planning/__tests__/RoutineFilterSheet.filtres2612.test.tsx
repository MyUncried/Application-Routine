import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { describe, expect, it, jest } from "@jest/globals";

import type { ReferentialService } from "@/features/reference-data/ReferentialService";
import { ReferentialServiceContext } from "@/features/reference-data/ReferentialServiceContext";
import { SPECIALTIES } from "@/domain/catalogue/dimensionReferentials";
import { matchesRoutineFilter, routineClassificationKeys } from "@/features/planning/RoutineFilterSheet";
import { EMPTY_SESSION_FILTERS, classificationKey, type MovementClassificationKeys, type SessionCatalogueFilters } from "@/features/sessions/sessionCatalogueFilters";
import type { SessionCatalogueProjection } from "@/features/sessions/sessionCatalogueProjection";
import { SessionFilterSheet } from "@/features/sessions/SessionFilterSheet";
import { TestSafeAreaProvider } from "@/shared/ui/TestSafeAreaProvider";

/**
 * Recette du 26/12/2026 (Hermann, Agenda, filtre par routines, filtres) : « retirer l'option étiquette et l'option actives, les séances
 * actives sont filtrées par défaut (on n'affiche pas les séances archivées) » ; « Format : remplacer les symboles carrés par des
 * pastilles ; activer ce filtre » ; « ajouter les options de filtre : spécialité, famille gestuelle, matériel ».
 */

const kodjo = (id: string, label: string) => ({ catalogueId: "kodjo", id, label });

jest.mock("@/features/catalogue/importedMovements", () => ({
  importedMovementEquipment: async () => new Map([["m-import", "Kettlebell"]]),
  importedMovementClassifications: async () => ({
    byMovement: new Map(),
    options: { specialties: [kodjo("kine", "Kinésithérapie")], gesturalFamilies: [kodjo("squat", "Squat")], anatomicalTargets: [], clinicalProblems: [] },
  }),
}));

function renderSheet(filters: SessionCatalogueFilters = EMPTY_SESSION_FILTERS, programs?: readonly { readonly id: string; readonly name: string }[]) {
  const onApply = jest.fn();
  const referentials = {
    listCategories: jest.fn(async () => []),
    listBodyZones: jest.fn(async () => []),
    listLabels: jest.fn(async () => []),
    listEquipment: jest.fn(async () => [{ id: "e1", name: "Élastique", isActive: true }]),
  } as unknown as ReferentialService;
  render(
    <TestSafeAreaProvider>
      <ReferentialServiceContext.Provider value={referentials}>
        <SessionFilterSheet native={{}} routines {...(programs !== undefined ? { programs } : {})} filters={filters} onApply={onApply} onClose={jest.fn()} />
      </ReferentialServiceContext.Provider>
    </TestSafeAreaProvider>,
  );
  return { onApply };
}

async function flush() {
  await act(async () => {
    for (let index = 0; index < 6; index += 1) await Promise.resolve();
  });
}

const session = (over: Partial<SessionCatalogueProjection>): SessionCatalogueProjection =>
  ({
    id: "s",
    status: "ACTIVE",
    labelId: null,
    categories: [],
    bodyZoneIds: [],
    format: "FREE",
    movements: [],
    equipmentNames: [],
    ...over,
  }) as unknown as SessionCatalogueProjection;

const movement = (key: string, format: "EMOM" | "FOR_TIME" | "FREE") => ({ key, name: key, volume: null, image: null, format });

describe("Recette du 26/12/2026 — filtres du filtre par routine de l'Agenda", () => {
  it("sans Statut ni Étiquettes ; Format en pastilles toutes sélectionnables, puis Spécialités, Familles gestuelles, Matériel", async () => {
    renderSheet();
    await flush();
    const order = screen.getAllByTestId(/^session-filter-section-[A-Z_]+$/).map((node) => node.props.testID);
    expect(order).toEqual([
      "session-filter-section-CATEGORIES",
      "session-filter-section-BODY_ZONES",
      "session-filter-section-FORMAT",
      "session-filter-section-SPECIALTIES",
      "session-filter-section-GESTURAL_FAMILIES",
      "session-filter-section-EQUIPMENT",
    ]);
    fireEvent.press(screen.getByTestId("session-filter-section-FORMAT-toggle"));
    const emom = screen.getByTestId("session-filter-format-EMOM");
    expect(emom.props.accessibilityState).toEqual({ checked: false, disabled: false });
    expect(screen.getByText("Libre")).toBeTruthy();
    fireEvent.press(screen.getByTestId("session-filter-section-EQUIPMENT-toggle"));
    expect(screen.getByText("Élastique")).toBeTruthy();
    expect(screen.getByText("Kettlebell")).toBeTruthy();
  });

  it("✓ transmet le format, la spécialité, la famille gestuelle et le matériel choisis, avec leurs libellés", async () => {
    const { onApply } = renderSheet();
    await flush();
    fireEvent.press(screen.getByTestId("session-filter-section-FORMAT-toggle"));
    fireEvent.press(screen.getByTestId("session-filter-format-EMOM"));
    fireEvent.press(screen.getByTestId("session-filter-section-SPECIALTIES-toggle"));
    fireEvent.press(screen.getByTestId("session-filter-specialty-kinesitherapie"));
    fireEvent.press(screen.getByTestId("session-filter-section-GESTURAL_FAMILIES-toggle"));
    fireEvent.press(screen.getByTestId("session-filter-family-squat"));
    fireEvent.press(screen.getByTestId("session-filter-section-EQUIPMENT-toggle"));
    fireEvent.press(screen.getByTestId("session-filter-equipment-Kettlebell"));
    fireEvent.press(screen.getByTestId("session-filter-apply"));
    const [filters, labels] = onApply.mock.calls[0] as [SessionCatalogueFilters, string[]];
    expect([...(filters.movementFormats ?? [])]).toEqual(["EMOM"]);
    expect([...(filters.specialties ?? [])]).toEqual(["kinesitherapie"]);
    expect([...(filters.gesturalFamilies ?? [])]).toEqual([classificationKey(kodjo("squat", ""))]);
    expect([...(filters.equipment ?? [])]).toEqual(["Kettlebell"]);
    expect(labels).toEqual(["EMOM", "Kinésithérapie", "Squat", "Kettlebell"]);
  });

  it("une routine est retenue si l'une de ses séances actives répond à tous les critères ; les séances archivées ne comptent pas", () => {
    const classifications = new Map<string, MovementClassificationKeys>([
      ["m-squat", { specialties: new Set(["kinesitherapie"]), gesturalFamilies: new Set([classificationKey(kodjo("squat", ""))]) }],
    ]);
    const emom = session({ movements: [movement("m-squat", "EMOM")], equipmentNames: ["Kettlebell"] });
    const archived = session({ status: "ARCHIVED", movements: [movement("m-squat", "FOR_TIME")] });
    const free = session({ movements: [movement("m-autre", "FREE")] });
    const with_ = (over: Partial<SessionCatalogueFilters>) => ({ ...EMPTY_SESSION_FILTERS, ...over });

    expect(matchesRoutineFilter([archived], EMPTY_SESSION_FILTERS, classifications)).toBe(true);
    expect(matchesRoutineFilter([emom, free], with_({ movementFormats: new Set(["EMOM"]) }), classifications)).toBe(true);
    expect(matchesRoutineFilter([free], with_({ movementFormats: new Set(["EMOM"]) }), classifications)).toBe(false);
    expect(matchesRoutineFilter([free], with_({ movementFormats: new Set(["FREE"]) }), classifications)).toBe(true);
    expect(matchesRoutineFilter([archived], with_({ movementFormats: new Set(["FOR_TIME"]) }), classifications)).toBe(false);
    expect(matchesRoutineFilter([emom], with_({ specialties: new Set(["kinesitherapie"]) }), classifications)).toBe(true);
    expect(matchesRoutineFilter([free], with_({ gesturalFamilies: new Set([classificationKey(kodjo("squat", ""))]) }), classifications)).toBe(false);
    expect(matchesRoutineFilter([emom], with_({ equipment: new Set(["Kettlebell"]), movementFormats: new Set(["EMOM"]) }), classifications)).toBe(true);
    expect(matchesRoutineFilter([emom], with_({ equipment: new Set(["Élastique"]) }), classifications)).toBe(false);
  });
});

// Hermann, 27/12/2026 (« Faut-il afficher les 18 spécialités […] dans le filtre par routine de l'Agenda ? » — « Oui »).
describe("Hermann, 27/12/2026 — Spécialité du filtre par routine : les 18, par la correspondance des catalogues", () => {
  // D-734, compléments (02/01/2027) : 19 spécialités en 5 familles. [18 en 4 familles — remplacé.]
  it("section Spécialité : les 19 spécialités, dans l'ordre des 5 familles, comme dans les catalogues ; plus de libellé importé brut", async () => {
    renderSheet();
    await flush();
    fireEvent.press(screen.getByTestId("session-filter-section-SPECIALTIES-toggle"));
    const chips = screen.getAllByTestId(/^session-filter-specialty-/).map((node) => node.props.testID as string).filter((id) => !id.endsWith("-label") && !id.startsWith("session-filter-specialty-group-")); // titres de famille (D-732, 31/12/2026)
    expect(chips).toEqual(SPECIALTIES.map((value) => `session-filter-specialty-${value.id}`));
    expect(chips).toHaveLength(19);
    expect(screen.getByText("Cross-training")).toBeTruthy();
    expect(screen.queryByText("CrossFit")).toBeNull();
  });

  it("une routine dont un mouvement porte CrossFit est trouvée sous Cross-training ; HYROX sous Hyrox, Stretching sous Postural & Dos", () => {
    const classifications = routineClassificationKeys(
      new Map([
        ["m-cf", { specialties: [kodjo("crossfit", "CrossFit")], gesturalFamilies: [], anatomicalTargets: [], clinicalProblems: [] }],
        ["m-hx", { specialties: [kodjo("hyrox", "HYROX"), kodjo("stretching", "Stretching")], gesturalFamilies: [], anatomicalTargets: [], clinicalProblems: [] }],
        ["m-x", { specialties: [kodjo("inconnue", "Inconnue")], gesturalFamilies: [], anatomicalTargets: [], clinicalProblems: [] }],
      ]),
    );
    const with_ = (ids: string[]) => ({ ...EMPTY_SESSION_FILTERS, specialties: new Set(ids) });
    const crossfit = session({ movements: [movement("m-cf", "EMOM")] });
    const hyrox = session({ movements: [movement("m-hx", "FREE")] });
    const unknown = session({ movements: [movement("m-x", "FREE")] });
    expect(matchesRoutineFilter([crossfit], with_(["cross-training"]), classifications)).toBe(true);
    expect(matchesRoutineFilter([hyrox], with_(["cross-training"]), classifications)).toBe(false);
    expect(matchesRoutineFilter([hyrox], with_(["hyrox"]), classifications)).toBe(true);
    expect(matchesRoutineFilter([hyrox], with_(["postural-dos"]), classifications)).toBe(true);
    expect(matchesRoutineFilter([crossfit, hyrox], with_(["yoga", "cross-training"]), classifications)).toBe(true);
    // Valeur sans correspondance : ignorée, comme dans les catalogues.
    expect([...(classifications.get("m-x")?.specialties ?? [])]).toEqual([]);
    expect(matchesRoutineFilter([unknown], with_(["cross-training"]), classifications)).toBe(false);
  });
});

// Hermann, 27/12/2026 : « Tu peux lancer la saisie manuelle des spécialités des mouvements personnels dans la fiche mouvement. »
describe("Hermann, 27/12/2026 — filtre par routine : spécialités saisies des mouvements personnels", () => {
  it("une routine dont une séance contient un mouvement personnel de spécialité Yoga est trouvée sous Yoga ; importé inchangé", () => {
    const classifications = routineClassificationKeys(
      new Map([["m-cf", { specialties: [kodjo("crossfit", "CrossFit")], gesturalFamilies: [kodjo("squat", "Squat")], anatomicalTargets: [], clinicalProblems: [] }]]),
      new Map([["m-perso", ["yoga", "pilates"]]]),
    );
    const with_ = (ids: string[]) => ({ ...EMPTY_SESSION_FILTERS, specialties: new Set(ids) });
    const personal = session({ movements: [movement("m-perso", "FREE")] });
    const imported = session({ movements: [movement("m-cf", "FREE")] });
    expect([...(classifications.get("m-perso")?.specialties ?? [])]).toEqual(["yoga", "pilates"]);
    expect(matchesRoutineFilter([personal], with_(["yoga"]), classifications)).toBe(true);
    expect(matchesRoutineFilter([personal], with_(["hyrox"]), classifications)).toBe(false);
    expect(matchesRoutineFilter([imported], with_(["cross-training"]), classifications)).toBe(true);
    expect([...(classifications.get("m-cf")?.gesturalFamilies ?? [])]).toEqual([classificationKey(kodjo("squat", "Squat"))]);
  });
});

describe("Hermann, 26/12/2026 — critère « Programmes » (actifs) du filtre par routine de l'Agenda et de l'Historique", () => {
  const PROGRAMS = [
    { id: "p1", name: "Course" },
    { id: "p2", name: "Force" },
  ];

  it("section « Programmes » après les Zones corporelles, une pastille par programme proposé ; absente sans programme", async () => {
    renderSheet(EMPTY_SESSION_FILTERS, PROGRAMS);
    await flush();
    const order = screen.getAllByTestId(/^session-filter-section-[A-Z_]+$/).map((node) => node.props.testID);
    expect(order.slice(0, 4)).toEqual(["session-filter-section-CATEGORIES", "session-filter-section-BODY_ZONES", "session-filter-section-PROGRAMS", "session-filter-section-FORMAT"]);
    expect(screen.getByText("Programmes")).toBeTruthy();
    fireEvent.press(screen.getByTestId("session-filter-section-PROGRAMS-toggle"));
    expect(screen.getByText("Course")).toBeTruthy();
    expect(screen.getByText("Force")).toBeTruthy();
  });

  it("sans programme proposé : pas de section", async () => {
    renderSheet();
    await flush();
    expect(screen.queryByTestId("session-filter-section-PROGRAMS")).toBeNull();
  });

  it("✓ transmet les programmes choisis, avec leur nom ; section ouverte à la réouverture", async () => {
    const { onApply } = renderSheet(EMPTY_SESSION_FILTERS, PROGRAMS);
    await flush();
    fireEvent.press(screen.getByTestId("session-filter-section-PROGRAMS-toggle"));
    fireEvent.press(screen.getByTestId("session-filter-program-p2"));
    fireEvent.press(screen.getByTestId("session-filter-apply"));
    const [filters, labels] = onApply.mock.calls[0] as [SessionCatalogueFilters, string[]];
    expect([...(filters.programIds ?? [])]).toEqual(["p2"]);
    expect(labels).toEqual(["Force"]);
  });

  it("une routine est retenue si elle est rattachée à l'un des programmes choisis, avec les autres critères", () => {
    const classifications = new Map<string, MovementClassificationKeys>();
    const emom = session({ movements: [movement("m", "EMOM")] });
    const filters = { ...EMPTY_SESSION_FILTERS, programIds: new Set(["p1"]) };
    expect(matchesRoutineFilter([emom], filters, classifications, "p1")).toBe(true);
    expect(matchesRoutineFilter([emom], filters, classifications, "p2")).toBe(false);
    expect(matchesRoutineFilter([emom], filters, classifications, null)).toBe(false);
    expect(matchesRoutineFilter([], filters, classifications, "p1")).toBe(true);
    expect(matchesRoutineFilter([emom], { ...filters, movementFormats: new Set(["FREE"]) }, classifications, "p1")).toBe(false);
    expect(matchesRoutineFilter([emom], EMPTY_SESSION_FILTERS, classifications, null)).toBe(true);
  });
});
