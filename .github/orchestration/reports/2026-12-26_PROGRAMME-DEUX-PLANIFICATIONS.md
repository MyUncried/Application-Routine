# 2026-12-26 — Programme : « Enregistrer » disparaît après la deuxième séance planifiée (diagnostic, en attente)

- **Signalement de Hermann** : « Programme avec cycle : je planifie une séance, le bouton enregistrer est affiché. Je planifie une deuxième séance, le bouton enregistrer disparaît. » Puis : « cela arrive quelque soit le type de programme ».
- **Départ** : intégration `1b5927dfe` ; branche `fix/programme-deux-planifications`.

## Constats
- `ProgramSheetScreen` : « Enregistrer » est actif tant que `routineChanges.size > 0`.
  - Chaque séance planifiée y est ajoutée avec un identifiant distinct (`Crypto.randomUUID()` dans `validateInProgram`).
  - Aucun code ne vide ces changements avant l'enregistrement ou l'abandon.
- **Test d'écran complet** (`PlanningScreen.programmeDeuxPlanifications.test.tsx`) :
  - un seul arbre, la planification ouverte par-dessus l'écran du programme ;
  - « + » puis « Planifier une séance », coche de la planification, deux fois ;
  - résultat : « Enregistrer » reste actif. Le défaut n'est pas reproduit.
- Un premier montage, avec deux arbres séparés, empêchait l'écran du programme de se mettre à jour. C'était un artefact du montage : il a été abandonné.

## Hypothèses non démontrées
- Comportement propre à l'app réelle (navigation, focus, collision avec la séance déjà planifiée), ou autre bouton que celui du programme.

## Modifications
- Test de non-régression ajouté.
- Aucun fichier applicatif modifié.

## Tests
`npx jest --maxWorkers=2 PlanningScreen.programmeDeuxPlanifications.test.tsx` : 1/1.

## À faire
Vidéo ou précision de Hermann (quel bouton, mêmes séances ou non), puis correction.

## Fichiers / commit / état Git
Ce rapport et le test, fusionnés dans l'intégration.
