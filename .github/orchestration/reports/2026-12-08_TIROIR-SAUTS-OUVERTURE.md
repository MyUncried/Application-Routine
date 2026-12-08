# 2026-12-08 — TIROIR-SAUTS-OUVERTURE

## Identifiant et objectif

Écart de recette iPhone signalé par Hermann le 08/12/2026, avec une vidéo (`ScreenRecording_12-08-2026_11-42-30`) : « Voici la vidéo de deux ouvertures de carte d'exercice libre, pour que tu constates les sauts à l'ouverture. Le mouvement est plus fluide à la fermeture. »

## Branche et commit de départ

`feat/distance-lot-1-socle-exercice-libre` (worktree `C:\Dev\KODJO-DISTANCE`, servi par Metro à l'iPhone), départ `170950749`. PR #468, sans fusion.

## Périmètre demandé / traité

Demandé : l'ouverture (dépliage) d'une carte d'exercice libre dans la Composition. Traité : le départ du tiroir (`useCircuitCardsReveal` en mode tiroir, commit `66eb8a21a` de la nuit). La fermeture et l'animation des Circuits (hors tiroir) ne changent pas.

## Constats (vidéo lue image par image, 20 i/s)

1. **« Air squat »** (+0,55 s) : le cadre de la carte passe d'un coup à sa pleine hauteur, vide. Le contenu apparaît ensuite tassé (lignes Mode, Condition d'arrêt, Résultat mesuré et Séries superposées), puis s'étire jusqu'à +0,8 s.
2. **« Course à pied Kiné »** : en 0,9 s, la zone s'ouvre puis se referme plusieurs fois (+0,6 ouverte, +0,7 fermée, +0,75 ouverte, +1,0 fermée, +1,05 ouverte, +1,1 fermée). Le contenu est d'abord coupé, montrant le bas seul (Récupération, Paramètres avancés) ; il ne se stabilise qu'à +1,35 s, et les valeurs du tableau (4, 50 m) arrivent en dernier.
3. **Cause** : le contenu du tiroir (options natives SwiftUI, tableau des séries) se mesure par à-coups, en plusieurs hauteurs successives sur quelques centaines de millisecondes.
   - Le tiroir partait dès la première mesure, avec une hauteur partielle. Il pouvait aussi partir « à l'aveugle » après 120 ms et repartir de 0 à la mesure suivante (mécanisme t-depli des Circuits).
   - À chaque nouvelle ouverture, la hauteur de l'ouverture précédente était réutilisée, alors que le contenu est remonté à neuf.
   - La fermeture n'a pas ce défaut, car le contenu est déjà mesuré et stable.

## Modifications

`src/features/sessions/CircuitHeader.tsx`, `useCircuitCardsReveal`, en mode tiroir uniquement :
- chaque ouverture attend une mesure neuve du contenu (l'ancienne hauteur est ignorée) ;
- pendant l'attente, le contenu est hors flux, comme dans le mécanisme existant `revealMeasure`, et masqué par la zone fermée ;
- le tiroir part lorsque la hauteur n'a pas changé pendant `DRAWER_SETTLE_MS` (90 ms), et au plus tard après `DRAWER_SETTLE_MAX_MS` (450 ms). Ce sont des temps d'attente, pas des durées de mouvement : la durée d'ouverture reste `MOTION_ZONE_MS`.

Le même mode tiroir sert aux cartes de format dépliées (`FormatCard`), qui en bénéficient aussi. Hors tiroir (Circuits), le comportement est inchangé.

## Preuves et tests

- `drawerSettle.r0812.test.tsx` (nouveau) : 3 / 3. Le tiroir ne part pas tant que la hauteur change, puis part une seule fois avec la hauteur finale ; une nouvelle ouverture est remesurée ; le délai maximal est respecté.
- `CircuitHeader`, `CompositionScreen.tdepli`, `CompositionScreen.incident0111` : 56 / 56. Suites utilisant le tiroir (`FormatCard`…) : 20 / 20.
- `src/features/sessions/__tests__/CompositionScreen*` : 758 réussis et 3 échecs. Ces 3 échecs sont préexistants et déjà relevés dans `2026-12-08_RECETTE-0812-NUIT.md` : `r7` (couleur de fond) et `CompositionScreen.test` ×2 (prescription D-511, modale de réhydratation).
- `npx tsc --noEmit -p .` : 0 erreur.

## Hypothèses non démontrées

La mesure par à-coups des options natives est déduite de la vidéo et du code ; elle n'a pas été tracée sur l'iPhone. Les délais (90 ms, 450 ms) sont à valider sur l'appareil.

## Éléments non corrigés / hors périmètre

Aucun.

## Vérifications sur iPhone

Ouvrir plusieurs fois une carte d'exercice libre (Durée, puis Distance). Ouverture attendue : une seule extension, lente, de haut en bas, contenu complet, sans aller-retour ni contenu tassé. Vérification de mouvement faite en direct par Hermann, sans ligne au cahier (règle « pas de test visuel »).

## Synchronisation code / documentation

Classe A : le code rejoint des règles déjà écrites (tiroir demandé le 08/12, commit `66eb8a21a` ; règle générale des mouvements du 06/12, `motion.ts`). Aucun document normatif modifié.

## Commit final et état Git

Voir le commit qui contient ce rapport (`git log`) ; branche poussée sur la PR #468.

## Complément — même jour : « Le problème à corriger est l'animation, fermeture et ouverture de la carte »

### Constats (vidéo mesurée à la cadence native, 60 i/s : position du bas de la zone dépliée à chaque image)

- **Fermeture** : le mouvement se fige pendant 3 à 4 images, puis saute (457 px de 12,400 à 12,450 s, puis 407 px à 12,467 s), et cela plusieurs fois. Moins de la moitié des images sont nouvelles.
- **Ouverture** : la zone alterne fermée (277) et ouverte (338 → 482) environ toutes les 4 images, entre 10,000 et 10,600 s.
- **Cause** : la vue qui porte les zones prolongeant la carte (`composition-exercise-card-extension-…`) mesure sa hauteur à chaque image et l'envoie à React (`setCardExtensionHeight`, utilisée pour placer la queue du rail). Chaque image provoque donc un rendu React de la rangée. Ces rendus, validés pendant que Reanimated anime `maxHeight`, interrompent le mouvement : images figées puis sauts à la fermeture, retour à l'état validé (fermé) à l'ouverture.

### Modifications

- `CompositionScreen.tsx` (`CompositionActivityRow`) :
  - pendant le mouvement du tiroir, la hauteur mesurée est gardée sans rendu et posée à la fin ;
  - au repli, la queue du rail repart tout de suite du bas de la carte repliée (hauteur relevée avant le dépliage). Le tiroir, peint après le rail, la couvre en se refermant.
- `CircuitHeader.tsx` : `useCircuitCardsReveal` expose `animating`.

### Tests

- `drawerSettle.r0812`, `CircuitHeader`, `CompositionScreen*` : 805 réussis et 3 échecs. Les 3 échecs sont les mêmes que ci-dessus, préexistants.
- `npx tsc --noEmit -p .` : 0 erreur.
- Aucun test automatique ne peut reproduire la fluidité : la vérification se fait sur l'iPhone.

### Hypothèse non démontrée

Le lien entre ces rendus à chaque image et les sauts est déduit de la vidéo et du code ; aucun profilage n'a été fait sur l'iPhone. D'autres rendus pendant le mouvement (Circuit, écran) restent possibles s'ils persistent.

## Complément 2 — même jour : « J'ai fermé ou ouvert l'application. La fermeture fonctionne, l'ouverture pas du tout »

### Constats

- Vidéo `ScreenRecording_12-08-2026_14-54-22` (60 i/s) : fermeture continue ; à l'ouverture, la zone alterne ouverte / fermée toutes les 2 à 3 images, contenu tassé puis étiré.
- Trace temporaire dans Metro (non committée, retirée), une ouverture puis une fermeture sur l'iPhone :
  - contenu mesuré 291 hors du flux (+139 ms), départ par stabilité (+245 ms) ;
  - dès sa remise dans le flux de la zone encore fermée, le contenu se mesure à 5, puis 1 (+279 à +857 ms). Les options natives prennent la hauteur disponible, presque nulle. La zone reste donc à 0–5 points, puis passe d'un coup à 217–291 (+881 ms) ;
  - fermeture : la zone décroît régulièrement de 291 à 0.
- **Cause** : le correctif précédent (départ sur une hauteur stable) remettait le contenu dans le flux au départ du mouvement ; dans une zone bornée par `maxHeight`, le contenu natif se remesurait à la place disponible.

### Modification

`CircuitHeader.tsx`, `useCircuitCardsReveal`, mode tiroir, ouverture seulement :
- le contenu reste hors du flux pendant tout le mouvement ;
- la zone tient sa hauteur par `minHeight` (progression × hauteur naturelle), jusqu'au retour du contenu dans le flux, à la fin.

La fermeture et les Circuits (hors tiroir) sont inchangés.

### Preuves et tests

- Trace après correction (iPhone) : contenu mesuré une seule fois (291) ; la zone croît régulièrement de 0 à 291 en environ 800 ms, sans nouvelle mesure du contenu pendant le mouvement.
- `drawerSettle.r0812`, `CircuitHeader*`, `FormatCard*`, `CompositionScreen.tdepli` : 62 / 62.
- `npx tsc --noEmit -p .` : 0 erreur.

### Restant

- Le rendu visuel est à juger par Hermann sur l'iPhone.
- La trace montre encore un rendu React de la rangée à chaque image pendant le mouvement, à l'ouverture comme à la fermeture. La fermeture reste fluide malgré ces rendus ; ils ne sont pas traités ici.

### Validation

Hermann, 08/12/2026, sur iPhone : « Ok vu et testé, ça marche bien » (ouverture et fermeture du tiroir).
