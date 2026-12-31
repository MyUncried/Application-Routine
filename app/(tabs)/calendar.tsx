import { useLocalSearchParams, useNavigation } from "expo-router";
import { useCallback, useEffect, useMemo, useState } from "react";

import { isLocalDate } from "@/domain/planning/Routine";
import { calendarArrivalView, noteCalendarView } from "@/features/planning/calendarArrival";
import { CalendarWeekScreen } from "@/features/planning/CalendarWeekScreen";
import type { CalendarView } from "@/features/planning/CalendarViewTabs";
import { JournalScreen } from "@/features/planning/JournalScreen";
import { PlanScreen } from "@/features/planning/PlanScreen";
import { TopTabPanes } from "@/shared/ui/TopTabPanes";
import { traceLatency } from "@/shared/utils/latencyTrace";

/**
 * Onglet « Calendrier » — vue Agenda (ancienne vue Semaine, CE-UI-03, D-533) par défaut, comme avant. D-535
 * (19/11/2026) : l’onglet Journal de la barre de titre ouvre le Journal des routines, qui remplace la vue Jour ; la vue
 * choisie est conservée tant que l’onglet Calendrier reste monté. [Vue d’ensemble : retirée (D-542, 20/11/2026).]
 *
 * Recette du 21/11/2026 (Hermann) :
 * - « À l’ouverture, l’Agenda sélectionne la date du jour » : toucher l’onglet Calendrier de la barre de navigation repart
 *   du jour courant (le retour d’une modale, planification ou exécution, garde le jour choisi) ;
 * - « Après l’exécution d’une séance lancée depuis le catalogue, l’application ouvre l’Agenda à la date de l’exécution » :
 *   paramètres `day` (date) et `at` (instant de la demande, pour qu’une même date redemandée soit prise en compte).
 */
export default function CalendarScreen() {
  // Réponse de Hermann du 31/12/2026 (écran Complètes) : `execution` = séance réalisée mise en évidence à l'arrivée sur ce jour.
  const params = useLocalSearchParams<{ day?: string; at?: string; execution?: string }>();
  const navigation = useNavigation();
  const at = typeof params.at === "string" ? params.at : "";
  const requestedDay =
    typeof params.day === "string" && isLocalDate(params.day)
      ? params.day
      : undefined;
  // Vue choisie et demande (`at`) en vigueur quand elle l’a été : une nouvelle demande d’ouverture à une date l’emporte.
  const [chosen, setChosen] = useState<{
    readonly view: CalendarView;
    readonly at: string;
  }>(() => ({ view: calendarArrivalView() ?? "agenda", at }));
  // Toucher l’onglet : nombre de touchers (clé de l’Agenda) et demande alors en vigueur, qui ne s’applique plus.
  const [tabPress, setTabPress] = useState<{
    readonly count: number;
    readonly at: string | null;
  }>({ count: 0, at: null });

  useEffect(() => {
    const tabs = navigation as unknown as {
      addListener: (event: "tabPress", handler: () => void) => () => void;
      isFocused: () => boolean;
    };
    return tabs.addListener("tabPress", () => {
      // D-562 (23/11/2026) : arrivée depuis le catalogue — Programmes ouvre le Plan, Séances ou Mouvements l'Agenda ; depuis un
      // autre onglet, la dernière vue utilisée. Toucher l'onglet déjà affiché ne change pas de vue.
      const arrival = tabs.isFocused() ? null : calendarArrivalView();
      if (arrival !== null) setChosen({ view: arrival, at });
      setTabPress((current) => ({ count: current.count + 1, at }));
    });
  }, [navigation, at]);

  const revealExecutionId = typeof params.execution === "string" && params.execution.length > 0 ? params.execution : null;
  const pendingDay =
    requestedDay !== undefined && at !== tabPress.at ? requestedDay : undefined;
  const view: CalendarView =
    pendingDay !== undefined && chosen.at !== at ? "agenda" : chosen.view;
  const setView = useCallback(
    (next: CalendarView) => {
      traceLatency(`Calendrier : appui sur la vue ${next}`, { press: true });
      setChosen({ view: next, at });
    },
    [at],
  );
  // Contre-recette du 23/11/2026 (constats f et g) : vue affichée, pour le segment ouvert en arrivant dans le catalogue (Plan →
  // Programmes, Agenda → Séances).
  useEffect(() => noteCalendarView(view), [view]);

  // Décisions de Hermann du 27/12/2026 (« Les onglets déjà ouverts restent en mémoire […] ? » : « ok » ; fondu de 300 ms : « ok ») : vues
  // gardées en mémoire (`TopTabPanes`), chacune garde sa recherche, ses filtres, sa position et ses cartes dépliées ; le corps de la vue
  // réaffichée apparaît en fondu (`TopTabFade` de `TabbedScreen`). Clés de l'Agenda et de l'Historique inchangées : toucher l'onglet
  // Calendrier les ramène au jour (vue affichée remontée sur place, vue masquée montée à neuf à sa prochaine ouverture). [Vue démontée à
  // chaque changement d'onglet — remplacé.]
  const historyKey = `history|${tabPress.count}`;
  const agendaKey = `${tabPress.count}|${pendingDay !== undefined ? at : ""}`;
  // Vues identiques d'un rendu à l'autre : une vue réaffichée n'est pas redessinée (seuls son cadre et son fondu le sont).
  const panes = useMemo(
    () => ({
      journal: <JournalScreen onChangeView={setView} />,
      // D-554 (21/11/2026) : troisième onglet « Plan ».
      plan: <PlanScreen onChangeView={setView} />,
      // D-714 (23/12/2026) : onglet « Historique » — même écran que l'Agenda, liste à la date réelle.
      history: <CalendarWeekScreen key={historyKey} list="history" onChangeView={setView} />,
      agenda: (
        <CalendarWeekScreen
          key={agendaKey}
          {...(pendingDay !== undefined ? { initialDay: pendingDay } : {})}
          {...(pendingDay !== undefined && revealExecutionId !== null ? { revealExecutionId } : {})}
          onChangeView={setView}
        />
      ),
    }),
    [setView, historyKey, agendaKey, pendingDay, revealExecutionId],
  );
  return <TopTabPanes value={view} fade={false} panes={panes} />;
}
