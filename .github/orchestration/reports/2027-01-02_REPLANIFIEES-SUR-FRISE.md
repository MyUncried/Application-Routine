# 2027-01-02 — REPLANIFIEES-SUR-FRISE

## Identifiant et objectif
Afficher les séances replanifiées (D-721) sur la frise de « Modifier le programme » selon la décision de Hermann du 02/01/2027 (classe B) : point bleu sur la ligne de la routine d'origine, au jour replanifié, à la place du point gris ; plus de ligne à part ni de capsule.

## Branche et commit de départ
`integration/fortime-programmes-20261211` @ `7e037a983` (worktree temporaire `C:\Dev\KODJO-REPLAN-FRISE`, branche `fix/replanifiees-frise`).

## Périmètre demandé / traité
- Frise (vue jour) seulement : fait.
- Autres vues (liste, tableau, calendrier) : inchangées ; vérifié qu'aucune n'affiche de ligne par routine (liste et tableau agrègent par exercice — `planDescription.ts` —, calendrier par jour via `marksOn`).
- Figma (fileKey G6RY5Ebhgwb4AHIOYDwwvg) : seul cadre trouvé « P-Planifier une séance — Séances replanifiées (proposition) » (feuille Planifier) ; rien sur la frise. Décision appliquée telle quelle.

## Constats
- Chaque « Replanifier » crée une routine ponctuelle (`repetition: null`, `replacesSlot.routineId` = routine d'origine) rattachée au programme ; la frise la dessinait comme une routine à part.

## Modifications
- `programPlanModel.ts` : `PlanRoutine.replacesRoutineId` (depuis `replacesSlot`), `PlanMark.replanned`, fonction pure `friseRows(routines)` : retire les routines ponctuelles dont l'origine est dans le programme et ajoute leurs marques (marquées `replanned`) à la routine d'origine ; origine absente : ligne conservée. `model.routines` et les comptes sont inchangés.
- `ProgramPlan.tsx` (frise au jour) : lignes et hauteur calculées sur `friseRows(model.routines)` ; `DayOccurrenceDots` pose un point bleu KODJO (`colors.primary`, taille `OCCURRENCE_DOT`) pour chaque jour replanifié dans la fenêtre affichée (même hors de la barre d'origine, même un jour de repos) et retire le point gris du même jour.
- `_bmad-output/SEANCES-REPLANIFIEES/spec.md` : décision textuelle, classe B, phrase du registre préparée.

## Preuves et tests
- Nouveau `src/features/programs/__tests__/replanifiees.frise.test.tsx` (3 tests) : modèle (lien d'origine, lignes de la frise, marques replanifiées), origine absente, écran (pas de ligne `rp*`, point bleu `program-plan-replanned-o1-…` de couleur primaire et de la taille des points gris, point gris du même jour retiré).
- Jest (`--maxWorkers=2`) : dayStrip.frise-jour, programPlanModel, ProgramPlanDescriptive, planDescription, replanifiees.frise : 67/67. ProgramScreens : 115/115.
- tsc : 0 erreur. eslint sur les fichiers modifiés : 0 erreur.
- Aucun test de rendu (consigne).

## Hypothèses non démontrées
- Rendu réel sur iPhone non vu.

## Non corrigé / hors périmètre
- Routine ponctuelle dont la routine d'origine n'est pas dans le programme : garde sa ligne (non tranché).
- Les comptes de la frise et de la vue liste comptent toujours la séance manquée d'origine et la séance replanifiée (comportement antérieur, non demandé).

## Vérifications sur appareil
- Modifier le programme › frise : séance replanifiée = point bleu sur la ligne de sa routine, au bon jour, sans ligne ni capsule à part.

## Documentation
Classe B. DSF et registre (branche docs non fusionnée) : préparé, non appliqué (phrase dans la spec du lot).

## Fichiers modifiés
- src/features/programs/programPlanModel.ts
- src/features/programs/ProgramPlan.tsx
- src/features/programs/__tests__/replanifiees.frise.test.tsx
- _bmad-output/SEANCES-REPLANIFIEES/spec.md
- .github/orchestration/reports/2027-01-02_REPLANIFIEES-SUR-FRISE.md

## Commit final et état Git
Voir le message de retour (commit de livraison sur `integration/fortime-programmes-20261211`, worktree retiré, arbre propre).
