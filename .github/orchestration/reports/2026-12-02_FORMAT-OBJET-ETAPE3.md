# Lot « Format objet » — étape 3 (moteur) — rapport d'état : NON COMMENCÉE — 02/12/2026

## Identifiant et objectif

Étape 3 du plan `2026-12-02_FORMAT-OBJET-PLAN.md` (D-618 à D-626) : le moteur d'exécution consomme la structure à Formats (Format autonome, dans un cycle, dans un circuit groupé), buy-in/buy-out joués une fois (D-626 (1)), For time et Death by rejoués à chaque passage (D-619), récupération du circuit entre les passes (Q8), listes d'intervalles EMOM jouées, instantané écrit en v2 et reprise v1 inchangée (Q6).

**Statut : `ORCHESTRATION_FAILURE` (capacité de session), aucune modification du moteur.** Rapport d'état produit avant arrêt, conformément à la règle « mission bloquée ou interrompue ». Ce n'est pas une décision produit.

## Branche et commit de départ

`feat/format-objet` @ `b3af3d5d3` (après l'étape 2 `933596cf7` et la « Réponse B » `b3af3d5d3`).

## Périmètre demandé / traité

- Demandé : étape 3 complète (voir l'objectif) avec tests sur les 13 séances migrées de la base de Hermann.
- Traité dans cette session : **la « Réponse B » de Hermann (commit `b3af3d5d3`)** et l'analyse ciblée du moteur ci-dessous. **Le moteur n'a pas été modifié.**

## Cause de l'arrêt (diagnostic)

La session qui a livré l'étape 2 (migration, dépôt, simulation, tests) et la « Réponse B » a consommé l'essentiel de son contexte de travail. L'étape 3 touche le cœur validé du moteur (`plan.ts` 912 lignes, `planExpansion.ts`, `kernel.ts`, `projection.ts`, quatre pilotes, `ExecutionService`) et ses consommateurs d'écran. La commencer en fin de session ferait courir le risque d'une livraison partielle sur un composant validé, sans les tests d'égalité de déroulé demandés. Action recommandée : **reprendre l'étape 3 dans une nouvelle session** depuis ce rapport (checkpoint) et le delta `4343a3446..b3af3d5d3`.

## Constats (relevé ciblé du moteur, lecture seule)

1. **Entrée du moteur** : `compileExecutablePlan(snapshot: SessionSnapshot)` → `expandStructure` (D.1) → regroupement en portées par pilote (`FOR_TIME`, `EMOM`, `AMRAP`, `DEATH_BY`). Les éléments formatés sont repérés par `circuit.format` (porteur) et `exercise.format` (exercice autonome) — ancienne forme seulement.
2. **Buy-in AMRAP** : déjà joué au seul bloc 1 d'un porteur AMRAP à blocs (`amrapScopeOf`, T13) — conforme à D-626 (1) pour ce cas ; à généraliser à tout passage d'un Format dans un circuit groupé ou un cycle (et au buy-out du For time, au dernier passage).
3. **EMOM** : la fenêtre est toujours l'intervalle unique (`emomElements` : `windowSeconds`, `intervalSeconds` ; `deathByScopeOf` idem). Les listes `windowsSeconds` / `intervalsSeconds` sont à jouer fenêtre par fenêtre (`EmomScopeConfig.windowMs` devient une durée par fenêtre). Diagnostic de l'étape 2 : **aucune séance de Hermann ne porte de liste** — aucune durée ne changera.
4. **For time** : `forTimeCircuit` (D.1) et la portée `FOR_TIME` ; repos retirés dans la portée (recette du 17/11) ; le chipper issu de l'ancien « à la suite » s'exprime déjà comme un For time d'un tour (abaissement de l'étape 2).
5. **Récupération du circuit (Q8)** : D.1 joue la Récupération du dernier exercice après chaque passage ; la migration a posé `recovery_seconds` = cette même valeur. Jouer `recoverySeconds` entre les passes et celle du dernier exercice après le circuit ne change rien pour une séance migrée **sauf** au dernier passage d'un circuit suivi d'un autre élément : à vérifier par le test d'égalité de déroulé demandé (point à confirmer avant code : aujourd'hui le dernier passage joue aussi la Récupération du dernier exercice, ce qui est le même repos).
6. **Instantané** : écrit en v1 par `createSessionSnapshot` (`ExecutionService` l. 216) ; relu par `readSessionSnapshot` (v1 tel quel, v2 abaissé). Q6 : la compilation d'un v1 doit garder le chemin actuel, intact.
7. **Consommateurs d'écran du plan** : `plan.circuits` (`PlanCircuitInfo`, compteurs série/tour), `LeafSpec.context` ; lus par `projection.ts` et l'écran d'exécution. Toute nouvelle forme de portée (Format dans un circuit groupé, « un résultat par passage » D-619) doit rester lisible par ces consommateurs sans modifier les écrans (étape 4) — sinon arrêt `CHANGE_REQUEST_REQUIRED`.

## Découpage proposé pour la reprise

1. `compileExecutablePlan(AnySessionSnapshot)` : v1 → chemin actuel inchangé (test d'égalité Q6 sur tous les cas de l'étape 1 et les 13 séances réelles) ; v2 → nouveau chemin.
2. Chemin v2 par Format : réutiliser les pilotes existants en construisant, pour chaque passage d'un Format, la portée que l'ancien chemin produit pour sa forme abaissée (porteur ou exercice autonome), avec : buy-in au premier passage seulement, buy-out au dernier, For time et Death by repartant du début à chaque passage, un résultat par passage.
3. EMOM : durée par fenêtre (listes par tour, par mouvement en « À la suite ») dans `EmomScopeConfig` et `policies/emom.ts`.
4. Circuit groupé : `recoverySeconds` entre les passes, Récupération du dernier exercice après le circuit ; test d'égalité de déroulé sur les séances migrées (aucun repos ajouté ni perdu).
5. Écrivain d'instantané en v2 ; lecture des v1 inchangée ; `plan.circuits` alimenté depuis la structure à Formats pour les écrans actuels.
6. Dépôt : garder `formatToLegacy` pour les écrans ; exposer la structure à Formats au service d'exécution.

## Preuves et tests

Aucun test de l'étape 3 (non commencée). Tests de la « Réponse B » : voir le complément du rapport de l'étape 2 et le résultat Jest ci-dessous.

## Résultats (après la « Réponse B »)

- `npx tsc --noEmit` : aucune erreur (après la « Réponse B »).
- Suites ciblées : `formatObject.step1` 63/63 ; `migration046.formatObject` 9/9 ; `migration046.realCopy` sur la base de Hermann : PASS.
- **Jest complet après la « Réponse B » : NON EXÉCUTÉ** — lancé, puis arrêté par le système faute de mémoire (sans lien avec le code) ; à relancer. Dernier Jest complet (commit `933596cf7`) : 7 263 verts, 6 échecs connus seulement.

## Hypothèses non démontrées

Point 5 des constats (égalité des repos d'un circuit migré au dernier passage) : à démontrer par le test d'égalité de déroulé avant toute modification.

## Modifications réalisées

Aucune pour l'étape 3. (La « Réponse B » est livrée dans `b3af3d5d3`.)

## Éléments non corrigés ou hors périmètre

Toute l'étape 3. Écrans : étape 4.

## Vérifications restant à effectuer sur appareil réel

Aucune pour l'étape 3 (rien livré). **Installation sur l'iPhone** : l'étape 2 seule (avec la « Réponse B ») est installable — les écrans et le moteur reçoivent l'ancienne forme, abaissée par le dépôt ; seule dégradation connue : un For time « à la suite » nouvellement enregistré depuis les écrans actuels se relit en For time d'un tour (perte assumée D-626). Aucune séance de Hermann n'est concernée par une perte à la migration.

## À CLARIFIER

Aucun nouveau. (Interprétation technique de la « Réponse B » — Point retiré quand « après le Format » est la fin de la séance — consignée dans le rapport de l'étape 2.)

## PRESERVE / CHANGE / FORBIDDEN

| PRESERVE | CHANGE | FORBIDDEN |
|---|---|---|
| Moteur, pilotes, projection, écrans (aucun diff) | Aucun fichier de l'étape 3 | Écrans (étape 4), Figma, push, fusion |

## Fichiers modifiés

Ce rapport seulement.

## Commit final et état Git

Voir le compte rendu de livraison (`git log -1`), branche `feat/format-objet`, non poussée.
