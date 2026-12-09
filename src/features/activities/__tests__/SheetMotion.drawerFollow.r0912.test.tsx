import { afterEach, beforeEach, describe, expect, it, jest } from "@jest/globals";
import { act, cleanup, render, renderHook, screen } from "@testing-library/react-native";
import type { LayoutAnimation, LayoutAnimationsValues, SharedValue } from "react-native-reanimated";
import * as Worklets from "react-native-worklets";

import {
  followDrawerLayout,
  SheetMotionProvider,
  SheetMotionScrollView,
  SheetMotionView,
  useDrawerLayoutFollow,
} from "@/features/activities/SheetMotion";

/**
 * Essai du 09/12/2026 : les ancêtres suivent la géométrie du tiroir sans la réinterpoler ; leur transition normale revient après
 * la remise dans le flux. Ces tests vérifient le contrat du worklet et les interruptions de sa garde. Le simulacre Jest ne prouve
 * ni les transactions Fabric, ni la découpe native, ni la synchronisation à 120 Hz : ces points restent à vérifier sur iPhone.
 */

const values: LayoutAnimationsValues = {
  currentOriginX: 4,
  currentOriginY: 12,
  currentWidth: 320,
  currentHeight: 326,
  currentBorderRadius: 0,
  currentGlobalOriginX: 4,
  currentGlobalOriginY: 112,
  targetOriginX: 19,
  targetOriginY: 85,
  targetWidth: 360,
  targetHeight: 396,
  targetBorderRadius: 0,
  targetGlobalOriginX: 19,
  targetGlobalOriginY: 185,
  windowWidth: 390,
  windowHeight: 844,
};

function shared(initial: boolean): SharedValue<boolean> {
  const state: SharedValue<boolean> = {
    value: initial,
    get: () => state.value,
    set: (next) => { state.value = typeof next === "function" ? next(state.value) : next; },
    addListener: jest.fn(),
    removeListener: jest.fn(),
    modify: (modifier) => { if (modifier !== undefined) state.value = modifier(state.value); },
  };
  return state;
}

describe("followDrawerLayout — un seul propriétaire du mouvement", () => {
  it("la même fonction suit la garde UI et retrouve exactement la transition normale, callback compris", () => {
    const active = shared(false);
    const normal: LayoutAnimation = {
      initialValues: { height: 326 },
      animations: { height: 396 },
      callback: jest.fn(),
    };
    const normalLayout = jest.fn((_values: LayoutAnimationsValues) => normal);
    const layout = followDrawerLayout(normalLayout, active);

    expect(layout(values)).toBe(normal);
    expect(normalLayout).toHaveBeenLastCalledWith(values);
    active.value = true;
    const following = layout(values);
    expect(following).toEqual({
      initialValues: { originX: 19, originY: 85, width: 360, height: 396 },
      animations: { originX: 19, originY: 85, width: 360, height: 396 },
    });
    // Le moteur remplace les nombres d'animations par des objets ; cela ne doit pas altérer les valeurs initiales.
    expect(following.initialValues).not.toBe(following.animations);
    expect(normalLayout).toHaveBeenCalledTimes(1);

    // La même configuration lit la cible suivante : elle ne garde ni taille ni position de la trame précédente.
    const collapsed = { ...values, targetOriginX: 0, targetOriginY: 0, targetWidth: 320, targetHeight: 0 };
    expect(layout(collapsed)).toEqual({
      initialValues: { originX: 0, originY: 0, width: 320, height: 0 },
      animations: { originX: 0, originY: 0, width: 320, height: 0 },
    });
    active.value = false;
    expect(layout(collapsed)).toBe(normal);
    expect(normalLayout).toHaveBeenLastCalledWith(collapsed);
    expect(normalLayout).toHaveBeenCalledTimes(2);
  });
});

describe("useDrawerLayoutFollow — départ synchrone, fin différée et interruption", () => {
  let uiJobs: (() => void)[];
  let frameJobs: FrameRequestCallback[];
  let nextFrame: number;

  beforeEach(() => {
    uiJobs = [];
    frameJobs = [];
    nextFrame = 0;
    // Séparer la file UI des trames permet de reproduire une fin encore en attente quand une nouvelle ouverture arrive.
    jest.spyOn(Worklets, "scheduleOnUI").mockImplementation((worklet, ...args) => {
      uiJobs.push(() => { worklet(...args); });
    });
    jest.spyOn(globalThis, "requestAnimationFrame").mockImplementation((callback) => {
      frameJobs.push(callback);
      return ++nextFrame;
    });
  });

  afterEach(() => {
    cleanup();
    jest.restoreAllMocks();
  });

  const flushUI = () => act(() => { uiJobs.splice(0).forEach((job) => job()); });
  const frame = () => act(() => { frameJobs.splice(0).forEach((job) => job(nextFrame * 8)); });

  it("arme immédiatement avant le rendu et garde le suivi pendant les deux trames de remise dans le flux", () => {
    const { result } = renderHook(useDrawerLayoutFollow);
    const active = result.current.active;
    expect(active.value).toBe(false);

    act(() => result.current.begin());
    expect(active.value).toBe(true);
    expect(uiJobs).toHaveLength(0);

    act(() => result.current.finish());
    expect(active.value).toBe(true);
    flushUI();
    expect(active.value).toBe(true);
    frame();
    expect(active.value).toBe(true);
    frame();
    expect(active.value).toBe(false);
  });

  it("une ancienne fin en attente dans la file UI ne peut pas libérer un nouveau mouvement", () => {
    const { result } = renderHook(useDrawerLayoutFollow);
    const active = result.current.active;
    act(() => {
      result.current.begin();
      result.current.finish();
      result.current.begin();
    });
    // L'ancien job s'exécute seulement après le nouveau départ synchrone.
    flushUI();
    frame();
    frame();
    expect(active.value).toBe(true);

    act(() => result.current.finish());
    flushUI();
    frame();
    frame();
    expect(active.value).toBe(false);
  });

  it("une réouverture entre les deux trames invalide aussi la fin déjà commencée", () => {
    const { result } = renderHook(useDrawerLayoutFollow);
    const active = result.current.active;
    act(() => {
      result.current.begin();
      result.current.finish();
    });
    flushUI();
    frame();
    act(() => result.current.begin());
    frame();
    expect(active.value).toBe(true);

    act(() => result.current.finish());
    flushUI();
    frame();
    frame();
    expect(active.value).toBe(false);
  });

  it("le démontage libère immédiatement la garde et rend inoffensives les fins en attente", () => {
    const { result, unmount } = renderHook(useDrawerLayoutFollow);
    const active = result.current.active;
    act(() => {
      result.current.begin();
      result.current.finish();
    });
    flushUI();
    frame();
    unmount();
    expect(active.value).toBe(false);
    frame();
    expect(active.value).toBe(false);
  });
});

describe("SheetMotion — installation stable et périmètre du suivi", () => {
  it("la vue et le corps défilant gardent leur configuration quand la garde change, sans modifier les vues ordinaires", () => {
    const active = shared(false);
    const scene = () => (
      <SheetMotionProvider reduceMotion={false}>
        <SheetMotionView appear={false} followDrawer={active} testID="follow-view" />
        <SheetMotionScrollView followDrawer={active} testID="follow-scroll" />
        <SheetMotionView appear={false} testID="ordinary-view" />
        <SheetMotionScrollView testID="ordinary-scroll" />
      </SheetMotionProvider>
    );
    const { rerender } = render(scene());
    const viewLayout = screen.getByTestId("follow-view").props.layout;
    const scrollLayout = screen.getByTestId("follow-scroll").props.layout;
    const ordinaryLayout = screen.getByTestId("ordinary-view").props.layout;
    expect(typeof viewLayout).toBe("function");
    expect(typeof scrollLayout).toBe("function");
    expect(screen.getByTestId("ordinary-scroll").props.layout).toBe(ordinaryLayout);

    active.value = true;
    // Le changement de SharedValue suffit : aucun rendu n'est nécessaire pour prendre les quatre cibles.
    for (const layout of [viewLayout, scrollLayout]) {
      expect(layout(values)).toEqual({
        initialValues: { originX: 19, originY: 85, width: 360, height: 396 },
        animations: { originX: 19, originY: 85, width: 360, height: 396 },
      });
    }
    rerender(scene());
    expect(screen.getByTestId("follow-view").props.layout).toBe(viewLayout);
    expect(screen.getByTestId("follow-scroll").props.layout).toBe(scrollLayout);
    expect(screen.getByTestId("ordinary-view").props.layout).toBe(ordinaryLayout);
    expect(screen.getByTestId("ordinary-scroll").props.layout).toBe(ordinaryLayout);
  });

  it("ne crée aucune animation sous Réduire les animations ou avec transition désactivée", () => {
    const active = shared(true);
    render(
      <>
        <SheetMotionProvider reduceMotion>
          <SheetMotionView followDrawer={active} testID="reduced-view" />
          <SheetMotionScrollView followDrawer={active} testID="reduced-scroll" />
        </SheetMotionProvider>
        <SheetMotionProvider reduceMotion={false}>
          <SheetMotionView transition={false} followDrawer={active} testID="disabled-view" />
          <SheetMotionScrollView transition={false} followDrawer={active} testID="disabled-scroll" />
        </SheetMotionProvider>
      </>,
    );
    for (const id of ["reduced-view", "reduced-scroll", "disabled-view", "disabled-scroll"]) {
      expect(screen.getByTestId(id).props.layout).toBeUndefined();
    }
    expect(screen.getByTestId("reduced-view").props.entering).toBeUndefined();
    expect(screen.getByTestId("reduced-view").props.exiting).toBeUndefined();
  });
});
