# 2026-12-28 — TABLEAU-DE-BORD-PROGRAMMES-TERMINES

## Identifiant et objectif

Mission `TABLEAU-DE-BORD-PROGRAMMES-TERMINES`. Demande de Hermann (28/12/2026), citée textuellement :

> « Le tableau de bord de suivi du programme doit rester actif pour les programmes terminés »

Objectif : ouvrir le « Tableau de bord » (D-722, DSF du 28/12/2026) depuis la carte d'un programme terminé, avec un contenu cohérent pour un programme fini, sans rien changer pour les programmes en cours.

## Branche et commit de départ

- Worktree `C:\Dev\KODJO-TDBT`, branche `feat/tableau-de-bord-programmes-termines`.
- Départ : `origin/integration/fortime-programmes-20261211` @ `79b2f7a55` (« programmes de démonstration »).
- Rien poussé, rien fusionné.

## Périmètre demandé / traité

| Demandé | Traité |
| --- | --- |
| Appui sur la carte d'un programme terminé (onglet Terminés) → même tableau de bord, même transition | Oui, dans la vue carrousel (même route `/program-dashboard`, écran poussé). |
| Autres actions de la carte inchangées | Oui (« Gérer le plan et les phases » garde sa destination ; test). |
| Menu natif de changement de programme : programmes terminés proposés, distingués si simple | Oui : `Section` native SwiftUI « Terminés » (même procédé que `PersonalLibraryScreens`), après les programmes en cours. |
| Contenu pour un programme terminé | La DSF n'en parle pas : choix listés ci-dessous. |
| Programmes en cours inchangés ; carrousel, Planifier, Agenda, D-540 inchangés | Oui (tests existants verts, cas « en cours inchangé » ajouté). |

Constat initial (code réel) : `CatalogueScreen` ne passait `onOpenDashboard` au carrousel que si `programStatus === "ACTIVE"` ; dans l'onglet Terminés, la carte recevait `onOpenDashboard` indéfini → `Pressable` désactivé, aucun rôle de bouton : l'appui n'ouvrait rien. En vue **liste** (vue par défaut de l'onglet Terminés, recette du 26/12), l'appui sur une carte ouvre la fiche du programme, comme pour les actifs : non modifié (en liste, les programmes en cours n'ouvrent pas non plus le tableau de bord).

## Choix appliqués pour un programme terminé

Source : la DSF ne traite pas le cas ; choix du minimum cohérent, reprenant les choix par défaut de la demande sauf mention.

1. **Statut** : « terminé » = règle existante `programStatus` (date de fin passée ou `terminatedAt`, D-545 / D-547).
2. **Période** : toute la durée du programme, S1 à la dernière semaine (`currentWeek = totalWeeks`), y compris pour un programme arrêté avant sa fin.
3. **Pastille** : « Terminé » (libellé existant du statut des cartes, `catalogue.phase.TERMINATED`) au lieu de « S n / N · Phase ». Choix : l'existant (carte « Terminé ») et « S N / N » serait faux pour un programme arrêté avant sa fin.
4. **Synthèse** : durée et distance cumulées sur tout le programme ; légende « N réalisées · N manquées » sans « en fin de programme » ; « · 0 manquée » toujours masqué (DSF § 3).
5. **« Cette semaine » et variation** : masqués (le plus simple et le plus juste : plus de semaine en cours ; aucune valeur estimée).
6. **Semaine en cours** : aucune semaine mise en avant dans les mini-histogrammes, pas de repère vertical dans l'Évolution, aucune bande de phase « en cours ». Choix (conséquence de « plus de semaine en cours »).
7. **Cumul, Évolution, Répartition** : mêmes calculs, sur toute la durée ; l'écart « −N séances » reste (prévu − réalisé), en gris comme avant.
8. **Séances manquées** : liste conservée, en lecture ; pas de « Replanifier ». 🔵 Choix ajouté : la date du créneau (« 6 août ») remplace « N jours de retard », qui croîtrait sans fin pour un programme fini. Tri inchangé (la plus ancienne en premier).
9. **Couleurs** : rien en orange sauf le manqué (tests).

## PRESERVE / CHANGE / FORBIDDEN

- **PRESERVE** (démontré par les tests) : tableau de bord d'un programme en cours (tous les tests existants de l'écran et du calcul inchangés et verts, plus un cas « en cours : inchangé ») ; ouverture depuis l'onglet Actifs ; « Gérer le plan et les phases » ; vue liste (appui = fiche du programme) ; carrousel ; Planifier ; Agenda ; rattrapage D-540 (`withExpiry`, `periodItemsOf` non modifiés) ; « x / N » du carrousel.
- **CHANGE** : `CatalogueScreen` (ouverture du tableau de bord aussi depuis l'onglet Terminés) ; `programDashboard.ts` (`finished`, période complète, pas de semaine / phase en cours) ; `ProgramDashboardScreen` (pastille, menu avec section « Terminés », Synthèse, manquées en lecture, repère) ; commentaire de `ProgramActiveCarousel` annoté.
- **FORBIDDEN** respecté : aucune modale ; aucune valeur estimée ; aucun orange hors manqué ; aucune primitive remplacée (menu natif SwiftUI conservé, `Section` native) ; aucun changement pour les programmes en cours.

## Analyse historique (commits concernés)

- `6c726acc0` (tableau de bord d'un programme, 27-28/12) : introduit l'écran et la condition `programStatus === "ACTIVE"` sur `onOpenDashboard` (rapport `2026-12-28_TABLEAU-DE-BORD-PROGRAMME.md` : « onglet Terminés : la carte n'ouvre rien »). Il ne s'agit pas d'une régression : c'était le périmètre de cette mission ; la demande du 28/12 l'étend.
- `79b2f7a55` (programmes de démonstration) : fournit les programmes terminés utilisés pour le test chiffré.

## Classe et documentation

Classe **B** (évolution validée par une demande explicite de Hermann). La source normative (DSF, registre D-722) n'existe que sur `origin/docs/programmes-paliers-reconciliation-20261210` @ `b33f0ae1b` : patch **préparé, non appliqué** — `_bmad-output/TABLEAU-DE-BORD-PROGRAMMES-TERMINES/integration-documentaire-registre.patch` :

- DSF § 2 : menu des programmes en cours **et des terminés** (section « Terminés »), pastille « Terminé » ; ancienne formulation conservée, annotée « [28/12/2026 — remplacé : …] » ;
- DSF § 10 (nouveau) « Programme terminé » : citation de Hermann et les choix ci-dessus ;
- registre D-722 : puce « Programmes terminés » avec la citation, renvoi au § 10 (pas de nouveau numéro, pour éviter les collisions déjà relevées).

Vérifié : `GIT_INDEX_FILE=<temp>/idx git read-tree origin/docs/programmes-paliers-reconciliation-20261210` puis `git apply --cached --check` : OK (DSF +13/−1, registre +1).

## Tests et résultats

- `npx tsc --noEmit -p .` : PASS.
- ESLint sur les 8 fichiers touchés : 0 erreur, 0 avertissement.
- `rc.js` (React Compiler) : `ProgramDashboardScreen` 14/14, `CatalogueScreen` 5/5, `ProgramActiveCarousel` 12/12 compilés.
- Nouveaux tests :
  - `src/features/sessions/__tests__/CatalogueScreen.programDashboardTermines.test.tsx` : catalogue réel, onglet Terminés en carrousel, appui sur la carte → `/program-dashboard` du programme terminé ; programme en cours inchangé ; « Gérer le plan et les phases » n'ouvre pas le tableau de bord.
  - `programDashboard.test.ts` (3 cas) : programme lu le 10/09/2030 → 3 réalisées, 7 manquées sur 10, S3/3, aucune semaine ni phase en cours, durée 2 h 15, cumul Mobilité 3/9 (6 manquées), Renforcement 0/1, Genou 3/10, manquées datées, évolution 20/30/30 %, écart 7 ; arrêt avant la fin (`terminatedAt`) → terminé, S3/3 ; programme en cours inchangé.
  - `ProgramDashboardScreen.test.tsx` (3 cas) : affichage en un temps ; « Terminé » ; « 3 réalisées · 7 manquées » sans « en fin de programme » ; ni « cette semaine » ni repère ; manquées datées sans « Replanifier » ; menu avec section native « Terminés ».
  - `demoPrograms.test.ts` (1 cas) : Reprise de démonstration (6 semaines, terminée) — terminée, S6/6, réalisées + manquées = créneaux, cumul `réalisées + manquées = prévues` par catégorie. Valeurs relevées (base en mémoire, appui du 28/12/2026) : 16 réalisées, 2 manquées sur 18 ; 5,4 h ; manquées « Mobilité douce » du 19/10 et « Renforcement léger » du 04/11 ; Cardio 6/6, Respiration, Mobilité, Étirements, Renforcement 5/6 (1 manquée chacune).
- Jest ciblé `--maxWorkers=2` sur `src/features/programs`, `src/features/planning` et les deux tests du catalogue : voir « Résultats Jest ».

## Résultats Jest

Commande : `node node_modules/jest/bin/jest.js --maxWorkers=2 src/features/programs src/features/planning src/features/sessions/__tests__/CatalogueScreen.programDashboardTermines.test.tsx src/features/sessions/__tests__/CatalogueScreen.r0611.test.tsx`.

- 100 suites passées, 1 en échec, 1 ignorée ; 1 044 tests passés, 1 en échec, 1 ignoré.
- Seul échec : `ProgramCreationAbandon.integration` (« croix après une routine planifiée depuis le programme »), de la liste des échecs déjà présents sur la base.

## À vérifier sur iPhone (règles et calculs seulement)

- Reprise de démonstration (onglet Terminés, carrousel) : réalisées + manquées = nombre de créneaux du programme, sans « en fin de programme ».
- Séances manquées d'un programme terminé : aucune ligne n'a « Replanifier ».

## Fichiers modifiés

- Modifiés : `src/features/sessions/CatalogueScreen.tsx`, `src/features/programs/programDashboard.ts`, `src/features/programs/ProgramDashboardScreen.tsx`, `src/features/programs/ProgramActiveCarousel.tsx` (commentaire), `src/features/programs/__tests__/{programDashboard.test.ts, ProgramDashboardScreen.test.tsx, demoPrograms.test.ts}`.
- Nouveaux : `src/features/sessions/__tests__/CatalogueScreen.programDashboardTermines.test.tsx`, `_bmad-output/TABLEAU-DE-BORD-PROGRAMMES-TERMINES/integration-documentaire-registre.patch`, ce rapport.

## Limites connues (non corrigées, hors périmètre)

- Programme terminé par suppression « en gardant les planifications » (D-547, `KEEP_ROUTINES`) : ses routines sont détachées, le tableau de bord (comme le « x / N » du carrousel) n'a plus de séances prévues à compter. Comportement existant des calculs, non modifié.

## Commit final et état Git

Voir le compte rendu de la mission (hash du commit qui contient ce rapport) ; branche `feat/tableau-de-bord-programmes-termines`, non poussée, worktree conservé.
