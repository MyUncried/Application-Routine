# Mission PLANIF-PENDANT-JUSQUAU — développement des lignes liées « Pendant » et « Jusqu’au »

- **Identifiant / objectif** : PLANIF-PENDANT-JUSQUAU (14/12/2026), classe A. Les règles sont déjà écrites : D-520, RM-047a, RM-257 ; elles sont détaillées dans le registre ch07, section « Planification : fin de répétition, deux lignes liées », sur `docs/planification-grille-creneaux`. Constat de Hermann : sur « Planifier une séance », dès qu’on choisit « Pendant », la date de fin n’est plus affichée.
- **Branche / commit de départ** : `programmes/vues-descriptives-20261213`, `7ff31fc44`.
- **Périmètre demandé** : sous la ligne Répétition, remplacer la ligne « Fin » et son segmenté par deux lignes toujours affichées et liées, « Pendant » et « Jusqu’au » :
  - une seule ligne dépliée à la fois ;
  - conversion immédiate dans les deux sens, même ligne dépliée ;
  - phrase de synthèse avec la date de fin à jour.
- **Périmètre traité** : le périmètre demandé, plus les adaptations strictement nécessaires du brouillon (`planningDraft.ts`) et de la synthèse (`planningSummary.ts`). Les tests ont été adaptés en conséquence.

## PRESERVE / CHANGE / FORBIDDEN

| Élément | Statut | Preuve |
|---|---|---|
| Roulette native (`PlanningWheel`, `pickerStyle("wheel")` sur iOS ; `NumberWheelPicker` sur Android) | PRESERVE | Même composant, même testID `planning-end-count-wheel`. Seule la colonne d’unité est retirée (« sans unité », D-520). |
| Calendrier (`DateCalendar` compact, bornes début / fin de programme) | PRESERVE | Même fonction `calendar(...)`, même testID `planning-end-calendar`. |
| Ligne Répétition, Jours, Rappel, Paliers, Début, Programme | PRESERVE | Ni markup ni style touchés. Les tests correspondants passent inchangés. |
| Ligne « Fin » et son segmenté « Pendant \| Jusqu’au » | CHANGE | Remplacés par les lignes `planning-for-row` et `planning-until-row`, chacune avec son `PeriodDrawer`. |
| Primitive native remplacée, modale ajoutée | FORBIDDEN, respecté | Aucune primitive remplacée ; aucune modale ajoutée (les dépliages sont en place). |

## Réalisation

- **`PlanningScreen.tsx`** :
  - `OpenRow` : la valeur `END` est remplacée par `FOR` et `UNTIL`. L’état unique `openRow` garantit une seule ligne dépliée.
  - Ligne « Pendant » : affiche « N semaines » ou « N jours » (`duringValueLabel`) et déplie la roulette du nombre, de 1 à 520.
  - Ligne « Jusqu’au » : affiche la date courte (« 11 oct. 2026 ») et déplie le calendrier.
  - Les textes des deux lignes gardent le fondu enchaîné (constat k).
  - Code retiré, devenu inutile : segmenté, `CrossFadeLayer` et ses styles, colonne d’unité de la roulette.
- **`planningDraft.ts`** :
  - `withEndCount` marque la borne enregistrée comme « pendant » ; `withEndDate` la marque comme « jusqu’au ».
  - `withUnit` recompte la fin dans l’unité de la répétition (`endInUnit`, RM-257).
  - `draftFromRoutine` recompte un « pendant » enregistré dans une autre unité.
  - `duringValueLabel` est ajouté. `withEndUnit` est retiré : il appartenait à la règle remplacée de l’unité propre du « pendant ».
- **`planningSummary.ts`** : la synthèse affiche toujours « jusqu’au <date> ». Pour une borne « pendant », la date équivalente est calculée (`endDateForCount`).
- **Conversions** : elles reprennent les fonctions existantes `endDateForCount` et `countUntil`, qui étaient déjà conformes.
  - En semaines : semaines civiles depuis celle du début, date = dimanche de la N-ième semaine ; une date en cours de semaine donne les semaines civiles qui la contiennent.
  - En jours : date = début + N − 1.

## Interprétations techniques (classe C, sans nouvelle règle)

1. **Borne enregistrée** : c’est celle de la dernière ligne modifiée. Après « Jusqu’au » le 22 août, on enregistre `UNTIL 2030-08-22` ; après « Pendant 10 » en jours, on enregistre `FOR 10`. Les deux lignes restent affichées.
2. **Changement d’unité de la répétition** (RM-257 : « garde la forme de la borne et sa date de fin ; le nombre est recompté ») :
   - « jusqu’au » garde sa date ;
   - pour « pendant », le nombre est recompté depuis la date. La date est ensuite recalculée depuis ce nombre, pour que la borne enregistrée corresponde à la date affichée. Exemple : 2 semaines (11 oct.) en jours donne 13 jours, au 11 oct.
3. **Routine bornée par un programme** :
   - quand la fin du programme tombe en cours de semaine, cette semaine est comptée ; la roulette la propose ;
   - si on la choisit, la borne devient « jusqu’à la fin du programme », que l’on ne peut pas dépasser.
4. **Routines enregistrées pendant la courte période de l’unité propre** (`end.unit` différent de l’unité de la répétition, recette du 14/12/2026, KO « Fin ») : à la relecture, le nombre est recompté dans l’unité de la répétition.

## Synchronisation code / documentation

- **Classe A** : le code rejoint D-520, RM-047a et RM-257, et le registre ch07 du 14/12/2026 (branche `docs/planification-grille-creneaux`).
- **Aucun document modifié** (« Ne touche à rien d’autre »). La règle remplacée de l’unité propre du « pendant » est annotée dans le code : commentaires datés, texte d’origine conservé entre crochets.
- **Restes du code** : les libellés i18n `end`, `endUnitWheel` et `endDuringValue`, ainsi que `endLabel` et `withEndKind`, ne servent plus à l’écran. Ils sont laissés en place (hors périmètre). `endLabel` est encore couvert par `planningGrid.test.ts`, `withEndKind` par `programPresentation.test.ts`.

## Preuves et tests

- **Nouveau fichier `src/features/planning/__tests__/planningPendantJusquau.test.ts`** (9 tests) :
  - conversion dans les deux sens, en semaines, sur l’exemple Figma : 29 sept. 2026 + 2 semaines = 11 oct. ;
  - date en cours de semaine ; conversion en jours, début compris ;
  - borne enregistrée ; changement d’unité ; relecture d’une unité étrangère ;
  - synthèse avec la date.
- **`PlanningScreen.integration.test.tsx`** :
  - deux nouveaux tests : semaines, et jours avec relecture. Ils couvrent les deux lignes toujours affichées, la roulette sans unité, une seule ligne dépliée et la mise à jour de l’autre ligne pendant qu’une ligne est dépliée ;
  - tests existants adaptés : Répétition en ligne, réactivation, planification existante, programme présélectionné (borne de semaine entamée), programme en modification.
- **`planningDraftRecette1412.test.ts`** : le test de l’unité propre du « pendant » est retiré (règle remplacée, annotée).
- **Commande** : `npx jest -w 2 src/features/planning src/features/programs src/domain/planning src/shared/i18n` → 65 suites, 635 réussis, 1 ignoré, 0 échec.
- **Typage et lint** : `npx tsc --noEmit -p .` → 0 erreur ; `npx eslint src/features/planning` → propre.

## Hypothèses non démontrées

- Rendu et fluidité des deux tiroirs (roulette, calendrier) et du fondu des textes : non vérifiés sur appareil. Jest n’exerce pas les primitives natives réelles.

## À vérifier sur iPhone (Hermann)

- Les lignes « Pendant » et « Jusqu’au » toujours visibles sous Répétition / Jours ; la date de fin reste lisible quand on règle « Pendant ».
- Roulette « Pendant » sans unité ; « 2 semaines » donne « 11 oct. 2026 » pour un début le 29 sept. 2026 ; en jours, « 10 jours » depuis le 5 donne le 14.
- Calendrier « Jusqu’au » : une date en milieu de semaine met « Pendant » à jour aussitôt.
- Une seule ligne dépliée à la fois ; synthèse en haut avec la date de fin.

## Fichiers modifiés

- `src/features/planning/PlanningScreen.tsx`
- `src/features/planning/planningDraft.ts`
- `src/features/planning/planningSummary.ts`
- `src/features/planning/__tests__/PlanningScreen.integration.test.tsx`
- `src/features/planning/__tests__/planningDraftRecette1412.test.ts`
- `src/features/planning/__tests__/planningPendantJusquau.test.ts` (nouveau)
- `.github/orchestration/reports/2026-12-14_PLANIF-PENDANT-JUSQUAU-DEV.md` (ce rapport)

## Commit final et état Git

Commit « feat(planification): PLANIF-PENDANT-JUSQUAU … », qui contient ce rapport, sur `programmes/vues-descriptives-20261213`. Branche poussée vers origin ; arbre propre.
