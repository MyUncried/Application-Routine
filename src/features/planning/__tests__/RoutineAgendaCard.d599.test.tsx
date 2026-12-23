import { describe, expect, it, jest } from "@jest/globals";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { readFileSync } from "node:fs";
import path from "node:path";
import { StyleSheet } from "react-native";

import { AGENDA_ICON_PRESSED_SCALE, AGENDA_ICON_SIZE, AGENDA_ICON_TOUCH, AgendaPlayIcon } from "@/features/planning/AgendaStatusIcon";
import { AgendaCardFooter, RoutineAgendaCard, type AgendaStatus } from "@/features/planning/RoutineAgendaCard";
import { colors } from "@/shared/ui/tokens";

/**
 * D-599 (Hermann, 24/11/2026 ; DSF Agenda — Planning § 5 et § 8 ; Figma `13149:26608`, légende `13149:26915`) : icônes d'état
 * de 28 à la place des pastilles textuelles, en jetons. Jest ne prouve pas le rendu sur iPhone
 * (lisibilité à 28, contraste des cadres).
 */
function renderCard(status: AgendaStatus, onStart = jest.fn()) {
  render(
    <RoutineAgendaCard
      time="8h00"
      duration="15′00″"
      name="Mobilisation du genou"
      zones={["Genou"]}
      projection={undefined}
      status={status}
      expanded={false}
      onOpen={jest.fn()}
      onToggleExpanded={jest.fn()}
      onStart={onStart}
      testID="card"
    />,
  );
  return onStart;
}

const EXPECTED: Record<AgendaStatus, { label: string }> = {
  UPCOMING: { label: "Démarrer" },
  MISSED: { label: "Rattraper" },
  STOPPED: { label: "Arrêtée" },
  EXPIRED: { label: "Expirée" },
  COMPLETED: { label: "Complétée" },
  PARTIAL: { label: "Partielle" },
  DELETED: { label: "Supprimée" },
};

// Maquette du 23/12/2026 (Figma `15714:28398`). [Teinte du cadre, de la bande et du trait selon l'état (D-599) — remplacée.]
describe("carte du 23/12/2026 — lignes et position de l'icône", () => {
  it("« 8h00 · 15 min », zones en gris doux ; icône centrée sur la carte, entre les lignes 2 et 3 dans un parcours", () => {
    renderCard("COMPLETED");
    expect(screen.getByTestId("card-time").props.children).toBe("8h00");
    expect(screen.getByTestId("card-duration").props.children).toBe(" · 15 min");
    expect(StyleSheet.flatten(screen.getByTestId("card-detail").props.style)).toMatchObject({ color: "#64748B" });
    expect(StyleSheet.flatten(screen.getByTestId("card-action-zone").props.style)).toMatchObject({ justifyContent: "center" });
    screen.unmount();
    render(
      <RoutineAgendaCard inParcours time="8h00" duration="15′00″" name="R" zones={[]} projection={undefined} status="COMPLETED" expanded={false} onOpen={jest.fn()} onToggleExpanded={jest.fn()} onStart={jest.fn()} testID="card" />,
    );
    // Centre de l'icône à 44,5 : 12,5 sous le milieu de la photo de 64.
    const zone = StyleSheet.flatten(screen.getByTestId("card-action-zone").props.style);
    expect(Number(zone.paddingTop) + AGENDA_ICON_TOUCH / 2).toBe(44.5);
  });
});

describe("bas de carte trop long", () => {
  it("date abrégée, jamais supprimée", () => {
    render(<AgendaCardFooter footer={{ program: "Prépa Hyrox", mention: "Palier 2 · Prévue le jeu. 24 déc. à 8h00", shortMention: "Palier 2 · Prévue 24 déc." }} testID="f" />);
    fireEvent(screen.getByTestId("f"), "layout", { nativeEvent: { layout: { x: 0, y: 0, width: 200, height: 15 } } });
    fireEvent(screen.getByTestId("f-measure", { includeHiddenElements: true }), "layout", { nativeEvent: { layout: { x: 0, y: 0, width: 260, height: 15 } } });
    expect(screen.getByTestId("f-mention").props.children).toBe(" · Palier 2 · Prévue 24 déc.");
  });
});

describe("zones : toutes celles qui tiennent (Hermann, 23/12/2026)", () => {
  it("la place mesurée décide du nombre affiché, puis « + »", () => {
    render(
      <RoutineAgendaCard time="8h00" duration="" name="R" zones={["Dos", "Hanches", "Mollets"]} projection={undefined} status="COMPLETED" expanded={false} onOpen={jest.fn()} onToggleExpanded={jest.fn()} onStart={jest.fn()} testID="card" />,
    );
    const measure = (first: string, rest: string | null) => {
      const lines = [{ text: first, width: 90 }, ...(rest === null ? [] : [{ text: rest, width: 60 }])];
      fireEvent(screen.getByTestId("card-detail-line"), "layout", { nativeEvent: { layout: { x: 0, y: 0, width: 120, height: 15 } } });
      fireEvent(screen.getByTestId("card-detail-measure", { includeHiddenElements: true }), "textLayout", { nativeEvent: { lines } });
      return screen.getByTestId("card-detail").props.children;
    };
    expect(measure("Dos, Hanches, ", "Mollets")).toBe("Dos, Hanches +");
    expect(measure("Dos, Hanches, Mollets", null)).toBe("Dos, Hanches, Mollets");
  });
});

describe("D-599 — une icône par état, libellé d'accessibilité, aucun libellé visible", () => {
  it("Complétée, Partielle, Arrêtée, Supprimée, Expirée : icône à plat de 28, non interactive, libellée", () => {
    const discs: Record<string, string | undefined> = {
      COMPLETED: colors.agendaIconCompleted,
      STOPPED: colors.agendaIconStopped,
      DELETED: colors.agendaIconMuted,
      EXPIRED: colors.agendaIconMuted,
    };
    for (const status of ["COMPLETED", "PARTIAL", "STOPPED", "DELETED", "EXPIRED"] as const) {
      const view = render(
        <RoutineAgendaCard time="8h00" duration="15′" name="R" zones={[]} projection={undefined} status={status} expanded={false} onOpen={jest.fn()} onToggleExpanded={jest.fn()} onStart={jest.fn()} testID="card" />,
      );
      const icon = screen.getByTestId("card-status-icon");
      expect(icon.props.accessibilityLabel).toBe(EXPECTED[status].label);
      expect(StyleSheet.flatten(icon.props.style)).toMatchObject({ width: AGENDA_ICON_SIZE, height: AGENDA_ICON_SIZE });
      expect(screen.queryByTestId("card-start")).toBeNull();
      expect(screen.queryByTestId("card-status-tag")).toBeNull();
      expect(screen.queryByText(EXPECTED[status].label)).toBeNull();
      if (status === "PARTIAL") {
        expect(StyleSheet.flatten(screen.getByTestId("card-status-icon-track").props.style).borderColor).toBe(colors.agendaIconPartialTrack);
        expect(StyleSheet.flatten(screen.getByTestId("card-status-icon-arc").props.style)).toMatchObject({
          borderTopColor: colors.agendaIconPartial,
          borderRightColor: colors.agendaIconPartial,
          borderBottomColor: colors.agendaIconPartial,
          borderLeftColor: "transparent",
          transform: [{ rotate: "45deg" }],
        });
      } else {
        expect(StyleSheet.flatten(screen.getByTestId("card-status-icon-disc").props.style).backgroundColor).toBe(discs[status]);
      }
      view.unmount();
    }
  });

  it("Démarrer et Rattraper : la même icône de lecture, seuls interactifs, zone de toucher de 44, libellés distincts", () => {
    const styleOf = () => StyleSheet.flatten(screen.getByTestId("card-start-icon-disc").props.style);
    const onStart = renderCard("UPCOMING");
    const start = screen.getByTestId("card-start");
    expect(start.props.accessibilityLabel).toBe("Démarrer");
    // Même emplacement de 44 que les icônes d'état, même marge droite : bords droits alignés (recette du 24/11/2026).
    expect(StyleSheet.flatten(screen.getByTestId("card-start-slot").props.style)).toMatchObject({ width: AGENDA_ICON_TOUCH, height: AGENDA_ICON_TOUCH });
    const playZone = StyleSheet.flatten(start.props.style);
    expect(AGENDA_ICON_TOUCH).toBeGreaterThanOrEqual(44);
    const upcoming = styleOf();
    expect(screen.queryByText("Démarrer")).toBeNull();
    fireEvent.press(start);
    expect(onStart).toHaveBeenCalledTimes(1);
    screen.unmount();
    renderCard("COMPLETED");
    const stateZone = StyleSheet.flatten(screen.getByTestId("card-action-zone").props.style);
    expect(playZone.paddingRight).toBe(stateZone.paddingRight);
    expect(playZone.paddingLeft).toBe(stateZone.paddingLeft);
    screen.unmount();
    renderCard("MISSED");
    expect(screen.getByTestId("card-start").props.accessibilityLabel).toBe("Rattraper");
    expect(styleOf()).toEqual(upcoming);
    expect(screen.queryByText("Rattraper")).toBeNull();
  });

  it("relief au repos (dégradé, filet, ombres) ; appuyé : 94 %, fond #E8EBF5, ombre interne en haut", () => {
    const rest = render(<AgendaPlayIcon pressed={false} testID="p" />);
    const raised = StyleSheet.flatten(screen.getByTestId("p-disc").props.style);
    expect(raised).toMatchObject({ width: 28, height: 28, borderRadius: 14, borderWidth: 1, borderColor: colors.agendaIconRaisedStroke });
    expect(raised.experimental_backgroundImage).toBe(`linear-gradient(to bottom, ${colors.agendaIconRaisedTop} 0%, ${colors.agendaIconRaisedBottom} 100%)`);
    expect(String(raised.boxShadow).split("),").length).toBe(2);
    rest.unmount();
    render(<AgendaPlayIcon pressed testID="p" />);
    const pressed = StyleSheet.flatten(screen.getByTestId("p-disc-pressed").props.style);
    expect(pressed.backgroundColor).toBe(colors.agendaIconPressed);
    expect(pressed.transform).toEqual([{ scale: AGENDA_ICON_PRESSED_SCALE }]);
    expect(AGENDA_ICON_PRESSED_SCALE).toBe(0.94);
    expect(String(pressed.boxShadow)).toMatch(/^inset /);
  });

  // L'état appuyé suit `pressed` de `Pressable` (rendu natif) : le simulacre de test ne déclenche pas la pression interne de
  // `Pressable` ; le rendu des deux états est vérifié ci-dessus sur `AgendaPlayIcon`, le passage réel sur iPhone.
});

describe("D-599 — jetons, aucune couleur d'état en dur", () => {
  it("les icônes ne portent aucune couleur hexadécimale en dur pour les états", () => {
    const read = (file: string) => readFileSync(path.resolve(__dirname, "..", file), "utf8");
    const icons = read("AgendaStatusIcon.tsx");
    for (const value of ["#CC3838", "#1A995C", "#F58C1A", "#D6D6DB", "#8C919E", "#E8EBF5", "#E3E5F0", "#D6D9E3"]) {
      expect(icons.includes(`"${value}"`)).toBe(false);
    }
    expect(colors.agendaIconStopped).toBe("#CC3838");
    expect(colors.agendaIconCompleted).toBe("#1A995C");
    expect(colors.agendaIconPartial).toBe("#F58C1A");
    expect(colors.agendaIconMuted).toBe("#8C919E");
  });
});
