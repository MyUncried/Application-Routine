# Rapport de mission — PLANIFICATION-PLANTAGE-CHOIX-PROGRAMME

- **Objectif** : corriger le plantage signalé par Hermann le 14/12/2026 (« la solution vient juste de planter », « je sélectionnais un programme dans le catalogue des programmes pour une planification de séance »).
- **Dépôt / branche** : `C:\Dev\kodjo-programmes-lot2`, `programmes/vues-descriptives-20261213`.
- **Commit de départ** : `88a159bb8`.

## Constats

- Le journal de Metro ne contient aucune erreur JavaScript au moment du plantage : c'est un plantage natif.
- Les erreurs plus anciennes du journal (`PlanningWheelPopover doesn't exist`, `replace of undefined`, `useAccountService`) viennent de versions intermédiaires chargées par rechargement à chaud pendant les modifications. Elles sont absentes du code committé.
- Depuis D-697 (`8baada2e5`), les calendriers de la planification restent montés dans leurs tiroirs ; avant, ils ne l'étaient que dans un popover ouvert.
- Choisir un programme fixe les bornes : minimum = début de la routine (calendrier de Fin) ou début autorisé (calendrier de Début), maximum = fin du programme. Les dates de la routine ne sont alignées qu'à l'enregistrement (D-566). Quand le début de la routine tombe après la fin du programme choisi, la borne haute précède la borne basse.
- `DateCalendar` transmettait alors `{start, end}` tel quel au `DatePicker` SwiftUI : un intervalle dont la borne basse dépasse la borne haute est une erreur fatale de Swift.
- Les roulettes (`SwiftUIPicker`) sélectionnent par étiquette : une valeur absente de la liste ne provoque pas de plantage.

## Attribution

- **Démontrée** (complément du 14/12/2026) : journal de plantage iOS transmis par Hermann (`RoutineDev-2026-12-14-010947.ips`, iPhone OS 26.7.3, 01:09:47).
  - `EXC_BREAKPOINT` / `SIGTRAP` sur le fil principal.
  - Pile : `_assertionFailure` ← `DatePickerView.createDatePicker()` ← `DatePickerView.body.getter` (Expo UI, SwiftUI).
  - L'assertion est levée à la construction de l'intervalle de dates du calendrier natif, ce qui correspond au mécanisme décrit ci-dessus.
  - Le plantage précède le commit de correction `1ba3ab592`.
- **Mécanisme introduit** par D-697 (`8baada2e5`), qui garde les calendriers montés. Le défaut latent d'intervalle de `DateCalendar` existait avant.
- [Première analyse : « Plausible — cause non reproduite sur appareil, déduite du code et du geste » — remplacée par la preuve ci-dessus.]

## Modification

- `src/features/planning/PlanningControls.tsx` (`DateCalendar`) : une borne haute antérieure à la borne basse est ramenée sur la borne basse. Classe D (technique, sans règle nouvelle).
- Test : `src/features/planning/__tests__/dateCalendarRange.test.tsx`.

## Preuves et tests

- `npx jest -w 2 src/features/planning src/domain/planning src/features/programs` : 540 réussis, 1 ignoré, 0 échec.
- `npx tsc --noEmit -p .` : 0 erreur.

## Vérifications sur iPhone

1. Démarrage à froid.
2. Planifier une séance, ligne Programme, choisir un programme dont la fin précède le début prévu : pas de plantage.
3. Ouvrir Début et Fin : le calendrier est borné à la période du programme.
4. Enregistrer : question D-566 inchangée.

## Non corrigé / hors périmètre

- Aucun.

## Commit final et état Git

Communiqués dans le message de clôture ; le rapport est inclus dans le commit.
