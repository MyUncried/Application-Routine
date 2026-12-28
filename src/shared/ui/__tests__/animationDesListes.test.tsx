import { afterEach, beforeEach, describe, expect, it, jest } from "@jest/globals";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { useLayoutEffect, useState, type ReactElement } from "react";
import { AccessibilityInfo, StyleSheet, Text } from "react-native";
import * as Reanimated from "react-native-reanimated";

import { durationParameters } from "@/domain/activities/testing/executionParametersFixtures";
import type { Movement } from "@/domain/activities/Movement";
import type { Activity } from "@/domain/sessions/Session";
import { ActivityDefinitionService } from "@/features/activities/ActivityDefinitionService";
import { ActivityDefinitionServiceContext } from "@/features/activities/ActivityDefinitionServiceContext";
import { MovementCatalogueGrid } from "@/features/activities/MovementCatalogueGrid";
import { MovementCatalogueList } from "@/features/activities/MovementCatalogueList";
import { EMPTY_MOVEMENT_FILTERS, type MovementCatalogueFilters } from "@/features/activities/movementCatalogueView";
import { SessionCatalogueList } from "@/features/sessions/SessionCatalogueList";
import { projectSessionForCatalogue, type SessionCatalogueProjection } from "@/features/sessions/sessionCatalogueProjection";
import type { SessionService } from "@/features/sessions/SessionService";
import { SessionServiceContext } from "@/features/sessions/SessionServiceContext";
import { migrateDatabase } from "@/infrastructure/database/migrateDatabase";
import { SqliteMovementRepository } from "@/infrastructure/database/repositories/SqliteMovementRepository";
import { NodeSqliteDatabase } from "@/infrastructure/database/testing/NodeSqliteDatabase";
import { FadeOnKeyChange } from "@/shared/ui/Fade";
import { listContentKey } from "@/shared/ui/listContentKey";
import { MOTION_FADE_MS, MOTION_MOVE_MS } from "@/shared/ui/motion";
import { expectNoCardMotion, expectNoSearchFadeOut, expectSearchFadeIn, expectSearchFadeOut, expectSearchSlide, listFade, listFadeKey } from "@/test-utils/listFade";

/**
 * Règle permanente « Animation des listes » (`.claude/rules/animation-des-listes.md`) — décision de Hermann du 27/12/2026 : « oui » à
 * « Fondu commun quand le filtre ou la recherche change ; glissement réservé à l'ajout ou au retrait d'une seule carte (duplication,
 * archivage). Je l'appliquerais d'un coup aux listes des catalogues, de l'Agenda et du Journal » ; vidéo 23:51 (effacement du filtre
 * Spécialité, catalogue des Mouvements en liste) : « Je veux une bonne fois pour toute une transition standard. Ça change à chaque fois. »
 * Décisions du 28/12/2026 : « Il y a une réapparition du contenu. » (fondu qui démarrait après une première image nette) ; « La liste se
 * mets à jour sans fondu pendant la frappe, le cartes disparaissent;, et les autres remontent » (recherche animée carte par carte).
 * Jest ne joue aucune animation : on vérifie le fondu commun (clé, opacité au montage, durée) et les animations confiées aux cartes. Le
 * rendu réel se juge sur iPhone.
 */

jest.mock("@/infrastructure/media/VideoPoster", () => ({ generateVideoPoster: jest.fn(async () => null) }));
jest.mock("expo-crypto", () => ({ randomUUID: () => "uuid-copy" }));
// Le simulacre livré recrée chaque valeur partagée à chaque rendu (`useSharedValue` sans état) : ici, valeur gardée d'un rendu à
// l'autre, comme sur l'appareil — l'opacité du fondu et la phase de la recherche se lisent alors entre deux rendus.
jest.mock("react-native-reanimated/mock", () => {
  const reanimated = jest.requireActual<Record<string, unknown>>("react-native-reanimated/mock");
  const { useRef } = jest.requireActual<typeof import("react")>("react");
  const create = reanimated.useSharedValue as (mockInit: unknown) => unknown;
  return {
    ...reanimated,
    LayoutAnimationConfig: ({ children }: { children: unknown }) => children,
    useAnimatedKeyboard: () => ({ height: { value: 0, get: () => 0 }, state: { value: 0, get: () => 0 } }),
    useSharedValue: (mockInit: unknown) => {
      const ref = useRef<unknown>(null);
      if (ref.current === null) ref.current = create(mockInit);
      return ref.current;
    },
  };
});

describe("Clé commune des listes (`listContentKey`)", () => {
  it("ensembles sans ordre, recherche sans espaces de bord ; chaque critère change la clé", () => {
    const base = { statuses: new Set(["ACTIVE"]), categoryIds: new Set(["a", "b"]) };
    expect(listContentKey({ filters: base, query: " squat " })).toBe(listContentKey({ filters: { categoryIds: new Set(["b", "a"]), statuses: new Set(["ACTIVE"]) }, query: "squat" }));
    const key = listContentKey({ filters: base, query: "squat", sort: "NAME", scope: "ACTIVE", view: "LIST" });
    expect(listContentKey({ filters: { ...base, categoryIds: new Set(["a"]) }, query: "squat", sort: "NAME", scope: "ACTIVE", view: "LIST" })).not.toBe(key);
    expect(listContentKey({ filters: base, query: "squats", sort: "NAME", scope: "ACTIVE", view: "LIST" })).not.toBe(key);
    expect(listContentKey({ filters: base, query: "squat", sort: "DATE", scope: "ACTIVE", view: "LIST" })).not.toBe(key);
    expect(listContentKey({ filters: base, query: "squat", sort: "NAME", scope: "ARCHIVED", view: "LIST" })).not.toBe(key);
    expect(listContentKey({ filters: base, query: "squat", sort: "NAME", scope: "ACTIVE", view: "GRID" })).not.toBe(key);
  });
});

describe("Fondu commun (`FadeOnKeyChange`)", () => {
  let mounts = 0;
  // Opacité du cadre du fondu au moment où le contenu affiché est monté (validé), pour chaque clé.
  let seen: { key: string; opacity: unknown }[] = [];
  let rendered = false;
  function Probe({ contentKey }: { readonly contentKey: string }) {
    useState(() => {
      mounts += 1;
      return null;
    });
    // Effet d'un enfant : joué au montage du contenu, avant l'effet du fondu (qui lance la montée de l'opacité).
    useLayoutEffect(() => {
      // Premier montage : `screen` n'existe pas encore (rendu en cours) ; aucun fondu au premier affichage.
      seen.push({ key: contentKey, opacity: rendered ? StyleSheet.flatten(screen.getByTestId("fade").props.style).opacity : "premier" });
    }, [contentKey]);
    return <Text testID="probe">contenu {contentKey}</Text>;
  }
  const ui = (contentKey: string, remount?: boolean): ReactElement => (
    <FadeOnKeyChange contentKey={contentKey} testID="fade" {...(remount === undefined ? {} : { remount })}>
      <Probe contentKey={contentKey} />
    </FadeOnKeyChange>
  );

  beforeEach(() => {
    mounts = 0;
    seen = [];
    rendered = false;
  });
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("premier affichage : aucun fondu ; nouvelle clé : un seul fondu à la durée commune, contenu remonté sans entrée ni sortie", () => {
    const timing = jest.spyOn(Reanimated, "withTiming");
    const view = render(ui("a"));
    expect(timing).not.toHaveBeenCalled();
    expect(mounts).toBe(1);
    view.rerender(ui("a"));
    expect(timing).not.toHaveBeenCalled();
    expect(mounts).toBe(1);
    view.rerender(ui("b"));
    expect(timing).toHaveBeenCalledTimes(1);
    expect(timing.mock.calls[0]?.[0]).toBe(1);
    expect((timing.mock.calls[0]?.[1] as { duration: number }).duration).toBe(MOTION_FADE_MS);
    expect(mounts).toBe(2);
    const config = screen.UNSAFE_getAllByType(Reanimated.LayoutAnimationConfig);
    expect(config).toHaveLength(1);
    expect(config[0]!.props).toMatchObject({ skipEntering: true, skipExiting: true });
  });

  it("`remount={false}` : même fondu, contenu gardé monté", () => {
    const timing = jest.spyOn(Reanimated, "withTiming");
    const view = render(ui("a", false));
    view.rerender(ui("b", false));
    expect(timing).toHaveBeenCalledTimes(1);
    expect(mounts).toBe(1);
  });

  // Vidéo iPhone du 28/12/2026 (00:29) : nouvelle liste nette, puis presque transparente, puis nette — « réapparition du contenu ».
  it.each([true, false])("aucune image du nouveau contenu à une opacité supérieure à 0 au changement de clé (remontage : %s)", (remount) => {
    const view = render(ui("a", remount));
    rendered = true;
    expect(seen).toEqual([{ key: "a", opacity: "premier" }]);
    view.rerender(ui("b", remount));
    view.rerender(ui("c", remount));
    expect(seen).toEqual([
      { key: "a", opacity: "premier" },
      { key: "b", opacity: 0 },
      { key: "c", opacity: 0 },
    ]);
  });
});

describe("Catalogue des Mouvements", () => {
  const NOW = "2026-12-27T09:00:00.000Z";
  let database: NodeSqliteDatabase;
  let sequence = 0;
  const movements = () => new SqliteMovementRepository(database, () => `grp-${++sequence}`, () => NOW);
  const service = () => new ActivityDefinitionService(undefined, undefined, undefined, undefined, movements());
  const movement = (id: string, name: string, categoryId = "cardio", levelGroup: Movement["levelGroup"] = null): Movement => ({
    id,
    name,
    description: null,
    media: [],
    categoryId,
    bodyZoneIds: ["cuisses"],
    phases: [],
    nextPhaseId: 1,
    aliases: [],
    levelGroup,
  });
  const settle = () =>
    act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 20));
    });

  beforeEach(async () => {
    database = NodeSqliteDatabase.openInMemory();
    await migrateDatabase(database);
    sequence = 0;
    jest.spyOn(AccessibilityInfo, "isReduceMotionEnabled").mockResolvedValue(false);
    const repository = movements();
    await repository.create(movement("squat", "Squats"));
    await repository.create(movement("fentes", "Fentes avant"));
    await repository.create(movement("gainage", "Gainage", "renforcement"));
  });
  afterEach(() => {
    jest.restoreAllMocks();
    database.close();
  });

  const listUi = (props: { query?: string; filters?: MovementCatalogueFilters; excludedIds?: ReadonlySet<string> }) => (
    <ActivityDefinitionServiceContext.Provider value={service()}>
      <MovementCatalogueList
        reloadToken={0}
        query={props.query ?? ""}
        filters={props.filters ?? EMPTY_MOVEMENT_FILTERS}
        onOpenMovement={jest.fn()}
        onCreateVariant={jest.fn()}
        {...(props.excludedIds !== undefined ? { excludedIds: props.excludedIds } : {})}
      />
    </ActivityDefinitionServiceContext.Provider>
  );

  it("en liste : filtre posé puis effacé — liste remontée sous un seul fondu, aucune carte n'entre, ne sort ni ne glisse", async () => {
    const view = render(listUi({}));
    await settle();
    const first = listFadeKey("movement-catalogue-list-fade");
    const squat = screen.getByTestId("movement-item-squat");
    // Les cartes gardent leurs animations propres (pile, archivage) : présentes sur le cadre.
    expect(typeof squat.props.entering).toBe("function");

    view.rerender(listUi({ filters: { ...EMPTY_MOVEMENT_FILTERS, categoryIds: new Set(["renforcement"]) } }));
    await settle();
    const filtered = listFadeKey("movement-catalogue-list-fade");
    expect(filtered).not.toBe(first);
    expect(screen.queryByTestId("movement-item-squat")).toBeNull();
    expectNoCardMotion("movement-catalogue-list-fade", /^movement-item-[a-z]+$/);

    // Effacement du filtre (vidéo 23:51) : toutes les cartes reviennent d'un seul fondu, remontées, sans révélation propre.
    view.rerender(listUi({}));
    await settle();
    expect(listFadeKey("movement-catalogue-list-fade")).not.toBe(filtered);
    expect(screen.getByTestId("movement-item-squat")).not.toBe(squat);
    expectNoCardMotion("movement-catalogue-list-fade", /^movement-item-[a-z]+$/);
  });

  it("en liste : frappe — même clé, liste non remontée ; cartes retirées en fondu, restantes qui glissent ; lettres effacées : cartes revenues en fondu", async () => {
    const delay = jest.spyOn(Reanimated, "withDelay");
    const view = render(listUi({}));
    await settle();
    const key = listFadeKey("movement-catalogue-list-fade");
    const squat = { props: screen.getByTestId("movement-item-squat").props };
    const fentes = screen.getByTestId("movement-item-fentes");

    view.rerender(listUi({ query: "fen" }));
    await settle();
    expect(listFadeKey("movement-catalogue-list-fade")).toBe(key);
    expect(screen.queryByTestId("movement-item-squat")).toBeNull();
    // La carte restante n'est pas remontée.
    expect(screen.getByTestId("movement-item-fentes")).toBe(fentes);
    expectSearchFadeOut(squat);
    expectSearchSlide(fentes);
    // Fondu de sortie d'abord, glissement ensuite.
    expect(delay).toHaveBeenCalledWith(MOTION_FADE_MS, expect.anything());

    delay.mockClear();
    view.rerender(listUi({ query: "" }));
    await settle();
    expect(listFadeKey("movement-catalogue-list-fade")).toBe(key);
    expect(screen.getByTestId("movement-item-fentes")).toBe(fentes);
    expectSearchFadeIn(screen.getByTestId("movement-item-squat"));
    expectSearchSlide(fentes);
    // Aucune carte retirée : les autres s'écartent d'abord, la carte revenue apparaît ensuite.
    expect(delay).toHaveBeenCalledWith(MOTION_MOVE_MS, expect.anything());
  });

  it("en liste : retrait d'une seule carte (même ensemble) — même clé, cartes non remontées, animations propres actives", async () => {
    const view = render(listUi({}));
    await settle();
    const key = listFadeKey("movement-catalogue-list-fade");
    const fentes = screen.getByTestId("movement-item-fentes");
    view.rerender(listUi({ excludedIds: new Set(["squat"]) }));
    await settle();
    expect(listFadeKey("movement-catalogue-list-fade")).toBe(key);
    expect(screen.queryByTestId("movement-item-squat")).toBeNull();
    expect(screen.getByTestId("movement-item-fentes")).toBe(fentes);
    expect(typeof fentes.props.exiting).toBe("function");
    expectNoSearchFadeOut(fentes);
  });

  it("en liste : pile dépliée — même clé, aucune carte remontée, glissement propre des cartes de la pile (comme avant le 27/12)", async () => {
    const repository = movements();
    await repository.create(movement("p1", "Pompes au mur", "renforcement", { groupId: "grp-pompes", sortKey: 0 }));
    await repository.create(movement("p2", "Pompes sur les genoux", "renforcement", { groupId: "grp-pompes", sortKey: 1 }));
    render(listUi({}));
    await settle();
    const key = listFadeKey("movement-catalogue-list-fade");
    const squat = screen.getByTestId("movement-item-squat");
    fireEvent.press(screen.getByTestId("movement-card-p2"));
    await settle();
    expect(listFadeKey("movement-catalogue-list-fade")).toBe(key);
    expect(screen.getByTestId("movement-item-squat")).toBe(squat);
    const member = screen.getByTestId(/^movement-pile-.+-member-p1$/);
    // Animation propre du membre : il glisse depuis la carte du dessus (translation), pas le fondu de la recherche.
    const enter = (member.props.entering as (values: Record<string, number>) => { initialValues: { transform?: unknown; opacity?: unknown } })({});
    expect(enter.initialValues.transform).toBeDefined();
    expect(enter.initialValues.opacity).toBeUndefined();
  });

  it("en grille : filtre et recherche — un seul fondu sans remontage, aucune carte animée (recherche gardée dans la clé)", async () => {
    const gridUi = (props: { query?: string; filters?: MovementCatalogueFilters }) => (
      <ActivityDefinitionServiceContext.Provider value={service()}>
        <MovementCatalogueGrid reloadToken={0} query={props.query ?? ""} filters={props.filters ?? EMPTY_MOVEMENT_FILTERS} onOpenMovement={jest.fn()} />
      </ActivityDefinitionServiceContext.Provider>
    );
    const view = render(gridUi({}));
    await settle();
    const first = listFadeKey("movement-catalogue-grid-fade");
    expect(listFade("movement-catalogue-grid-fade").props.remount).toBe(false);
    view.rerender(gridUi({ query: "squ" }));
    await settle();
    expect(listFadeKey("movement-catalogue-grid-fade")).not.toBe(first);
    expect(screen.queryByTestId("movement-grid-cell-fentes")).toBeNull();
    expectNoCardMotion("movement-catalogue-grid-fade", /^movement-grid-cell-/);
  });
});

describe("Catalogue des Séances", () => {
  let sequence = 0;
  const exercise = (name: string): Activity => ({
    id: `ex-${++sequence}`,
    type: "EXERCISE",
    structuralPosition: "BEFORE_TOUR",
    position: 0,
    name,
    executionParameters: durationParameters(45),
    postActivityRecoverySeconds: null,
    instruction: null,
    bodyZoneIds: [],
    categoryId: null,
    media: [],
  });
  const session = (id: string) =>
    projectSessionForCatalogue(
      {
        id,
        name: `Séance ${id}`,
        color: "#3B82F6",
        labelId: null,
        status: "ACTIVE",
        archivedAt: null,
        updatedAt: "2026-12-27T08:00:00.000Z",
        structure: { elements: [{ kind: "EXERCISE" as const, exercise: exercise("Pompes") }], stopPoints: [] },
      },
      new Map(),
    );
  const done = () => Promise.resolve({ status: "DONE" as const });
  const service = {
    archiveSession: jest.fn(done),
    restoreSession: jest.fn(done),
    deleteArchivedSession: jest.fn(done),
    duplicateSession: jest.fn(() => Promise.resolve({ status: "DUPLICATED" as const, session: {} })),
  };
  const ui = (sessions: readonly SessionCatalogueProjection[], contentKey: string, query = "") => (
    <SessionServiceContext.Provider value={service as unknown as SessionService}>
      <SessionCatalogueList sessions={sessions} emptyMessage={null} contentKey={contentKey} query={query} onOpenSession={() => undefined} onChanged={() => undefined} />
    </SessionServiceContext.Provider>
  );
  const settle = () =>
    act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 20));
    });
  beforeEach(() => {
    jest.spyOn(AccessibilityInfo, "isReduceMotionEnabled").mockResolvedValue(false);
  });
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("filtre changé : liste remontée sous un seul fondu, sans entrée ni sortie de carte ; ajout d'une carte (même clé) : entrée propre", () => {
    const all = [session("a"), session("b"), session("c")];
    const filtered = listContentKey({ filters: { statuses: new Set(["ACTIVE"]) } });
    const view = render(ui(all, listContentKey({})));
    view.rerender(ui([all[0]!, all[2]!], filtered));
    expect(listFadeKey("catalogue-session-list-fade")).toBe(filtered);
    expectNoCardMotion("catalogue-session-list-fade", /^catalogue-session-item-[a-z]+$/);
    // Duplication (même ensemble) : la nouvelle carte garde son entrée propre.
    view.rerender(ui([all[0]!, session("copie"), all[2]!], filtered));
    expect(screen.getByTestId("catalogue-session-item-copie").props.entering).toBeDefined();
  });

  it("frappe : même clé ; carte retirée en fondu ; lettres effacées : carte revenue en fondu", async () => {
    const all = [session("a"), session("b"), session("c")];
    const key = listContentKey({});
    const view = render(ui(all, key));
    await settle();
    const b = { props: screen.getByTestId("catalogue-session-item-b").props };
    view.rerender(ui([all[0]!, all[2]!], key, "a"));
    await settle();
    expect(listFadeKey("catalogue-session-list-fade")).toBe(key);
    expect(screen.queryByTestId("catalogue-session-item-b")).toBeNull();
    expectSearchFadeOut(b);
    view.rerender(ui(all, key, ""));
    await settle();
    expectSearchFadeIn(screen.getByTestId("catalogue-session-item-b"));
  });
});
