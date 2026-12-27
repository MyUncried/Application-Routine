# 2026-12-27 — MODALE-DEPLACEMENTS-SEULS

## Mission

- **Demande de Hermann**, 27/12/2026 : « Ça n'a rien de fluide » ; « Pourquoi est ce que tu n'animes pas en déplaçant sans recalculer, quelles sont les bonnes pratiques ? » ; « applique ».
- **Branche** : `refactor/reveal-transform`, créée depuis `integration/fortime-programmes-20261211` @ `7b5c3a95f`.

## Analyse historique

- `44424d8a7` (MODALE-MOUVEMENT-UNIQUE) : une seule progression mène la hauteur visible et le défilement, mais ce sont des propriétés de mise en page, recalculées à chaque image.
- `7b5c3a95f` (mesure) : 20 i/s au milieu de chaque mouvement, déjà présent avant la refonte.
- Moniteur de performance (vidéo 04:05) :
  - fil JS à 45–48 pendant l'ouverture ;
  - fil UI à 52–55 pendant la fermeture ;
  - ce sont des moyennes par seconde, les creux réels sont plus profonds.
- **Attribution plausible** : coût de la mise en page recalculée à chaque image. Côté UI : relayout de toute la modale, roulettes et calendriers natifs montés compris. Côté JS : événements de mise en page envoyés à chaque image.
- Le défaut n'a pas été introduit par la refonte : il existait déjà, la refonte ne l'a pas supprimé.

## PRESERVE / CHANGE / FORBIDDEN

| | Élément | Résultat |
|---|---|---|
| PRESERVE | Comportement décidé : la ligne monte en haut, la liste entière dessous, retour à la position d'avant ; bas immobile (25/12) ; relâche à hauteur retrouvée (écart d, 26/12) | conservé ; tests verts sans modification de leurs attentes |
| PRESERVE | Primitive `ScrollView`, durées et courbe du tiroir, tiroirs sans `revealAnchor` | inchangés |
| PRESERVE | Autres modales centrées (Repos, Calendrier, structure) | aucun dévoilement : déplacements nuls, rendu identique |
| CHANGE | Mouvement du dévoilement | mise en page du tiroir ouvert posée une seule fois, dans la même image que les déplacements qui la compensent ; pendant le mouvement, seuls des déplacements changent (fil de l'interface) |
| CHANGE | Carte centrée de `PlanningPopover` | fond porté par une vue déplaçable, en-tête déplaçable, carte qui découpe ce qui dépasse (coins arrondis) |
| FORBIDDEN | Règles métier, documents, autres écrans | non touchés |

## Mise en œuvre

- `revealPlan.ts` :
  - `layoutViewport` : hauteur posée pendant tout le mouvement ;
  - `revealFrame(plan, t)` renvoie `lift`, le décalage du haut de la zone et de ce qui la surmonte, et `shift`, le décalage du contenu, qui montre la position de l'instant sans défiler ;
  - `settledPlan` : plan au repos à l'arrivée.
- `RevealScrollView` :
  - `useRevealState()` est partageable avec le conteneur ; `lift` est calculé en valeur dérivée, dans la même image pour tous ;
  - une fenêtre découpée (`overflow: hidden`) descend de `lift` et la `ScrollView` remonte d'autant ; le contenu est décalé de `shift` ;
  - au début de l'ouverture, une seule exécution sur le fil de l'interface ouvre le tiroir, fixe la zone à sa hauteur d'arrivée et applique les déplacements de départ ;
  - à l'arrivée, la position est posée par `scrollTo` et les déplacements sont remis à zéro, dans la même image ;
  - à la fin de la fermeture, toujours dans une même image : tiroir fermé, zone libre, position posée.
- `PeriodDrawer` : avec `revealAnchor`, il confie sa progression et sa fin à la zone ; sans, il fait comme avant.
- `PlanningPopover` : il crée l'état, et déplace le fond et l'en-tête de `lift`.

## Synchronisation code / documentation

- Classe D (technique). Aucun document normatif touché.

## Tests

- `npx tsc --noEmit -p .` : aucune erreur.
- `npx jest` (`--maxWorkers=2`) sur 7 suites : `ProgramScreens`, `ProgramNew.d704`, `ProgramSheet.dureeRepos.d702`, `ProgramStructureCard.cycles.d711`, `ProgramStructureCard.repos.d702`, `revealPlan`, `RevealScrollView` → **185/185 PASS**.
- Tests ajoutés : `revealFrame`.
  - départ identique à l'état d'avant, arrivée sans décalage ;
  - à chaque instant, le haut visible du contenu est la position de l'instant.
- ESLint, sur les nouveaux fichiers et `PeriodDrawer` : aucune erreur. Sur `PlanningWheelPopover`, 2 erreurs `react-hooks` déjà présentes avant.

## À vérifier sur iPhone (non démontré)

- Fluidité de l'ouverture et de la fermeture du thème, de préférence avec le moniteur de performance.
- Image de bascule, au début de l'ouverture et à la fin de la fermeture : aucun éclair ni saut de la carte.
- Coins arrondis du bas pendant le mouvement ; photo et boutons de l'en-tête qui suivent le haut de la carte.
- Modales Repos, Calendrier et structure : inchangées.

## Fichiers modifiés

- `src/shared/ui/revealPlan.ts`
- `src/shared/ui/RevealScrollView.tsx`
- `src/shared/ui/__tests__/revealPlan.test.ts`
- `src/shared/ui/__tests__/RevealScrollView.test.tsx`
- `src/features/programs/PeriodDrawer.tsx`
- `src/features/planning/PlanningWheelPopover.tsx`
- ce rapport

## Commit et état Git

Commit de livraison sur `refactor/reveal-transform`, fusionné en `--no-ff` dans `integration/fortime-programmes-20261211`.
