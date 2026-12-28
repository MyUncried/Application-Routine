# 2026-12-28 — TABLEAU-DE-BORD-TUILES

## Objectif

Tableau de bord d'un programme (`ProgramDashboardScreen`, D-722) : afficher les tuiles **Adhérence**, **Complètes** et **Douleur** à côté de la tuile Programme. Elles étaient bloquées faute de règle (rapport `2026-12-28_TABLEAU-DE-BORD-ORDONNEES.md`). Hermann a donné leurs règles le 28/12/2026. Texte intégral :

« 1. Adhérence = réalisées ÷ (réalisées + manquées). Une séance encore rattrapable ne compte ni au numérateur ni au dénominateur : elle peut encore être faite (D-721 : manquée = délai de rattrapage écoulé). Réalisée = terminée, partielle ou abandonnée (D-717), y compris un rattrapage ou une séance faite en avance. C'est le même calcul que la barre de la Synthèse (18 réalisées, 2 manquées → 90 %, « 18 / 20 »).

2. Complètes = terminées ÷ réalisées. Oui : partielles et abandonnées comptent comme non complètes (« 16 / 18 » → 89 %).

3. Douleur :
- relevé AVANT la séance (celui de la première séance du jour) : c'est l'état de base, comparable d'un jour à l'autre ; celui de fin de séance dépend de l'effort de la séance ;
- valeur = moyenne des relevés de la semaine en cours (du lundi à aujourd'hui) ;
- flèche = écart avec la moyenne de la semaine précédente entière, en points : ↓ vert si la douleur baisse, ↑ orange si elle monte, rien si égal ou si la semaine précédente n'a pas de relevé ;
- aucun relevé cette semaine : « — / 10 », libellé « Aucun relevé cette semaine ».
- tuile affichée seulement si le suivi de la douleur est actif pour le programme (D-551). »

## Branche et commit de départ

- Branche : `feat/tableau-de-bord-tuiles`, worktree `C:\Dev\KODJO-TUILES`.
- Base : `origin/integration/fortime-programmes-20261211` @ `71f215c20`.
- Rien n'a été poussé ni fusionné.

## Périmètre demandé et périmètre traité

| Point | Demandé | Traité |
|---|---|---|
| Fonctions pures | `adherenceTile`, `completeTile`, `painTile`, testées | Fait |
| Compteurs | Mêmes réalisées et manquées que la Synthèse | Fait : `counts.done` et `counts.missed`. Ajout de `counts.completed` |
| Dénominateur 0 | « — », jamais de division par zéro | Fait |
| Relevé de douleur | Avant séance, un par jour (première séance), séances du programme | Fait : lecture groupée de `execution_pain_readings` (moment `BEFORE`) avec `executions.program_id` |
| Rangée de 4 tuiles | Ordre et style de Figma ; Douleur absente sans suivi | Fait : 4 tuiles de même largeur, 3 sans Douleur |
| Programme terminé | Toute la durée ; Douleur = dernière semaine et la précédente | Fait, y compris un programme arrêté avant sa fin (D-547) |
| Affichage en un temps | Oui | Fait : relevés lus dans la même lecture groupée (`dashboardReads`) |
| Démonstration | Relevés avant séance quand le suivi est actif | Aucun programme de démo n'avait le suivi actif : activé sur Reprise et Programme libre, avec des relevés |
| Documentation | Patch DSF et registre, classe B | Préparé, **non appliqué** (D-731) |

## PRESERVE / CHANGE / FORBIDDEN

- **PRESERVE** :
  - la tuile Programme : calcul `programTile`, textes, style sélectionné, identifiants de test ;
  - les calculs existants de `computeProgramDashboard` (Synthèse, Cumul, Manquées, Évolution, Répartition, bandes) ;
  - les couleurs : bleu pour le réalisé, orange pour le manqué ;
  - le reste de l'écran ;
  - les autres usages du dépôt des programmes ;
  - le comportement des programmes de démonstration Marathon et Cycle.
- **CHANGE** :
  - `counts.completed` et `pain` ajoutés au résultat du calcul ;
  - trois fonctions pures ;
  - lecture `painBeforeReadings` (optionnelle dans le port) et champ `painBefore` de `ProgramDashboardReads` ;
  - rangée des tuiles : composant `IndicatorTile`, largeur `flex: 1` au lieu de 90 ;
  - libellé gris pour les tuiles non sélectionnées (Figma `16019:30583`) ;
  - textes i18n fr et en ;
  - démonstration : suivi de la douleur et relevés pour Reprise et Programme libre.
- **FORBIDDEN** :
  - aucune valeur estimée ;
  - aucun orange hors du manqué, sauf la flèche ↑ de Douleur, demandée explicitement par Hermann ;
  - aucun texte en dur ;
  - aucune fusion ni aucun push.

Vérification de PRESERVE :
- Les tests existants de l'écran et du calcul passent : affichage en un temps, tuile Programme en cours et terminé, orange seulement sur le manqué, axes, contrôles, Replanifier, menu.
- Les seules assertions modifiées sont les `toEqual` sur `counts`, qui reçoivent le nouveau champ `completed` (valeurs existantes inchangées).
- Ancien test « aucune tuile sans règle écrite » : remplacé par le test des trois tuiles, puisque la règle existe maintenant.
- À 378 de large, `flex: 1` avec un espacement de 6 redonne 90 par tuile.

## Analyse historique

- `6c726acc0` : création de l'écran, sans la rangée de tuiles (« indicateurs non encore spécifiés »).
- `5c0557d68` : tuile Programme ; Adhérence, Complètes et Douleur bloquées faute de règle (D-723 préparé).
- `ca4b8f63c` : stockage de la douleur avant la séance (`execution_pain_readings`, migration 043, `recordPainBefore`). Pour un parcours, la valeur saisie sur la séance 1 est copiée sur chaque séance : la règle « première séance du jour » garde une seule valeur.
- `79b2f7a55` : programmes de démonstration, tous avec `painTracking: false`.
- Pas de régression : c'est une évolution demandée.

## Constats et décisions

### Où est le relevé, comment D-551 s'applique

- **Relevé** : table `execution_pain_readings`, moment `BEFORE` (migration 043, `ProgramService.recordPainBefore`), une valeur par Exécution.
  - Le moment `AFTER` existe aussi (migration 044, douleur de fin de séance) : il est exclu par la requête.
  - Le rattachement au programme se fait par `executions.program_id`, figé au lancement (même référence que `executionFeedbacks`, D-721).
  - Seuls comptent donc les relevés des séances rattachées au programme.
- **Suivi** : `Program.painTracking`, l'interrupteur du programme (D-551). Le retrait de l'accord le désactive partout (`disablePainTrackingEverywhere`). La tuile est absente si `painTracking` est faux.
- Le relevé n'est enregistré que si le suivi était actif au lancement (`painOptionFor`). Un programme dont le suivi a été désactivé n'affiche pas la tuile, même s'il a d'anciens relevés.

### Calculs

- Adhérence = `done / (done + missed)` ; Complètes = `completed / done` ; pourcentages arrondis à l'entier (`Math.round`, comme la tuile Programme).
- Réalisée = séance ayant une dernière Exécution réalisée (`periodItemsOf`), y compris un rattrapage, une séance faite en avance, ou une séance replanifiée réalisée (D-721).
- Douleur :
  - relevés du programme, un par jour local : celui de l'Exécution la plus tôt dans la journée ;
  - semaine en cours : du lundi au jour de référence ;
  - semaine précédente : du lundi au dimanche d'avant ;
  - moyennes arrondies à une décimale ;
  - écart = différence des deux moyennes affichées, à une décimale, pour que l'écart affiché corresponde aux deux valeurs ; 0,0 donne « rien » ;
  - jour de référence : aujourd'hui ; pour un programme terminé, son dernier jour (date de fin, ou jour de l'arrêt s'il a été terminé avant).
- Formatage : une décimale (`toFixed(1)`) et séparateur de la région (`decimalSeparator` de `shared/i18n/format`) : « 2,3 / 10 », « 5,0 / 10 », « ↓ 1,7 pt ».
- Couleurs :
  - ↓ : `GREEN` (`#087751`), la constante existante de l'écran, identique à Figma `16019:30600` ;
  - ↑ : `MISSED` (`#E58C26`), exception demandée par Hermann (« ↑ orange si elle monte »), citée dans le code.

### Figma (`16019:30399`)

Tuiles `16019:30575`, `16019:30582`, `16019:30589` et `16019:30596` :
- 90 × 62, espacées de 6, coins 7 ;
- fond blanc et contour `#DBDFE6` (`CARD_BORDER`) pour les tuiles non sélectionnées ;
- libellé Semi Bold 10, gris `#566173` ; valeur Semi Bold 16 ; note Medium 10, grise, verte pour la flèche de Douleur.

Écarts :
- Figma écrit « 18 / 20 · Début » pour l'Adhérence. Hermann dit « 18 / 20 » : « · Début » n'est pas affiché.
- Figma n'a pas de variante à trois tuiles. Les trois tuiles prennent des largeurs égales, comme demandé à défaut.
- Les tuiles portent une interaction prototype dans Figma (DSF § 2 : chaque tuile mène à son écran, non spécifié) : non câblée, comme pour la tuile Programme.
- Couleur de valeur `#202229` dans Figma : la tuile Programme utilise déjà `TEXT` (`#172031`), gardé pour l'homogénéité.

### Douleur sans flèche

Avec des relevés cette semaine mais sans flèche (égal, ou semaine précédente sans relevé), la tuile n'a pas de troisième ligne : Hermann dit « rien ». La hauteur minimale de 62 garde l'alignement.

### Démonstration

- Avant : aucun programme de démo n'avait le suivi actif, donc jamais de tuile Douleur.
- Ajouté : `pain: { from, to }` pour la **Reprise** (5 → 1) et le **Programme libre** (4 → 2).
  - Pour chaque séance jouée, un relevé avant séance est enregistré par `ProgramService.recordPainBefore` : valeur interpolée selon l'avancement du programme, ±1, stable (`demoRandom`).
  - Le programme est créé avec `painTracking: true`.
- **Accord D-551** : un programme qui suit la douleur suppose l'accord de l'utilisateur. Le jeu de démo le donne (`grantPainConsent`) seulement s'il manque ; un accord existant est conservé. Conséquence visible : Profil › Confidentialité indique l'accord et « Effacer mes relevés » devient actif. À valider par Hermann (voir « À clarifier »).
- Marathon et Cycle : inchangés.
- Valeurs obtenues (démo générée le lundi 28/12/2026 à 14 h, test `demoPrograms.test.ts`) :

| Programme | Adhérence | Complètes | Douleur |
|---|---|---|---|
| Marathon (terminé) | 96 % · 73 / 76 | 89 % · 65 / 73 | absente |
| Cycle (terminé) | 92 % · 33 / 36 | 94 % · 31 / 33 | absente |
| Reprise (terminé) | 89 % · 16 / 18 | 100 % · 16 / 16 | 2,3 / 10 · ↑ 0,3 pt (orange) |
| Programme libre (en cours) | 79 % · 15 / 19 | 87 % · 13 / 15 | — / 10 · Aucun relevé cette semaine |

Le programme libre n'a aucun créneau le lundi, d'où « — / 10 » un lundi. La flèche apparaît dès qu'une séance est faite dans la semaine, par exemple le créneau rattrapable de dimanche.

## Documentation

Classe **B** : évolution validée par Hermann. Le patch est préparé et vérifié, mais **non appliqué** : `_bmad-output/TABLEAU-DE-BORD-TUILES/integration-documentaire-registre.patch`.

- **DSF § 2** : la phrase « non affichées » de D-723 est annotée « Remplacé (D-731) ». Ajout des trois règles citées, de l'affichage, du cas sans Douleur et du programme terminé.
- **DSF § 9** : exception datée pour l'orange de la flèche ↑.
- **Registre** : nouvelle entrée **D-731**. Elle remplace la mention « à décider » de D-723.
- **Numéro** : la demande disait « à la suite » de D-723. D-724 à D-730 sont déjà pris par des patchs en attente d'autres chantiers (filtres, calendrier, affichage en un temps, animation des listes, filtrer par routine). D-731 est le premier numéro libre (décision technique).
- **Dépendance** : ce patch s'applique **après** celui de D-723 (`_bmad-output/TABLEAU-DE-BORD-ORDONNEES/…`).
- **Vérification** : index temporaire, `read-tree origin/docs/programmes-paliers-reconciliation-20261210` (`b33f0ae1b`), puis `apply --cached` du patch D-723, puis `apply --cached --check` de ce patch : **OK**. Seul sur la branche docs, il échoue, comme attendu.

## Tests

| Contrôle | Résultat |
|---|---|
| `npx tsc --noEmit -p .` | OK |
| ESLint sur les 14 fichiers modifiés | 0 erreur. 2 avertissements `import/no-duplicates` déjà présents dans `ProgramService.ts` (deux imports existants du même module) |
| `rc.js` (`../KODJO-TUILES/src/features/programs/ProgramDashboardScreen.tsx`) | 19 composants compilés, dont `Tiles`, `PainIndicatorTile` et `IndicatorTile` ; aucun échec |
| Jest `--maxWorkers=2` `src/features/programs` + `migration043.painReadings.test.ts` | 57 / 58 suites, 651 / 652 tests ; seul échec : `ProgramCreationAbandon.integration`, déjà présent |
| `programDashboard.test.ts` | 31 / 31 |
| `ProgramDashboardScreen.test.tsx` | 18 / 18 |
| `demoPrograms.test.ts` | 16 / 16 |
| `migration043.painReadings.test.ts` | 4 / 4 |
| `translationParity`, `i18n/index` | 58 / 58 |
| `hardcodedUserText.test.ts` | Échec déjà présent (`programPerfWorld.ts`) ; aucun fichier de cette livraison cité |
| D-714 | Non concerné, non lancé |

Tests chiffrés ajoutés :
- **Adhérence** :
  - 18 réalisées et 2 manquées donnent 90 % et « 18 / 20 » ; 0 / 0 donne « — » ;
  - jeu de test : 3 / 4 = 75 %, la séance rattrapable du 14 étant exclue ;
  - un rattrapage (créneau du 9 fait le 11) donne 4 / 4 = 100 % ;
  - une séance faite en avance (créneau du 16 fait le 13) donne 4 / 5 = 80 %.
- **Complètes** :
  - 16 / 18 donne 89 % ; aucune réalisée donne « — » ;
  - partielle et abandonnée non complètes : 2 / 4 = 50 %.
- **Douleur** :
  - moyenne 2, 3, 2 = 2,3 ; la seconde séance du lundi (7) est ignorée, le relevé d'un autre programme (10) aussi ;
  - semaine précédente 4,0, d'où −1,7 ;
  - la première séance du jour l'emporte, quel que soit l'ordre de lecture ;
  - hausse : +3,0, en orange ; égal : rien ; semaine précédente sans relevé : rien ;
  - aucun relevé cette semaine : « — / 10 » et « Aucun relevé cette semaine » ;
  - suivi inactif : tuile absente ;
  - programme terminé : semaine du 19 au 25, valeur 2,5, écart −2,5 ;
  - programme arrêté le 13 : semaine de l'arrêt, valeur 2, écart −3.
- **Relevé d'avant, pas d'après** : test du dépôt SQLite. Le relevé `AFTER` et les Exécutions hors programme sont exclus.
- **Écran** :
  - ordre Programme, Adhérence, Complètes ; largeur égale ; pas de Douleur sans suivi ;
  - Douleur en 4ᵉ position : « 2,3 / 10 » et « ↓ 1,7 pt » en `#087751` ; « ↑ 3,0 pt » en `#E58C26` ; égal sans note ; « — / 10 » et libellé ;
  - « — » et « 0 / 0 » sans séance ;
  - programme terminé : Adhérence 30 % (3 / 10), Complètes 67 %.
- **Affichage en un temps** : un seul passage, avec les quatre tuiles et la Douleur.

## Hypothèses non démontrées

- La lisibilité de « — / 10 » et d'« Aucun relevé cette semaine » (10 Medium) dans une tuile de 90 de large n'est pas vérifiée. Le texte est limité à une ligne (`numberOfLines={1}`) : il pourrait être tronqué sur un écran étroit.
- Le « jour » d'un relevé est le jour local du début de l'Exécution, comme pour le reste de l'écran.

## À clarifier (Hermann)

- 🔵 **Accord D-551 donné par la démonstration** : le jeu de démo donne l'accord au suivi de la douleur s'il manque, sinon deux programmes suivraient la douleur sans accord. Le garder ainsi, ou ne pas toucher à l'accord ?
- Figma écrit « 18 / 20 · Début » ; le texte de Hermann dit « 18 / 20 ». « · Début » n'est pas affiché.
- Pour un programme terminé, le libellé reste « Aucun relevé cette semaine » (texte de Hermann), alors qu'il s'agit de la dernière semaine du programme.

## À vérifier sur iPhone

- La rangée de quatre tuiles : largeurs égales, alignement, textes non tronqués.
- La rangée de trois tuiles (programme sans suivi de la douleur).
- Les couleurs : flèche verte ↓ et orange ↑.
- La Reprise (terminée) : Douleur 2,3 / 10 ↑ 0,3 pt.
- Le programme libre un lundi : « — / 10 » ; après une séance faite, une valeur et une flèche.

## Fichiers modifiés

- `src/features/programs/programDashboard.ts`
- `src/features/programs/ProgramDashboardScreen.tsx`
- `src/features/programs/ProgramService.ts`
- `src/domain/programs/ProgramRepository.ts`
- `src/infrastructure/database/repositories/SqliteProgramRepository.ts`
- `src/domain/programs/demoPrograms.ts`, `src/features/programs/demo/createDemoPrograms.ts`
- `src/shared/i18n/resources/frPrograms.ts`, `src/shared/i18n/resources/enPrograms.ts`
- `src/test-utils/programDashboardFixtures.ts`
- Tests :
  - `src/features/programs/__tests__/programDashboard.test.ts`
  - `src/features/programs/__tests__/ProgramDashboardScreen.test.tsx`
  - `src/features/programs/__tests__/demoPrograms.test.ts`
  - `src/infrastructure/database/__tests__/migration043.painReadings.test.ts`
- Patch documentaire : `_bmad-output/TABLEAU-DE-BORD-TUILES/integration-documentaire-registre.patch`
- Ce rapport.

## Commit final et état Git

Commit unique sur `feat/tableau-de-bord-tuiles`. Le hash et l'état Git sont donnés dans la réponse de livraison.
