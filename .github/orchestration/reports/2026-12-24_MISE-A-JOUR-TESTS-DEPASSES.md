# MISE-A-JOUR-TESTS-DEPASSES — tests en retard sur les décisions de Hermann

- **Objectif** : demande de Hermann du 24/12/2026, « Mets ces tests à jour » (environ 45 échecs présents avant cette mission).
- **Branche** : `claude/zealous-feynman-kv9ge9` ; **commit de départ** : `2a2e588a4`.
- **Périmètre demandé** : les tests en échec. **Traité** : tous, sauf un, laissé en échec volontairement (voir plus bas).
- **Contrôle code / documentation** : classe D (tests seulement) ; aucune règle modifiée.

## Constats

Les échecs venaient de tests qui décrivaient d'anciens écrans ou d'anciennes règles. Chaque attente changée cite dans le test la décision qui la remplace :

- récupération retirée du tiroir (04/12 et 23/12/2026), valeur enregistrée conservée ;
- flèches de la barre du clavier à gauche (D-684 (5)), barre transparente et capsules (12/12/2026) ;
- aucun mouvement existant proposé pendant la saisie du nom (D-687 (3)) ;
- « À l'échec » en orange (21/12/2026), « Pause entre les séries » (23/12/2026), libellés de phases, migrations récentes ;
- inventaire des icônes : trois icônes déjà utilisées ajoutées à `assets/icons/manifest.json` (lu par les tests seulement).

Deux tests du For time lisaient l'écran avant la fin du léger différé de l'application : ils attendent maintenant l'état affiché. Ce n'était pas un défaut de l'application.

## Preuves et tests

- Aucun test supprimé ; deux tests de récupération réécrits, deux tests ajoutés (récupération enregistrée, aucun mouvement proposé).
- Base de référence : suite complète exécutée en 12 parties sur le code de départ. Fichiers corrigés relancés un par un, au vert. `tsc` sans erreur.
- La suite complète après correction est rapportée dans `2026-12-24_FICHE-MOUVEMENT-CORRECTIONS.md` (livraison suivante, même branche).

## Non corrigé — décision attendue

`ExecutionParametersSheet.test.tsx`, « PRE4-3.8/AC7 — texte agrandi » : la barre du clavier réduit le texte de deux boutons (`adjustsFontSizeToFit`, `KeyboardAccessoryBar.tsx`) alors que `docs/DSF-CARTES-ICONES-APPUIS-2026-09-30.md` l'interdit. Vraie contradiction entre l'application et la règle : à arbitrer par Hermann, rien n'est changé.

## Hypothèses non démontrées

Aucune.

## Vérifications sur iPhone

Aucune : l'application n'est pas modifiée.

## Fichiers modifiés

- `app/__tests__/formatsWindowRoute.test.tsx`
- `assets/icons/manifest.json`
- `src/domain/activities/__tests__/legacyModeConfinement.test.ts`
- `src/features/activities/__tests__/ExecutionParametersSheet.test.tsx`
- `src/features/sessions/__tests__/CatalogueLifecycle.e7.integration.test.tsx`
- `src/features/sessions/__tests__/CompositionMovementFlow.integration.test.tsx`
- `src/features/sessions/__tests__/CompositionScreen.arbitrages0312.test.tsx`
- `src/features/sessions/__tests__/CompositionScreen.deposeFormat0412.test.tsx`
- `src/features/sessions/__tests__/CompositionScreen.mouvementsFormats0612.test.tsx`
- `src/features/sessions/__tests__/CompositionScreen.r7.test.tsx`
- `src/features/sessions/__tests__/CompositionScreen.test.tsx`
- `src/features/sessions/__tests__/ExerciseRecovery.integration.test.tsx`
- `src/features/sessions/__tests__/ExerciseScreen.test.tsx`
- `src/features/sessions/__tests__/FormatsWindow.tints.test.ts`
- `src/features/sessions/__tests__/compositionDeletion.test.ts`
- `src/features/sessions/__tests__/compositionRail.test.ts`
- `src/features/sessions/__tests__/movementPhaseDurations.a2b.integration.test.tsx`
- `src/infrastructure/database/__tests__/SqliteSessionRepository.test.ts`
- `src/infrastructure/database/__tests__/copiesAndSnapshots.story13.test.ts`
- `src/infrastructure/database/__tests__/mfnPersistence.a12.test.ts`
- `src/infrastructure/database/__tests__/mfnServices.a13.test.ts`
- `src/infrastructure/database/__tests__/migration069.pendantSemaines.test.ts`
- `src/shared/ui/__tests__/pre4Story11Controls.test.ts`

## Commit final et état Git

Rapport inclus dans le commit de livraison (hash communiqué dans la conversation). Arbre propre après ce commit, branche poussée.
