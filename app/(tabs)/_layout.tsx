import { GlassView } from "expo-glass-effect";
import { Tabs, type BottomTabBarProps } from "expo-router/js-tabs";
import { fadeScreenLayout, ScreenTransitionsHost } from "@/shared/ui/Fade";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  Animated,
  Pressable,
  StyleSheet,
  Text,
  View,
  type LayoutChangeEvent,
} from "react-native";

import { noteTabFocus } from "@/features/planning/calendarArrival";
import { KodjoIcon } from "@/shared/ui/KodjoIcon";
import { LENS_VEIL, liquidGlassAvailable } from "@/shared/ui/liquidGlass";
import {
  NAVIGATION_ACTIVE_FRAME,
  NAVIGATION_BAR_BOTTOM_RESIDUAL,
  NAVIGATION_BAR_HEIGHT,
  NAVIGATION_BAR_RADIUS,
  NAVIGATION_BAR_SHADOW,
  NAVIGATION_ICON_BOX,
  NAVIGATION_ICON_BOX_TOP,
  NAVIGATION_ICON_BOX_TOP_ACTIVE,
  NAVIGATION_LABEL_CENTER_Y,
  NAVIGATION_ROW_HORIZONTAL_MARGIN,
} from "@/shared/ui/navigationLayout";
import { colors, minTouchTarget, type } from "@/shared/ui/tokens";
import { lastProgramDashboard } from "@/features/programs/lastProgramDashboard";
import { strings } from "@/shared/i18n";
import { FloatingCreateHost } from "@/shared/ui/FloatingCreateHost";
import { TabsOverlayHost } from "@/shared/ui/TabsOverlayHost";
import { MOTION_MOVE_MS } from "@/shared/ui/motion";

/**
 * Navigation principale (docs/Specifications-fonctionnelles/06 – Écrans et
 * navigation de la V1, « Navigation principale »).
 *
 * PRE-8, recette A/B (E01) : composant Figma `Navigation / Bottom — 5 onglets`
 * (`6513:20151`) — Catalogues, Calendrier, Suivi, Communauté, Profil, sans
 * bouton Recherche. Communauté est visible mais désactivée : ce n'est pas une
 * route (aucun écran, aucune navigation), seulement une destination inerte
 * rendue par la barre entre Suivi et Profil. Géométrie : voir
 * `@/shared/ui/navigationLayout`.
 *
 * `expo-router/js-tabs` et le rendu de barre entièrement personnalisé
 * (`tabBar`, SHELL-R02) sont conservés : la barre est ancrée au bord bas
 * physique de l'écran, son cadre actif mesure la position réelle de chaque
 * destination (`onLayout`) et glisse continûment de l'une à l'autre
 * (V2-CAT-01).
 */
export default function TabsLayout() {
  return (
    <View style={styles.root}>
      {/* Hermann, 27/12/2026 : « Le bouton flottant doit se retrouver derrière la fenêtre de filtre, et si il est déjà en dehors, il
          doit être derrière le voile » — couche des menus ancrés des Catalogues et de leur voile, au-dessus de la barre et du bouton. */}
      <TabsOverlayHost>
      {/* D-594 (24/11/2026) : le bouton flottant « Créer » de l'écran affiché est rendu ici, devant la barre de navigation. */}
      <FloatingCreateHost>
      {/* Décision de Hermann du 27/12/2026 (« l'animation est la parfaite, elle est à utiliser pour toutes les transitions
          d'écrans ») : chaque écran des onglets, routes cachées comprises, apparaît avec le fondu standard quand il devient
          l'écran affiché, sauf à l'ouverture de l'application (`fadeTabScreenLayout`, `ScreenTransitionsHost`). [`fadeScreenLayout`
          seul, changement d'écran sans fondu — remplacé.] Hermann, 27/12/2026 (« Pour les seuls onglets du haut (Calendrier, Catalogues,
          Profil), on passe le fondu de 600 à 300 ms ? » : « ok ») : les écrans montrés sous la même destination (onglets du haut du
          Profil) se succèdent au fondu des onglets du haut (`sameDestination`). */}
      <ScreenTransitionsHost sameScreen={sameDestination}>
      {/* ESSAI DIAGNOSTIC PROVISOIRE (29/12/2026, verre des boutons ronds) : fondu des onglets retiré — à rétablir après l'essai. */}
      <Tabs screenLayout={fadeScreenLayout}
        tabBar={(props) => <BottomTabBar {...props} />}
        screenOptions={{ headerShown: false }}
        // D-562 (23/11/2026) : onglet quitté, pour l'onglet ouvert à l'arrivée dans le calendrier.
        screenListeners={({ route }) => ({ focus: () => noteTabFocus(route.name) })}
      >
        <Tabs.Screen
          name="index"
          options={{
            // V2-CAT-01 (plan §4.5, revue 5732014381 obligation 1) : libellé
            // PERMANENT `Catalogues` — distinct de `strings.nav.sessions`
            // (« Séances »), verrouillé ailleurs par un test hors périmètre.
            title: strings.screens.sessions.navLabel,
            tabBarIcon: ({ focused }) => (
              <KodjoIcon name={focused ? "nav5-catalogue-active" : "nav5-catalogue-inactive"} />
            ),
          }}
        />
        <Tabs.Screen
          name="calendar"
          options={{
            title: strings.nav.calendar,
            tabBarIcon: ({ focused }) => (
              <KodjoIcon name={focused ? "nav5-calendar-active" : "nav5-calendar-inactive"} />
            ),
          }}
        />
        <Tabs.Screen
          name="history"
          options={{
            title: strings.nav.history,
            tabBarIcon: ({ focused }) => (
              <KodjoIcon name={focused ? "nav5-history-active" : "nav5-history-inactive"} />
            ),
          }}
        />
        <Tabs.Screen
          name="profile"
          options={{
            title: strings.nav.profile,
            tabBarIcon: ({ focused }) => (
              <KodjoIcon name={focused ? "nav5-profile-active" : "nav5-profile-inactive"} />
            ),
          }}
        />
        {/* « Modifier le profil » : écran de l'onglet Profil, sans destination propre dans la barre (demande de Hermann
            du 14/11/2026 : « Ajoute la barre de navigation Kodjo à la page d'accueil du Profil »). */}
        <Tabs.Screen name="profile-edit" options={{ href: null }} />
        {/* PROG-CAT-01 (CE-PRF-01) : Profil › Confidentialité, écran de l'onglet Profil. */}
        <Tabs.Screen name="profile-privacy" options={{ href: null }} />
        {/* Tableau de bord d'un programme (Hermann, 27-28/12/2026 ; Figma « Programme · Suivi — Programme (proposition) » : barre de
            navigation affichée, Suivi actif) : écran poussé depuis le carrousel des programmes, transition standard des écrans. */}
        <Tabs.Screen name="program-dashboard" options={{ href: null }} />
      </Tabs>
      </ScreenTransitionsHost>
      </FloatingCreateHost>
      </TabsOverlayHost>
    </View>
  );
}

/** Route devant laquelle la destination désactivée Communauté est rendue (ordre Figma). */
const COMMUNITY_BEFORE_ROUTE = "profile";

/**
 * Écrans d'onglet sans destination propre dans la barre, et la destination qui reste active pendant qu'ils sont
 * affichés (14/11/2026 : « Modifier le profil » garde Profil actif).
 */
const ROUTES_SHOWN_AS: Readonly<Record<string, string>> = { "profile-edit": "profile", "profile-privacy": "profile", "program-dashboard": "history" };

/** Deux routes montrées sous la même destination de la barre : onglets du haut d'un même écran (Profil). */
function sameDestination(a: string, b: string): boolean {
  return a !== b && (ROUTES_SHOWN_AS[a] ?? a) === (ROUTES_SHOWN_AS[b] ?? b);
}

/**
 * Cadre actif de navigation (V2-CAT-01) : un unique `Animated.View`, centré
 * dans l'emplacement RÉEL de la destination active (`onLayout`, jamais une
 * géométrie supposée), glisse vers celui de la nouvelle destination à chaque
 * changement de focus — jamais un saut instantané, jamais masqué.
 */
function BottomTabBar({ state, descriptors, navigation }: BottomTabBarProps) {
  const layoutsRef = useRef<Record<string, { x: number; width: number }>>({});
  // `useState` : instance `Animated.Value` stable, jamais lue via un ref pendant le rendu.
  const [indicatorX] = useState(() => new Animated.Value(0));
  const [isIndicatorReady, setIsIndicatorReady] = useState(false);
  // Effet lentille (24/11/2026) : fond de la barre et cadre actif en verre natif clair ; sans verre natif, rendu d'origine.
  const [glass] = useState(liquidGlassAvailable);
  const focusedName = state.routes[state.index]?.name;
  const activeName = focusedName === undefined ? undefined : (ROUTES_SHOWN_AS[focusedName] ?? focusedName);
  const activeRouteKey = state.routes.find((route) => route.name === activeName)?.key;

  useEffect(() => {
    if (!activeRouteKey || !isIndicatorReady) {
      return;
    }
    const layout = layoutsRef.current[activeRouteKey];
    if (!layout) {
      return;
    }
    // Recette du 20/11/2026 (Hermann : « La barre de navigation est saccadée (déplacement du cadre) ») : translation animée par
    // le pilote natif, indépendante du fil JavaScript occupé par l'écran qui s'ouvre. [`left` animé sans pilote natif —
    // remplacé.] Même trajet, même durée.
    Animated.timing(indicatorX, { toValue: indicatorLeft(layout), duration: MOTION_MOVE_MS, useNativeDriver: true }).start(); // Règle générale des mouvements (06/12/2026). [Avant : 250.]
  }, [activeRouteKey, isIndicatorReady, indicatorX]);

  function handleItemLayout(routeKey: string, event: LayoutChangeEvent) {
    const { x, width } = event.nativeEvent.layout;
    layoutsRef.current[routeKey] = { x, width };
    if (routeKey === activeRouteKey && !isIndicatorReady) {
      // Premier positionnement connu : placé directement, sans animation depuis l'origine.
      indicatorX.setValue(indicatorLeft({ x, width }));
      setIsIndicatorReady(true);
    }
  }

  const items: ReactNode[] = [];
  state.routes.forEach((route) => {
    if (route.name in ROUTES_SHOWN_AS) {
      return;
    }
    if (route.name === COMMUNITY_BEFORE_ROUTE) {
      items.push(<CommunityDestination key="community" />);
    }
    const { options } = descriptors[route.key];
    const isFocused = route.key === activeRouteKey;
    const label = typeof options.title === "string" ? options.title : route.name;

    function onPress() {
      const event = navigation.emit({
        type: "tabPress",
        target: route.key,
        canPreventDefault: true,
      });
      if (!isFocused && !event.defaultPrevented) {
        // Aide de conception (Hermann, 28/12/2026 : « Quand on appuie sur Suivi dans la barre de navigation, se connecter au dernier
        // tableau de bord ouvert ») : Suivi ouvre le dernier tableau de bord de programme ouvert, s'il y en a un.
        const dashboard = route.name === "history" ? lastProgramDashboard() : null;
        if (dashboard !== null) navigation.navigate("program-dashboard", { programId: dashboard });
        else navigation.navigate(route.name);
      }
    }

    items.push(
      <Pressable
        key={route.key}
        onPress={onPress}
        onLayout={(event) => handleItemLayout(route.key, event)}
        accessibilityRole="button"
        accessibilityState={{ selected: isFocused }}
        accessibilityLabel={label}
        testID={`navigation-tab-${route.name}`}
        style={[styles.tabItem, isFocused ? styles.tabItemActive : null]}
      >
        <View style={styles.tabIconBox} testID={`navigation-tab-icon-slot-${route.name}`}>
          {options.tabBarIcon?.({
            focused: isFocused,
            color: isFocused ? colors.primary : colors.textSecondary,
            size: NAVIGATION_ICON_BOX,
          })}
        </View>
        {isFocused ? (
          <Text style={styles.tabLabel} numberOfLines={1} testID={`navigation-tab-label-${route.name}`}>
            {label}
          </Text>
        ) : null}
      </Pressable>,
    );
  });

  return (
    <View style={styles.navigationRow} testID="navigation-row">
      <View style={[styles.tabsGroup, glass ? styles.tabsGroupLens : null]} testID="navigation-tabs-group">
        {glass ? (
          <View pointerEvents="none" style={styles.barLens} testID="navigation-bar-lens">
            <GlassView glassEffectStyle="clear" colorScheme="light" style={StyleSheet.absoluteFill} testID="navigation-bar-glass" />
            <View style={styles.barLensVeil} />
          </View>
        ) : null}
        {isIndicatorReady ? (
          <Animated.View
            pointerEvents="none"
            testID="navigation-active-indicator"
            style={[styles.activeIndicator, glass ? styles.activeIndicatorLens : null, { transform: [{ translateX: indicatorX }] }]}
          >
            {glass ? (
              <GlassView
                glassEffectStyle="clear"
                colorScheme="light"
                tintColor={ACTIVE_FRAME_LENS_TINT}
                style={styles.activeIndicatorGlass}
                testID="navigation-active-indicator-glass"
              />
            ) : null}
          </Animated.View>
        ) : null}
        {items}
      </View>
    </View>
  );
}

/** Communauté : visible (Figma), désactivée, sans écran ni navigation. */
function CommunityDestination() {
  return (
    <Pressable
      disabled
      accessibilityRole="button"
      accessibilityState={{ disabled: true }}
      accessibilityLabel={strings.nav.community}
      testID="navigation-tab-community"
      style={styles.tabItem}
    >
      <View style={styles.tabIconBox} testID="navigation-tab-icon-slot-community">
        <KodjoIcon name="nav5-community-inactive" />
      </View>
    </Pressable>
  );
}

function indicatorLeft(layout: { x: number; width: number }): number {
  return layout.x + (layout.width - NAVIGATION_ACTIVE_FRAME.width) / 2;
}

/**
 * Recette du 24/11/2026 (barre-lentille, Hermann : « Le cadre qui entoure les options doit être un peu plus coloré pour qu'on
 * voit le contraste ») : teinte du cadre actif en lentille, bleu à 20 % [10 %, celle du cadre opaque — remplacé].
 */
const ACTIVE_FRAME_LENS_TINT = "rgba(5, 8, 229, 0.2)";

const BAR_BORDER_WIDTH = 1;
/** Hauteur intérieure de la barre (les enfants se placent dans la boîte intérieure à la bordure). */
const BAR_INNER_HEIGHT = NAVIGATION_BAR_HEIGHT - BAR_BORDER_WIDTH * 2;

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  navigationRow: {
    position: "absolute",
    left: NAVIGATION_ROW_HORIZONTAL_MARGIN,
    right: NAVIGATION_ROW_HORIZONTAL_MARGIN,
    bottom: 0,
    paddingBottom: NAVIGATION_BAR_BOTTOM_RESIDUAL,
    flexDirection: "row",
    alignItems: "center",
  },
  tabsGroup: {
    flex: 1,
    height: NAVIGATION_BAR_HEIGHT,
    flexDirection: "row",
    backgroundColor: colors.surfaceSubtle,
    borderRadius: NAVIGATION_BAR_RADIUS,
    borderWidth: BAR_BORDER_WIDTH,
    borderColor: colors.background,
    elevation: NAVIGATION_BAR_SHADOW.elevation,
    shadowColor: NAVIGATION_BAR_SHADOW.color,
    shadowOffset: { width: 0, height: NAVIGATION_BAR_SHADOW.offsetY },
    shadowOpacity: NAVIGATION_BAR_SHADOW.opacity,
    shadowRadius: NAVIGATION_BAR_SHADOW.radius,
  },
  // Effet lentille : la couleur passe au verre (voile blanc léger) ; forme, liseré blanc et ombre inchangés.
  tabsGroupLens: {
    backgroundColor: "transparent",
  },
  barLens: {
    ...StyleSheet.absoluteFill,
    borderRadius: NAVIGATION_BAR_RADIUS - BAR_BORDER_WIDTH,
    overflow: "hidden",
  },
  barLensVeil: {
    ...StyleSheet.absoluteFill,
    backgroundColor: LENS_VEIL,
  },
  // Cadre actif en lentille : verre clair teinté de bleu (20 %), mêmes dimensions.
  activeIndicatorLens: {
    backgroundColor: "transparent",
    overflow: "hidden",
  },
  activeIndicatorGlass: {
    ...StyleSheet.absoluteFill,
    borderRadius: NAVIGATION_ACTIVE_FRAME.radius,
  },
  // Cadre actif, sous les destinations (premier enfant), centré verticalement dans la barre.
  activeIndicator: {
    position: "absolute",
    left: 0,
    top: (BAR_INNER_HEIGHT - NAVIGATION_ACTIVE_FRAME.height) / 2,
    width: NAVIGATION_ACTIVE_FRAME.width,
    height: NAVIGATION_ACTIVE_FRAME.height,
    borderRadius: NAVIGATION_ACTIVE_FRAME.radius,
    backgroundColor: NAVIGATION_ACTIVE_FRAME.color,
  },
  // Cinq emplacements égaux, sur toute la hauteur de la barre : cible tactile ≥ 48 × 48.
  tabItem: {
    flex: 1,
    alignItems: "center",
    minHeight: minTouchTarget,
    paddingTop: NAVIGATION_ICON_BOX_TOP - BAR_BORDER_WIDTH,
  },
  tabItemActive: {
    paddingTop: NAVIGATION_ICON_BOX_TOP_ACTIVE - BAR_BORDER_WIDTH,
  },
  tabIconBox: {
    width: NAVIGATION_ICON_BOX,
    height: NAVIGATION_ICON_BOX,
    alignItems: "center",
    justifyContent: "center",
  },
  tabLabel: {
    ...type.navLabel,
    position: "absolute",
    left: 0,
    right: 0,
    top: NAVIGATION_LABEL_CENTER_Y - BAR_BORDER_WIDTH - type.navLabel.lineHeight / 2,
    textAlign: "center",
    color: colors.primary,
  },
});
