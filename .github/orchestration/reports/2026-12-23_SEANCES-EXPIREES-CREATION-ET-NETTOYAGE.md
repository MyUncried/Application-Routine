# Séances expirées : création et nettoyage — 23/12/2026

## Mission
- Identifiant : SEANCES-EXPIREES-CREATION-ET-NETTOYAGE. Branche `claude/zealous-feynman-kv9ge9`, départ `4d1fbc5cd`.
- Demande de Hermann (verbatim) : « 1. Les garder par défaut 2. Oui, ne plus créer de séance expirée 3. Afficher la photo de la séance, pas du mouvement. 4. Oui supprime. »
- Périmètre demandé et traité : ces quatre décisions.

## Réalisé
1. Historique inchangé (D-714).
2. Création et duplication : les créneaux déjà expirés ne sont pas créés ; un créneau passé encore rattrapable l'est (D-540). Si tous sont expirés, création refusée avec un message.
3. Aucun code : la carte montre déjà le visuel de la séance (instantané, sinon catalogue). La photo actuelle du mouvement n'est pas utilisée ; 254 séances anciennes gardent la vignette du format. Lecture retenue : « photo de la séance » = mosaïque (D-600).
4. `migration074` : retrait de 10 créneaux nommés (14 cartes), au premier lancement de la version. Un créneau lancé est gardé. Sans effet dans une autre base. Version de la base : 74.

## Preuves
- Copie de la base de Hermann (hors dépôt) : Historique 1 159 → 1 145 cartes, 14 retirées, toutes « Expirée » ; aucune autre carte modifiée ; Agenda 107 → 107 ; 40 routines et 985 exécutions inchangées ; 160 expirées restantes.
- `tsc` et ESLint des fichiers modifiés : aucune erreur.
- Suite complète (deux parts) : 8 659 PASS, 47 FAIL, 15 ignorés. 46 échecs figuraient déjà dans le passage de référence d'avant les cartes ; le 47e (délai de 30 s dépassé) et `FormatModelScreen.c3` (arrêtée faute de mémoire) passent relancés seuls.
- Tests ajoutés : migration (2), création, duplication, refus (3), message à l'écran (1).
- Préparations de tests : les routines passées sont créées à leur date de début (`createRoutineBeforeStart`) ; attentes inchangées. Version attendue de la base portée de 73 à 74 dans les tests existants.

## Contrôle code / documentation
Classe B : D-540 complétée au registre, DSF Agenda mis à jour. Le patch de D-714 (`_bmad-output/historique-agenda-cartes/`) reste préparé, non appliqué.

## Hypothèses, non corrigé
- Refus d'une création entièrement expirée et son texte : interprétation, à confirmer.
- 12 expirées d'origine indéterminée : conservées.
- Après la version 74, une version antérieure de l'application refuse d'ouvrir la base.

## À vérifier sur iPhone
Disparition des 14 cartes ; duplication d'une routine commencée ; message d'une création entièrement passée ; points de la livraison précédente (défilement, photos).

## Fichiers modifiés
`PlanningService.ts`, `PlanningScreen.tsx`, `Routine.ts`, `migration074.ts` (nouveau), `migrateDatabase.ts`, `constants.ts`, textes fr/en, `createRoutineBeforeStart.ts` (nouveau, tests), tests, registre, DSF Agenda, ce rapport.

## Commit final et état Git
Commit contenant ce rapport ; hash et état donnés au compte rendu.
