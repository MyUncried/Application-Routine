# 2026-12-27 — FICHE-MOUVEMENT-SELECTEURS-FILTRE

## Objectif

Demande de Hermann du 27/12/2026, citée textuellement :

> « Nouvelle fiche de mouvement :
> * Zone corporelles / Matériel / : le contenu et le format de la modale ne correspond pas à celui du filtre zone corporelle.
> * Spécialité / Familles gestuelles : adopter le même format que la fenêtre du filtre, taille des pastilles, supprimer la ligne "N sélectionnées", retirer Optionnel et remplacer par Définir »

## Branche et commit de départ

- Branche : `fix/fiche-mouvement-selecteurs-filtre` (worktree `C:\Dev\KODJO-FICHESEL`).
- Départ : `origin/integration/fortime-programmes-20261211` @ `a042179d2`.

## Périmètre demandé / traité

| Demandé | Traité |
|---|---|
| Zones corporelles et Matériel : contenu et format du filtre | Fait : groupes du filtre, même ordre, mêmes libellés ; titres de groupe et puces de la fenêtre de filtre, sans compteur ni pied |
| Spécialité : format du filtre, taille des pastilles | Fait (mêmes composants) |
| Supprimer « N sélectionnées » | Fait (Spécialité ; Matériel aussi, le filtre n'en a pas) |
| « Optionnel » → « Définir » | Fait (Spécialité, Familles gestuelles ; création et modification) |
| Familles gestuelles : format de la fenêtre | Sans objet : la ligne n'ouvre aucune feuille (grisée, sans action, en création comme en modification). Seule la valeur vide change (« Définir », grisé) |
| Limite de 3 spécialités et sa ligne grise | Conservées |

## Cause de l'écart de contenu

La feuille de la fiche (`ReferentialPickerModal`) affichait le référentiel lu (`listBodyZones`, `listEquipment`) **en une liste unique, dans l'ordre du référentiel**, avec les pastilles de `BodyZoneSelector` (texte 14, 36 de haut). Le filtre groupe les mêmes valeurs par famille (`groupBodyZones` : Haut du corps, Tronc, Bas du corps ; `groupEquipment` : 4 familles), dans l'ordre de la spécification, valeurs créées ensuite sans titre. Les libellés étaient les mêmes (noms du référentiel ; migration 079 pour le matériel) ; seuls les groupes et l'ordre manquaient. Spécialité avait déjà ses groupes, mais avec un titre gris de 12 et les pastilles de la feuille des Zones.

## PRESERVE / CHANGE / FORBIDDEN

- **PRESERVE** : cadre de la feuille (`FittedPickerSheet`, ✕ / titre / ✓), confirmation par ✓, ✕ sans effet, création (« Créer … »), appui long Modifier / Supprimer et action accessible (D4/D-259, story 4.6), valeurs retirées affectées (Q53), avis « au moins une zone », limite 3 spécialités et ligne grise, enregistrement, consultation, autres lignes (Catégorie, Zones, Matériel « Aucun », Niveau), catalogues et fenêtres de filtre, feuille Zones de l'éditeur d'un Exercice.
- **CHANGE** : présentation des feuilles Zones / Matériel / Spécialité de la fiche Mouvement ; retrait de « N sélectionnés » ; valeur vide Spécialité / Familles gestuelles.
- **FORBIDDEN** : copie à la main de la fenêtre de filtre ; changement des catalogues ; feuille d'exercice.

Preuve PRESERVE : tests existants de `src/features/reference-data` (appui long, création, suppression, retirées, limite) et de la fiche (`MovementScreen.b2`) verts ; nouveau test « feuille des Zones d'un exercice (sans `filterLayout`) : liste unique inchangée » ; `DimensionPanelLayer` et catalogues verts (rendu du `DimensionMenu` inchangé : extraction pure).

## Modifications

- `src/shared/ui/CatalogueDimensionFilters.tsx` : groupes et puces de `DimensionMenu` extraits dans `DimensionOptionGroups` (exporté), réutilisé par `DimensionMenu` (rendu identique) et par les feuilles de la fiche. Options : champs facultatifs `disabled`, `accessibilityLabel`, `retired`, `editable` ; props `optionTestID`, `onLongPressOption`, `entryMenuAction`.
- `src/features/activities/FilterSheetPrimitives.tsx` : `FilterChip` accepte, en option, `retired`, `onLongPress`, `accessibilityActions`, `onAccessibilityAction` (sans eux : inchangé).
- `src/features/reference-data/ReferentialPickerSource.ts` : `groups` devient une fonction des valeurs de la feuille (groupes du filtre) ; `selectedCountLabel` retiré.
- `src/features/reference-data/BodyZonePickerModal.tsx` : rendu groupé par `DimensionOptionGroups` (sans compteur) ; `pickerGroups` ramène les groupes du filtre aux valeurs de la feuille ; prop `filterLayout` de `BodyZonePickerModal` (fiche seulement) ; ligne « N sélectionnés » retirée.
- `EquipmentPickerModal.tsx` : `groups: groupEquipment` ; `SpecialtyPickerModal.tsx` : `groups: () => SPECIALTY_GROUPS`.
- `src/features/activities/ActivityEditorForm.tsx` : `filterLayout={presentation !== null}` ; valeur vide « Définir ».
- i18n : `optional` (fr, en) et `selectedOne` / `selectedMany` (Matériel, Spécialité ; fr, en) retirés, plus utilisés.
- Tests : `ReferentialPickerModal.filtre.test.tsx` (nouveau), `MovementScreen.b2.integration.test.tsx` (Définir, absence de « N sélectionnées »).
- Docs : `docs/DSF-MOUVEMENTS-CREATION-EDITION-2026-10-27.md` (sous-section du 27/12) ; patch registre préparé.

## Analyse historique

- Liste unique des Zones et du Matériel : `013f6f21e` (matériel des mouvements, 24/12, « même type de modale que la zone corporelle ») — feuille antérieure aux groupes des filtres.
- Groupes des filtres : `ba9d66cfd` (D-722/D-723) puis recettes du 27/12 (titres en texte normal de 15).
- Feuille Spécialité (groupes, « N sélectionnées », limite) : `d7332036b`, `cdbfea9d0`.
- « Optionnel » : `9aff07dd2` (nouvelle présentation de la fiche, 23/12).
Attribution : écart de conception (feuilles de la fiche non alignées quand les filtres ont été refaits), démontré par le code ; pas une régression.

## Classe documentaire

**B — Évolution validée** (demande explicite de Hermann, changement de présentation et de libellé).
- Appliqué : `docs/DSF-MOUVEMENTS-CREATION-EDITION-2026-10-27.md`, sous-section « Sélecteurs de la Classification au format des fenêtres de filtre — 27/12/2026 », formulations remplacées annotées.
- Préparé, non appliqué : `_bmad-output/FICHE-MOUVEMENT-SELECTEURS-FILTRE/integration-documentaire-registre.patch` (ch. 07, branche `origin/docs/programmes-paliers-reconciliation-20261210`), vérifié par `git apply --cached --check` sur un index temporaire : OK.
- La DSF des filtres (`DSF-FILTRES-CATALOGUES-PASTILLES-2026-12-27.md`) n'existe que sur `origin/feat/composition-formats-rail-20261221` : non modifiée ; sa phrase « La fiche de mouvement garde sa ligne « Spécialité » […] avec le même regroupement » reste vraie.

## Tests

| Commande | Résultat |
|---|---|
| `npx tsc --noEmit -p .` | OK |
| ESLint sur les fichiers modifiés | 0 erreur ; 1 avertissement préexistant (`takeMovementHandedToFreeExercise` inutilisé, `MovementScreen.b2`) |
| `rc.js` (React Compiler) sur les 6 fichiers source | identique à la base (mêmes « skipped » préexistants ; `DimensionOptionGroups` compilé) |
| `jest --maxWorkers=2 src/features/reference-data` | 11 suites, 137 tests OK |
| `jest --maxWorkers=2 src/features/activities src/features/catalogue src/shared/ui/__tests__/DimensionPanelLayer` | 1292 OK ; 2 échecs préexistants hors périmètre : `ExecutionParametersSheet` PRE4-3.8, `movementCatalogueView.d722` « menu et pastilles » (ordre des pastilles, fichier non touché) ; 1 échec corrigé ensuite (`MovementScreen.b2`, comptage des puces) |
| `jest --maxWorkers=2 MovementScreen.b2 + reference-data + DimensionPanelLayer` (après correction) | 211 OK |
| `jest --maxWorkers=2 src/features/catalogue + CatalogueScreen* + SessionFilterSheet* + BodyZoneSelector` | 208 OK |
| `jest src/shared/i18n` | `hardcodedUserText` préexistant (aucun fichier modifié cité) ; reste OK |

## À vérifier sur iPhone

- Feuilles Zones, Matériel et Spécialité de la fiche : titres de groupe et puces identiques à la fenêtre de filtre ; défilement si la liste dépasse.
- Appui long sur une zone ou un matériel (puce plus petite) : menu Modifier / Supprimer.
- Zone retirée affectée : fond rouge clair sur la puce compacte.

## À clarifier

- Cadre de la feuille conservé (feuille montant du bas, ✕ / titre 18 / ✓) : la fenêtre de filtre est une carte ancrée à la pastille, titre de 15, fermée par un appui extérieur qui valide. Changer le cadre changerait la validation (✓ / ✕) : non fait sans décision.
- Matériel : une valeur du filtre absente du référentiel actif (matériel fourni supprimé par l'utilisateur) n'est pas proposée dans la fiche (non enregistrable) ; un matériel créé sous un nom rattaché à un emplacement (« Rameur », « SkiErg », « Aucun ») est caché par le filtre (fondu dans « Ergomètre » / « Poids du corps ») mais reste proposé dans la fiche, en fin de liste, sans titre.
- Familles gestuelles : aucune feuille de saisie dans la fiche (ligne grisée) ; seule la valeur vide est passée à « Définir ».

## Fichiers modifiés

- `src/shared/ui/CatalogueDimensionFilters.tsx`
- `src/features/activities/FilterSheetPrimitives.tsx`
- `src/features/activities/ActivityEditorForm.tsx`
- `src/features/reference-data/BodyZonePickerModal.tsx`
- `src/features/reference-data/EquipmentPickerModal.tsx`
- `src/features/reference-data/SpecialtyPickerModal.tsx`
- `src/features/reference-data/ReferentialPickerSource.ts`
- `src/shared/i18n/resources/fr.ts`, `enCore.ts`, `enScreensMovement.ts`
- `src/features/reference-data/__tests__/ReferentialPickerModal.filtre.test.tsx` (nouveau)
- `src/features/activities/__tests__/MovementScreen.b2.integration.test.tsx`
- `docs/DSF-MOUVEMENTS-CREATION-EDITION-2026-10-27.md`
- `_bmad-output/FICHE-MOUVEMENT-SELECTEURS-FILTRE/integration-documentaire-registre.patch` (nouveau)
- ce rapport

## Commit final et état Git

Commit unique sur `fix/fiche-mouvement-selecteurs-filtre` (hash communiqué dans la réponse finale) ; rien n'est poussé ni fusionné.
