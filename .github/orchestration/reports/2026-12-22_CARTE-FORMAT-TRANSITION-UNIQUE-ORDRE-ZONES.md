# Mission — Carte de format : transition de pliage unique et ordre des zones (22/12/2026)

## Mission

- Identifiants : CARTE-FORMAT-TRANSITION-UNIQUE (prompt `docs/PROMPT-CLAUDE-CODE-CARTE-FORMAT-REPLIEE-TRANSITIONS-2026-12-22.md`, version « Transition unique et fluide », points 1 à 9) et CARTE-FORMAT-ORDRE-ZONES (correction de Hermann arrivée pendant la mission : « Ordre des zones, dans tous les états : en-tête, puis paramètres globaux (s'ils sont ouverts), puis mouvements ou, mouvements repliés, la seconde partie compacte »).
- Branche : `feat/composition-formats-rail-20261221`. Commit de départ : `08f990658`, avance rapide sur les commits documentaires de Hermann `b9d2a87a8`, `7182d8215` et `ae2916dee`.
- Sources : spec `docs/KODJO-Composition-formats-dans-le-rail-2026-12-20.md` §2 (« Transition de pliage (un seul mouvement fluide) », « Ordre des zones dans la carte »).

## Périmètre

- Demandé : la transition de pliage de la carte de format dans la composition de séance, puis l'ordre des zones de la carte. Le rendu et les gestes de la carte compacte restent inchangés.
- Traité : les deux.

## PRESERVE / CHANGE / FORBIDDEN

- **PRESERVE** :
  - rendu de la seconde partie compacte (fonds, photos, noms, « +n », rail, trait reliant les photos) ;
  - en-tête, pastilles et bouton Réglages ;
  - gestes indépendants ;
  - tiroir global et son mouvement de tiroir (durée de zone) ;
  - écran du format hors carte (tiroir d'origine `useCircuitCardsReveal`) ;
  - données du format.
- **CHANGE** :
  - mécanique de pliage de la carte : progressions Reanimated au lieu de deux tiroirs successifs ;
  - position de la seconde partie compacte : après la zone dépliée.
- **FORBIDDEN** :
  - LayoutAnimation sur ces éléments ;
  - modification du rendu compact ou des gestes ;
  - données.

## Réalisation

- **Nouveau module `src/features/sessions/FormatCardMorph.tsx`**
  - Trois progressions, en valeurs partagées sur le fil UI : `compact` (seconde partie), `region` (zone dépliée : tiroir global et mouvements) et `movements` (mouvements quand le tiroir global est ouvert).
  - Un appui sur la carte les anime ensemble, avec la même durée et la même courbe : 300 ms, bézier de sortie (0, 0, 0,2, 1).
  - La valeur `MOTION_MORPH_MS` est ajoutée à `motion.ts`, comme exception à la durée de zone, citée dans la demande.
- **Hauteurs (point 2)**
  - Une zone qui apparaît est montée hors du flux (position absolue) et mesurée par `onLayout` avant tout départ. Si la mesure n'arrive pas, un délai de secours de 200 ms s'applique.
  - Pendant le mouvement, la hauteur vaut la progression multipliée par la hauteur mesurée, avec le contenu rogné.
  - Au repos, la hauteur redevient automatique : les bornes reprennent des valeurs numériques libres, ce qui évite un style animé figé.
- **Superposition (point 3)**
  - La seconde partie recouvre la zone des mouvements grâce à une marge négative de la hauteur courante de celle-ci (`compactZoneGeometry`). La carte grandit continûment de la hauteur compacte à celle de la liste.
  - Contenu compact : estompé sur le premier tiers, avec un décalage de 6 vers le haut.
  - Liste : révélée de 0,28 à 1, avec un décalage de 8 depuis le bas.
- **Rail continu (point 4)**
  - Pendant le mouvement, chaque zone porte sous son contenu le fond `params` et le trait du rail.
  - Ce qui suit la carte suit sa hauteur, puisque la mise en page est recalculée à chaque image.
- **Interruption (point 6)**
  - Chaque changement repart des valeurs courantes, sans démontage ni nouvelle mesure.
  - La fin d'un mouvement interrompu est ignorée grâce à un compteur de génération.
- **Rendus React (point 7)** : uniquement au départ et à la fin d'un mouvement. La liste est montée au départ ; ses images se chargent pendant la mesure.
- **Repli simultané (point 8)** : la zone (tiroir global et mouvements) se replie seule, puis la seconde partie réapparaît dans un second temps, avec la même durée et la même courbe.
- **Réduction des animations (point 9)** : le changement est immédiat. Les gestes restent inchangés.
- **Mouvements quand le tiroir global est ouvert** : `MorphMovements` est utilisé dans `FormatModelScreen` à travers `FormatMorphContext`, qui remplace `FormatMovementsShownContext`, retiré.
- **Ordre des zones** : en-tête, puis déroulé (inchangé), puis zone dépliée (tiroir global, mouvements), puis seconde partie compacte.
  - Le tiroir global s'insère au-dessus de la seconde partie, qui est repoussée vers le bas.
  - En mode « Déroulé », la seconde partie suit donc la barre de déroulé, comme les mouvements. Ce point n'est pas couvert par la demande : la spec ne cite pas le déroulé, et c'est une conséquence de l'ordre demandé.

## Décisions techniques

- **Tiroir global ouvert et mouvements repliés, puis appui sur la carte** : la seconde partie se retire et les mouvements apparaissent dans le même mouvement, en recouvrement (`overlap` 2). La demande ne décrit pas ce cas.
- **Tiroir global ouvert ou fermé seul** : son mouvement de tiroir existant est gardé (durée de zone, contenu qui glisse).
- **Tests** : sous Jest, aucun style animé n'est recalculé pendant un mouvement (aucun rendu, comme voulu). L'absence de saut de hauteur est donc prouvée sur la géométrie (`compactZoneGeometry`), progression par progression.

## Tests

- `npx tsc --noEmit` : propre.
- `FormatCard.d713.test.tsx` : 25/25. Il couvre :
  - dépliage et repliement : départ seulement après mesure, deux mouvements de même durée et même courbe, hauteur automatique à la fin ;
  - interruption : retour immédiat sans nouvelle mesure, fin du premier mouvement ignorée ;
  - continuité de la hauteur et courbes d'opacité ;
  - repli simultané en deux temps ;
  - ordre des zones dans la carte.
- `CompositionScreen.formatsRail0720.test.tsx` : 11/11, dont l'ordre des zones dans les quatre états (compacte, global ouvert, mouvements ouverts, les deux).
- 14 suites complémentaires (carte de format, formats dépliés en place ; `--maxWorkers=2`) : 207 réussis, 2 ignorés, 1 échec — `deposeFormat0412`, échec identique avant la mission (constaté aux lots précédents).

## Vérifications sur iPhone (Routine BMAD)

- Fluidité du mouvement dans les deux sens, interruption, repli simultané : non vus.
- Continuité du rail pendant le mouvement : non vue.
- Tiroir global inséré au-dessus des photos : non vu.

## Synchronisation code / documentation

- **Classe A** : la spec §2 a été écrite par Hermann (`b9d2a87a8`, `ae2916dee`).
- `motion.ts` : la durée de 300 ms est documentée avec la demande de Hermann.
- Aucun autre document touché.
- Cahier de recette : `d720-surface@v3` (ordre des zones). Les transitions relèvent du rendu et ne sont pas ajoutées.

## Fichiers modifiés

- `src/features/sessions/FormatCardMorph.tsx` (nouveau)
- `src/features/sessions/FormatCard.tsx`
- `src/features/sessions/FormatModelScreen.tsx`
- `src/features/sessions/CompositionSequence.tsx`
- `src/shared/ui/motion.ts`
- `src/features/sessions/__tests__/FormatCard.d713.test.tsx`
- `src/features/sessions/__tests__/CompositionScreen.formatsRail0720.test.tsx`
- ce rapport

## Commit final et état Git

- Commit de code : `f0275a667` (branche de mission, poussé), fusionné dans `integration/fortime-programmes-20261211` par `3a58f877e` (poussé ; Metro 8081 en rechargement automatique).
- Cahier de recette : `d720-surface@v3` (lot 86) — tiroir global au-dessus des photos.
- État Git après ce commit documentaire : arbre propre, branche à jour avec `origin`.
