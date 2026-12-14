# Mission RECETTE-LOT2-ECARTS-14H — écarts de la recette iPhone du 14/12/2026 (après-midi)

- **Identifiant / objectif** : corriger les écarts restants du cahier « Recette Programmes lot 2 » (artefact claude.ai, résultats lus le 14/12/2026 vers 14 h 30) :
  - KO `d697-format` : « Ouvrir une routine existante : une page blanche s’ouvre avant d’afficher le contenu », vidéo de 12 h 23 ;
  - constats a à d du champ « Autres constats ».
- **Branche / commit de départ** : `programmes/vues-descriptives-20261213`, `da1aedfa7`.
- **Périmètre demandé** : « tu peux corriger les écarts ».
- **Périmètre traité** : les cinq écarts. Tous les autres points du cahier sont OK ou Sans objet ; les anciennes versions KO (lot 2) ont déjà leur v2 OK.

## Constats et corrections

| Écart | Constat | Correction | Classe |
|---|---|---|---|
| KO `d697-format`, page blanche | Vidéo lue image par image : la feuille monte vide pendant environ 0,5 s, puis tout apparaît. Cause : depuis le KO « Format » du matin, le formulaire attend la routine, son programme **et le Catalogue complet des séances**, relu à chaque ouverture. | `useSessionCatalogue({ fromLastRead: true })` démarre la planification sur le dernier Catalogue lu (Journal, Agenda…), par service ; la relecture suit comme avant. La règle « rien ne change pendant l’ouverture » est gardée. Les autres écrans sont inchangés (option non demandée par eux). | D (anomalie) |
| a) latence d’environ 1 s, « Aucune » → « Toutes les » | La roulette native ne rend son choix qu’à l’arrêt de la rotation. | Réglée par b : le segmenté réagit au toucher. La roulette reste montée sous « Aucune », hors du tiroir et sans touchers : elle n’a pas de temps d’apparition. | B (avec b) |
| b) segmenté « Aucune \| Programmée » | — | Tiroir Répétition, de haut en bas :<br>• segmenté natif (`Segmented`, `pickerStyle("segmented")`, déjà utilisé par la carte de structure) ;<br>• roulette : préfixe accordé seul, nombre, unité. « Aucune » est retiré de la roulette.<br>La hauteur du tiroir suit au rythme des fondus. Libellé « Programmée » ajouté (fr ; en : « Scheduled »). | B |
| c) nom de la séance rappelé dans la zone dépliée | La règle était déjà corrigée à `5a256bfa2` (02 h 16) ; le constat est signalé de nouveau. Le cas exact n’est pas reproduit (aucune capture). Hypothèse : une différence invisible entre le nom de la routine et celui de la séance. | `isSameJournalName` compare désormais « à l’œil » : forme Unicode NFC, espaces consécutifs ou insécables réduits. | A |
| d) parcours, filet au-dessus du nom de la séance | Le filet était en tête de la composition, donc sous le nom. | Filet (1, retrait de 8, couleur des séparateurs) placé avant le nom des séances 2 et suivantes, avec 4 au-dessous. La composition n’a plus de filet. | B |

## PRESERVE / CHANGE / FORBIDDEN

- **PRESERVE** :
  - roulettes natives : la Répétition garde le même `PlanningWheel` ; nombre et unité sont inchangés ;
  - lignes Jours, Pendant / Jusqu’au, Rappel, Début, Programme ;
  - règle d’ouverture sans changement visible ;
  - zone dépliée : marges, nom omis, composition ;
  - écrans du Catalogue, du Journal et de l’Agenda : aucun changement de leur lecture.
- **CHANGE** :
  - colonne gauche de la roulette Répétition, réduite au préfixe ;
  - segmenté ajouté en tête du tiroir ;
  - filet du parcours déplacé ;
  - comparaison des noms ;
  - état initial du Catalogue de la planification.
- **FORBIDDEN, respecté** : aucune primitive native remplacée ; aucune modale ajoutée.

## Synchronisation code / documentation

- **Spec du lot** : `_bmad-output/programmes-vues-descriptives/spec-programmes-vues-descriptives.md`, quatre lignes ajoutées (classes ci-dessus).
- **Registre D-697** (branche `docs/programmes-paliers-reconciliation-20261210`) : `_bmad-output/programmes-vues-descriptives/patch-D697-repetition-segmente.patch`, **préparé, non appliqué**.
  - Il s’applique après `patch-D697-recette-1412.patch`, lui aussi préparé et non appliqué.
  - `git apply --check` des deux à la suite sur un index temporaire à `cff35c7b4` : OK.
  - L’ancienne formulation est conservée entre crochets.
- **Constat d** : la carte dépliée (DSF Journal § 4, r21-j-deploye) reste à annoter sur la branche normative, comme les règles D-695 de la carte dépliée. Non fait ici.

## Hypothèses non démontrées

- **Page blanche** : le temps restant dépend de la lecture de la routine et de son programme (SQLite). Il n’est pas mesurable hors appareil.
  - Si un blanc reste visible, la piste suivante est de transmettre la routine déjà lue par le Journal.
  - Première ouverture de la planification avant tout écran qui lit le Catalogue : celui-ci est encore lu à l’ouverture.
- **Constat c** : l’hypothèse de la différence invisible n’est pas démontrée. Si le nom reste rappelé, il faut une capture (nom de la carte et nom affiché).

## Preuves et tests

- **Nouveaux tests** :
  - `useSessionCatalogue.test.ts` : dernier Catalogue lu, option absente, autre service ;
  - `journal.test.ts` : accents composés ou non, espaces multiples ou insécables ;
  - `JournalScreen.integration.test.tsx` : filet de la séance 2 avant son nom, plus de filet dans la composition ;
  - `PlanningScreen.integration.test.tsx` :
    - segmenté natif « Aucune / Programmée » ;
    - roulette hors du tiroir sous « Aucune » ;
    - préfixe seul (« Toutes les », « Tous les ») ;
    - tous les tests de Répétition repassent par le segmenté.
- **Commandes et résultats** : voir le complément ci-dessous.

## À vérifier sur iPhone (Hermann)

- Ouvrir une routine existante depuis Routines : pas de page blanche ; rien ne change pendant l’ouverture.
- Répétition : segmenté « Aucune | Programmée », bascule immédiate ; roulette sans « Aucune » ; tiroir qui s’ajuste en douceur.
- Carte dépliée :
  - routine d’une séance : nom non rappelé ;
  - parcours : filet au-dessus du nom de la 2e séance.

## Fichiers modifiés

- `src/features/planning/PlanningScreen.tsx`
- `src/features/planning/JournalScreen.tsx`
- `src/features/planning/journal.ts`
- `src/features/sessions/useSessionCatalogue.ts`
- `src/shared/i18n/resources/frPlanning.ts`, `enPlanning.ts`
- Tests :
  - `src/features/planning/__tests__/PlanningScreen.integration.test.tsx`
  - `JournalScreen.integration.test.tsx`
  - `journal.test.ts`
  - `src/features/sessions/__tests__/useSessionCatalogue.test.ts`
- Documentation :
  - `_bmad-output/programmes-vues-descriptives/spec-programmes-vues-descriptives.md`
  - `_bmad-output/programmes-vues-descriptives/patch-D697-repetition-segmente.patch` (nouveau)
- Ce rapport.

## Commit final et état Git

Commit « fix(planification, routines): écarts de la recette du 14/12 après-midi … », qui contient ce rapport, sur `programmes/vues-descriptives-20261213`. Branche poussée ; arbre propre.

## Complément — résultats des tests

- **Périmètre touché** :
  - `npx jest -w 2 src/features/planning src/features/programs src/shared/i18n src/features/sessions/__tests__/useSessionCatalogue.test.ts` → 62 suites, 588 réussis, 1 ignoré, 0 échec. Un premier passage a donné 1 échec : l'assertion des libellés du segmenté, adaptée aux textes SwiftUI (`wheelLabels`), puis repassée (`PlanningScreen.integration` : 42/42) ;
  - `CatalogueScreen.test.tsx`, `CatalogueCompositionEditFlow.integration.test.tsx` et `useSessionCatalogue.test.ts` (utilisateurs du hook) : verts ;
  - typage et lint : `npx tsc --noEmit -p .` → 0 erreur ; eslint propre.
- **Échecs hors périmètre, préexistants selon toute vraisemblance** : un passage complet de `src/features/sessions` a montré des échecs dans `compositionRail` (6, `resolveRailLinks`), ExerciseScreen (feuille MFN), PRE-9 A.2 / A.2b, For time (pause par tour), Récupération de l'Exercice, PRE-8 E.7, R-7 et CompositionScreen (REWORK04, T01-S10).
  - Aucune de ces suites n'importe un fichier modifié par cette mission (`compositionRail` est inchangé depuis le 29/11/2026, `7b31054fc`).
  - La comparaison sur le commit de départ n'a pas pu être faite : la relance a été arrêtée par le système faute de mémoire. Attribution : **plausible**, non démontrée.
- **Arrêts faute de mémoire** : le système a aussi arrêté les deux serveurs Metro de la recette (LAN sur le port 8082, tunnel sur le port 8084). Ils ne sont pas relancés : à relancer à la demande avant le test sur iPhone.
