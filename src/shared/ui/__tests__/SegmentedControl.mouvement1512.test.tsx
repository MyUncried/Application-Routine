import { fireEvent, render, screen } from "@testing-library/react-native";
import { describe, expect, it, jest } from "@jest/globals";
import { useState } from "react";
import * as Reanimated from "react-native-reanimated";

import { MOTION_FADE_MS } from "@/shared/ui/motion";
import { SegmentedControl } from "@/shared/ui/SegmentedControl";

// Recette du 15/12/2026 (Hermann : « Tout formats, le mouvement du contrôle segmenté es saccadé ») : glissement et fondu du cadre
// sur le fil UI (Reanimated) ; première sélection (aucun Mode) en fondu sur l'option choisie, sans glissement depuis la première.
type Mode = "DISTANCE" | "REPETITIONS" | "DURATION";
const options = [
  { value: "DISTANCE" as const, label: "Distance" },
  { value: "REPETITIONS" as const, label: "Répétitions" },
  { value: "DURATION" as const, label: "Durée" },
];
function Host({ initial }: { initial: Mode | null }) {
  const [mode, setMode] = useState<Mode | null>(initial);
  return <SegmentedControl<Mode> options={options} value={mode} onChange={setMode} variant="inline" optionWidth={80} testID="seg" />;
}

describe("SegmentedControl — mouvement du cadre (recette du 15/12/2026)", () => {
  it("aucune option puis une option : cadre en fondu sur l'option choisie, sans glissement", () => {
    const timing = jest.spyOn(Reanimated, "withTiming");
    render(<Host initial={null} />);
    expect(screen.queryByTestId("seg-indicator")).toBeNull();
    fireEvent.press(screen.getByTestId("seg-DURATION"));
    expect(screen.getByTestId("seg-indicator", { includeHiddenElements: true })).toBeTruthy();
    expect(timing.mock.calls.map(([to, config]) => [to, (config as { duration: number }).duration])).toEqual([[1, MOTION_FADE_MS]]);
    timing.mockRestore();
  });
});
