# 2026-12-02 — ABANDON-FORMAT — « Abandon format » pendant l'exécution (D-635)

## Identifiant et objectif

- Mission : ABANDON-FORMAT.
- Objectif : appliquer D-635 (ex-D-623 de la branche `docs/planification-grille-creneaux`, décision de Hermann du 02/12/2026) et le contrat CE-FMT-06 complété. Dans l'état En pause d'un format : Pause désactivé, Arrêt inchangé, bouton « Abandon format » qui clôt le format avec son résultat partiel (incomplet) par la feuille de fin existante, puis lance l'élément suivant.
- Sources lues sans fusion : `origin/docs/planification-grille-creneaux:docs/PROMPT-CLAUDE-CODE-ABANDON-FORMAT-2026-12-02.md`, registre ch07 de cette branche (section D-623), diff ch13 CE-FMT-06. Figma `13755:24887` consulté en lecture seule (capture et métadonnées), comme référence facultative.

## Branche et commit de départ

- Worktree `C:\Dev\KODJO-ABANDON`, branche `feat/abandon-format`, créée depuis `recette/agenda-axe-20261124` @ `d0104796e`.

## Périmètre demandé

Boutons de l'état En pause des formats (Death by, AMRAP, For time, EMOM, Tabata), présence du bouton, enchaînement vers l'élément suivant, i18n fr et en, accessibilité, tests, registre ch07 (entrée D-635) et ch13 (CE-FMT-06).

## Périmètre réellement traité

- Death by, AMRAP, For time et EMOM : traités.
- Tabata : **non traité** (voir À CLARIFIER 2).

## Constats

1. **L'état En pause d'un format n'est atteint par aucun geste de l'écran.** La Pause est désactivée dans la barre des quatre formats (registre ch07, 16/11 et 18/11/2026) et le passage en arrière-plan ne met pas un format en pause (`inForTimeWork`). Les seules pauses possibles pendant un format sont la reprise après fermeture ou changement d'heure (`RESTORE`, Q6) et la sécurité d'inactivité (`SAFETY`). En l'état, sur iPhone, « Abandon format » n'apparaît donc qu'après une reprise de l'application. Voir À CLARIFIER 1.
2. Le moteur n'avait aucune voie pour clore un format avant son terme et continuer la séance : l'Arrêt (`STOP`) termine toute la séance. Une commande de noyau `ABANDON` a été ajoutée. Elle réutilise exactement l'enregistrement de l'Arrêt (`onStop` de chaque portée de format, sans modification des politiques) et ferme ensuite la seule portée du format au lieu de la séance.
3. Le Tabata n'a pas de portée de format dans le plan exécutable. Ce sont des Séries et des Pauses ordinaires (`plan.ts`), sans feuille de fin ni résultat de format.

## Interprétations prises

- **« Résultat partiel marqué incomplet » sans changement de stockage** : le résultat de format écrit est celui de l'Arrêt (`onStop`). Death by : `reason: "ABANDONED"`, `completion: "INCOMPLETE"`. AMRAP et EMOM : `stopped: true`. For time : `capReached: false` avec `completedActivities < totalActivities`. La saisie de la feuille (répétitions faites ou durée tenue) est rattachée à `interruptedKey`. L'étape en cours est fermée `INTERRUPTED`, ce qui rend l'exercice du format `PARTIAL` (`occurrenceResults`). La séance finit donc `PARTIAL` (« Séance partiellement terminée »), et la saisie apparaît dans les valeurs saisies (`partialRepetitions`). Aucun type, aucune table et aucun calcul n'ont changé.
- **Feuille de fin utilisée** : la feuille existante `ExecutionPartialRepetitionsSheet`, avec le titre de fin du format : « Fin du Death by », « Fin du bloc » (AMRAP), « Fin de l'EMOM ». Le For time n'a pas de titre « Fin » : sa feuille de fin (Durée maximum) s'intitule « Arrêt du For Time », et ce titre est repris. La feuille garde sa croix (« Revenir à la pause »). EMOM et Tabata n'ont pas de feuille distincte : EMOM utilise la même feuille, titre « Fin de l'EMOM », nom de l'exercice sans « · série N ».
- Rien à saisir (repos d'une fenêtre, récupération) : abandon direct sans feuille, comme l'Arrêt.
- « Reste un élément » : une portée (autre format, ou passage suivant d'un format rejoué dans un circuit groupé) ou une étape de travail parmi les éléments suivants de la séance. Une récupération, un Point d'arrêt ou la Fin de séance ne comptent pas. La récupération qui suit le format est jouée avant l'élément suivant.
- Dernier élément : emplacement de droite vide (72), de sorte que les boutons ne bougent pas. Seul l'Arrêt est actif.

## PRESERVE / CHANGE / FORBIDDEN démontrés

| Élément | Statut | Preuve |
|---|---|---|
| Arrêt de la séance et sa confirmation | PRESERVE | Branche `paused \|\| atStopPoint` de gauche intacte ; test « Arrêt depuis la pause d'un Format » (feuille « Arrêt du Death by », séance FINISHED) ; suites For time, AMRAP, EMOM et Death by existantes vertes |
| Feuilles de fin existantes | PRESERVE | Composants `ExecutionPartialRepetitionsSheet` et `ExecutionClosureSheet` non modifiés (seul le titre passé en prop) |
| Calculs et stockage des résultats | PRESERVE | Aucune politique (`policies/*`), aucun `results.ts`, aucune migration modifiés ; `ABANDON` réutilise `onStop` |
| Écrans hors état En pause, exercice libre | PRESERVE | Tests « hors pause… Suivant / Tour » et « exercice libre » ; 2773 tests `src/features/execution` + `src/domain` |
| Gestes, accessibilité existante | PRESERVE | Aucun geste modifié ; libellés existants inchangés |
| Boutons de l'état En pause des formats | CHANGE | Pause désactivé, « Abandon format », règle de présence (tests ×4 formats) |
| Pause de reprise du For time (Arrêt, Redémarrer, + Tour inactif) | CHANGE (remplacé par D-635) | Test (3b) adapté (annotation datée) ; registre ch07, correction 3 annotée |
| Primitive native remplacée, nouvel écran de résultat, calculs touchés, réécriture des tests en masse | FORBIDDEN (respecté) | Bouton Pressable comme `PlusTourButton` ; aucune nouvelle feuille ; un seul test existant adapté |

## Modifications réalisées

- `src/domain/execution/kernel.ts` : commande `ABANDON` (acceptée seulement en pause, refusée si aucun élément ne suit) ; `formatAbandonable(plan, state)`.
- `src/features/execution/ExecutionScreen.tsx` : barre de l'état En pause d'un format, `AbandonFormatButton` (rond de 72, fond blanc, liseré 2 et texte `colors.primary`, deux lignes Inter SemiBold 12/15), feuille de fin réutilisée en mode abandon.
- `src/shared/i18n/resources/frExecution.ts`, `enExecution.ts` : `commands.abandonFormat` (« Abandonner le format et passer à l'exercice suivant » / « Abandon the format and go to the next exercise ») ; `abandonFormatLines` (« Abandon » / « format » dans les deux langues).
- Tests : `src/domain/execution/__tests__/abandonFormat.d635.test.ts` (4), `src/features/execution/__tests__/ExecutionScreen.abandonFormat.d635.test.tsx` (16), `ExecutionScreen.forTime.pre11.test.tsx` (3b) adapté.
- Docs : registre ch07, nouvelle section « Exécution — abandon d'un format (02/12/2026) — D-635 » (4 puces de D-623 reprises textuellement, mention de la renumérotation et de la source) ; annotation datée de la correction 3 du For time (Redémarrer en pause) ; ch13 CE-FMT-06 §7 complété comme sur la branche docs, texte d'origine conservé.

Synchronisation code / documentation : classe A côté code (le code rejoint D-635). Registre complété, puisque la décision était absente de cette branche. Formulation contraire annotée : ch07 « Correction 3 (écran d'exécution du For time) », bouton « Redémarrer » en pause.

## Preuves et tests

- `npx tsc --noEmit` : exit 0.
- `npx jest src/features/execution src/domain --maxWorkers=1` : 153 suites, 2773 tests. 1 échec au premier passage : `ExecutionScreen.forTime.pre11` (3b), qui affirmait l'ancienne Pause de reprise (Redémarrer), remplacée par D-635. Après adaptation : `ExecutionScreen.forTime.pre11.test.tsx` 15/15. Les 7 échecs préexistants connus sont hors de ces dossiers ; aucun n'est apparu.
- `npx jest src/shared/i18n --maxWorkers=1` : 78/78, contrôle des textes en dur et parité fr/en compris.
- Tests nouveaux : 4/4 (noyau), 16/16 (écran).
- Aucun navigateur, aucun contrôle visuel. Une suite verte ne remplace pas la validation sur iPhone.

## Hypothèses non démontrées

- Rendu exact du bouton (police 12/15, liseré 2) : estimé d'après la capture Figma, sans `get_design_context`.
- Libellé anglais « Abandon / format » : absent du glossaire EN.
- Death by abandonné pendant le repos d'une fenêtre (rang tenu) : aucune étape de travail n'est interrompue, donc l'exercice peut apparaître « terminé » dans la synthèse. Le résultat du Death by reste `INCOMPLETE` (FMT-38).

## À CLARIFIER

1. **Accès à l'état En pause d'un format.** Aucune commande de l'écran ne met un format en pause (Pause désactivée les 16/11 et 18/11/2026 ; pas de pause en arrière-plan). Sur iPhone, « Abandon format » n'apparaît qu'après une reprise de l'application (`RESTORE`) ou une pause de sécurité. Il faut décider comment entrer dans cet état : réactiver la Pause des formats, ou proposer l'abandon ailleurs. Corollaire appliqué littéralement : après une reprise de l'application pendant un format, il n'y a plus de « Redémarrer » ; seuls l'Arrêt et l'Abandon (s'il reste un élément) sont proposés. Le format est bloqué s'il est le dernier élément.
2. **Tabata.** Il n'a ni portée de format, ni feuille de fin, ni résultat de format. L'abandonner demanderait un mécanisme nouveau (sauter les étapes restantes d'un élément) et une feuille de fin inexistante. Non implémenté ; `SCOPE_EXPANSION_REQUIRED` si confirmé.
3. Format rejoué à chaque passage d'un circuit groupé : l'abandon passe au passage suivant du même format (élément suivant du plan), pas à l'élément qui suit le circuit.
4. Récupération du format (après un Death by, un EMOM) : jouée avant l'élément suivant.

## Éléments non corrigés ou hors périmètre

Tabata (voir ci-dessus) ; entrée dans l'état En pause ; titre « Fin du For time » inexistant (titre de fin repris, « Arrêt du For Time »).

## Vérifications restant à effectuer sur iPhone

- Lisibilité du libellé « Abandon format » sur deux lignes dans le rond de 72.
- Geste d'abandon : appui, feuille de fin, saisie, coche ; croix qui revient à la pause.
- Enchaînement vers l'exercice suivant, sans retour possible.
- Absence du bouton sur le dernier élément (seul l'Arrêt).
- Résultat incomplet dans la synthèse (séance « partiellement terminée », valeur saisie).
- Préalable : mettre le format en pause, aujourd'hui seulement en fermant puis rouvrant l'application pendant le format (voir À CLARIFIER 1).

## Fichiers modifiés

- `src/domain/execution/kernel.ts`
- `src/features/execution/ExecutionScreen.tsx`
- `src/shared/i18n/resources/frExecution.ts`
- `src/shared/i18n/resources/enExecution.ts`
- `src/domain/execution/__tests__/abandonFormat.d635.test.ts` (nouveau)
- `src/features/execution/__tests__/ExecutionScreen.abandonFormat.d635.test.tsx` (nouveau)
- `src/features/execution/__tests__/ExecutionScreen.forTime.pre11.test.tsx`
- `docs/Specifications-fonctionnelles/07 – Registre des décisions de conception.md`
- `docs/Specifications-fonctionnelles/13 – Contrats d’écran.md`
- `.github/orchestration/reports/2026-12-02_ABANDON-FORMAT.md` (ce rapport)

## Commit final et état Git

- Commit de code, tests et docs : `6be5aac04`.
- Commit du rapport : commit documentaire qui suit, rattaché à `6be5aac04` (hash communiqué dans le compte rendu).
- Aucun push, merge, rebase ni reset. `C:\Dev\KODJO-SERVE` et la jonction `node_modules` n'ont pas été touchés.

## Complément — réponses de Hermann (02/12/2026)

Réponses transmises par le coordinateur, verbatim des choix :

1. « Réactiver la Pause » : le bouton Pause des formats (Death by, AMRAP, For time, EMOM) redevient actif. Il ouvre l'état En pause (Arrêt à gauche, Pause grisée, « Abandon format » à droite ou emplacement vide si dernier élément), sans reprise.
2. « Pas pour Tabata » : Tabata inchangé, abandon pour les quatre formats seulement.

Ces réponses lèvent les points 1 et 2 de « À CLARIFIER ». Les points 3 (circuit groupé) et 4 (récupération du format) restent À CLARIFIER.

### Mise en œuvre (classe B)

- `ExecutionScreen.tsx` :
  - pendant le travail d'un format, la Pause est active ; c'est la « Pause orange 56 » de la correction 3 du 14/11/2026, rétablie à l'identique (`ICONS.pauseSmall`, 56) ;
  - un appui met la séance en pause (`PAUSE`, raison `USER`) et affiche l'état En pause déjà livré ;
  - la Pause reste désactivée (48) hors du travail : Compte à rebours initial d'une séance qui commence par un EMOM ou un Death by (le format n'est pas encore ouvert), Clôture, écran figé ;
  - aucun changement de noyau : le noyau acceptait déjà `PAUSE` dans un format.
- Interprétations :
  - icône active : la Pause orange 56 précédente des formats, et non la Pause standard 72 ;
  - Compte à rebours initial avant un format : Pause toujours désactivée (ce n'est pas encore le format) ;
  - passage en arrière-plan : toujours sans pause dans un format (non cité).
- Tests existants adaptés, avec annotation datée « [Pause désactivée (16/11 et 18/11/2026) — remplacé le 02/12/2026 (D-635…)] » :
  - `ExecutionScreen.amrap.pre11` (barre du bloc) ;
  - `ExecutionScreen.deathBy.pre11` (barre) ;
  - `ExecutionScreen.emom.pre11` (barre des fenêtres ; la barre du Compte à rebours initial reste désactivée) ;
  - `ExecutionScreen.forTime.pre11` (3a, 4b).
- Tests ajoutés (`ExecutionScreen.abandonFormat.d635.test.tsx`) :
  - « Pause active pendant le Format → état En pause avec les bons boutons, sans reprise », pour les quatre formats ;
  - « dernier élément : Pause active → En pause, emplacement vide à droite ».
  - Les tests d'abandon passent désormais par le bouton Pause.
- Docs (annotations datées avec citation, texte d'origine conservé) :
  - ch07 : For time (16/11), EMOM « Barre », AMRAP « Écran », Death by « Arrêt » (18/11), et D-635 (réponses recopiées, mention Tabata précisée) ;
  - ch13 : For time (CE-EXEC-SESSION-01, Pause 48 désactivée), Death by, AMRAP, EMOM ;
  - `docs/KODJO-Formats-entrainement-2026-11-02.md` : For time « Commandes », AMRAP, EMOM, Death by ;
  - `docs/preparation/moteur-execution/KODJO-Conception-moteur-execution-consolidee-2026-11-02.md` : EMOM, AMRAP et Death by.

### Résultats

- `npx tsc --noEmit` : exit 0.
- `npx jest src/features/execution src/domain src/shared/i18n --maxWorkers=1` : 162 suites, 2856 tests, tous verts (exit 0).

### Vérifications iPhone complémentaires

- Pause orange active pendant un Death by, un AMRAP, un For time et un EMOM.
- Appui : état En pause (Arrêt, Pause grisée, « Abandon format » ou emplacement vide).
- Aucune reprise possible.
- Tabata : comportement inchangé.

### Fichiers du complément

`src/features/execution/ExecutionScreen.tsx`, `src/features/execution/__tests__/ExecutionScreen.abandonFormat.d635.test.tsx`, `ExecutionScreen.amrap.pre11.test.tsx`, `ExecutionScreen.deathBy.pre11.test.tsx`, `ExecutionScreen.emom.pre11.test.tsx`, `ExecutionScreen.forTime.pre11.test.tsx`, registre ch07, ch13, `docs/KODJO-Formats-entrainement-2026-11-02.md`, `docs/preparation/moteur-execution/KODJO-Conception-moteur-execution-consolidee-2026-11-02.md`, ce rapport.

Commit du complément : commit qui suit `8bf7516cc` sur `feat/abandon-format` (hash communiqué dans le compte rendu).
