import { useFocusEffect } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { AppState } from "react-native";

import type { LocalDate } from "@/domain/planning/Routine";

/**
 * Jour courant d'un écran (PERF-PROGRAMMES, 27/12/2026 ; règle de Hermann du 27/12/2026 : « je ne suis pas d'accord pour que tu changes le
 * comportement sans me dire ») : la modale du programme lisait `today()` à chaque rendu ; compilée par le React Compiler, cette lecture
 * serait mémorisée et resterait figée au passage de minuit. Le jour est relu au retour au premier plan (écran et application) et au
 * changement de date ; l'état ne change que si le jour change. Classe D.
 */
export function useCurrentDay(today: () => LocalDate): LocalDate {
  const [day, setDay] = useState(today);
  const refresh = useCallback(() => setDay(today()), [today]);
  useFocusEffect(refresh);
  useEffect(() => {
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") refresh();
    });
    return () => subscription.remove();
  }, [refresh]);
  useEffect(() => {
    // Prochain minuit (heure locale) ; relancé à chaque changement de jour.
    const now = new Date();
    const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 1);
    const timer = setTimeout(refresh, midnight.getTime() - now.getTime());
    return () => clearTimeout(timer);
  }, [day, refresh]);
  return day;
}
