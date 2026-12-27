# 2026-12-27 — SPECIALITES-MOUVEMENTS-PERSONNELS (saisie manuelle des spécialités d'un mouvement personnel dans la fiche Mouvement)

## Objectif

Appliquer la décision de Hermann du 27/12/2026 :

- d'abord : « Mouvements personnels […] ce sera renseigné manuellement » ;
- puis : « Tu peux lancer la saisie manuelle des spécialités des mouvements personnels dans la fiche mouvement. »

Classe B (évolution validée). Elle remplace la règle « Les mouvements personnels n'ont pas de spécialité » (D-724, arbitrage A).

## Branche et commit de départ

- Branche : `feat/specialites-mouvements-personnels`, worktree `C:\Dev\KODJO-SPECPERSO`.
- Départ : `origin/integration/fortime-programmes-20261211` = `7681e0945`.
- Source normative, en lecture seule : `origin/feat/composition-formats-rail-20261221` = `e0c85ab33` (DSF filtres § 5, registre D-724).

## Périmètre demandé / traité

| Demandé | Traité |
|---|---|
| Stockage par migration 080 (numéro libre vérifié), patron du matériel, identifiants des 18, sans perte | Oui. Table `movement_specialties (movement_id, specialty_id)`, clé primaire double, `ON DELETE CASCADE`. La migration est additive et rejouable. Aucune branche locale ou distante ne porte de migration 080. |
| Fiche, mode édition d'un mouvement personnel : la ligne Spécialité ouvre un sélecteur multiple facultatif, 18 en 4 familles, sélecteur existant repris | Oui. C'est la feuille du Matériel (`ReferentialPickerModal`, la même que Zones et Matériel). Deux options facultatives y sont ajoutées : `fixed` (ni création ni appui long) et `groups` (une liste par famille, sous son titre). Sans ces options, la feuille est inchangée. |
| Consultation : libellés | Oui, dans l'ordre de la classification. |
| Mouvements importés inchangés (lecture seule) | Oui. Aucune feuille, ligne grisée, libellés de la fiche importée. |
| Limite « une à trois » | Pas de blocage : voir « À clarifier ». |
| Propagation par `movementDimensionData` : pastille et feuille Spécialité des Mouvements, chiffres compris ; spécialités d'une séance (pastille, filtre des Séances) ; filtre par routine de l'Agenda | Oui. Une seule règle, `movementSpecialtyIds` dans `dimensionReferentials.ts`, utilisée par `buildMovementDimensionData` et par `routineClassificationKeys`. |
| Cache invalidé à l'écriture | Oui, par le mécanisme existant : l'enregistrement du mouvement passe par `ExpoDatabase`, qui fait avancer `databaseWriteVersion`. |
| Création de mouvement | La création utilise la même fiche : la ligne Spécialité y ouvre aussi la feuille. Ceci est signalé ici. |

## PRESERVE / CHANGE / FORBIDDEN

- **PRESERVE** :
  - autres lignes de la fiche et leur disposition ;
  - chargement de la fiche : un seul `findMovement`, les spécialités viennent avec le mouvement ;
  - feuilles Zones et Matériel ;
  - mouvement importé ;
  - Famille gestuelle (toujours grisée) ;
  - `ExerciseSheet` (fiche ouverte depuis la Composition) ;
  - feuilles du Journal et de la Planification ;
  - budget de requêtes de la liste des Mouvements.
  
  Les suites existantes sont vertes. Le budget de requêtes est vérifié par `perfCatalogues.queryBudget` : le matériel et les spécialités sont lus dans une même requête (`UNION ALL`).
- **CHANGE** :
  - ligne Spécialité de la fiche d'un mouvement personnel ;
  - valeurs Spécialité de `movementDimensionData` ;
  - clés de spécialité du filtre par routine ;
  - version de la base, 80.
- **FORBIDDEN** (respecté) :
  - aucun nouveau composant de sélection : seule l'enveloppe `SpecialtyPickerModal` est ajoutée, sur le même patron que `EquipmentPickerModal` ;
  - aucun second référentiel ;
  - aucune fusion, aucun push, aucun navigateur ;
  - aucune écriture dans l'intégration ni dans les sources normatives.

## Analyse historique (commits concernés)

- `013f6f21e` : matériel des mouvements (migration 075, `movement_equipment`, `EquipmentPickerModal`). C'est le patron repris ici.
- `9aff07dd2` : nouvelle fiche Mouvement. Les lignes Spécialité et Famille gestuelle y sont « pas encore développées », donc grisées.
- `ba9d66cfd` (D-722 / D-723) : `movementDimensionData`, avec la règle « Mouvements personnels : aucune ».
- `e1238ea1c` et `1969d2470` : 18 spécialités et correspondance des fiches importées dans la fiche et dans le filtre par routine.

Ici, aucun défaut n'est corrigé : c'est une évolution, sans régression à attribuer.

## Constats

- Le sélecteur de la fiche n'avait pas de regroupement. Le regroupement en 4 familles est donc une option de la feuille existante.
  - Les titres de famille utilisent `type.supporting` en `textSecondary`. Le rendu est à vérifier sur iPhone.
  - Les pastilles, la sélection, ✓ et ✕ sont ceux de la feuille du Matériel.
  - L'en-tête affiche « N sélectionnée(s) ».
- La règle d'enregistrement est celle du matériel :
  - absent du contenu, l'enregistrement conserve les spécialités (contexte Séance) ;
  - une liste vide les retire.

  Une spécialité ajoutée change le contenu partagé du mouvement. Le dialogue C03 (« autres exercices ») peut donc s'afficher, comme pour un changement de matériel.
- La validation du mouvement refuse un identifiant hors des 18 (`UNRECOGNIZED`) et un doublon (`DUPLICATE`).
- Le filtre par routine (`RoutineFilterSheet`, dans `features/planning`) a dû être touché. Seul son effet de lecture a changé : il lit aussi `listMovementSpecialties` du service des référentiels. Ce fichier peut entrer en conflit avec l'agent qui travaille sur la Planification.
- `ReferentialService` reçoit un 5e paramètre facultatif, le lecteur `SqliteMovementRepository`. Les doubles de test sans lecteur renvoient « aucune ».
- Pastille et filtre des Séances, et filtre des Mouvements : une requête constante de plus (`listMovementSpecialties`), gardée jusqu'à la prochaine écriture, comme les autres lectures.
- Les tests de version (79 → 80) et les listes de tables des tests 031 et 033 ont été mis à jour mécaniquement, comme lors de la migration 079. Le test 046 applique aussi la 080 à son schéma intermédiaire, comme il le faisait déjà pour la 075.

## Classe et documentation

**Classe B.** La source normative n'est pas sur cette branche. Le patch est donc **préparé, non appliqué** : `_bmad-output/SPECIALITES-MOUVEMENTS-PERSONNELS/integration-documentaire-registre.patch`.

- **Registre, ch. 07, D-724** :
  - A : « Les mouvements personnels n'ont pas de spécialité » est annoté comme remplacé ;
  - ajout de « Compléments du 27/12/2026 — saisie manuelle des spécialités des mouvements personnels » : la décision citée, la fiche, la source unique, les données, et le point « une à trois » à clarifier.
- **DSF filtres § 5** : précision « Mouvements personnels : spécialités saisies à la main… ; importés : lecture seule ; aucune limite de nombre (À clarifier) ».
- **Vérification** :
  - index temporaire `read-tree e0c85ab33` ;
  - patchs D-724 en attente appliqués, chacun lu depuis son blob committé dans `HEAD`, dans l'ordre FILTRES-CATALOGUES-PASTILLES, FILTRES-REFERENTIELS-RECETTE, SPECIALITES-18-FICHE-AGENDA ;
  - puis `git apply --cached --check` de ce patch : **OK**.
- **Remarque d'ordre (technique)** : `PERF-CALENDRIER-AFFICHAGE-IMMEDIAT/…apres-D724-filtres.patch` (D-725) et SPECIALITES-18-FICHE-AGENDA ajoutent tous deux en fin de registre. Ils ne s'appliquent pas l'un après l'autre sans ajustement de contexte. Le conflit existait avant cette mission. Ce patch suit la chaîne D-724.

## Tests et résultats

- Jest `--maxWorkers=2`, suites ciblées :
  - migrations 078 à 080, 031, 033, 046 et `migrateDatabase` ;
  - `SqliteMovementRepository*`, `SqliteEquipmentRepository` ;
  - domaine Mouvement et `movementSave` ; `src/domain/catalogue` ;
  - `MovementScreen*`, `ActivityEditorForm`, `movementCatalogueView*`, `MovementFilterSheet`, `MovementCatalogueService` ;
  - `src/features/reference-data` ;
  - `RoutineFilterSheet*` ;
  - `perfCatalogues.queryBudget` ;
  - `SessionCatalogueCard`, `SessionFilterSheet*`, `useSessionCatalogue`, `CatalogueScreen*`, `ExerciseSheet`, `SessionServiceProvider`, `sessionCatalogueFilters*`.

  Résultat (dernière exécution, après la fusion des requêtes) : 54 suites vertes, 1 suite sautée ; 759 tests verts, 1 sauté, 0 échec.
- Suites de version mises à jour (52 suites) : tout est vert, sauf `migration041.hiit`, échec préexistant non corrigé comme demandé.
- **Tests ajoutés** :
  - `migration080.specialites.test.ts` :
    - version 80, table vide, mouvements et matériel conservés, migration rejouable ;
    - création et relecture dans l'ordre de la classification ;
    - modification : liste remplacée, contenu absent conservé, liste vide retirée, cascade à la suppression ;
    - validation ;
    - service des référentiels ;
  - `MovementScreen.b2` :
    - feuille groupée en 4 familles, avec titres, 18 pastilles, ni « Créer » ni appui long ;
    - enregistrement ;
    - désélection et ✕ ;
    - consultation, ligne sans accès ;
    - **affichage en un temps** (`displayInOneStep`, région `movement-row-specialty`) : jamais « Non renseigné » d'abord ;
    - mouvement importé sans accès ;
    - création : la ligne ouvre la feuille ;
  - `movementCatalogueView.d722` : valeurs saisies, filtre Spécialité qui trouve le mouvement personnel, chiffres du menu, pastille ;
  - `SessionCatalogueCard` : spécialités d'une séance calculées avec des mouvements personnels, pastille, filtre Spécialité des Séances ;
  - `RoutineFilterSheet.filtres2612` : filtre par routine sur un mouvement personnel ; importé inchangé.
- `npx tsc --noEmit -p .` : 0 erreur.
- ESLint sur les fichiers modifiés et créés : 0 erreur. Il reste 1 avertissement préexistant (`MovementScreen.b2`, import inutilisé, ligne 23).
- `rc.js` :
  - `SpecialtyPickerModal` est compilé ;
  - `MovementScreen`, `ActivityEditorForm`, `BodyZonePickerModal` et `RoutineFilterSheet` ont les mêmes fonctions compilées et sautées que sur la base.
- Aucun navigateur ni test visuel.

## À clarifier

1. **« Un mouvement ne porte que ses une à trois spécialités principales »** (DSF § 5). Aucun blocage au-delà de trois n'est appliqué. Faut-il limiter la saisie à trois ?
2. **Fiche ouverte depuis la Composition** (`ExerciseSheet`, consultation) : elle affiche toujours les spécialités de la fiche importée seulement. Pour un mouvement personnel, la ligne reste vide. Ce point n'est pas changé : il n'est pas demandé, et la fiche y est chargée autrement. Faut-il y montrer les spécialités saisies ?

## Vérifications sur iPhone

- Feuille Spécialité : titres des 4 familles (style), pastilles, défilement, hauteur de la feuille, ✓ et ✕.
- Ligne Spécialité en modification et en création : chevron actif, valeur affichée.
- Après enregistrement : pastille Spécialité des Mouvements, carte et filtre des Séances, filtre par routine de l'Agenda.

## Fichiers modifiés

- **Code** :
  - `src/infrastructure/database/migrations/migration080.ts` (nouveau) ;
  - `constants.ts`, `migrateDatabase.ts`, `types/DatabaseRows.ts` ;
  - `repositories/SqliteMovementRepository.ts` ;
  - `src/domain/activities/Movement.ts`, `movementSave.ts` ;
  - `src/domain/catalogue/dimensionReferentials.ts` ;
  - `src/features/catalogue/movementDimensionData.ts`, `useMovementDimensions.ts` ;
  - `src/features/sessions/useSessionCatalogue.ts`, `SessionServiceProvider.tsx` ;
  - `src/features/reference-data/ReferentialService.ts`, `ReferentialPickerSource.ts`, `BodyZonePickerModal.tsx`, `SpecialtyPickerModal.tsx` (nouveau) ;
  - `src/features/activities/ActivityEditorForm.tsx`, `MovementScreen.tsx` ;
  - `src/features/planning/RoutineFilterSheet.tsx` ;
  - `src/shared/i18n/resources/fr.ts`, `enCore.ts`.
- **Tests** :
  - `migration080.specialites.test.ts` (nouveau) ;
  - `MovementScreen.b2.integration.test.tsx`, `movementCatalogueView.d722.test.ts`, `SessionCatalogueCard.test.tsx`, `RoutineFilterSheet.filtres2612.test.tsx` ;
  - `migration031`, `migration033`, `migration046` ;
  - tests de version 79 → 80.
- **Documentation préparée** : `_bmad-output/SPECIALITES-MOUVEMENTS-PERSONNELS/integration-documentaire-registre.patch`.
- Ce rapport.

## Commit final et état Git

Le commit unique de la branche est communiqué dans le compte rendu. Aucun push.
