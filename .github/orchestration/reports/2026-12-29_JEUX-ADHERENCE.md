# 2026-12-29 — JEUX-ADHERENCE — jeux de test de l'écran Adhérence (outil de développement)

## Objectif

Demande de Hermann (29/12/2026), après « La logique de recommandations n'est pas développée ? » (elle l'est ; les données de démonstration n'atteignent aucun seuil) : « Génère des jeux de test pour pouvoir tester ces cas ».

## Branche et commit de départ

- Branche : `dev/jeux-adherence-20261229` (worktree `C:\Dev\KODJO-JEUX-ADHERENCE`), créée depuis `origin/integration/fortime-programmes-20261211`.
- Commit de départ : `7c13aa9be5257c25d34ea3848254721efc582474`.

## Périmètre demandé / traité

- Demandé : une seconde ligne « Créer les jeux de test Adhérence » dans la section Développement du Profil (Routine BMAD seulement), qui crée des programmes à historique déterministe illustrant les conseils de l'écran Adhérence (D-728) et leurs cas limites ; un test Jest qui calcule le tableau de bord réel à deux dates.
- Traité : tout le périmètre. Trois programmes (voir ci-dessous), écrits par les mêmes services que `createDemoPrograms` (fonctions exportées, comportement du jeu existant inchangé).

## PRESERVE / CHANGE / FORBIDDEN

- PRESERVE : jeu « Créer un programme de démonstration » (contenu, chronologie, historique) — seules des fonctions internes de `createDemoPrograms.ts` sont exportées, `createSessions` reçoit une liste optionnelle (par défaut `DEMO_SESSIONS`), `createProgram`/`slotsOf` acceptent une définition au type élargi ; `demoPrograms.test.ts` passe sans modification. Logique et écran Adhérence (`programDashboard.ts`, `ProgramDashboardScreen.tsx`) : non modifiés.
- CHANGE : `ProfileScreen.tsx` (seconde ligne `GuidanceValueRow`, un seul jeu à la fois pour les deux lignes, « En cours… » sur la ligne appuyée) ; libellés fr/en (`t.demo.adherence`) ; nouveau générateur.
- FORBIDDEN respecté : disponibilité inchangée (`isDemoProgramsAvailable()`, même section) ; aucun texte d'interface en dur.

## Programmes créés (historique imposé créneau par créneau)

Règle : créneau d'une semaine passée = séance terminée, sauf s'il est déclaré manqué ou rattrapable ; créneaux de la semaine en cours non faits (rattrapables, routines d'un seul jour par semaine).

1. « Adhérence 1 — conseils affichés » — terminé, 6 semaines. Routines : Mobilité douce (lun. 07:30), Footing 45 min (lun. 18:30, manquées S2 et S5), Marche active 30 min (mer. et sam. 12:30, manquées mer. S3 et S6).
   - Par routine : Footing 67 % (4/6, 2 manquées), Marche 83 % (10/12), Mobilité 100 %.
   - Par jour : lundi 83 % (10/12), mercredi 67 % (4/6, 2 manquées), samedi 100 %.
   - Par semaine : S2, S3, S5, S6 à 75 % ; S1, S4 à 100 %.
   - Conseils : routine Footing 45 min ; mercredi 67 % → planification de « Marche active 30 min » (une seule routine ce jour-là) ; baisse (S5 et S6 < 80 %).
2. « Adhérence 2 — seuils non atteints » — en cours, 8 semaines, commencé il y a 5 semaines (S6/8). Routines : Footing 45 min (lun. 07:00, manquée S2), Mobilité douce (lun. 18:30, manquée S4), Marche active 30 min (mer. 12:30 à partir de S2, manquée S3), Course et marche 30 min (dim. 10:00, S1 à S5, celle de S5 non faite et encore rattrapable — dernier créneau de la routine, 10 jours, D-540).
   - Lundi 80 % exactement (8/10, 2 manquées) ; mercredi 75 % (3/4, une seule manquée) ; routine Marche 75 % avec une seule manquée ; Footing et Mobilité 80 % (4/5).
   - S4 75 % ; S5 100 % des séances échues (3/3) avec une séance grise → pas de baisse.
   - Aucun conseil. Carte « Séances manquées » : 3 séances (« Ignorer » utilisable).
3. « Adhérence 3 — plusieurs routines le même jour » — terminé, 6 semaines. Routines : Footing 45 min (mar. et ven. 18:30, manquées mar. S1 et S5), Marche active 30 min (mar. 07:30, manquée S3).
   - Mardi 75 % (9/12, 3 manquées sur 2 routines) → lien vers l'Agenda (prochain mardi), routine nommée Footing 45 min (2 manquées contre 1).
   - Footing 83 % (10/12), Marche 83 % (5/6) ; S6 100 % → ni conseil routine ni baisse.

Chronologie depuis aujourd'hui : Adhérence 2 commence le même lundi que le programme libre de démonstration (il le chevauche forcément, les deux étant en cours ; aucune règle du domaine ne l'interdit — recherche dans `ProgramService`, `PlanningService`, `domain/programs`) ; Adhérence 3 se termine 2 semaines avant le début du marathon de démonstration, Adhérence 1 2 semaines avant Adhérence 3. Tous commencent un lundi (D-701).

## Analyse historique

- `bd64e7cbb` (écran Adhérence, D-728, 29/12) a introduit `programAdherence` et ses seuils ; les jeux de démonstration (`a3165c039`… et le générateur du 28/12) tirent leurs issues par `demoOutcome` (7 % de manquées), d'où l'absence de conseil observée. Aucun défaut de la logique : pas de correction.

## Classe documentaire

Classe D (outil de développement, sans effet sur les règles métier) : aucun document modifié, aucun patch préparé.

## Tests

- `npx jest --maxWorkers=2 src/features/programs/__tests__/adherenceDemo.test.ts` : PASS (8 tests — générateur réel sur base SQLite, `computeProgramDashboard` de chaque programme, `actions` et taux exacts, à deux dates : lundi 28/12/2026 14:00 et dimanche 10/01/2027 21:30).
- `npx jest --maxWorkers=2 src/features/preferences/__tests__/ProfileScreen.demoPrograms.test.tsx src/features/preferences/__tests__/ProfileScreen.test.tsx src/features/programs/__tests__/demoPrograms.test.ts` : PASS (37 tests, dont 2 nouveaux : ligne Adhérence, un seul jeu à la fois).
- `npx jest --maxWorkers=2 src/shared/i18n` : 77/78 ; échec préexistant de `hardcodedUserText.test.ts` sur `src/features/programs/testing/programPerfWorld.ts` (fichier non touché), parité fr/en PASS.
- `npx tsc --noEmit -p .` : OK. ESLint sur les fichiers modifiés : aucune erreur.

## À vérifier sur iPhone (Routine BMAD)

- Profil > Développement : seconde ligne « Créer les jeux de test Adhérence », message « Jeux de test Adhérence créés ».
- Écran Adhérence de chacun des trois programmes : conseils et taux décrits ci-dessus ; lien du mercredi (Adhérence 1) vers la planification de la routine, lien du mardi (Adhérence 3) vers l'Agenda.

## Fichiers modifiés

- `src/domain/programs/adherenceDemoPrograms.ts` (nouveau)
- `src/features/programs/demo/createAdherenceDemo.ts` (nouveau)
- `src/features/programs/__tests__/adherenceDemo.test.ts` (nouveau)
- `src/features/programs/demo/createDemoPrograms.ts`
- `src/features/programs/demo/runDemoPrograms.ts`
- `src/features/preferences/ProfileScreen.tsx`
- `src/features/preferences/__tests__/ProfileScreen.demoPrograms.test.tsx`
- `src/shared/i18n/resources/fr.ts`, `src/shared/i18n/resources/enScreensMovement.ts`
