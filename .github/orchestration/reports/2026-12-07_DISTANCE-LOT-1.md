# Distance / GPS — lot 1 : socle des données et exercice libre — 07/12/2026

- **Mission** : programme `.github/orchestration/briefs/2026-12-07_DISTANCE-GPS-PROGRAMME.md` (branche documentaire `docs/distance-gps-20261207`, PR #467 non fusionnée, lue sans modification), lot 1. Plan validé par Hermann (v3, `2026-12-07_DISTANCE-LOT-1-PLAN.md`, commit `f1c709d0d`).
- **Branche / départ** : `feat/distance-lot-1-socle-exercice-libre`, créée depuis `recette/agenda-axe-20261124` @ `e071ccb7d` (poussée). Worktree `C:\Dev\KODJO-DISTANCE`.
- **Cible de la PR** : `recette/agenda-axe-20261124` (réponse 1), sans fusion.
- **Sources** : conception `docs/KODJO-Conception-distance-GPS-2026-12-07.md` (commit `0f8257390`), D-656 à D-665, RM-284 à RM-291, Figma `G6RY5Ebhgwb4AHIOYDwwvg` (`13885:25006`, `13943:25271`, `13910:25087`, `13911:25123`, `1992:684`, `12132:27436`, icônes `13890:3424`, `13890:3433`), documentation Expo v57 (`expo-localization`, `getLocales()[0].measurementSystem`).

## Périmètre demandé et traité

| Partie | Demandé | Traité |
|---|---|---|
| A | Migration isolée en premier commit, test de migration montante sur base existante | Oui (`2bcb95fa9`) |
| A | Mode `DISTANCE`, correction de `results.ts` | Oui |
| A | Prescription exacte, unités, bornes 1 m – 180 km, 0 volontaire | Oui (micromètres entiers) |
| A | Mesure GPS / saisie, mesure du résultat, version des paramètres | Oui (v6) |
| A | Résultats : valeur, unité, origine, incomplet | Oui (type et stockage ; écriture au lot GPS / lot final) |
| A | Profil « Unités de distance » selon la région, annonce d'approche | Oui |
| A | Compatibilité des formats (conception § 5) | Oui (prédicats et validation ; incréments au lot 5) |
| B | Option Distance + bouton GPS + message, tableau « Distance / 400 m » | Oui |
| B | Pavé décimal, bouton d'unité dans la barre du clavier | Oui |
| B | « Mesure du résultat » sous « Condition d'arrêt » (menu natif, GPS, deux zones tactiles) | Oui |
| B | Profil — Préférences, Guidage sonore | Oui (« Unités de distance », seuils sous l'annonce) |

## Commits

1. `2bcb95fa9` — migration 049 (isolée) : `activities` reconstruite (mode `DISTANCE`), `distance_preferences`, `announce_distance_approach_enabled`, copie avant migration.
2. `058d5e1c7` — unités et conversions exactes (`distance.ts`).
3. `2613019ba` — paramètres v6 et revue des endroits à deux modes.
4. `73b680dfa` — compatibilité des formats.
5. `127a82e6d` — Profil : unités de distance, annonce d'approche, initialisation iOS.
6. `6fd09c244` — résultat de distance, unités figées dans l'instantané.
7. Commit d'écrans et de livraison (ce rapport) : exercice libre (Mode Distance, GPS, saisie, unité, « Mesure du résultat »), Profil, Guidage sonore, page Exercice libre, barre du clavier (D-666), registre.

## Choix techniques (classe D)

- Longueur exacte de chaque série en **micromètres entiers** (validé, réponse QA) ; unité commune de l'exercice ; affichage arrondi aux décimales de l'unité ; une valeur convertie rouverte puis validée sans modification n'est pas réécrite (garde existante « texte inchangé » du clavier).
- `distance_preferences` : table singleton jointe au Profil (patron des migrations 025 et 030) plutôt qu'une colonne de `profiles`, que trente tests historiques comparent à l'identique. Signalé ici ; écart avec le plan (« colonne `profiles.distance_unit_system` »).
- Paramètres écrits en v6, v5 relue telle quelle (en mémoire v6) ; une v5 en Distance est refusée.
- Bouton d'unité : unité « en attente » dans le brouillon, appliquée avec le nombre saisi quand la cellule est validée (Précédent, Suivant, Fermer, autre champ) ; le nombre garde sa valeur dans la nouvelle unité (réponse 2). Une valeur hors bornes laisse la cible inchangée (l'unité commune change).
- Formats (lots 2 à 5) : types restreints à Répétitions | Durée (`TimedOrCountedMode`), sans changement de comportement ; l'option Distance n'apparaît que pour l'exercice libre (Composition et page Exercice libre).

## Décisions reçues pendant le lot (classe B)

- **D-666** (registre ch07) : ordre du Mode « Distance · Répétitions · Durée » (« ok pour ta proposition ») ; barre du clavier : chevrons iOS ⌃ ⌄ à la place de « ← Précédent » / « Suivant → », « À l'échec » et l'unité à gauche. Dépendants annotés : ch06, ch10, ch13.
- Les décisions D-656 à D-665 vivent sur la branche documentaire (PR #467) : aucune modification ici (classe A pour le code). Collision connue : D-650 (recette) / D-650 à D-655 (PR #464), renumérotation à l'intégration.

## Erratum

Le message du commit `73b680dfa` cite D-660 et RM-288 ; les références exactes sont D-656, D-659, RM-284 et RM-287.

## Preuves et tests

- `npx tsc --noEmit -p .` : 0 erreur (dernier état).
- `npx jest src/domain src/infrastructure --maxWorkers=2` : 3 630 réussis, 2 ignorés, 0 échec (après les étapes 1 à 7).
- `npx jest src/features src/shared --maxWorkers=2` (avant les derniers écrans) : 21 échecs — 18 préexistants connus (rail ×7, ExerciseScreen ×3, ExerciseRecovery ×2, a2b, e7, r7, CompositionScreen ×2, empreinte des jetons) et 3 nouveaux, corrigés depuis (manifeste des icônes GPS ; contrats de libellés des modes).
- Après les derniers écrans : `src/features/activities`, `src/features/preferences` : verts (hors préexistants) ; `ExecutionParametersSheet.test.tsx` : 278/278 ; `ExecutionParametersSheet.distance.test.tsx` : 9/9 ; `visualAssets`, `i18n/index` : verts.
- Suite complète après les derniers écrans (relancée sur accord de Hermann, par morceaux, `--maxWorkers=1`, après un premier essai arrêté par le système faute de mémoire) :
  - `src/domain src/infrastructure src/shared` : 3 666 réussis ; 1 échec préexistant (empreinte des jetons) ; 1 nouveau échec corrigé (garde PRE4-1.1/AC1 « aucun repli `target ??` » : fallback réécrit dans `ExecutionParametersSheet.tsx`) ;
  - `src/features/{activities,preferences,execution,catalogue}` : 1 460/1 460 ;
  - autres `src/features` hors séances : 463/463 ;
  - `src/features/sessions` : 2 128 réussis, 17 échecs, tous préexistants (rail ×7, ExerciseScreen ×3, ExerciseRecovery ×2, a2b, e7, r7, CompositionScreen ×2).
  - Bilan : aucun échec nouveau ; 18 échecs préexistants connus.
- Nouveaux tests : `migration049.distance`, `distance`, `distanceParameters`, `formatDistanceCompatibility`, `SqliteProfileRepository.distance`, `guidanceSettings.distance`, `distanceResult`, `sessionSnapshot.distance`, `ProfileService` (unités), `ExecutionParametersSheet.distance`.

## PRESERVE / CHANGE / FORBIDDEN — contrôle

- PRESERVE : migrations 001 à 048 et lignes existantes (test 049 : `EXCEPT` dans les deux sens, index recréés, sauvegarde contrôlée) ; lecture v5 ; comportement Durée / Répétitions (suites inchangées) ; `executions` et `execution_results` ; écrans des formats (aucun rendu changé, types seulement) ; `InputAccessoryView`.
- CHANGE : comme prévu, plus la barre du clavier (D-666, décision explicite de Hermann).
- FORBIDDEN respectés : PR #466 non touchée, ni moteur GPS, ni `expo-location`, ni permissions, ni `app.config.js` ; exécution inchangée hors objectif « 400 m » en haut à gauche (réponse 6, formateur partagé, sans adaptation de l'écran) ; aucun arrondi en mémoire ; aucune conversion quand la préférence change ; branche documentaire non modifiée.

## Hypothèses non démontrées / points ouverts

- `measurementSystem` d'iOS : la documentation Expo ne dit pas explicitement qu'il reflète Réglages › Langue et région ; à vérifier sur iPhone (US → Impérial).
- Annonce d'approche : préférence et clé seulement ; l'annonce est jouée au lot final (mesure GPS).
- Résultat de distance : type, lecture et stockage ; écrit par le lot GPS et le lot final.
- Rendu du menu natif « Mesure du résultat » et du bouton GPS : à vérifier sur iPhone.

## Vérifications sur iPhone

1. Lancement : la base passe en version 49 ; les séances existantes sont intactes.
2. Profil › Préférences : « Unités de distance » sur Métrique (iPhone en système métrique) ; bascule Impérial enregistrée ; sous « Approche de l'objectif de distance », « 100, 50 et 10 m restants » (ou yd).
3. Composition, exercice libre déplié : Mode « Distance · Répétitions · Durée » ; choisir Distance → bouton GPS plein, aucun message ; toucher Distance de nouveau → icône barrée et « GPS désactivé : distance saisie en fin de série » ; encore → « GPS activé : distance mesurée par le téléphone ».
4. Tableau : en-tête « Distance » ; saisir 400 au pavé décimal → « 400 m » ; barre du clavier : « m », ⌃ ⌄, Fermer ; « m » fait défiler m → km → ft → yd → mi ; « 2,4 » puis km → « 2,4 km ».
5. Carte : « 3 séries · 400 m », durée « ≥ … » (pauses seules).
6. Durée à l'objectif : ligne « Mesure du résultat » (« Aucune ») sous « Condition d'arrêt » ; menu natif à trois choix ; « Distance parcourue » → bouton GPS à droite du chevron, bascule avec message ; à l'échec, la ligne disparaît.
7. Exécution d'une séance avec 3 × 400 m : « 400 m » en haut à gauche ; chaque série se termine par « Suivant ».
8. Autres feuilles (format, catalogue) : barre du clavier avec ⌃ ⌄ ; aucune option Distance dans les formats.

## Fichiers, commit final, état Git

Voir `git show --stat` des commits ci-dessus. Commit de livraison : celui qui contient ce rapport. Branche poussée, PR vers `recette/agenda-axe-20261124` sans fusion (lien dans le compte rendu) ; état Git propre.

## Complément du 08/12/2026 — unité par série (changement validé par Hermann)

- **Demande** : « Unité par série : chaque série garde sa propre unité (ex. 400 m · 800 m · 1,2 km). Le bouton d'unité ne s'applique qu'à la série en cours de saisie ; plus aucune conversion des autres séries. Stockage : longueur exacte en micromètres entiers + unité propre à la série. Le résumé de la carte et la frise s'affichent dans l'unité la plus lisible du système du Profil » ; « Bouton d'unité : toucher = bascule entre les deux unités du système du Profil (m ↔ km ; yd ↔ mi en impérial) ; appui long = menu contextuel iOS natif listant toutes les unités, avec retour haptique ; petit triangle dans le coin inférieur droit ». Remplace « une unité par exercice » et la réponse 2 précédente.
- **Sources** : branche `docs/distance-gps-20261207`, commits `254ed9a98` et `207891f75` (D-656, D-657, RM-284, RM-285, CE-DIST-01, ch09, programme réponse 2) — non fusionnée ici ; classe A pour le code.
- **Commit** : `fad6e5cc6`.
- **Modèle** : `SeriesRow.distanceUnit` (séries variables ; séries identiques : `distance.unit`), écrite et relue en v6 (valeur inconnue : donnée illisible) ; Identiques → Variables : chaque série part avec l'unité des identiques ; Variables → Identiques et N = 1 : unité de la première série. Aucune migration (v6 non publiée hors de cette PR).
- **Bouton** : `toggledUnit` ; appui long : `ContextMenu` d'`@expo/ui` (intégration des tuiles des Médias) ; le retour haptique est celui d'iOS à l'ouverture du menu (aucun appel `expo-haptics` ajouté).
- **Affichage** : carte, frise et phrase dans l'unité la plus lisible (`readableUnit` ; système du Profil pour la carte et la frise, système de l'unité de l'exercice pour la phrase) ; exécution : unité de la série.
- **Tests** : `distancePerSeriesUnit.test.ts` (4) ; `src/domain`, `src/features/activities`, `src/shared` : 4 051 réussis, 1 échec préexistant (empreinte des jetons) ; tests de séances et d'exécution touchant la distance : verts, hors 2 échecs préexistants (ExerciseRecovery).
- **À vérifier sur iPhone** : le menu contextuel dans la barre du clavier (`InputAccessoryView`) — toucher reçu à travers `RNHostView`, appui long ouvrant le menu ; cahier, lignes 397 v2, 398 v2 et 405.
