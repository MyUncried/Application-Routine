# Distance / GPS — lot 1 (socle des données et exercice libre) : PLAN, en attente de validation

- **Mission** : programme `.github/orchestration/briefs/2026-12-07_DISTANCE-GPS-PROGRAMME.md`, lot 1. Lu sur `origin/docs/distance-gps-20261207` : PR #467 ouverte, non fusionnée, non modifiée.
- **Statut** : `PLAN_READY_FOR_REVIEW`. Aucun code écrit. Arrêt pour validation de Hermann (programme : « plan d'abord, puis arrêt »).
- **Branche / départ de la lecture** : `recette/agenda-axe-20261124` @ `fda74fc26`. `origin/main` @ `55131e268`.
- **Sources lues** :
  - documentation : programme, conception `docs/KODJO-Conception-distance-GPS-2026-12-07.md`, D-656 à D-665, RM-284 à RM-291, CE-DIST-01 à 03, CE-UI-14, CE-UI-08, Formats § 16 et § 17 ;
  - Figma `G6RY5Ebhgwb4AHIOYDwwvg` : `13885:25006`, `13943:25271`, `13910:25087`, `13911:25123`, `1992:684`, `12132:27436` ;
  - le code de la branche de recette, comparé à `main`.
- **Non lus** : composant « DSF / Forms / Mode d'exécution », icônes `icon/localisation*`, prototype GPS (non nécessaire au lot 1).

## 1. Base de branche (à arbitrer)

- `main` est en base 45 ; la recette en base 48 (migrations 046 à 048).
- L'exercice libre déplié (`advancedInline`), base de la partie B, n'existe que sur la recette.
- **Option A, depuis `main`** :
  - la migration prendrait le n° 046, déjà pris sur la recette. Une base déjà en version 48 (l'iPhone) ne la jouerait jamais, et le premier exercice en Distance ne pourrait pas s'enregistrer ;
  - la partie B serait à faire sur l'ancienne feuille.
- **Option B, depuis la recette (recommandée)** : migration 049.
  - La recette locale a 113 commits non poussés.
  - Une PR vers `main` embarquerait 170 commits.
- Collision hors lot : D-650 (recette, Valeurs saisies) contre D-650 à D-655 (PR #464, paliers).

## 2. Périmètre

**Partie A — socle, sans écran**
- Mode `DISTANCE` : D-656, RM-284.
- Prescription : valeur et unité d'origine m / km / ft / yd / mi ; bornes 1 m – 180 km sur la valeur exacte ; 0 volontaire distinct de « non renseigné » (D-657, RM-285).
- Conversions exactes (RM-285).
- Mesure GPS ou saisie, GPS par défaut (D-658, RM-286).
- Mesure du résultat en Durée à l'objectif : Aucune / Répétitions / Distance (D-659, RM-287).
- Instantané et versionnement des paramètres.
- Résultats : valeur, unité, origine, incomplet (D-664, RM-291).
- Correction de `results.ts` : lignes 103 et 133.
- Profil : « Unités de distance » selon la région ; unité mémorisée par exercice.
- Annonce d'approche, données seulement (D-663, RM-290).
- Compatibilité des formats (conception § 5).
- Durée d'une série en Distance : « omise », total affiché « ≥ ».

**Partie B — exercice libre déplié**
- Option Distance du Mode, avec bouton GPS et message temporaire (CE-DIST-01, D-658).
- Tableau « Distance » / « 400 m ».
- Pavé décimal et bouton d'unité dans la barre du clavier.
- « Mesure du résultat » sous « Condition d'arrêt » : menu natif, bouton GPS, deux zones tactiles (CE-DIST-02, D-659).
- Profil — Préférences : Unités de distance, annonce d'approche, libellé « Objectifs : durée, répétitions, distance ».
- Modale Guidage sonore (D-663).
- Hors lot : moteur GPS, permissions, exécution, formats. La ligne « Unité de charge » du Profil, présente sur Figma, n'est pas développée (J3).

## 3. Commits

1. **Isolé : migration 049 et test de migration montante.**
   - Reconstruction de la table `activities`, sur le modèle de 016 et 010. SQLite ne modifie pas un `CHECK`, et le `CHECK` composite cite `execution_mode`.
   - Nouvelle définition tirée de `sqlite_master`, par deux remplacements vérifiés.
   - Copie de la table, recréation de ses 5 index, empreintes et `foreign_key_check`.
   - Colonnes `profiles.distance_unit_system` et `guidance_preferences.announce_distance_approach_enabled`.
   - Sauvegarde `.bak-v48` étendue à cette migration ; migration idempotente.
   - Test sur SQLite réelle : base 48 peuplée → 49, lignes identiques, `CHECK`, idempotence, échec injecté.
2. Unités et conversions (`distance.ts`).
3. Paramètres (mode, prescription, mesure, mesure du résultat, version).
4. Revue des endroits qui supposent deux modes ; durée ; phrase.
5. Compatibilité des formats.
6. Résultats et instantané.
7. Profil et guidage (domaine, dépôt, initialisation selon la région).
8. Feuille dépliée : Mode Distance, GPS, tableau, clavier et unité.
9. « Mesure du résultat ».
10. Profil — Préférences et Guidage sonore (FR / EN).
11. Rapport `DISTANCE-LOT-1`.

## 4. PRESERVE / CHANGE / FORBIDDEN

- **PRESERVE** :
  - migrations 001 à 048, lignes existantes à l'identique ;
  - lecture des paramètres v5 et des instantanés v1 / v2 ;
  - comportement Durée / Répétitions et D-607 ;
  - tables `executions` et `execution_results` ;
  - formats à l'écran ;
  - `InputAccessoryView`.
- **CHANGE** : `CHECK` d'`activities` ; base 49 ; sauvegarde ; `ExecutionMode` à trois valeurs ; `results.ts` ; Profil et guidage ; exercice libre déplié ; Préférences ; Guidage sonore.
- **FORBIDDEN** :
  - PR #466 ; moteur GPS ; `expo-location` ; permissions ; `app.config.js` ;
  - exécution et fin de séance ; formats à l'écran ;
  - `writable_schema` ;
  - arrondis ; convertir une prescription quand la préférence change ;
  - coordonnées enregistrées ou journalisées ;
  - modifier la branche documentaire.

## 5. Modèle de données

- `ExecutionMode` = DURATION | REPETITIONS | DISTANCE.
- `distance?: { unit, measurement: GPS | MANUAL }` : présent si et seulement si le mode est DISTANCE.
- `resultMeasure?: { kind: REPETITIONS } | { kind: DISTANCE, measurement }` : en Durée à l'objectif seulement.
- Cible : `NUMBER.value` dans l'unité de l'exercice, décimale en DISTANCE seulement ; UNSET, 0 et FAILURE restent distincts.
- Conversions en entiers, nanomètres : facteurs exacts, bornes exactes.
- Résultat : `distanceDone?: { value, unit, origin: GPS | MANUAL | CORRECTION, incomplete }` dans `payload_json`.
- Profil : `distanceUnitSystem` (NULL = à initialiser) et `announceDistanceApproachEnabled` (1 par défaut).
- Séance : clé `distanceApproach` du guidage.
- Instantané : unité du système figée au lancement.
- Pas de colonne scalaire `distance` : le JSON fait foi.

## 6. Tests

- Conversions et bornes (6 × 25 yd = 137,16 m ; 3 ft refusé ; 111,9 mi refusé).
- 0, UNSET et FAILURE distincts ; ordre de défilement des unités ; saisie avec virgule ou point.
- v5 lu tel quel, v6 en aller-retour ; refus hors mode.
- Durée « ≥ » (3 × 400 m, pause 45″ → ≥ 1′30″).
- Compatibilités § 5 ; `results` (non-régression de la ligne 133).
- Migration (montée, parité du `CHECK`, échec injecté, idempotence, sauvegarde).
- Écrans : feuille, Profil, Guidage.

## 7. Risques

1. Reconstruction d'`activities` sur l'iPhone. Parades : transaction unique, empreintes, sauvegarde, relevé des violations préexistantes (incidents déjà rencontrés en 016).
2. Remplacement textuel dans `sqlite_master` : un échec annule proprement la migration.
3. Une quarantaine de fichiers supposent deux modes, ce que TypeScript ne détecte pas : revue exhaustive par grep, consignée dans le rapport.
4. Flottants : toute l'arithmétique est entière, dans `distance.ts`.
5. Branche : voir § 1.
6. Ordre du segmenté, option choisie à droite : à vérifier en recette iPhone.
7. `expo-localization` (`measurementSystem`) : documentation Expo v57 à lire avant le code.

## 8. CLARIFICATION_REQUIRED (Q1 à Q10)

- **Q1** : branche et cible de la PR.
- **Q2** : changement d'unité quand des séries ont déjà une valeur.
- **Q3** : décimales autorisées, et unité initiale.
- **Q4** : où mémoriser l'unité du résultat saisi.
- **Q5** : origine « correction » et traçabilité.
- **Q6** : exécution d'un exercice en Distance avant le lot final.
- **Q7** : Royaume-Uni, et source de la région.
- **Q8** : version des paramètres, v6 ou v5 étendue.
- **Q9** : compatibilité des formats, complète ou prédicats seuls.
- **Q10** : `repetitionsGoal` du Tabata, reporté au lot 3.

## 9. Taille

Environ 11 commits et 45 à 55 fichiers. Le risque est concentré dans la revue des modes et la feuille des paramètres.

## État Git

Ce rapport seul est commité, sur `recette/agenda-axe-20261124`. Aucun code n'est modifié, rien n'est poussé, aucune fusion. Tests : aucun applicable (plan).
