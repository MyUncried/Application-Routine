import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { StyleSheet, View } from "react-native";

import { FLOATING_CREATE_LAYER } from "@/shared/ui/FloatingCreateButton";

/**
 * Hermann, 27/12/2026 : « Le bouton flottant doit se retrouver derrière la fenêtre de filtre, et si il est déjà en dehors, il doit
 * être derrière le voile ». Couche des écrans à onglets posée AU-DESSUS de la barre de navigation et du bouton flottant
 * (`FloatingCreateHost`, couche `FLOATING_CREATE_LAYER`) : un écran y rend un contenu qui doit les couvrir (menus ancrés des
 * Catalogues et leur voile). Le voile assombrit alors la barre et le bouton, et un appui sur leur zone touche le voile : il ferme le
 * menu, sans créer ni changer d'onglet. Barre et bouton ne changent pas autrement. Sans hôte (écran hors onglets, tests) : le contenu
 * est rendu sur place.
 */
export const TABS_OVERLAY_LAYER = FLOATING_CREATE_LAYER + 1;

type OverlayApi = { readonly show: (id: number, content: ReactNode) => void; readonly hide: (id: number) => void };

const OverlayContext = createContext<OverlayApi | null>(null);
/**
 * Haut de la couche des onglets dans la fenêtre. Un contenu rendu dans la couche (`TabsOverlaySlot`) se place dans ce repère, et non
 * dans celui de l'écran qui l'a demandé. Hermann, 27/12/2026 : « Corrige le voile, je vois que tu utilises trois bandes » : les bandes
 * du voile étaient calculées avec le haut de l'écran du Catalogue, décalé de celui de la couche — chevauchement plus sombre au-dessus de
 * la rangée, bande non voilée au-dessous.
 */
const OverlayTopContext = createContext<number | null>(null);

/** Haut de la couche des onglets dans la fenêtre ; `null` hors de la couche ou avant la mesure. */
export function useTabsOverlayTop(): number | null {
  return useContext(OverlayTopContext);
}

export function TabsOverlayHost({ children }: { readonly children: ReactNode }) {
  const [current, setCurrent] = useState<{ readonly id: number; readonly content: ReactNode } | null>(null);
  const [top, setTop] = useState<number | null>(null);
  const probe = useRef<View>(null);
  const api = useMemo<OverlayApi>(
    () => ({
      show: (id, content) => setCurrent({ id, content }),
      hide: (id) => setCurrent((shown) => (shown?.id === id ? null : shown)),
    }),
    [],
  );
  return (
    <OverlayContext.Provider value={api}>
      <OverlayTopContext.Provider value={top}>
      {children}
      <View
        ref={probe}
        pointerEvents="none"
        style={StyleSheet.absoluteFill}
        onLayout={() => probe.current?.measureInWindow?.((_x, y) => setTop(y))}
        testID="tabs-overlay-probe"
      />
      {current !== null ? (
        <View pointerEvents="box-none" style={styles.layer} testID="tabs-overlay-layer">
          {current.content}
        </View>
      ) : null}
      </OverlayTopContext.Provider>
    </OverlayContext.Provider>
  );
}

let nextId = 0;

/** Contenu confié à la couche des onglets quand elle existe, sinon rendu sur place. */
export function TabsOverlaySlot({ children }: { readonly children: ReactNode }) {
  const host = useContext(OverlayContext);
  if (host === null) return <>{children}</>;
  return <HostedOverlay host={host}>{children}</HostedOverlay>;
}

function HostedOverlay({ host, children }: { readonly host: OverlayApi; readonly children: ReactNode }) {
  const [id] = useState(() => (nextId += 1));
  useEffect(() => {
    host.show(id, children);
  }, [host, id, children]);
  useEffect(() => () => host.hide(id), [host, id]);
  return null;
}

const styles = StyleSheet.create({
  layer: { ...StyleSheet.absoluteFill, zIndex: TABS_OVERLAY_LAYER, elevation: TABS_OVERLAY_LAYER },
});
