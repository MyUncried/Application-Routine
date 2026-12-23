# Distance / GPS — lot 1 (socle des données et exercice libre) : PLAN validé (v3)

> **Révision v2 du 07/12/2026.** Elle intègre les réponses de Hermann aux questions Q1 à Q10, publiées dans le programme, section « Réponses aux questions du plan du lot 1 », commit `110b751d6` de `docs/distance-gps-20261207`. Elle intègre aussi les mises à jour de la conception (§ 3 et § 9), de D-657, D-664 et RM-285. La v1 est conservée ci-dessous, après la section « Révision v2 ».
>
> **v3 du 07/12/2026 : plan validé par Hermann.** Réponse à QA : « longueur exacte de chaque série en micromètres entiers (toute valeur saisissable y est exacte), unité commune de l'exercice, affichage arrondi aux décimales de l'unité (400 m → « 1 312,3 ft »). Précision : rouvrir puis valider une valeur convertie sans la modifier ne remplace pas la longueur exacte par la valeur arrondie. » Règle reportée dans la conception § 3, RM-285 et le programme (commit `0f8257390` de `docs/distance-gps-20261207`). Les mentions « nanomètres » de la v2 sont remplacées par « micromètres ».

## Révision v2 (validée en v3)

**Branche** :
- commits de recette poussés (`origin/recette/agenda-axe-20261124` = `e071ccb7d`) ;
- branche du lot `feat/distance-lot-1-socle-exercice-libre` créée depuis la recette, dans le worktree `C:DevKODJO-DISTANCE` (jonction `node_modules`) ;
- PR vers `recette/agenda-axe-20261124`, sans fusion ;
- migration **049**.

### Réponses intégrées

| Q | Réponse de Hermann | Effet sur le plan |
|---|---|---|
| 1 | Partir de la recette ; pousser ; PR vers la recette | Ci-dessus. |
| 2 | Le nombre en cours garde sa valeur avec la nouvelle unité ; les autres séries sont converties à la validation (distance réelle conservée) ; annulé si le clavier se ferme sans valider | Brouillon de saisie : unité « en attente » portée par la barre du clavier. À la validation : unité commune = unité choisie ; autres séries converties **sans arrondi en mémoire**. À la fermeture sans validation : unité et valeurs d'avant restaurées. |
| 3 | 3 décimales au plus en km et mi, 1 en m, ft et yd ; unité de départ = plus petite du Profil (m ou ft) | Garde de saisie par unité ; unité initiale de l'exercice Distance = m (Métrique) ou ft (Impérial). |
| 4 | Unité du résultat saisi mémorisée sur l'exercice de la séance | Champ `resultDistanceUnit` dans les paramètres de l'exercice (JSON de `activities`), écrit quand l'utilisateur choisit une autre unité que celle par défaut. |
| 5 | « correction » = valeur modifiée dans « Valeurs saisies » après la fin, seule la valeur effective gardée ; repli d'une mesure incomplète = « saisie », distance partielle conservée en trace | `origin: GPS / MANUAL / CORRECTION`. CORRECTION n'est posée que par la fin de séance (lot final), sans valeur précédente. Repli : MANUAL + `partialMeasured` (trace). Le lot 1 pose seulement le type et le stockage. |
| 6 | Exécution autorisée telle quelle avec « Suivant » ; « 400 m » en haut à gauche seulement si cela s'obtient sans adapter l'écran | Étape Distance non chronométrée, « Suivant ». L'objectif du coin haut gauche n'est affiché que si ce libellé passe par un formateur partagé (domaine) qui sait déjà écrire « 400 m ». Sinon rien, et c'est dit dans le rapport. |
| 7 | Système de mesure d'iOS (Réglages › Langue et région), pas la langue ; Royaume-Uni = Métrique | `expo-localization` : `getLocales()[0].measurementSystem` — `metric` et `uk` → Métrique, `us` → Impérial ; valeur absente → Métrique. Documentation Expo v57 vérifiée avant le code. |
| 8 | Version 6 des paramètres | v6 écrite pour les formes canonique, résolue et catalogue ; lecture v5 et v6. |
| 9 | Compatibilité de base au lot 1, incréments AMRAP / Death by au lot 5 | Prédicats de mode et de mesure (conception § 5) et validations au lot 1. Réglages d'incrément en distance au lot 5. |
| 10 | Tabata, 30/30, HIIT au lot 3 | `repetitionsGoal` (D-607) inchangé au lot 1. |

### Stockage découlant de Q2 (validé, règle RM-285)

« Conserver la distance réelle sans arrondi en mémoire » est impossible avec un nombre décimal dans l'unité commune : 400 m = 1 312,335958… ft, développement infini.

Le plan stocke donc **pour chaque série la longueur physique exacte en micromètres entiers**, et l'**unité commune** de l'exercice. Toute saisie autorisée tombe sur un nombre entier de micromètres :
- 0,1 m = 100 000 µm ; 0,1 ft = 30 480 µm ; 0,1 yd = 91 440 µm ;
- 0,001 km = 1 000 µm ; 0,001 mi = 1 609 344 µm ;
- borne haute 180 km = 1,8·10¹¹ µm, sous `Number.MAX_SAFE_INTEGER`.

« Valeur et unité d'origine font foi » (RM-285) : la valeur saisie dans son unité est restituée exactement.

Affichage d'une valeur convertie : arrondie au nombre de décimales de l'unité (400 m en ft → « 1 312,3 ft »). La valeur exacte reste en mémoire ; une reconversion vers m redonne « 400 m ».

**QA — validé** : affichage arrondi aux décimales de l'unité. Rouvrir puis valider une valeur convertie sans la modifier conserve la longueur exacte ; seule une valeur modifiée est remplacée par le nombre saisi.

### Autres points du plan v1 inchangés

- Migration 049 isolée en premier commit, avec reconstruction d'`activities`, sauvegarde, test de migration montante.
- Ordre des commits, PRESERVE / CHANGE / FORBIDDEN, tests et risques du plan v1.
- Écarts avec la v1 :
  - le test « 6 × 25 yd = 137,16 m » porte maintenant sur les micromètres ;
  - nouveaux tests : décimales par unité, valeur convertie rouverte puis validée sans modification (longueur exacte conservée), annulation du changement d'unité à la fermeture du clavier, `resultDistanceUnit`, trace `partialMeasured`, `measurementSystem` → Métrique / Impérial.

### Signalé, hors lot

Collision de numéros : D-650 sur la recette (Valeurs saisies) contre D-650 à D-655 de la PR #464 (paliers). La renumérotation sera faite à l'intégration (numérotation technique).

---

## Plan v1 (conservé)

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
- Conversions en entiers, micromètres (v3 ; nanomètres en v2) : facteurs exacts, bornes exactes.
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
