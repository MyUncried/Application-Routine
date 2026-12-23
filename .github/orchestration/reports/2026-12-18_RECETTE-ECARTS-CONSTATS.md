# 2026-12-18 — RECETTE-ECARTS-CONSTATS

## Identifiant et objectif
Mission `RECETTE-ECARTS-CONSTATS`. Demande de Hermann (18/12/2026) : « les tests sont réalisés, tu peux corriger les écarts du cahier de test et mettre à jour toutes les autres remarques. »

## Branche et commit de départ
`programmes/lot-5-paliers-20261214`, départ `afa9cc0a9` (code au commit `299496fea`).

## Périmètre demandé
- KO du cahier « Recette Programmes lot 2 » : points 145 (`par-phase-phase-supprimee`), 147 (`d708-reference-seances`), 153 (`d703-suppression-fin-fixe`).
- Note « Changements issus des tests de Hermann (18/12/2026) », constats a) à j) (registre D-705, D-709, D-710, branche de documentation, commit 9295b5a30).

## Périmètre réellement traité
Tous les points ci-dessus. Pour le point 153, aucun défaut de code : c'est le script du cahier qui est faux, l'étape 4 est réécrite.

## Constats et corrections
| Point | Cause | Correction | Classe |
|---|---|---|---|
| 147 | La référence comptait les séances depuis le début de la routine. Les séances faites avant ce début n'étaient jamais comptées, donc le palier était sans cesse repoussé. | Les séances de la référence se comptent depuis l'enregistrement des paliers (`referenceCountFrom`). | B |
| 145 / j | L'écran Paliers lisait les phases du programme enregistré. | Il utilise les versions du brouillon du programme (relais `versions`). | A |
| 153 | Après l'étape 3 il ne reste que 2 phases. En supprimer une laisse une phase unique, qui ne se supprime pas. | Étape 4 du cahier réécrite (programme neuf à 3 phases). | — |
| a (D-710) | — | Ligne « Palier X sur Y » et action retirées de la carte de routine. Dans la synthèse de séance, dernière ligne « Passer au palier N » : interrupteur natif éteint par défaut, changements en gris, passage appliqué à l'enregistrement. | A |
| b | — | Précédent / Suivant du clavier de l'écran Paliers : parcours par colonne, sans fermer le clavier. | B |
| c | — | Noms de phase en double : message « Une phase porte déjà ce nom. » et enregistrement bloqué. | B |
| d | — | Frise au jour : pendant la saisie du nom de la phase, le plan suit le clavier. | B |
| e | — | À l'ouverture, l'écran Paliers défile jusqu'au palier actif. | B |
| f (D-709) | — | Paliers passés et palier actif : déclenchement figé, affiché dans son mode d'origine, grisé. Le mode choisi ne vaut que pour les paliers à venir ; s'il n'y en a aucun, le choix est grisé. | A |
| g | — | Paliers ouverts depuis la planification : ils utilisent la routine en cours de modification. | B |
| h | — | Paliers créables dès la création de la routine ; enregistrés avec la routine. | B |
| i | — | Palier sans phase attribuable : « Non atteint », grisé, coche active. | B |

Les classes de synchronisation sont détaillées dans `_bmad-output/programmes-dynamique-phases-d703-d704/spec-d703.md`. Les annotations D-709 et D-710 existent déjà dans le registre (branche de documentation). Les autres annotations sont **préparées, non appliquées** (source normative absente de la branche).

## PRESERVE / CHANGE / FORBIDDEN
- **PRESERVE (vérifié par les tests existants)** :
  - valeurs des paramètres : paliers passés figés, palier actif modifiable ;
  - libellés du choix du mode ;
  - modale Planifier ;
  - écran de fin de séance hors nouvelle ligne : ressenti, douleur, commentaire, photo, répétitions, distances (tests d578 verts) ;
  - plan figé hors saisie du nom de phase.
- **CHANGE** : uniquement les points du tableau.
- **FORBIDDEN, respecté** : aucune migration, aucune fusion, aucun changement de format non demandé.

## Preuves et tests (ciblés)
- `RoutineLevelsSheet.test.tsx` : 31/31.
- `routineLevels.test.ts` + persistance : 49/49 ; persistance + levelMatrix : 35/35.
- `phaseMutations` + feuille : 44/44.
- `PlanningScreen.integration` : 52/52.
- `manualLevelPass`, `endSession.d578`, `JournalScreen.integration` : 36/36.
- `stickyScroll` : 3/3.
- `ProgramScreens` (`-t "fig|phase"`) : 39/39 ; suite complète verte après le premier lot.
- `tsc --noEmit` propre.
- eslint propre sur les fichiers touchés, sauf 4 erreurs `react-hooks` d'ExecutionScreen, déjà présentes avant (vérifié sur l'état antérieur).
- Migrations : aucune ; aucun test de migration en échec.

## Hypothèses non démontrées / interprétations
- D-710 : au plus deux paramètres affichés sous « Passer au palier N ». Ligne offerte seulement pour une séance rattachée à la routine.
- h : les paliers créés pendant la création de la routine sont abandonnés si la création est annulée.
- d : la courbe d'animation du clavier est approchée (bézier) ; la synchronisation exacte est à vérifier sur iPhone.

## Non corrigé / hors périmètre
- KO resté sur `constat-l-ordre-repos` (« Mettre la ligne fréquence avant la ligne date ») : question posée à Hermann.
- Chevauchement visuel « 2 séances3 séances » dans les cellules Déclenchement (vu sur une capture) : non demandé, non modifié.

## À vérifier sur iPhone
Points du cahier mis à jour : 145, 147 et 153 (nouvelles versions), puis 162 et suivants (constats a à j).

## Fichiers modifiés
- `src/domain/planning/routineLevels.ts`
- Dans `src/features/programs/` : `RoutineLevelService.ts`, `RoutineLevelsSheet.tsx`, `levelMatrixPresentation.ts`, `levelMatrixDraft.ts`, `phaseMutations.ts`, `ProgramPhases.tsx`, `ProgramSheetScreen.tsx`, `programSheetRelay.ts`, `stickyScroll.ts`, `manualLevelPass.ts` (nouveau)
- `src/features/planning/PlanningScreen.tsx`, `src/features/planning/JournalScreen.tsx`
- `src/features/execution/EndSessionScreen.tsx`, `src/features/execution/ExecutionScreen.tsx`
- i18n fr/en
- Tests associés
- `spec-d703.md`

## Commits
`19133b3bc`, `61867ca4a`, `590c17e6a`, `a63b3efeb`, `3ef7ab874`, puis le commit de ce rapport.

## État Git
Branche `programmes/lot-5-paliers-20261214`, propre après commit, poussée vers `origin`.

## Cahier de recette
Cahier « Recette Programmes lot 2 » mis à jour (version 1797619337-bdbf) :
- nouvelles versions des points 145, 147 et 153 ;
- nouveaux points 162 à 168 (constats a, f, g, h, i).

Les constats b, c, d et e sont observables immédiatement à l'écran ; ils ne sont pas dans le cahier (règle de Hermann). Aucun point de migration.

## Complément du 19/12/2026 — constat b sans point de recette
Hermann a demandé pourquoi le constat b n'était « pas corrigé » et pourquoi il n'avait aucun cas de test.
- **Code.** Le constat b est implémenté dans `19133b3bc`, dans `RoutineLevelsSheet.tsx` :
  - le parcours se fait par colonne ;
  - le champ quitté reste monté jusqu'à ce que le suivant prenne le focus, pour que le clavier ne se ferme pas ;
  - c'est vérifié par Jest seulement, pas sur iPhone.
- **Cause de l'absence de point.** J'ai écarté b, c, d et e du cahier en les jugeant « observables immédiatement ». C'est une interprétation de ma part : la demande disait bien « points à vérifier sur iPhone ».
- **Correction.** Point 169 `paliers-precedent-suivant` ajouté au cahier (version 1797637990-7568). Je n'ai ajouté aucun point pour c, d et e sans l'accord de Hermann.

## Complément du 19/12/2026 (2) — constat b KO sur iPhone
- **Preuve.** Vidéo de Hermann (00:56, 7 s), lue image par image :
  - « Suivant » sur Séries de P2 ;
  - le clavier se ferme et aucun champ n'est en saisie pendant environ 1 s ;
  - Objectif de P2 s'ouvre ensuite avec le clavier, puis le même cycle recommence.
- **Historique.**
  - Le parcours par colonne et le « champ quitté maintenu » (`19133b3bc`) n'étaient vérifiés que par Jest. Jest ne simule pas le focus natif, ce qui explique que le défaut soit passé.
  - Le mécanisme d'origine (champ monté après le toucher, focus dans un effet) date de la recette du 16/12. Introduction du défaut : ce montage différé. Détection : recette du 19/12.
  - Attribution : **plausible**. Elle est cohérente avec la vidéo et avec le mécanisme des tableaux des Formats, qui fonctionne sur iPhone et focalise un champ déjà monté dans le toucher même.
- **Correction (`49f95cde5`).**
  - Le champ précédent et le champ suivant sont préparés, montés invisibles. « Suivant » ou « Précédent » leur donne le focus dans le toucher même.
  - Le champ quitté reste monté.
  - `EditableCell` expose son entrée native (`inputRef`).
  - Aucun changement visuel.
- **Tests.**
  - `RoutineLevelsSheet.test.tsx` : 31/31. Le test vérifie que le champ suivant est déjà monté, que le focus est appelé pendant le toucher et qu'il n'y a pas de remontage.
  - `tsc` et eslint : aucune erreur.
- **À vérifier sur iPhone.** Point 169, version 2.

## Complément du 19/12/2026 (3) — contrôle point par point demandé par Hermann
Vidéo de 01:00 (3,7 s), lue image par image. Frise au jour, Phase 4 touchée, champ Nom touché. La page monte d'environ 60 pt, puis le plan se fige et recouvre le champ Nom ; seule la ligne Durée de la carte reste visible au-dessus du clavier. **Constat d KO sur iPhone.**

- **Cause de d.** Le recul était déclenché à l'événement « focus », qui arrive en JS après l'annonce du clavier : il n'était jamais appliqué. Jest l'a laissé passer parce que le test émettait les événements dans l'ordre inverse. Attribution : **démontrée** par l'ordre des événements, compatible avec la vidéo.
- **Correction de d (`73f60d6ba`).** Le recul est décidé au toucher du champ, avant l'annonce du clavier, et rattrapé si le focus arrive après. Test ciblé : l'annonce du clavier seule ne fait rien ; toucher puis annonce provoque le recul ; la fermeture fait redescendre. Résultat 1/1.
- **Constat b.** La vidéo de 00:56 a été prise avant la correction `49f95cde5` (commit à 01:04, heure de Paris). L'iPhone n'a donc pas encore testé cette correction.

| Point | Code | Preuve automatique | iPhone |
|---|---|---|---|
| 147 | `19133b3bc` | routineLevels 49/49 | à retester (v2) |
| 145 / j | `19133b3bc` | sheet 31/31 | à retester (v2) |
| 153 | aucun défaut de code (script) | — | à retester (v2) |
| a D-710 | `a63b3efeb` | 36/36 | 162-163 |
| b | `19133b3bc` puis `49f95cde5` | 31/31 (focus dans le toucher) | KO avant `49f95cde5` ; 169 v2 |
| c | `19133b3bc` | phaseMutations | 170 (ajouté) |
| d | `3ef7ab874` puis `73f60d6ba` | 1/1 | KO avant `73f60d6ba` ; 171 (ajouté) |
| e | `19133b3bc` | sheet | 172 (ajouté) |
| f D-709 | `590c17e6a` | 31/31 | 164-165 |
| g, h | `61867ca4a` | 52/52 | 166-167 |
| i | `19133b3bc` | sheet | 168 |

**Limite.** Les comportements natifs (clavier, focus, défilement) ne sont vérifiés que par Jest, qui ne reproduit pas l'ordre réel des événements iOS. b, d et e restent donc non démontrés tant qu'ils n'ont pas été testés sur iPhone.

**Cahier.** Version 1797638904-89ec.

## Complément du 19/12/2026 (4) — constat b résolu sur iPhone, diagnostic par traces
- **Méthode.** Traces temporaires `[diag-clavier]` (non commitées, retirées de l'écran Paliers) lues dans le journal Metro pendant les essais de Hermann.
- **Incident.** Première version des traces : un `useEffect` placé après un retour anticipé du composant faisait planter l'écran Paliers à l'ouverture (« Rendered more hooks… »). Le code poussé n'a jamais été touché. La trace a été déplacée.
- **Analyse historique.**
  - Le défaut est présent depuis l'introduction de la barre du clavier dans l'écran Paliers (point `paliers-focus-roue-menu-frequence`, KO le 16/12 : « Les touches suivant et précédent ferment systématiquement le clavier »).
  - Les corrections `19133b3bc` et `49f95cde5` visaient l'ordre du focus. Elles ont été validées par Jest seulement, qui ne reproduit pas la cause : attribution démontrée par les traces.
- **Causes démontrées, puis corrections.**
  1. La bande horizontale des paliers captait le toucher de « Suivant » (`keyboardShouldPersistTaps` par défaut) : la trace ne montre aucun appel de « Suivant », seulement la fermeture du clavier. Corrigé par `51c39a651` (« handled », comme le tableau des Formats).
  2. Le champ suivant était créé ou reconstruit au passage : la trace montre le focus donné, puis la fermeture et la réouverture du clavier. Une correction partielle (`8c2b45214`) restait KO sur iPhone (vidéo de 10:04).
  3. Correction finale (`699bc23c2`), demandée par Hermann (« On utilise déjà un clavier avec le focus par ligne puis colonne dans les paramètres d'exécution ») : chaque champ modifiable reste monté en permanence, comme dans les Formats, avec une structure identique au repos et en saisie.
- **Taille du focus.** Gabarit de la cellule des Formats (24, rayon 10, sur une ligne, débord de la colonne), dans le même commit `699bc23c2`. Référence : vidéo de 10:06.
- **Déclenchement.** Valeur en séances sur deux lignes, le nombre sur la première (`18478d239`), demande de Hermann.
- **Validation iPhone.** Hermann : « Là c'est correct » (19/12/2026).
- **Tests.** `RoutineLevelsSheet.test.tsx` 31/31. Cinq attentes ajustées : champ toujours monté, gabarit du focus, texte du déclenchement sur deux lignes. `tsc` et eslint : aucune erreur.
- **Classe.** B, consignée dans `spec-d703.md`.
- **Reste ouvert.** Constat d (Nom de la phase sous le plan figé). D'après la trace du 19/12, la page monte de 328 pt, mais Hermann n'a pas encore décrit ce qu'il voit avec cette version. Les traces de `ProgramSheetScreen.tsx` restent actives et non commitées pour ce diagnostic.

## Complément du 19/12/2026 (5) — constat d résolu sur iPhone ; présentation du déclenchement
- **Constat d.**
  - Vidéo de 10:33 : clavier ouvert, le Nom reste visible (`73f60d6ba`) ; mais à la disparition du clavier, il reste derrière le plan.
  - Cause démontrée par la trace : contenu de 1070 pt pour une zone visible de 874 pt. La réserve basse D-634 (« Enregistrer » + bouton « + » + espacement) laissait environ 200 pt de défilement ; iOS ramenait la page à ce maximum, pas à 0.
  - Correction `e19e8c8d1`, sur décision de Hermann : réserve jusqu'au haut d'« Enregistrer » affiché, sinon nulle. Exception à D-634 inscrite dans le registre et dans la DSF du bouton flottant.
  - Validation iPhone : « fermeture du clavier : oui » (19/12/2026).
- **Déclenchement.** Jours et semaines en toutes lettres, sur deux lignes (`1c88adc00`), demande de Hermann.
- **Tests.** ProgramScreens 82/82 (dont 1 nouveau), RoutineLevelsSheet 31/31, levelMatrixPresentation 12/12 ; `tsc` et eslint : aucune erreur.
- **Traces de diagnostic.** Toutes retirées, jamais commitées.
- **Question ouverte.** Le bouton flottant « + » n'est plus compté dans la réserve basse de l'écran du programme ; question posée à Hermann.
- **Question close (19/12/2026).** Hermann : « On ne considère pas le bouton +, il est flottant par nature. » Aucun changement de code ; registre D-634 et spec-d703 complétés.

## Complément du 19/12/2026 (6) — régression du défilement introduite par `e19e8c8d1`
- **Constat de Hermann.** « Tu as bloqué le défilement vertical jusqu'au contrôle segmenté... »
- **Analyse historique.** Le défaut a été introduit par `e19e8c8d1` (attribution démontrée). La réserve basse D-634 rendait jusque-là le contenu toujours plus haut que l'écran, ce qui permettait de défiler jusqu'au plan figé. Une fois cette réserve réduite, un contenu qui tient à l'écran ne défile plus. Mon test vérifiait seulement la réserve, pas l'amplitude du défilement.
- **Correction.** Hauteur minimale du contenu : zone visible + point où le plan se fige. La page défile donc toujours jusqu'au plan figé ; au-delà, la règle du 19/12 s'applique.
- **Tests.** ProgramScreens 82/82, le test de la règle vérifie maintenant aussi la hauteur minimale ; `tsc` et eslint : aucune erreur.
- **À vérifier sur iPhone.** Défilement jusqu'au plan figé, et retour collé sous le plan à la fermeture du clavier.

## Complément du 19/12/2026 (7) — durée en mois, rebond
- **Validation.** Vidéo de 11:06, Hermann : « Tout est ok » (défilement jusqu'au plan figé, cadre collé sous le plan).
- **Rebond.** « quand tout tient on n'a pas besoin de ce rebond » : rebond iOS désactivé quand le contenu est à sa hauteur minimale ; conservé sinon (`c62b0f339`).
- **Durée.** « Pour les 3 mois, si le choix de l'utilisateur est en mois et que ça tombe juste, oui » : « N mois » dans la ligne Durée quand l'unité choisie est le mois et que la période tombe juste (`c62b0f339`). L'unité choisie n'est pas enregistrée avec le programme : question posée à Hermann.
- **Tests.** ProgramScreens 82/82 (assertions ajoutées pour « 3 mois » et le rebond) ; `tsc` et eslint : aucune erreur.

## Complément du 19/12/2026 (8) — unité de la durée enregistrée avec le programme
- **Demande.** « Oui » de Hermann : enregistrer l'unité choisie dans la roue de la durée, pour retrouver « 3 mois » à la réouverture.
- **Modifications.**
  - Migration 070 : `programs.duration_unit` (`DAY`, `WEEK`, `MONTH` ou `NULL`), idempotente ; `DATABASE_VERSION` passe à 70.
  - Modèle `Program.durationUnit` et `ProgramDraft.durationUnit`, dépôt SQLite, service (absent = valeur conservée), copie de programme (unité reprise).
  - Écran : changer d'unité dans la roue met à jour le brouillon et active « Enregistrer » ; l'affichage « N mois » lit l'unité enregistrée.
  - Documentation : DSF-PROGRAMMES (formulation « pendant l'édition » remplacée) et spec-d703 (classe B).
- **Données existantes.** `NULL`, donc durée réelle affichée comme avant. Migration couverte par Jest (`migration070.durationUnit.test.ts`), aucun échec.
- **Tests.** 67 fichiers : migrations, programmes, copie, journal, écran.
  - 547 tests : 540 réussis au premier passage. Les échecs dus à la migration ont été corrigés : numéro de version attendu, fixture sans unité. Vérification ciblée ensuite : 18/18.
  - Tests ajoutés : écran (unité enregistrée, « 3 mois » à la réouverture) et migration 070.
  - `tsc` et eslint : aucune erreur.
- **Préexistant, hors périmètre.** `ExecutionScreen.suppressionSynthese.test.tsx` : 5 échecs (« end-session-COMPLETED » introuvable). Ils sont reproduits avant cette session : avec ExecutionScreen et EndSessionScreen remis à leur état antérieur à `a63b3efeb`, les 5 tests échouent toujours. Non corrigé, signalé.

## Complément du 19/12/2026 (9) — triangle de défilement des paliers

- Demande (Hermann, 19/12/2026) : « je ne voyais pas sur le tableau qu'il y avait une colonne P4… il faut un petit triangle vers la droite, comme dans le tableau des formats ».
- Modification : `RoutineLevelsSheet.tsx` — triangle des tableaux des Formats (`ForTimeBlocks`) dans l'en-tête de la matrice, à droite tant qu'un palier est caché ; au bout du défilement, inversé avant la première colonne visible ; apparition et disparition en fondu (`FadeView`). Largeur de colonne extraite (`levelColumnWidth`), sans changement de valeur.
- Tests : `RoutineLevelsSheet.test.tsx` 32/32 (nouveau test du triangle) ; tsc et eslint sans erreur.
- Classe B (spec-d703 complétée).
- Hors périmètre, en diagnostic : P4 « Non atteint » alors que la routine couvre Phase 4 (phase enregistrée de P4 absente de la routine, hypothèse à confirmer par trace).
- À vérifier sur iPhone : 4 paliers ou plus, triangle à droite ; au bout, triangle à gauche, pointant vers la gauche.

## Complément du 19/12/2026 (10) — palier rattaché à une phase supprimée

- Constat (Hermann, captures 13:56–14:37) : ajout de palier impossible en mode Par phase ; P4 « Non atteint » alors que la routine couvre Phase 4.
- Diagnostic (trace provisoire, retirée) : P4 → `phase-mxl1ca7b-3`, absente du programme ; phases du programme : `phase-1`, `phase-mxl1787d-1`, `phase-mxl18v35-2`, `phase-mxtn1uvy-1` (Phase 4 recréée). Attribution démontrée : D-705 classait « Non atteint » un palier dont la phase a disparu, ce qui bloque aussi l'ajout ; aucune régression de code.
- Décision : « ok pour A ». `withoutVanishedPhases` (levelMatrixDraft) appliqué au chargement de l'écran Paliers : phase disparue → palier sans phase. Réenregistré sans phase (ou avec la phase choisie) à l'enregistrement des paliers.
- Tests : `RoutineLevelsSheet.test.tsx` 32/32 (test « phase supprimée » remplacé) ; tsc et eslint sans erreur.
- Non traité : nettoyage à l'enregistrement du programme (option B), non demandé.
- À vérifier sur iPhone : P4 affiche « — », choisir Phase 4, « + Ajouter un palier » actif.

## Complément du 19/12/2026 (11) — nettoyage des phases disparues à l'enregistrement du programme (option B)

- Décision (Hermann, 19/12/2026) : « oui » à l'option B, après « est ce que des phases "mortes" restent encore en base ? ».
- Modification : `RoutineLevelRepository.clearVanishedPhases` (interface et SQLite) ; `ProgramService.commitEdit` l'appelle dans la transaction d'édition pour les routines du programme, avec les phases de la dernière version du calendrier. Paliers à venir (sans passage) seulement ; paliers commencés intacts.
- Tests : `routineLevels.persistence.test.ts` 24/24 (nouveau test : phase disparue vidée, palier commencé et phase existante intacts) ; `ProgramScreens` et `ProgramService*` 105/105 ; tsc et eslint sans erreur.
- Données existantes : nettoyées au prochain enregistrement de chaque programme (aucune migration).
- À vérifier sur iPhone : enregistrer « Rééducation de mon genou », ouvrir les paliers de « Test » : P4 « — ».
