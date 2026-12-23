import type { CollisionView } from "@/features/planning/PlanningService";
import { fillTemplate } from "@/features/activities/movementChoicePresentation";
import { formatDayMonth } from "@/features/programs/programPresentation";
import { DecisionDialog } from "@/features/sessions/DecisionDialog";
import { strings } from "@/shared/i18n";
import { colors, type } from "@/shared/ui/tokens";

const t = strings.planning.collisions;
/** Dates citées par routine avant « et N autres » [choix de présentation]. */
const MAX_DATES = 5;

function datesLine(dates: readonly string[]): string {
  const unique = [...new Set(dates)].sort();
  const shown = unique.slice(0, MAX_DATES).map(formatDayMonth).join(", ");
  return unique.length > MAX_DATES ? fillTemplate(t.moreDates, { dates: shown, count: String(unique.length - MAX_DATES) }) : shown;
}

/** Lot 2b (B15) : titre et message de la fenêtre de collision. */
export function collisionDialogText(view: CollisionView): { readonly title: string; readonly message: string } {
  const count = view.collisions.reduce((total, entry) => total + entry.pairs.length, 0);
  const nameOf = (routineId: string) => view.names.get(routineId) ?? "";
  if (view.collisions.length === 1) {
    const entry = view.collisions[0]!;
    const name = nameOf(entry.routineId);
    return {
      title: count === 1 ? fillTemplate(t.titleOneWith, { name }) : fillTemplate(t.titleManyWith, { count: String(count), name }),
      message: datesLine(entry.pairs.map((pair) => pair.date)),
    };
  }
  return {
    title: fillTemplate(t.titleMany, { count: String(count) }),
    message: view.collisions.map((entry) => fillTemplate(t.line, { name: nameOf(entry.routineId), dates: datesLine(entry.pairs.map((pair) => pair.date)) })).join("\n"),
  };
}

/** Lot 2b (B14) : snackbar de recouvrement sans collision, ou `null`. */
export function overlapNotice(view: CollisionView): string | null {
  const names = view.overlaps.map((routineId) => view.names.get(routineId) ?? "").filter((name) => name !== "");
  if (names.length === 0) return null;
  if (names.length === 1) return fillTemplate(t.overlapOne, { name: names[0]! });
  return fillTemplate(t.overlapMany, { names: names.map((name) => fillTemplate(t.quotedName, { name })).join(", ") });
}

/**
 * Lot 2b des programmes (B15, B16 ; arbitrage de Hermann du 12/12/2026 : « Modifier ») — collision effective : même séance le
 * même jour dans deux routines. « Garder les deux » (bleu, non destructif) mémorise ces paires et poursuit ; « Modifier » ferme
 * la fenêtre, rien n'est enregistré. Jamais de suppression ni de fusion automatique. Fenêtre sur le modèle des confirmations de la
 * planification (point « Dialogue de recouvrement » de la conception : « À dessiner sur le modèle des fenêtres existantes »).
 */
export function CollisionDialog({
  view,
  onKeep,
  onModify,
  testIDPrefix,
}: {
  readonly view: CollisionView;
  readonly onKeep: () => void;
  readonly onModify: () => void;
  readonly testIDPrefix: string;
}) {
  const { title, message } = collisionDialogText(view);
  return (
    <DecisionDialog
      title={title}
      titleStyle={{ ...type.modalTitle, color: colors.dialogTitleText, textAlign: "center" }}
      message={message}
      messageStyle={{ ...type.dialogMessage, color: colors.dialogMessageText, textAlign: "center" }}
      cancelLabel={t.modify}
      cancelLabelStyle={{ ...type.dialogNeutralActionLabel, color: colors.dialogNeutralActionText }}
      confirmLabel={t.keep}
      confirmLabelStyle={type.dialogDestructiveActionLabel}
      confirmBordered={false}
      confirmTone="primary"
      onCancel={onModify}
      onConfirm={onKeep}
      testIDPrefix={testIDPrefix}
    />
  );
}
