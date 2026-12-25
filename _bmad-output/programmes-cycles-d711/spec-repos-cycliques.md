# D-711 — repos cycliques (20/12/2026)

Source : `origin/docs/programmes-paliers-reconciliation-20261210` @ `678751ec7` (registre ch. 07, D-711, point « Repos » ; D-702). Décision de Hermann (registre) : « où doivent se mettre les jours de repos ? […] ce devrait être cyclique aussi » ; « Ok ».

## Inventaire
- PRESERVE : modale des repos et ses roulettes ; rythmes « Début / Fin de semaine (période) » (toutes les N périodes, déjà multiples du rythme) ; repos ponctuel « Une fois » + date, libre ; durée du repos inférieure à la récurrence ; autres formats (roulette « Autre » 2 à 365 jours, 1 à 52 semaines) ; repos existants jamais modifiés d'office.
- CHANGE (programme en cycles seulement, `isCycleSetting`) : roulette « Autre » limitée aux multiples du rythme des phases (`periodDays`) — jours k × N ; semaines dont la durée est un multiple de N (toutes en hebdomadaire) [Hermann, recette du 22/12/2026, point 227 : « on peut simplement retirer l’unité jour dans ce cas précis » — en cycles et en période hebdomadaire, « Autre » ne propose plus que des semaines (1 à 52), sans unité « jours »] ; changement d'unité et passage à « Autre » ramenés à la valeur autorisée suivante ; mention grise « Ne suit plus les cycles » sous la synthèse d'un repos « Autre » hors rythme (rythme des phases changé après coup), aussi lue par VoiceOver.
- FORBIDDEN : nouvelle modale, réécriture de composant, règle sur les autres formats.

## Choix techniques
- Fonctions pures dans `deloadCycles.ts` : `cadenceFollowsCycle`, `cycleCadenceCounts`, `snapCycleCadence`.
- Repos hors rythme rouvert : la roulette ne propose que les valeurs autorisées ; la valeur enregistrée reste tant qu'on ne touche pas la roulette.

## Synchronisation
Classe A (règle écrite au registre D-711, branche docs @ `678751ec7`). Aucun document modifié.

[Précisé le 25/12/2026 (recette, ligne cycles-repos-perso-v2 ; Hermann : « L'unité Semaine affiche aussi un multiple de 10 jours ») : en période personnalisée, « Autre » se règle en jours seulement, sans unité « semaines ». Classe B, voir `_bmad-output/recette-2512-paliers/spec-recette-2512-paliers.md`.]
