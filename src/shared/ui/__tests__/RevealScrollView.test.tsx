import { describe, expect, it, jest } from "@jest/globals";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { useRef, useState } from "react";
import { Pressable, Text, View } from "react-native";
import * as reanimated from "react-native-reanimated";

import { PeriodDrawer } from "@/features/programs/PeriodDrawer";
import { RevealScrollView } from "@/shared/ui/RevealScrollView";

// Recette du 27/12/2026 (Hermann : « Fait un composant propre d'un point de vue de code et de sa structure, si possible réutilisable ») :
// un tiroir avec `revealAnchor` demande le dévoilement à la zone qui défile ; elle mène zone visible et défilement avec la durée du tiroir,
// signale le début (bas de la carte figé) et le retour à l'état d'avant. Le rendu et la fluidité ne sont pas validés ici (iPhone).

function Harness({ onRevealChange, anchorAt }: { readonly onRevealChange: (active: boolean) => void; readonly anchorAt: number }) {
  const [open, setOpen] = useState(false);
  const row = useRef<View>(null);
  return (
    <RevealScrollView maxViewportHeight={() => 600} onRevealChange={onRevealChange} testID="zone">
      <Pressable
        ref={(node) => {
          row.current = node as unknown as View | null;
          if (node !== null) (node as unknown as { measureLayout: (relative: unknown, done: (x: number, y: number) => void) => void }).measureLayout = (_relative, done) => done(0, anchorAt);
        }}
        onPress={() => setOpen((value) => !value)}
        testID="row"
      >
        <Text>Thème</Text>
      </Pressable>
      <PeriodDrawer open={open} height={300} revealAnchor={row} separator={null} testID="drawer">
        <Text>Liste</Text>
      </PeriodDrawer>
    </RevealScrollView>
  );
}

describe("RevealScrollView — dévoilement d'un tiroir", () => {
  it("ouverture : bas figé demandé, progression menée avec la durée du tiroir ; fermeture : retour signalé", async () => {
    const changes: boolean[] = [];
    const timing = jest.spyOn(reanimated, "withTiming");
    render(<Harness onRevealChange={(active) => changes.push(active)} anchorAt={460} />);
    fireEvent.press(screen.getByTestId("row"));
    expect(changes).toEqual([true]);
    // Mouvement lancé sur le fil de l'interface (asynchrone).
    await act(() => new Promise((resolve) => setTimeout(resolve, 50)));
    // Progression du dévoilement (0 → 1) et tiroir : même durée, même courbe.
    const reveal = timing.mock.calls.find((call) => call[0] === 1 && typeof call[1] === "object" && call[1] !== null && "easing" in call[1]);
    expect(reveal).toBeDefined();
    fireEvent.press(screen.getByTestId("row"));
    // Fin du mouvement (rappel du fil de l'interface, rendu au fil JavaScript).
    await act(() => new Promise((resolve) => setTimeout(resolve, 50)));
    expect(changes).toEqual([true, false]);
    timing.mockRestore();
  });

  it("sans `revealAnchor` : aucun dévoilement demandé", () => {
    const changes: boolean[] = [];
    function Plain() {
      const [open, setOpen] = useState(false);
      return (
        <RevealScrollView maxViewportHeight={() => 600} onRevealChange={(active) => changes.push(active)} testID="zone">
          <Pressable onPress={() => setOpen(true)} testID="row">
            <Text>Ligne</Text>
          </Pressable>
          <PeriodDrawer open={open} height={300} separator={null} testID="drawer">
            <Text>Contenu</Text>
          </PeriodDrawer>
        </RevealScrollView>
      );
    }
    render(<Plain />);
    fireEvent.press(screen.getByTestId("row"));
    expect(changes).toEqual([]);
  });
});
