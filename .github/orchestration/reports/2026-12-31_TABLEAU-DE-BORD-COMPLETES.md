# 2026-12-31 — TABLEAU-DE-BORD-COMPLETES

## Identifiant et objectif
Écran Complètes du tableau de bord d'un programme et collecte des données D-733 (demande de Hermann du 31/12/2026, classe B ; DSF tableau de bord § 11, D-729, D-733).

## Branche et commit de départ
`wt/complètes-20261231` (worktree `C:\Dev\KODJO-WT-COMPLETES`), issue de `integration/fortime-programmes-20261211` à `b85794539`.

## Périmètre demandé
Points 0 à 4 de la demande, PRESERVE, FORBIDDEN, recette iPhone (texte dans `_bmad-output/TABLEAU-DE-BORD-COMPLETES/spec.md`).

## Périmètre traité
- 0. Tuile Complètes sélectionnable, écran Complètes dans le même écran (fondu commun), en-tête et tuiles fixes.
- 1. Calculs purs `src/features/programs/programCompletions.ts` (seuils en constantes nommées) ; lecture groupée des données (`completionDataFor`, `programCompletionsData.ts`).
- 2. Cartes Nature, Tolérance et douleur (zones, nuage, exception sous le seuil, entrées par exercice et deux liens), Durée, Progression, Fatigue, Séances non terminées (2 puis « Voir les N séances ») ; ligne grise unique des pistes sans signal ; encart neutre sous le seuil ; ligne « Suivre la douleur… » du DSF § 11.
- 3. Priorité douleur > progression > durée > rythme ; pastille « Priorité » ; autres cartes « Priorité : régler d'abord … » ; action horodatée (`program_completion_actions`) → « En observation », pied daté, « Encore N séances », « En attente : … » ; nouvelle analyse après 6 séances ou 14 jours.
- 4. Raison facultative par exercice écourté ou passé sur la synthèse ; option du programme « Effort de la séance » (désactivée par défaut), roulette native 0–10 avec l'échelle CR-10. Douleur du lendemain non développée (demande).
- Migration 085 (tables de raisons, effort, actions ; colonne `programs.effort_tracking`).

## Constats / non réalisé
- **Raison de l'arrêt** : aucune fenêtre de confirmation n'existe ; en créer une serait une modale nouvelle (FORBIDDEN). Non réalisé ; la raison d'une séance vient de la raison du premier exercice écourté (l'exercice en cours à l'arrêt reçoit la question). Stockage prêt.
- **Liens** : matrice des paliers sans présélection ; composition de la séance sans ouverture directe des paramètres ni catalogue filtré par famille.
- **Ligne de la liste** : pas d'écran de synthèse d'une séance passée ; ouvre le Calendrier au jour de la séance.

## Hypothèses non démontrées
Formes de la carte Durée (horizontale : 2/3 des arrêts à ±20 % de la médiane ; diagonale : 2/3 des arrêts dans le dernier tiers) ; appui sur le lien prioritaire = action appliquée.

## Preuves et tests
- `npx tsc --noEmit -p .` : OK.
- Nouveaux tests : `programCompletions.test.ts` 15/15, `ProgramDashboardScreen.completes.test.tsx` 5/5 (navigation, affichage en un temps, encart neutre, douleur 7 → Priorité + action enregistrée, observation), `endSession.d733.test.tsx` PASS (raisons, option Effort).
- Suite complète (`--maxWorkers=2`) : 9569 réussis, 13 échecs, 49 ignorés. Échecs **préexistants** (identiques sur `b85794539` dans `C:\Dev\KODJO-INTEG-FT-PROG`) : legacyModeConfinement, ExecutionParametersSheet, movementCatalogueView.d722, ProgramCreationAbandon, CatalogueLifecycle.e7, CatalogueScreen.cat1, migration041.hiit, hardcodedUserText, pre4Story11Controls, tokensSpecification, visualAssets. **Instable** : CompositionScreen.recette1 « ancien modèle » (fermeture animée sous minuterie réelle, déjà signalée instable dans le test ; réussit sur la base, échoue ici ; sans lien avec le lot).
- Tests de version 84→85 et listes de tables mis à jour. Pas de test de migration ni de contrôle du rendu (demande).

## Modifications réalisées / doc-sync
Classe B. Contrat CE-UI-08 (chapitre 13) appliqué. DSF § 11 et registre D-729/D-733 : annotations **préparées, non appliquées** (`_bmad-output/TABLEAU-DE-BORD-COMPLETES/integration-documentaire-main.patch`, `git apply --check` OK sur `docs/programmes-paliers-reconciliation-20261210`). Migration : classe D.

## Vérifications sur iPhone
Cahier « Recette Programmes », lot 97, n° 950 à 955.

## Fichiers modifiés
Voir `git show --stat ddd9039d4` (code, i18n, migration 085, tests, contrat CE-UI-08, spec du lot) et ce rapport.

## Commit final / état Git
Code : `ddd9039d4` ; rapport : commit suivant sur `wt/complètes-20261231`, fusionné ff-only dans `integration/fortime-programmes-20261211`.

---

# Complément du 31/12/2026 — réponses de Hermann et données de test

## Identifiant et objectif
Appliquer les réponses de Hermann aux trois questions du lot (texte recopié dans `_bmad-output/TABLEAU-DE-BORD-COMPLETES/spec.md`, section « Réponses de Hermann ») et l'ajout « Je ne peux ni visualisé les différents écrans ni tester s'il n'y a pas de scénarios et de données de test » (programmes de test Complètes, variante de développement seulement).

## Branche et commit de départ
`wt/complètes-2-20261231`, worktree `C:\Dev\KODJO-WT-COMPLETES2`, depuis `598b11109` (`integration/fortime-programmes-20261211`).

## Périmètre demandé / traité
1. « Arrêter la séance » → fenêtre « Arrêter la séance ? » : cinq grandes tuiles à symbole (Pas le temps, Douleur, Fatigue, Trop difficile, Autre) et « Continuer la séance ». Une tuile poursuit l'arrêt habituel et enregistre la raison avec l'Exécution arrêtée (`execution_stop_reasons`) ; elle remplace la raison de repli de l'exercice. Fenêtre de décision existante de l'Exécution (`ExecutionDialog`, Modal unique, fondu natif, voile) ; symboles : icônes du projet (chronomètre, suivi de la douleur, niveau plus difficile), symboles système iOS sinon (`battery.25percent`, `ellipsis.circle`, `expo-symbols`). — **Traité.**
2. « Réduire la cible » → matrice des paliers sur la colonne du palier en cours. — **Déjà le comportement de la feuille des paliers** (colonne du palier en cours amenée à l'écran et teintée, recette du 18/12/2026) : classe A, aucun code ; test de navigation ajouté.
3. « Variante plus facile → » renommé « Changer de mouvement → » : composition de la séance défilée jusqu'à l'exercice, mise en évidence brève. — **Traité** (paramètre `reveal` de la route `/composition`).
4. Ligne des séances non terminées → Calendrier au jour, séance mise en évidence brièvement, défilement si besoin. — **Traité** (paramètre `execution` de la route `/calendar`).
5. Mécanisme de mise en évidence : aucun n'existait ; nouveau composant commun `src/shared/ui/RevealHighlight.tsx` (attente `MOTION_FADE_MS`, défilement seulement si l'élément est hors de la zone visible, voile bleu léger apparu et retiré en fondu commun).
6. Programmes de test Complètes. — **Traité.** Chemin pour Hermann : **Profil → section « Développement » → « Créer les programmes de test Complètes »** (Routine BMAD seulement ; absent en production). Sept programmes « Test Complètes — a) … g) » de 8 semaines commencés le lundi d'il y a 6 semaines (séances des semaines écoulées), créés par les services existants (programme, routines, noyau d'exécution réel, raison de l'arrêt, ressenti, douleurs, action appliquée), dans une transaction, sans modifier ni supprimer de données ; chaque appui crée de nouveaux exemplaires. États : a) sous le seuil (3 sur 24, encart neutre) ; b) douleur (Pompes (test) désigné, douleur 7, +4 sur la douleur d'avant ; 6 arrêts : zones et nuage) ; c) progression (« Force (hausse) » le jeudi : 5 arrêts sur 6) ; d) durée (7 arrêts vers 25′ sur 30 et 45 min, aucune course de 20 min interrompue) ; e) fatigue (5 arrêts sur 6 le lendemain d'une séance) ; f) en observation (comme b, « Réduire la cible » appliquée avant les 2 dernières séances : « Encore 4 séances ») ; g) raisons variées dont 2 « Pas le temps », cinq familles, 6 séances non terminées. Mouvements propres aux jeux (« Squat (test) »…, famille gestuelle saisie, catalogue `test-completes`).

## Constats / non réalisé
- Pendant le compte à rebours initial, l'arrêt efface la séance (recette du 01/12/2026) : pas de fenêtre. For time et EMOM en cours : le chrono continue derrière la fenêtre ; séance standard : la fenêtre s'ouvre depuis la pause.
- « Changer de mouvement → » enregistre l'action existante « VARIANT » ; libellé de l'action appliquée : « Mouvement changé pour … ». La proposition de mouvements de la même famille est reportée (réponse de Hermann).
- Vérification des doublons de numéros du cahier : les n° 950 à 955 apparaissent chacune une seule fois et 956 à 959 étaient libres (contrôle par l'éditeur de l'artifact). Le parcours exhaustif des numéros du cahier entier n'a pas été fait : la lecture complète (plus de 1 Mo) dépasse ce qu'une session peut lire.

## Hypothèses non démontrées
- Rendu de la fenêtre et des tuiles, défilement et voile de mise en évidence sur iPhone : non vérifiés (aucun contrôle visuel).
- `expo-symbols` (`SymbolView`) : dépendance déjà présente, utilisée ici pour la première fois dans `src`.

## Preuves et tests
- `src/features/execution` : 296/296 (dont 2 nouveaux : fenêtre, tuiles dans l'ordre, « Continuer », raison enregistrée).
- `ProgramDashboardScreen.completes.test.tsx` 8/8 (3 nouveaux : paliers, « Changer de mouvement → » avec l'exercice visé, ligne → Calendrier avec la séance visée).
- `RevealHighlight.test.tsx` 5/5 (défilement seulement si nécessaire, sous l'en-tête ; seul l'élément visé s'éclaire, puis le voile disparaît).
- `completesDemo.test.ts` 18/18 : base SQLite réelle, générateur réel, puis lecture et calculs réels de l'écran pour chaque programme, à deux dates « aujourd'hui » ; second appui sans modification des premiers ; disponibilité en développement seulement.
- `ProfileScreen.demoPrograms.test.tsx` (nouveau cas, absent en production), `adherenceDemo` et `demoPrograms` inchangés (24/24).
- `tsc --noEmit` propre.
- Échecs préexistants (identiques sur la base) : `hardcodedUserText` (programPerfWorld.ts), `pre4Story11Controls`, `tokensSpecification`, `visualAssets`, `ProgramCreationAbandon`, et `CalendarWeekScreen.integration` (1 à 2 échecs instables, 2 échecs sur la base `598b11109`).

## Modifications réalisées / doc-sync
Classe B (fenêtre, renommage, destinations), A (colonne du palier en cours), D (mécanisme de mise en évidence, outil de développement). Contrat CE-UI-08 appliqué (puce « Raison de l'arrêt de la séance », ancien texte annoté remplacé). DSF § 11 et registre D-733 : annotations **préparées, non appliquées**, patch régénéré (`integration-documentaire-main.patch`, `git apply --cached --check` OK sur `origin/docs/programmes-paliers-reconciliation-20261210` @ `001e609da`). Libellé « Variante plus facile → » annoté remplacé.

## Vérifications sur iPhone
Cahier « Recette Programmes » : n° 951 (v2), 955 (v2), 956 à 959.

## Fichiers modifiés
Voir `git show --stat 78b343d1f` (40 fichiers : code, i18n, tests, contrat CE-UI-08, spec et patch du lot) et ce rapport.

## Commit final / état Git
Code : `78b343d1f` ; rapport : commit suivant sur `wt/complètes-2-20261231`, fusionné ff-only dans `integration/fortime-programmes-20261211` et poussé. Cahier : version `1798755693-be33`. Suites `src/features/sessions` et `src/features/preferences` : 2446 réussis ; échecs préexistants CatalogueLifecycle.e7 et CatalogueScreen.cat1.

---

# Complément du 01/01/2027 — cause de l'arrêt sur la synthèse d'abandon

## Identifiant et objectif
Correction de Hermann : « Attention, le nouvel écran de choix est superflu, les options de cause d'arrêt doivent être présentées dans l'écran de synthèse d'abandon… il suffit y remettre les quatre blocs et leur logo à la place. » ; « Cinq causes » ; chrono : « non le chrono ne doit pas continuer car l'écran ne doit pas exister » ; icônes : « une flamme pour "trop difficile" et une jauge remplie au rouge pour la fatigue ». Textes recopiés dans la spec du lot.

## Branche et commit de départ
`wt/complètes-3-20270101`, worktree `C:\Dev\KODJO-WT-COMPLETES3`, depuis `3f6354f10`.

## Périmètre traité
- Fenêtre « Arrêter la séance ? » supprimée : l'écran d'Exécution, `ExecutionDialog`, les textes `stopDialog` et les 12 fichiers de tests retrouvent exactement leur état de `598b11109` (« Arrêter la séance » arrête aussitôt).
- Synthèse d'abandon : « Pourquoi as-tu arrêté la séance ? » et cinq blocs à symbole (`StopReasonTiles`), facultatifs (un nouvel appui retire le choix), modifiables tant que la synthèse est ouverte ; la cause est enregistrée avec la séance à l'enregistrement (`recordStopReason`) et prime sur celle d'un exercice.
- « À la place » : sur la synthèse d'abandon, les blocs remplacent les questions par exercice ; celles-ci restent sur les synthèses terminée et partielle (un arrêt = une raison). Aucune version antérieure à quatre blocs dans l'historique Git (recherche `git log -S "Pas le temps"` : seules les livraisons du 31/12) ; Hermann a tranché « Cinq causes ».
- Symboles : chronomètre, suivi de la douleur (icônes du projet) ; Trop difficile : symbole iOS `flame` ; Fatigue : `gauge.with.dots.needle.100percent` teinté du rouge du projet (`colors.danger`) ; Autre : `ellipsis.circle`. Le projet n'a aucune icône de flamme ni de jauge.
- Texte « chrono qui continue » : aucun texte ni test ne le garde pour la fenêtre des raisons. Les mentions restantes concernent la feuille des répétitions partielles du For time et de l'EMOM (décisions des 16 et 18/11/2026), distincte et inchangée.

## Hypothèses non démontrées
- Rendu des blocs sur la synthèse (fond rouge foncé de la séance arrêtée) : non vérifié sur iPhone ; la jauge rouge sur ce fond peut manquer de contraste tant que le bloc n'est pas choisi.

## Preuves et tests
- `src/features/execution` : 299/299 (dont : blocs sur la synthèse d'abandon, choix facultatif et retiré, aucun bloc sur une séance terminée, questions par exercice sur la synthèse partielle ; Exécution : arrêt immédiat sans fenêtre, séance terminée, cause enregistrée à l'enregistrement).
- `src/shared/i18n` : seul l'échec préexistant `hardcodedUserText` (programPerfWorld.ts).
- `tsc --noEmit` propre.

## Doc-sync
Classe B. CE-UI-08 appliqué (texte du 31/12 annoté remplacé). DSF § 11 et D-733 : annotations **préparées, non appliquées** ; patch régénéré sur `origin/docs/programmes-paliers-reconciliation-20261210` @ `03890e96a` (cette branche porte depuis le 01/01 une précision de D-733 décrivant une fenêtre sans « Continuer » : l'annotation la marque remplacée), `git apply --cached --check` OK.

## Vérifications sur iPhone
Cahier « Recette Programmes » : n° 951 v3.

## Commit final / état Git
Code : `efae54e0d` ; rapport : commit suivant sur `wt/complètes-3-20270101` ; cahier : version `1798765252-3749` ; fusion ff-only dans `integration/fortime-programmes-20261211`, poussée.

## Complément du 01/01/2027 — écran de fin d'une séance arrêtée : ordre et allègement

- Demande de Hermann (01/01/2027), recopiée dans `_bmad-output/TABLEAU-DE-BORD-COMPLETES/spec.md` ; classe B. Départ : `3acb70379` (ligne d'intégration).
- Fait : cause en premier, en pastilles compactes (symbole réduit dans un petit cadre blanc), choix unique obligatoire ; ressenti retiré (séance arrêtée) ; douleur inchangée ; commentaire replié derrière « Ajouter un commentaire » (appareil photo à droite du lien, retenu par Claude) ; Enregistrer absent tant que la séance arrêtée est incomplète, puis en fondu.
- Données : migration 086 — `execution_feedback.feeling` facultatif (table reconstruite, lignes recopiées) ; `DATABASE_VERSION` 86 et tests de version mis à jour (94 assertions, 56 fichiers). Ressenti moyen (tuile, carte, carrousel) : séances sans ressenti écartées, douleur toujours lue.
- PRESERVE : synthèse terminée et partielle inchangées (test dédié), durée, exercices terminés, suppression, répétitions, photo, effort.
- Documentation : contrat d'écran CE-UI-08 (ressenti, Enregistrer, commentaire, raison de l'arrêt) annoté ; DSF et registre : aucun texte sur ce point sur la branche, rien à préparer au-delà du patch existant.
- Tests : exécution, programmes, infrastructure 1781/1786 (2 échecs préexistants : migration041.hiit, ProgramCreationAbandon ; 3 ignorés) ; domaine, shared 3393/3402 (6 échecs préexistants : pre4Story11Controls, legacyModeConfinement, hardcodedUserText, visualAssets, tokensSpecification ×2). tsc et eslint propres.
- À CLARIFIER : carte Tolérance et douleur sans douleur suivie — la comparaison de repli sur le ressenti ne voit plus les séances arrêtées.
- Vérifications sur iPhone : ordre de l'écran, pastilles sur une ou deux lignes, lien commentaire et focus, apparition d'Enregistrer.
