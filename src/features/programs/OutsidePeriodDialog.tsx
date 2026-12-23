import { fillTemplate } from "@/features/activities/movementChoicePresentation";
import { DecisionDialog } from "@/features/sessions/DecisionDialog";
import { strings } from "@/shared/i18n";
import { colors, type } from "@/shared/ui/tokens";

/**
 * Lot 2 des programmes (D-635, bornage strict ; D-669 A11, O6) — routine qui déborde de la période du programme, au rattachement
 * ou à sa modification depuis le Journal : « N créneaux sont en dehors de la période du programme », puis deux choix :
 * - « Ajuster les dates » : bornes ramenées à la période, créneaux à venir hors période retirés (B02 à B05) ;
 * - « Annuler » : aucune modification (B08).
 * Débordement des deux côtés : les deux nombres sont donnés séparément (B04). Confirmation commune des programmes
 * (`DecisionDialog`) : action principale rouge, « Annuler ».
 * [D-566 / D-587 : « Les garder dans le calendrier », « Les supprimer », « Annuler » — remplacés : une routine rattachée n'a plus
 * de créneaux à venir hors programme.]
 */
const t = strings.programs.attach;

/**
 * Contre-recette du 23/11/2026, lot 4 : `ATTACH` — rattachement d'une routine à un programme (« de ce programme », x9) ;
 * `JOURNAL` — modification de la routine depuis le Journal, sans changement de programme (« du programme », x10).
 */
export type OutsidePeriodContext = "ATTACH" | "JOURNAL";

export function outsidePeriodMessage(count: number, context: OutsidePeriodContext = "ATTACH"): string {
  const journal = context === "JOURNAL";
  return count === 1 ? (journal ? t.outsideOneJournal : t.outsideOne) : fillTemplate(journal ? t.outsideManyJournal : t.outsideMany, { count: String(count) });
}

/** B04 : « 2 avant le début, 3 après la fin » quand la routine déborde des deux côtés ; sinon rien. */
export function outsideSidesMessage(before: number, after: number): string {
  return before > 0 && after > 0 ? fillTemplate(t.outsideSides, { before: String(before), after: String(after) }) : "";
}

export function OutsidePeriodDialog({
  count,
  before = 0,
  after = 0,
  context = "ATTACH",
  onAdjust,
  onCancel,
  title,
  testIDPrefix,
  confirmTone = "destructive",
}: {
  /**
   * Recette du lot 2 (12/12/2026, Hermann : « Planifier une séance, programme affecté, créneau en dehors de la période du
   * programme : le bouton du message "Ajuster les dates" doit être en bleu. ») : `primary` dans la planification. Absent : rouge.
   */
  readonly confirmTone?: "destructive" | "primary";
  /**
   * Lot 6, 23/11/2026 (y2 — Hermann : « changer la première fenêtre de dialogue : titre : Modifier la routine ; Texte primaire :
   * "X créneaux..." inchangé ; puis les […] boutons ») : titre donné, la question passe en texte. Absent : la question est le titre.
   */
  readonly title?: string;
  readonly count: number;
  /** B04 : créneaux à venir avant le début et après la fin. */
  readonly before?: number;
  readonly after?: number;
  readonly context?: OutsidePeriodContext;
  readonly onAdjust: () => void;
  readonly onCancel: () => void;
  readonly testIDPrefix: string;
}) {
  const question = outsidePeriodMessage(count, context);
  const sides = outsideSidesMessage(before, after);
  const message = title === undefined ? sides : sides === "" ? question : `${question}\n${sides}`;
  return (
    <DecisionDialog
      title={title ?? question}
      titleStyle={{ ...type.modalTitle, color: colors.dialogTitleText, textAlign: "center" }}
      message={message}
      messageStyle={{ ...type.dialogMessage, color: colors.dialogMessageText, textAlign: "center" }}
      cancelLabel={t.outsideCancel}
      cancelLabelStyle={{ ...type.dialogNeutralActionLabel, color: colors.dialogNeutralActionText }}
      confirmLabel={t.outsideAdjust}
      confirmLabelStyle={type.dialogDestructiveActionLabel}
      confirmBordered={false}
      confirmTone={confirmTone}
      onCancel={onCancel}
      onConfirm={onAdjust}
      testIDPrefix={testIDPrefix}
    />
  );
}

/**
 * D-635, B21 (Hermann, 10/12/2026 : « ne peut-on pas dans le même mouvement demander et faire modifier les dates, puis
 * accepter ? ») : routine dont aucune date ne tombe dans la période. « Modifier les dates » ouvre sa planification, dates bornées
 * par le programme ; l'enregistrement la rattache. « Annuler » : rien n'est rattaché.
 */
export function NoSessionInPeriodDialog({ onEdit, onCancel, testIDPrefix }: { readonly onEdit: () => void; readonly onCancel: () => void; readonly testIDPrefix: string }) {
  return (
    <DecisionDialog
      title={t.noneTitle}
      titleStyle={{ ...type.modalTitle, color: colors.dialogTitleText, textAlign: "center" }}
      message=""
      messageStyle={{ ...type.dialogMessage, color: colors.dialogMessageText, textAlign: "center" }}
      cancelLabel={t.outsideCancel}
      cancelLabelStyle={{ ...type.dialogNeutralActionLabel, color: colors.dialogNeutralActionText }}
      confirmLabel={t.noneEdit}
      confirmLabelStyle={type.dialogDestructiveActionLabel}
      confirmBordered={false}
      confirmTone="primary"
      onCancel={onCancel}
      onConfirm={onEdit}
      testIDPrefix={testIDPrefix}
    />
  );
}
