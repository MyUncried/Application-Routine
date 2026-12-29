# 2026-12-29 — TDB-ADHERENCE — Tableau de bord : écran Adhérence

## Objectif

Demande de Hermann du 29/12/2026 (classe B, documentation déjà à jour) : écran Adhérence du tableau de bord d'un programme
(tuiles touchables, trois cartes avec actions), « Ignorer » dans la carte Séances manquées, mot « prévu » sur l'Évolution, textes
orange en orange foncé `#B45309`.

## Branche et commit de départ

- Worktree : `C:\Dev\KODJO-TDB-ADHERENCE`, branche `feat/tdb-adherence-20261229`.
- Départ : `cf2b84e9e` (`origin/integration/fortime-programmes-20261211`, fusion D-727).

## Sources lues

- `docs/DSF-TABLEAU-DE-BORD-PROGRAMME-2026-12-28.md` § 2, § 5, § 6, § 9, § 10 (branche `origin/docs/programmes-paliers-reconciliation-20261210`).
- Registre ch. 07 : D-728, D-721 (avec « Ignorer »), D-540 (même branche).
- Figma `G6RY5Ebhgwb4AHIOYDwwvg`, « Programme · Suivi — Adhérence (proposition) » (`16187:30749`), lecture seule (get_design_context).

## Analyse historique (commits concernés)

`git log origin/integration/fortime-programmes-20261211` : tableau de bord introduit par `6c726acc0` / `a3165c039` (27-28/12), tuiles
`f311fcb87`, `ab24d1299`, `b9ad87e09`, frise et Cumul `a5831d49d`, `95a3a8b73`, bandes `0fca84d8f`, `c660d80ef` ; D-721 (« Replanifier »,
migration 081) dans `6c726acc0` ; migration 082 (`fed15e304`, D-723) ; D-727 (`14e79eb06`, carte de la routine sélectionnée) ne touche pas
le tableau de bord. Aucun échec ni régression à attribuer : mission d'évolution.

## Périmètre demandé / traité

| Point | Demande | Traité |
|---|---|---|
| 0 | Tuiles Programme et Adhérence touchables, sélection, remplacement du contenu défilant ; Complètes, Douleur/Ressenti non touchables ; tuile Adhérence « 18 / 20 » | Fait. Tuile Adhérence inchangée : « 90 % » + « 18 / 20 », comme Figma `16187:30932` et DSF § 2 (voir À clarifier). |
| 1 | Fonction pure (programDashboard.ts) : séances échues, jour prévu, rattrapables/à venir exclues, avance/remplacée = réalisée à sa date prévue, trois regroupements | Fait : `ProgramDashboard.adherence` (`programAdherence`), testée. |
| 2a | PAR ROUTINE | Fait (lignes triées, « r / p séances », taux orange foncé < 80 %, barre 4 pt, chevron, ligne repliable « N routines suivies à 100 % », dépliée d'office si toutes à 100 %, mention). |
| 2b | PAR JOUR DE LA SEMAINE | Fait (7 cases, jauge, « — » et trait gris sans séance échue, mention). |
| 2c | ADHÉRENCE PAR SEMAINE | Fait (colonnes et bandes de l'Évolution, hauteur = prévues, bleu / orange / gris clair, axe 0 % / 100 %, mention bicolore). |
| 3 | Actions (pied `#F4F3FF`, ampoule, phrase, lien) et seuils nommés | Fait : `ADHERENCE_LOW_PERCENT = 80`, `ADHERENCE_ACTION_MIN_MISSED = 2`, `ADHERENCE_DECLINE_WEEKS = 2`. |
| 4 | Textes orange → `#B45309` (jeton `colors.missedText`) ; barres inchangées | Fait : « manquées » de la Synthèse, « N jours de retard », « (N) » du Cumul, taux faibles, flèche ↑ de la tuile Douleur (texte orange, DSF § 9). |
| 5 | « Ignorer » (gris 13) à gauche de « Replanifier », persistant, compté manqué ; « prévu » (gris 9) au bout du pointillé | Fait (migration 083). |

## PRESERVE / CHANGE / FORBIDDEN

- PRESERVE : contenu de la tuile Programme (inchangé, testé) ; calculs existants (`computeProgramDashboard` : compteurs, frise, Synthèse,
  Cumul, Évolution, Répartition inchangés — tests existants verts) ; carte Séances manquées (titre, repli, tri, photo, « Replanifier »,
  lecture seule des programmes terminés inchangés ; seuls « Ignorer » et le filtrage des ignorées ajoutés).
- CHANGE : tuiles Programme/Adhérence touchables ; contenu Adhérence ; « Ignorer » ; « prévu » ; orange foncé des textes.
- FORBIDDEN respecté : aucune modale, aucune estimation, pas de bascule Volume / Taux ni Séances | Durée sur l'écran Adhérence, pas de
  répartition dans le temps sur cet écran.

## Modifications réalisées

- `programDashboard.ts` : `adherence` (routines, jours, semaines, actions), `missedSlotKey`, seuils nommés ; la liste `missed` omet les
  séances ignorées (compteurs inchangés).
- `ProgramDashboardScreen.tsx` : état `view` (Programme / Adhérence), contenu changé par le fondu commun `FadeOnKeyChange` ; tuiles
  touchables (`Pressable`) ; cartes Adhérence ; « Ignorer » (retrait immédiat, ligne sortie en fondu, enregistrement en arrière-plan) ;
  « prévu » ; `MISSED_TEXT`.
- `ProgramService.ts` : `ignoredMissed` lu dans la lecture groupée `dashboardReads` (aucune requête par séance) ; `ignoreMissedSession`.
- `ProgramRepository.ts` / `SqliteProgramRepository.ts` : `ignoredMissedSlots`, `ignoreMissedSlot` (optionnels).
- Migration 083 (`program_missed_ignored`, additive, `ON DELETE CASCADE` sur la routine) ; `DATABASE_VERSION = 83` ; assertions de version
  des tests existants passées de 82 à 83 et nouvelle table ajoutée aux listes de `migration031` / `migration033` (mécanique, comme `fed15e304`).
- Jetons `colors.missedText` (`#B45309`), `colors.adherenceActionSurface` (`#F4F3FF`) ; icône `dashboard-suggestion` (export Figma
  `16212:30787`, `assets/icons/icon-suggestion.svg`, manifeste) ; chevron existant `chevron-aller` réutilisé.
- i18n fr + en (`frPrograms.ts`, `enPrograms.ts`) ; jours via `strings.planning.weekdayNames/Letters/NamesInSentence`.

## Synchronisation code / documentation

- Classe B (évolution validée, documentation déjà à jour) : DSF § 2, § 5, § 6, § 9, § 10 ; D-728 ; D-721 « Ignorer ».
- Formulation contraire non annotée trouvée dans D-721 : « Action unique : « Replanifier » » et « action « Replanifier » en toutes lettres ».
  Patch préparé, non appliqué : `_bmad-output/TDB-ADHERENCE/integration-documentaire-registre.patch` — vérifié par
  `git apply --cached --check` sur un index temporaire lu depuis `origin/docs/programmes-paliers-reconciliation-20261210` : OK.
- Classe D : migration 083, jetons, icône (choix techniques).

## Tests lancés

- `npx tsc --noEmit -p .` : OK (aucune erreur).
- `npx jest --maxWorkers=2 src/features/programs/__tests__/programDashboard.test.ts` : 41/41 (7 nouveaux).
- `npx jest --maxWorkers=2 src/features/programs/__tests__/ProgramDashboardScreen.test.tsx` : 29/29 (7 nouveaux ; 2 assertions de
  couleur passées à `#B45309`).
- Tests dont seule la version attendue a changé + `ProgramService.test.ts`, `targetSchema.test.ts`, `translationParity.test.ts`,
  `hardcodedUserText.test.ts`, `demoPrograms.test.ts` : 358/360. Deux échecs préexistants, hors des fichiers modifiés :
  `hardcodedUserText.test.ts` (textes de `src/features/programs/testing/programPerfWorld.ts`) et `migration041.hiit.test.ts`
  (`expect(await version(database)).toBe(76)` déjà faux au commit de départ).
- ESLint des fichiers modifiés : 0 erreur (2 avertissements `import/no-duplicates` préexistants dans `ProgramService.ts`).
- Aucun test de migration ajouté (non demandé) ; aucun contrôle du rendu.

## Hypothèses non démontrées / À clarifier

1. « Agenda filtré sur ce jour » (plusieurs routines manquées le même jour) : l'Agenda n'a pas de filtre par jour de la semaine ; il
   s'ouvre sur le prochain jour de ce nom (aujourd'hui compris). [interprétation]
2. « Ligne Jours dépliée » : D-697, la ligne Jours de Planifier affiche ses pastilles sans dépliage — ouvrir la planification suffit.
3. Tuile Adhérence « 18 / 20 » seul : rien d'autre n'y était affiché que « 90 % » et « 18 / 20 », comme Figma ; gardée telle quelle.
4. Séance faite en avance d'une semaine à venir : comptée par routine et par jour (comme la tuile), absente des colonnes tant que sa semaine
   n'est pas arrivée (semaines à venir vides, DSF § 10).
5. Programme terminé : ni « Ignorer » ni « Replanifier » (liste en lecture, règle du 28/12).
6. Plusieurs jours sous le seuil : action sur le plus bas (puis le plus de manquées, puis le premier de la semaine).
7. Flèche ↑ de la tuile Douleur : texte orange, donc passée en orange foncé (DSF § 9 « pour les textes un orange foncé »).
8. Numéro de migration 083 : à vérifier à la fusion si une autre branche en ajoute une.

## Écart à la consigne

Un `sed -i` (interdit par la consigne) a servi une fois à modifier une ligne d'import de `ProgramDashboardScreen.tsx` (fichier LF ;
résultat contrôlé : aucune autre ligne touchée, aucun `\r` introduit). Toutes les autres modifications ont été faites avec l'outil
d'édition ou un script attentif aux fins de ligne.

## Vérifications restant à faire sur iPhone

Appui Adhérence ↔ Programme (fondu, ligne du programme et tuiles figées) ; routine à 1 / 3 avec 2 manquées → pied « Alléger la routine » ;
jour avec 2 manquées → pied « Déplacer » ; aucune action si tout est ≥ 80 % ; séance rattrapable non comptée ; semaine en cours avec
séances restantes en gris ; « Ignorer » : la séance quitte la liste et ne revient pas à la réouverture ; mot « prévu » ; orange foncé lisible.

## Fichiers modifiés

- `src/features/programs/programDashboard.ts`, `ProgramDashboardScreen.tsx`, `ProgramService.ts`
- `src/domain/programs/ProgramRepository.ts`, `src/infrastructure/database/repositories/SqliteProgramRepository.ts`
- `src/infrastructure/database/migrations/migration083.ts` (nouveau), `migrateDatabase.ts`, `constants.ts`
- `src/shared/ui/tokens.ts`, `src/shared/ui/KodjoIcon.tsx`, `assets/icons/icon-suggestion.svg` (nouveau), `assets/icons/manifest.json`
- `src/shared/i18n/resources/frPrograms.ts`, `enPrograms.ts`
- Tests : `programDashboard.test.ts`, `ProgramDashboardScreen.test.tsx`, assertions de version de 56 fichiers de test
- `_bmad-output/TDB-ADHERENCE/integration-documentaire-registre.patch` (préparé, non appliqué)

## Commit final et état Git

Voir le commit de livraison sur `feat/tdb-adherence-20261229` (ce rapport y est inclus) ; rien poussé, rien fusionné.
