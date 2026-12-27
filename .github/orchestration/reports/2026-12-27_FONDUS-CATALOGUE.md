# 2026-12-27 — FONDUS-CATALOGUE

## Objectif
Recette iPhone de Hermann du 27/12/2026, vidéo 13:11 : « pourquoi sans fondu ??? », puis « Pas plus de fondue au niveau de la séance et au niveau des mouvements, je crois aussi au niveau du programme. Par ailleurs, il y a une image parasite quand on ouvre le catalogue des moments. »

- Branche : `fix/fondus-catalogue`.
- Départ : intégration `4aeea1ecd`.

## Analyse historique (obligatoire avant correction)

| Liste | Dernier état comparable | Commit introducteur | Attribution |
|---|---|---|---|
| Séances | `4df4ad3c2`. Chaque carte est un `SheetMotionView` avec `enter` par défaut à `true` : l'effet d'entrée joue au montage, donc à chaque ouverture du segment. | `0296ffcde` (perf/seances-virtualisation, fusion `077e6da79`). L'entrée est réservée aux cartes ajoutées après le montage. Le rapport PERF-SEANCES-VIRTUALISATION présentait à tort « aucune entrée au montage » comme l'existant. | Démontrée (lecture des sources à `4df4ad3c2`) |
| Mouvements, vue Liste | `4df4ad3c2`. Le fondu `listAppear` (recette t-catalogue du 06/11) joue à chaque passage du chargement à l'état prêt, donc à chaque ouverture du segment. | `0e8586408` (perf/mouvements-affichage-immediat, fusion `60cb4d726`). Plus de fondu quand la liste est prête dès le montage. C'était la décision « Oui » du 27/12, sur ma proposition, désormais retirée par Hermann. | Démontrée |
| Mouvements, vue Grille | `4df4ad3c2`. Aucun fondu : roue de chargement, puis grille d'un coup. | Aucun | Comportement inchangé, pas de régression |
| Programmes | `src/features/programs/ProgramCatalogue.tsx` : aucun mécanisme de fondu à `4df4ad3c2`, fichier non modifié depuis. | Aucun trouvé | Indéterminée, à confirmer sur vidéo |

## PRESERVE / CHANGE / FORBIDDEN

**PRESERVE**
- Affichage sans roue quand le catalogue est en mémoire.
- Virtualisation.
- Pas d'entrée rejouée au défilement.
- Entrée des cartes réinsérées.
- Sorties des cartes visibles.

**CHANGE**
- Entrée des cartes de Séances au montage, rétablie.
- Fondu `listAppear` des Mouvements, rétabli quand la liste est prête dès le montage.

**FORBIDDEN**
- Grille.
- Programmes.
- Toute autre animation.

## Modifications
- `src/features/sessions/SessionCatalogueList.tsx` : `insertedIds` initial = toutes les cartes au montage. La mémoire est effacée au défilement, comme avant.
- `src/features/activities/MovementCatalogueList.tsx` : `listAppear` part toujours de 0 ; branche `readyAtMount` retirée.
- Deux tests mis à jour : `MovementCatalogueList.memoire`, `SessionCatalogueList.virtualisation`.

## Synchronisation documentaire
- Classe A : retour à la règle t-catalogue du 06/11 et au comportement d'origine des Séances.
- Le patch de registre non appliqué D-722 (PERF-MOUVEMENTS-AFFICHAGE-IMMEDIAT) ne doit plus mentionner « sans fondu ». Sa partie « sans fondu » est caduque et devra être retirée à son application.

## Preuves et tests
- `npx jest --maxWorkers=2` sur `MovementCatalogueList*`, `SessionCatalogueList*` et `CatalogueScreen*` : 157/157 PASS.
- `npx tsc --noEmit -p .` : OK.
- ESLint : OK.

## Non traité, hypothèses
- **Programmes** : aucun fondu trouvé dans le code d'avant. À confirmer avec Hermann.
- **« Image parasite »** : non identifiée avec certitude sur la vidéo. Précision demandée à Hermann.

## À vérifier sur iPhone
- Ouverture du segment Séances : les cartes entrent avec leur effet.
- Ouverture du segment Mouvements (Liste) : la liste entre en fondu, sans roue si elle est déjà en mémoire.

## Fichiers modifiés
Voir « Modifications » ; rapport compris.
