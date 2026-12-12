# 2026-12-12 — CLAVIER-REPORT-PROGRAMMES-LOT2

## Identifiant et objectif

Mission `CLAVIER-REPORT-PROGRAMMES-LOT2`. Hermann : « Je vais valider ce clavier. Peut on le reporter maintenant sur la solution ? ». Branche cible choisie par Hermann (question posée) : `programmes/lot-2-bornage-20261211`.

## Branches et commits de départ

- **Branche reportée** : `claude/awesome-brahmagupta-y0ytfs` au commit `10372e772`. Elle contient 13 commits clavier, partis de `feat/formats-presentation-champs` (`6f04987c5`) :
  - essai A′ ;
  - capsules translucides ;
  - cadre « Distance » ;
  - proportions ;
  - flèches à gauche.
- **Branche cible** : `programmes/lot-2-bornage-20261211` au commit `802eabeea`.

## Périmètre demandé

Report du clavier validé sur la branche choisie.

## Périmètre réellement traité

- Fusion (`git merge`, sans réécriture d'historique) de `claude/awesome-brahmagupta-y0ytfs` dans `programmes/lot-2-bornage-20261211`, faite dans un worktree séparé.
- Commit de fusion poussé sur `origin/programmes/lot-2-bornage-20261211`.
- La fusion apporte aussi les commits de `feat/formats-presentation-champs` jusqu'à `6f04987c5` (base de ce travail) qui manquaient à la branche cible. Le clavier en dépend ; c'est ce même contenu que la branche d'essai iPhone `claude/essai-clavier-verre-programmes` a fait tester.

## Constats

- **Un seul conflit**, dans `docs/Specifications-fonctionnelles/07 – Registre des décisions de conception.md`. Les deux côtés ajoutaient des sections en fin de fichier : D-627 à D-683 (programmes) et D-684 à D-686 (clavier).
- **Résolution** : les deux côtés sont gardés dans cet ordre. J'ai vérifié qu'aucune section n'apparaît en double et qu'aucun numéro de décision n'est pris deux fois : D-680, D-681, D-682 et D-683 côté programmes ; D-684, D-685 et D-686 côté clavier.
- `13 – Contrats d’écran.md` et `ExecutionScreen.tsx` ont été fusionnés automatiquement.

## Preuves et tests (sur le résultat de la fusion)

- `npx tsc --noEmit` : **0 erreur**.
- Jest sur `KeyboardAccessoryBar*`, `ExecutionParametersSheet*`, `FormatModelScreen*`, `CarrierDurationSheet*`, `CompositionScreen.mouvementsFormats0612` et `src/infrastructure/database` : **1342 PASS, 35 ignorés, 6 FAIL**, tous préexistants :
  - 2 dans `ExecutionParametersSheet.test` (PRE4-3.8/AC7 et « barre : À l'échec… », D-434). Ils échouaient déjà sur la base des formats.
  - 4 dans les tests de base de données : PRE-7 A1.2 copie du Catalogue ; PRE-7 A1.3 copie en attente ; PRE-7 A1.3 occurrence locale dupliquée ; SqliteSessionRepository P3-18/copy-complete. Ils échouent à l'identique sur `origin/programmes/lot-2-bornage-20261211` non modifiée (vérifié : 4 FAIL, 592 PASS).

## Hypothèses non démontrées

- Je n'ai lancé ni la suite Jest complète du dépôt, ni de build iOS. Seules les suites liées au clavier et à la base de données ont tourné.
- Rendu sur iPhone : validé par Hermann sur la branche d'essai, qui avait le même contenu clavier fusionné avec une version un peu plus ancienne de lot-2.

## Modifications réalisées

Aucune modification applicative nouvelle : la fusion seule, plus la résolution documentaire du registre et ce rapport.

## Éléments non corrigés ou hors périmètre

- Les 6 échecs Jest préexistants cités ci-dessus.
- `main` n'est pas touchée.
- `feat/formats-presentation-champs` n'est pas touchée. Elle a avancé d'un commit (`2b3d537b3`) depuis la base du clavier ; ce commit n'est pas inclus.
- La barre animée des formats place ses boutons à partir de la largeur mesurée de la barre (voir le rapport `2026-12-12_CLAVIER-FLECHES-A-GAUCHE.md`) : point de vigilance resté ouvert.

## Vérifications restant à effectuer sur iPhone

Une passe de contrôle sur `programmes/lot-2-bornage-20261211` (Routine BMAD ou Dev) :
- barre du clavier : capsules, flèches à gauche, liste des unités, cadre « Distance » ;
- fonctionnement des écrans Programmes.

## Fichiers modifiés (par la fusion, côté branche cible)

L'ensemble des fichiers des commits clavier et formats jusqu'à `6f04987c5`, notamment :
- `src/features/activities/KeyboardAccessoryBar.tsx`, `FormatTables.tsx`, `FormatModelScreen.tsx`, `CarrierDurationSheet.tsx`, `CompositionScreen.tsx` ;
- les tests associés ;
- l'i18n ;
- les chapitres 07 et 13 ;
- les rapports de mission du clavier ;
- ce rapport : `.github/orchestration/reports/2026-12-12_CLAVIER-REPORT-PROGRAMMES-LOT2.md`.

## Commit final et état Git

Commit de fusion sur `programmes/lot-2-bornage-20261211`, qui contient ce rapport. Le même rapport est committé sur `claude/awesome-brahmagupta-y0ytfs`. Les hashes et l'état final sont communiqués dans la réponse de clôture.
