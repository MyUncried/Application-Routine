# Mission — Vue Déroulé : la chronologie de la séance (D-630)

## Identifiant et objectif
`COMPOSITION-DEROULE-CHRONOLOGIE-D630` : développer l'option « Déroulé » du contrôle Liste | Déroulé de la Composition. Elle affiche la chronologie de la séance en lecture seule, avec la durée de chaque étape et le total, sans heure de début.

## Branche et commit de départ
- Code : `recette/agenda-axe-20261124` (C:\Dev\KODJO-SERVE), départ `44acde4f0`.
- Sources lues sur `docs/planification-grille-creneaux` @ `005e11cec`, sans fusion :
  - `docs/PROMPT-CLAUDE-CODE-DEROULE-CHRONOLOGIE-2026-12-03.md` ;
  - DSF `docs/DSF-CIRCUIT-CYCLE-LISTE-DEROULE-2026-12-02.md` § 4 et § 8 ;
  - registre ch. 07, D-630.
- Figma (Prototype MVP) : `13818:24906` (écran) et `13819:24940` (contrôle, Déroulé sélectionné), lus par `get_design_context`.

## Périmètre demandé / traité
Tous les points du prompt ont été traités, aux réserves près signalées plus bas.

1. **Contrôle à deux options** (`ListTimelineToggle`). Il a deux zones de toucher.
   - **Liste sélectionnée** : comportement d'avant. Toucher Liste alterne liste condensée et liste avec illustrations, avec le symbole dans le cercle.
   - **Déroulé sélectionné** : pastille blanche à droite (x = 160 − 3 − 82), ombre de la maquette, sans cercle ni symbole. Toucher Liste revient à la Liste dans son dernier état.
   - La taille est inchangée (160 × 38). L'état choisi est conservé pendant la composition (état de l'écran).
2. **Corps en mode Déroulé** (`CompositionChronology`). La chronologie remplace le `ScrollView` de la liste : plus de rail, de cartes ni de bouton flottant. La zone de contexte, le titre, le total et l'action finale ne changent pas.
3. **Contenu** (`chronologyPresentation.ts`) : la même chaîne que le lancement d'une séance (`ExecutionService`), sans nouvelle règle de calcul.
   - Chaîne : `toStructuredSessionInput`, puis `createExecutionSnapshot`, `launchabilityOf` et `compileExecutablePlan`. Ce dernier est lui-même construit sur `expandStructure` / `expandComposedStructure`.
   - Les étapes du plan sont mises en lignes : compte à rebours, séries et pauses, changement de côté, récupérations, repos, point d'arrêt, fin de séance.
   - Formats : EMOM (une ligne par fenêtre), AMRAP (buy-in, tours), For time (étapes de la portée), Death by (un intervalle par fenêtre).
   - Circuits tour par tour et cycles par passage.
4. **Titres de bloc** en capitales, Inter Semi Bold 12, interlettrage 0,48 :
   - exercice à séries (aucun titre pour une seule série) ;
   - format : nom du modèle et résumé, par exemple « EMOM · 3 intervalles · 2 mvts dans chaque » ou « AMRAP · 5′00″ » ;
   - circuit : « Circuit B · passage 1 / 3 » ;
   - cycle : « Cycle · passage 1 / 2 ».
5. **Lignes** de 40 de haut, rail de 20, barre 4 × 24 de rayon 2. Libellé en 15 (Semi Bold puis Regular `#5A5A63`). Durée en Roboto Condensed 13 (`EXEC_FONT`) : Bold pour une étape travaillée, Regular `#8A8A93` pour une ligne grise. Barres :

   | Ligne | Couleur |
   |---|---|
   | Format | `formatModelTint(model).dark` (jeton D-646) |
   | Buy-in d'AMRAP | `tint` |
   | Circuit | `colors.selection` |
   | Exercice standard | `#5F9E8A` (Figma) |
   | Lignes grises | `#E4E4E8` |
   | Compte à rebours | `#C9C9D1` (Figma) |

   Une cible estimée (contribution `estimated` du plan) s'affiche avec « ≈ ». Marges latérales : 24.
6. **Aucune heure de début** : aucune colonne d'heure.
7. **Accessibilité** :
   - chaque ligne est lue « libellé, durée » (durée parlée, « environ » si estimée) ;
   - les titres sont des en-têtes ;
   - les deux options sont des boutons avec l'état `selected`, la valeur de la Liste (condensée ou avec illustrations) et des indications.
8. **Performance** : `FlatList` virtualisée, avec `getItemLayout` sur une hauteur fixe de 40, `windowSize` 7, `initialNumToRender` 20 et `removeClippedSubviews`. La compilation est mémorisée sur le brouillon.

## PRESERVE / CHANGE / FORBIDDEN
- **PRESERVE** (démontré) :
  - **Mode Liste et ses deux états** : en Liste, le corps (`composition-body`), les cartes, le rail, le glisser-déposer et le bouton flottant sont rendus par le même code, inchangé. Seul un conditionnel `chronologyView` les entoure.
    - Les tests D-641 (illustrations du format) et Écart 3 (barre de séries) passent avec le toucher de la zone Liste.
    - La bascule Liste → Déroulé → Liste garde le brouillon identique (même référence) et restaure les illustrations (test d'écran).
  - **Calculs, développement du plan, moteur, stockage** : aucun fichier de `src/domain` n'est modifié (`git diff --stat`). Le plan est lu, jamais réécrit.
  - **Formats, clavier, modales, exécution** : non touchés.
- **CHANGE** :
  - état « Déroulé sélectionné » du contrôle ;
  - deux zones de toucher (comme le demandait la mission D-621) ;
  - nouvelle vue de chronologie ;
  - libellés `composition.view.*` et `composition.chronology.*` (fr, en).
- **FORBIDDEN** (respecté) :
  - aucun calcul ni moteur modifié ;
  - aucune primitive native remplacée (`FlatList` native de RN) ;
  - pas de réécriture de tests en masse : seules 3 assertions sur l'ancien interrupteur unique sont adaptées et annotées avec leur date ;
  - aucune heure de début.

## Constats et choix techniques
- **Durées et sexagésimal** : le formateur existant `formatPrimeDuration` donne « 45″ » et « 1′00″ ». Figma écrit « 0’45’’ » dans les libellés ; la règle de Hermann du 08/11/2026 (primes, « S″ » sous une minute) l'emporte.
- **Tours d'AMRAP** : durée = durée du bloc moins le buy-in (Figma : 5′00″ − 40″ = 4′20″). C'est une soustraction d'affichage, sans règle nouvelle. Si le buy-in n'a pas de durée connue, la ligne Tours n'a pas de durée.
- **Cible en répétitions sans motif ni cadence** : le plan ne donne pas de durée (`omitted`), donc la ligne n'a pas de durée. Aucune estimation n'est inventée.
- **Classe D, fichier renommé** : le module pur s'appelle `chronologyPresentation.ts`. `compositionChronology.ts` entrait en collision de casse avec `CompositionChronology.tsx` sous Windows.

## À CLARIFIER (Hermann)
1. **Séance vide** : le prompt cite un « message d'état vide existant », mais la Composition n'en a aucun. La vue reste vide ; aucun texte n'a été inventé.
2. **Séance incomplète ou non lançable** : sans plan exécutable, il n'y a pas de chronologie. J'ai affiché un texte provisoire, « Le déroulé s'affiche quand les paramètres de la séance sont complets. », hors maquette. Il est à valider ou à remplacer.
3. **Couleur des titres** :
   - titre de cycle : couleur non dessinée, gris `#5A5A63` repris du titre d'exercice ;
   - titre d'un circuit issu d'un format (Tabata, etc.) : couleur du format, avec « N tours », sans titre par passage.
4. **Libellé de côté** (« D » / « G ») et **lignes Death by** (« Intervalle · … », durée de la fenêtre) : absents de la maquette, choisis au plus simple.

## Preuves et tests
- Nouveaux tests :
  - `src/features/sessions/__tests__/chronologyPresentation.d630.test.ts` (5 tests). Ils couvrent la séance complète de la consigne : exercice à 2 séries avec pause et récupération, point d'arrêt, EMOM, circuit de 3 tours, AMRAP avec buy-in, cycle de 2 passages. L'ordre et les durées sont vérifiés ligne par ligne ; chaque étape travaillée du plan a sa ligne avec la même durée ; il n'y a aucune heure à gauche ; une cible estimée porte « ≈ » ; une séance vide n'a pas de chronologie.
  - `src/features/sessions/__tests__/CompositionScreen.chronology.d630.test.tsx` (4 tests) : vue à la place des cartes et du bouton flottant ; total identique à la zone de contexte ; action finale présente ; lecture seule avec libellés « libellé, durée » ; bascule sans perte ; séance vide.
- Tests adaptés, avec l'ancien texte annoté :
  - `ListTimelineToggle.taille.test.tsx` : 4 tests, dont les deux options ;
  - `CompositionScreen.arbitrages0312.test.tsx` ;
  - `CompositionScreen.test.tsx`.
- `tsc --noEmit` : OK. `eslint` sur les fichiers nouveaux : OK.
- Suites larges (`src/features/sessions`, `src/shared`, `src/domain/execution`) : 15 échecs dans 7 suites (`ExerciseScreen`, `CatalogueLifecycle.e7`, `pre4Story11Controls`, `ExerciseRecovery`, `CompositionScreen.r7`, `compositionRail`, `compositionDeletion`), plus T01-S10 dans `CompositionScreen.test`. **Tous antérieurs** : les mêmes 7 suites, relancées sur le commit de départ `44acde4f0` dans un arbre de travail temporaire, donnent les mêmes 15 échecs ; T01-S10 est l’échec connu. Aucun échec nouveau.

## Synchronisation code / documentation
Classe **A** : le code rejoint D-630 et le DSF § 8, déjà écrits sur la branche docs. Aucun document modifié sur cette branche. Les points À CLARIFIER ci-dessus sont consignés ici, sans règle promue.

## À vérifier sur iPhone
- lisibilité des lignes et des durées ;
- couleurs par format ;
- défilement fluide d'une longue séance (cycles et circuits développés) ;
- bascule Liste ↔ Déroulé (pastille à droite, retour à la Liste dans son état) ;
- ombre de la pastille.

## Fichiers modifiés
- `src/shared/ui/ListTimelineToggle.tsx`
- `src/features/sessions/CompositionContextHeader.tsx`
- `src/features/sessions/CompositionScreen.tsx`
- `src/features/sessions/CompositionChronology.tsx` (nouveau)
- `src/features/sessions/chronologyPresentation.ts` (nouveau)
- `src/shared/i18n/resources/fr.ts`, `src/shared/i18n/resources/enScreensComposition.ts`
- Tests : les 5 fichiers cités ci-dessus.
- Ce rapport.

## Commit final et état Git
Commit dédié « feat(composition): vue Déroulé — chronologie de la séance (D-630) » sur `recette/agenda-axe-20261124`, sans fusion ni push.
