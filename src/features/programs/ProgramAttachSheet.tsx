import { useFocusEffect } from "expo-router";
import { useCallback, useMemo, useState } from "react";

import { fillTemplate } from "@/features/activities/movementChoicePresentation";
import { RoutineFilterSheet, type RoutineFilterChoice } from "@/features/planning/RoutineFilterSheet";
import type { SessionCatalogueProjection } from "@/features/sessions/sessionCatalogueProjection";
import { useSessionCatalogue } from "@/features/sessions/useSessionCatalogue";
import { strings } from "@/shared/i18n";

import { NoSessionInPeriodDialog, OutsidePeriodDialog } from "./OutsidePeriodDialog";
import type { AttachChoice, ProgramService } from "./ProgramService";
import { requestBoundedRoutineEdit, requestProgramRoutineEdit, type AttachedRoutine, type ProgramSheetRequest } from "./programSheetRelay";

/**
 * « Rattacher des routines existantes » (D-549 ; recette du 23/11/2026, p4-rattacher — Hermann : « Il faut pouvoir rattacher
 * plusieurs routines en même temps » ; « la modale de sélection des routines doit être identique à celle du filtre des routines,
 * avec la modification suivante : le texte de chaque carte doit indiquer le nombre de séances entre les dates et hors des dates
 * du programme "X créneaux sur la période, Y en dehors" ») — modale du filtre des routines de l'Agenda (`RoutineFilterSheet`) :
 * recherche, filtre, cases à cocher, bouton « Rattacher N routines ».
 *
 * Lot 2 (D-635, bornage strict) : si des créneaux à venir des routines choisies tombent hors de la période, « Ajuster les dates »
 * ou « Annuler » (B02 à B05, B08) ; « Annuler » laisse la feuille ouverte, rien n'est rattaché. Une routine choisie sans aucune
 * séance dans la période (B21) : « Modifier les dates » ouvre sa planification, dates bornées, et l'enregistrement la rattache ;
 * les autres routines choisies ne sont pas rendues (elles restent à choisir de nouveau). [Interprétation : une routine B21 à la
 * fois.] La sélection est rendue à la modale du programme, qui ne l'enregistre qu'à la coche (p4-croix). [D-566 : « Les garder
 * dans le calendrier » / « Les supprimer » — remplacé.]
 */
const t = strings.programs.attach;

export function attachSlotsLine(choice: AttachChoice): string {
  const values = { inside: String(choice.period.inside), outside: String(choice.period.outside) };
  return fillTemplate(choice.period.inside === 1 ? t.slotsOne : t.slots, values);
}

export function attachButtonLabel(count: number): string {
  return count === 1 ? t.applyOne : fillTemplate(t.applyMany, { count: String(count) });
}

/**
 * Contre-recette du 23/11/2026 (c, Hermann) : « appuyer sur la date de chaque carte doit permettre d'ouvrir la modale planification
 * en modification » (`onEditRoutine`, même feuille que le Journal) ; « afficher le cadre avec le nom et l'année en gris si aucun
 * créneau n'est disponible sur la période » (`attachChoiceDimmed`). La liste est relue au retour de la planification.
 */
export function attachChoiceDimmed(choice: AttachChoice): boolean {
  return choice.period.inside === 0;
}

export function ProgramAttachSheet({
  service,
  request,
  onClose,
  onEditRoutine,
}: {
  readonly service: ProgramService;
  readonly request: Extract<ProgramSheetRequest, { kind: "attach" }>;
  readonly onClose: () => void;
  readonly onEditRoutine: (routineId: string) => void;
}) {
  const [choices, setChoices] = useState<readonly AttachChoice[] | null>(null);
  const [question, setQuestion] = useState<{ readonly selected: readonly AttachChoice[]; readonly outside: number; readonly before: number; readonly after: number } | null>(null);
  const [empty, setEmpty] = useState<AttachChoice | null>(null);
  // Recette du 26/12/2026 : même modale que le filtre par routine — matériel des séances lu comme au Catalogue (filtre Matériel).
  const { state: catalogue, reload } = useSessionCatalogue({ forCatalogue: true });
  useFocusEffect(
    useCallback(() => {
      reload();
      let cancelled = false;
      service.attachChoices(request.period, request.excluded, request.released).then(
        (list) => {
          if (!cancelled) setChoices(list);
        },
        () => {
          if (!cancelled) setChoices((current) => current ?? []);
        },
      );
      return () => {
        cancelled = true;
      };
    }, [service, request, reload]),
  );
  const sessions = useMemo(() => {
    const map = new Map<string, SessionCatalogueProjection>();
    if (catalogue.status === "ready") for (const projection of catalogue.sessions) map.set(projection.id, projection);
    return map;
  }, [catalogue]);

  const finish = (selected: readonly AttachChoice[]) => {
    const attached: AttachedRoutine[] = selected.map((choice) => ({ routine: choice.routine, period: request.period }));
    request.onAttach(attached);
    onClose();
  };
  /**
   * B21 : planification bornée par la période. D-716, complément du 26/12/2026 (Hermann : « Planification ouverte depuis un programme :
   * sa coche n'écrit rien, elle valide dans le brouillon du programme ») : sa coche rend la routine, telle qu'elle sera, au brouillon
   * du programme et la rattache dans la modale. [Routine enregistrée par la planification puis relue — remplacé.]
   */
  const editDates = (choice: AttachChoice) => {
    setEmpty(null);
    requestProgramRoutineEdit({
      programId: request.programId,
      routineId: choice.routine.id,
      change: null,
      onValidate: (change) => {
        request.onRoutineChange(change);
        request.onAttach([{ routine: change.routine, period: request.period }]);
        onClose();
      },
    });
    requestBoundedRoutineEdit({
      routineId: choice.routine.id,
      period: request.period,
      onSaved: () => {
        service.routinesByIds([choice.routine.id]).then(
          (found) => {
            const routine = found[0];
            if (routine === undefined) return;
            request.onAttach([{ routine, period: request.period }]);
            onClose();
          },
          () => undefined,
        );
      },
    });
    onEditRoutine(choice.routine.id);
  };

  return (
    <>
      <RoutineFilterSheet
        choices={choices ?? []}
        loading={choices === null}
        sessions={sessions}
        onClose={onClose}
        onValidate={(ids) => {
          const selected = (choices ?? []).filter((choice) => ids.includes(choice.routine.id));
          const none = selected.find((choice) => choice.period.inside === 0);
          if (none !== undefined) {
            setEmpty(none);
            return;
          }
          const outside = selected.reduce((sum, choice) => sum + choice.period.outside, 0);
          const before = selected.reduce((sum, choice) => sum + choice.period.before, 0);
          if (outside > 0) setQuestion({ selected, outside, before, after: outside - before });
          else finish(selected);
        }}
        texts={{
          title: t.title,
          empty: t.empty,
          slotsLine: (choice: RoutineFilterChoice) => attachSlotsLine(choice as AttachChoice),
          buttonLabel: attachButtonLabel,
        }}
        onPressDate={(choice) => onEditRoutine(choice.routine.id)}
        dimmed={(choice) => attachChoiceDimmed(choice as AttachChoice)}
      />
      {question !== null ? (
        <OutsidePeriodDialog
          count={question.outside}
          before={question.before}
          after={question.after}
          onAdjust={() => finish(question.selected)}
          onCancel={() => setQuestion(null)}
          testIDPrefix="program-attach-outside"
        />
      ) : null}
      {empty !== null ? <NoSessionInPeriodDialog onEdit={() => editDates(empty)} onCancel={() => setEmpty(null)} testIDPrefix="program-attach-none" /> : null}
    </>
  );
}
