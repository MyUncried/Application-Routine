import { fireEvent, render, screen } from "@testing-library/react-native";
import { describe, expect, it, jest } from "@jest/globals";

import { TestSafeAreaProvider } from "@/shared/ui/TestSafeAreaProvider";

import { LevelTriggerSheet } from "../LevelTriggerSheet";

describe("LevelTriggerSheet — « Paliers déclenchés » (constat d du 15/12/2026)", () => {
  it("croix Annuler en haut à gauche, pas de bouton « Annuler » en bas ; choix courant coché ; toucher un choix le rend", () => {
    const onCancel = jest.fn();
    const onChoose = jest.fn();
    render(
      <TestSafeAreaProvider>
        <LevelTriggerSheet choices={["MANUAL", "DURATION", "SESSIONS"]} selected="DURATION" onCancel={onCancel} onChoose={onChoose} />
      </TestSafeAreaProvider>,
    );
    expect(screen.getByText("Paliers déclenchés")).toBeTruthy();
    expect(screen.queryByText("Annuler")).toBeNull();
    fireEvent.press(screen.getByLabelText("Annuler"));
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId("level-trigger-DURATION-selected")).toBeTruthy();
    expect(screen.getByTestId("level-trigger-MANUAL-empty")).toBeTruthy();
    expect(screen.queryByTestId("level-trigger-PHASE_TRANSITION")).toBeNull();
    fireEvent.press(screen.getByTestId("level-trigger-SESSIONS"));
    expect(onChoose).toHaveBeenCalledWith("SESSIONS");
  });
});
