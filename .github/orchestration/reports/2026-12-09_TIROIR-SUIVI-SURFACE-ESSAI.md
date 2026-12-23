# Tiroir des paramètres avancés — essai de suivi direct des ancêtres

## État et autorisation

- Date : 09/12/2026.
- Demande de Hermann : « OK, peux tu appliquer la solution robuste en essai ? »
- Base exclusive : `23bd4467625002d37e129a6b336893764d7b570e`, branche `diag/tiroir-parametres-avances`.
- Branche d'essai : `diag/tiroir-suivi-surface-20261209`.
- Référence contrôlée séparément : `feat/distance-lot-1-socle-exercice-libre`, PR #468, HEAD `d5f3148c99405e85af521d171e2e540aa48b1478` au contrôle préalable. Aucun réalignement ni fusion.
- Écrivain : ChatGPT, clone isolé ; un agent a écrit uniquement le test `SheetMotion.drawerFollow.r0912.test.tsx`. Revue indépendante en lecture seule du code, des tests et du contrôle documentaire.
- État de livraison : implémentation d'essai contrôlée par TypeScript, Babel et tests ciblés ; **USER_VALIDATION pour le rendu iPhone**. La cause native reste une hypothèse à confirmer. Ce rapport et le code sont livrés dans le même commit, dont le hash et l'état Git sont communiqués dans le compte rendu de livraison.

## Hypothèse testée

Au commit de diagnostic, la surface `execution-sheet-surface` utilise `SheetMotionView appear={false}` avec sa transition de mise en page par défaut. `appear={false}` supprime l'enveloppe d'apparition, mais ne supprime pas `layout`. La surface conserve aussi `overflow: hidden` via `styles.sheet`. Elle peut donc interpoler une seconde fois les hauteurs que le tiroir fournit déjà à chaque image, et découper son dernier contenu avec un bord natif en retard sur le layout calculé.

La suppression antérieure de la transition du seul corps défilant ne neutralisait pas cette surface. Les conclusions historiques qui écartaient globalement les transitions dans `2026-12-08_TIROIR-QUATRE-MOUVEMENTS.md` (lignes 121 et 159) ne constituent donc pas une preuve contre cette hypothèse précise. L'historique reste conservé ; le présent essai complète son périmètre.

Le contour orange était placé dans la branche `!pageMode`, alors que `pageMode` vaut aussi vrai en présentation inline. Son absence n'était pas une preuve d'absence de vue native.

Référence : [rapport de diagnostic du 09/12](2026-12-09_TIROIR-PARAMETRES-AVANCES-DIAGNOSTIC.md). Aucun test exécuté ici ne mesure une frame native réellement affichée.

## PRESERVE / CHANGE / FORBIDDEN

| Axe | Traitement effectif |
| --- | --- |
| PRESERVE — mouvement | Durée de 800 ms, Bézier du tiroir `[0.4, 0, 0.2, 1]`, formules de hauteur et déplacement, mesure stable 90 ms et limite 450 ms inchangées. |
| PRESERVE — contrôles natifs | Mesure initiale et hauteur naturelle protégée pendant l'ouverture inchangées ; aucune substitution aux contrôles SwiftUI. |
| PRESERVE — deux tiroirs validés | Aucun nouveau suivi d'ancêtre ajouté au tiroir de carte ni aux paramètres inline d'un mouvement de format. Le hook commun reçoit uniquement une protection contre des callbacks périmés. Leur non-régression visuelle reste à vérifier sur appareil. |
| PRESERVE — diagnostic | `flowOpening` reste actif pour les paramètres avancés, afin de comparer cet essai à la base exacte. Couleurs verte/bleue/rouge, traces et mesures retenues conservées. |
| CHANGE — surface et corps | Même garde UI ; les quatre coordonnées suivent directement la cible pendant le tiroir. Transitions ordinaires conservées hors garde. |
| CHANGE — corps au repos | Pour `advancedInline`, le corps retrouve une transition ordinaire au repos ; la base diagnostique la désactivait dans tous les cas inline. Les autres variantes gardent leur politique précédente. |
| CHANGE — repères | Contour magenta de la surface ; contour orange replacé dans la branche effectivement rendue. Chacun utilise `StyleSheet.hairlineWidth`, qui ajoute une faible épaisseur réelle au layout. Comparer les retards variables, en tenant compte des écarts fixes de bordure. |
| FORBIDDEN | Pas de fusion sur `main` ou PR #468, pas de réécriture du diagnostic, pas de changement des durées, courbes, règles métier, stockage, API, dépendances ou réglages natifs. |

## Implémentation

### `src/features/activities/SheetMotion.tsx`

`followDrawerLayout` installe une fonction stable de layout. Hors mouvement, elle délègue à la transition habituelle. Pendant le mouvement, elle retourne `targetOriginX`, `targetOriginY`, `targetWidth` et `targetHeight` comme valeurs numériques dans **`initialValues` et `animations`**. Les quatre propriétés sont explicites pour remplacer aussi celles d'une transition précédente encore active ; un objet `animations` vide ne serait pas équivalent.

`SheetMotionView` et `SheetMotionScrollView` acceptent un `followDrawer` facultatif. En son absence, leur configuration habituelle est conservée. `transition={false}` et le contexte « Réduire les animations » restent prioritaires.

`useDrawerLayoutFollow` arme la garde par `runOnUISync` avant le changement React. À la fin signalée par le tiroir, il programme sa libération après deux trames UI. Une génération capturée côté RN invalide les anciennes libérations lorsqu'une nouvelle demande arrive. Le démontage neutralise aussi les libérations en attente.

**Limite : les deux trames constituent un séquencement d'essai, pas un acquittement formel du montage Fabric.** Une recette sur iPhone reste nécessaire, notamment lorsqu'une autre transition précède immédiatement le tiroir ou lors d'inversions rapides.

### `src/features/activities/ExecutionParametersSheet.tsx`

Le bouton arme la garde avant `setAdvancedOpen`. Surface et corps reçoivent la même garde uniquement pour `advancedInline`. La fin utilise le signal existant de `DrawerReveal`, après le rendu qui termine le mouvement et remet le contenu dans son état de repos. Les transitions du corps ne sont plus ajoutées/retirées à chaque ouverture dans ce cas : la fonction installée décide sur UI.

Le contour de surface est magenta ; le contour du corps est orange. Le vert, le bleu et le rouge gardent leur signification du diagnostic initial.

### `src/features/sessions/CircuitHeader.tsx`

Une révision de transition invalide les anciennes callbacks de départ, de relance tardive et de fin. Une fermeture déjà envoyée à RN ne peut plus terminer ni démonter une réouverture plus récente. La vérification de la relance tardive précède son `progress.set(0)` ; ce point a été corrigé à la suite de la revue indépendante.

Cette protection touche le hook partagé sans modifier sa géométrie ni son animation normale. `DrawerReveal.tsx`, `CompositionScreen.tsx` et `motion.ts` sont inchangés.

## Vérifications exécutées

| Contrôle | Résultat et portée |
| --- | --- |
| `npx tsc --noEmit -p .` | **CONFORME** : code de sortie 0, incluant les trois nouveaux tests. |
| Transformation Babel, preset Expo, cible iOS/Hermes | **CONFORME** : les trois fichiers applicatifs modifiés se transforment ; worklets produits. Ce contrôle n'est pas une compilation Xcode ni une exécution native. |
| Jest ciblé | **CONFORME dans le périmètre des tests** : 10 suites réussies, 366 tests réussis, aucun échec, 2 tests déjà désactivés dans `CompositionScreen.d608.test.tsx` (cas explicitement remplacés le 03/12). |
| `git diff --check` | **CONFORME** : aucun défaut d'espacement signalé. |
| Revue indépendante du diff | Aucun blocage statique identifié ; vérification des quatre cibles, stabilité, activation synchrone, générations, nettoyage, portée et respect de la réduction des animations. |
| Disparition de la bande vide, découpe, rendu à 120 Hz | **NON VÉRIFIABLE ici** : aucun iPhone ni montage Fabric réel exécuté. |

Commande Jest exécutée :

```bash
npx jest --runInBand \
  src/features/activities/__tests__/SheetMotion.drawerFollow.r0912.test.tsx \
  src/features/activities/__tests__/ExecutionParametersSheet.drawerFollow.r0912.test.tsx \
  src/features/sessions/__tests__/drawerCompletion.r0912.test.tsx \
  src/features/sessions/__tests__/drawerSettle.r0812.test.tsx \
  src/features/sessions/__tests__/CircuitHeader.test.tsx \
  src/features/activities/__tests__/ExecutionParametersSheet.test.tsx \
  src/features/activities/__tests__/ExecutionParametersSheet.tableauFluide0812.test.tsx \
  src/features/activities/__tests__/ExecutionParametersSheet.libre.d608.test.tsx \
  src/features/sessions/__tests__/CompositionScreen.auditFigma0712.test.tsx \
  src/features/sessions/__tests__/CompositionScreen.d608.test.tsx \
  --silent --json --outputFile=/tmp/kodjo-tiroir-jest.json
```

Les 12 nouveaux tests couvrent les cibles numériques, la délégation hors garde, l'identité des configurations, les deux files RN/UI, les fins périmées, les inversions, le démontage, la réduction des animations et le périmètre des deux ancêtres. Les tests existants couvrent notamment la stabilisation de mesure, les paramètres, les tableaux et la Composition. Les premiers échecs de préparation des nouveaux tests provenaient de la fixture non appelée, d'une prop requise omise et du sélecteur de bouton ; ils ont été corrigés avant le contrôle final. Aucun test existant n'a été modifié.

Après cette exécution des dix suites, les objets `initialValues` et `animations` ont été séparés par une copie défensive : Reanimated remplace les valeurs numériques de son objet d'animations pendant leur initialisation. La suite `SheetMotion.drawerFollow.r0912.test.tsx` a été rejouée avec l'assertion de séparation (7/7 réussis), ainsi que la transformation Babel de `SheetMotion.tsx`. Les dix suites n'ont pas été rejouées pour cette seule copie d'objet ; les résultats globaux ci-dessus décrivent l'exécution précédente, et ce contrôle ciblé couvre le dernier delta.

## Contrôle documentaire et seconde passe

**Classe A — correction visant une règle déjà écrite.** Aucun changement de comportement attendu ni nouvelle décision fonctionnelle. Sources : chapitre 12, `docs/Specifications-fonctionnelles/12 – Architecture technique.md`, ligne 1478 (complément du 08/12 sur les quatre mouvements) ; chapitre 07, décision B05 (ligne 76) et D-644 (ligne 3637) ; durée commune dans `src/shared/ui/motion.ts`.

Une passe indépendante a recherché les règles liées au tiroir et aux animations dans `docs/PRODUCT.md`, `docs/INDEX.md`, les chapitres 01, 04, 05 (MVP), 06, 07, 08, 09 (données), 10 (règles), 11 (API), 12 (architecture) et 13 (contrats). Aucune contradiction normative pertinente avec ce delta n'a été identifiée ; ce résultat ne constitue pas un audit de conformité de tout le corpus. Les affirmations historiques trop générales sur les transitions sont nuancées dans le présent rapport, sans réécriture de l'historique.

Les documents normatifs, leurs chemins Unicode et leurs références sont inchangés. Aucun changement Figma n'est demandé ou effectué : les couleurs ajoutées sont des repères temporaires d'essai, pas un nouveau rendu produit. Le seul document ajouté est ce rapport, requis par `DELIVERY_REPORT_GATE`.

## Recette iPhone à effectuer

1. **Cas simple, Box jump seul.** Ouvrir puis refermer les paramètres avancés. Filmer le bas de la carte, le vert, le rouge, le magenta et l'orange. La bande vide variable ne doit plus se former ; Cadence doit descendre avec le tiroir. La découpe transitoire normale à la limite du tiroir ne doit pas être confondue avec un second bord en retard.
2. **Cycle et circuit.** Même observation dans la séance imbriquée ; surveiller aussi un éventuel saut en toute fin de mouvement.
3. **Inversions.** Ouvrir, fermer puis rouvrir avant la fin ; essayer également avant la stabilisation de la mesure. Aucun ancien rappel ne doit démonter le contenu ni libérer le suivi du mouvement courant.
4. **Transition déjà en cours.** Déclencher le tiroir pendant une autre modification de hauteur de la feuille. Vérifier l'absence de découpe résiduelle et de saut final.
5. **Deux tiroirs déjà validés.** Rejouer le dépliage/repli de la carte d'exercice libre, puis celui des paramètres d'un mouvement dans un format. Vérifier durée, direction, bas de carte et absence de tassement des contrôles natifs.
6. **Retour au repos.** Une fois les paramètres avancés ouverts, ajouter/retirer une série ou changer un réglage qui modifie la hauteur : la transition habituelle doit fonctionner. Vérifier aussi « Réduire les animations ».

Les transitions de 800 ms et la courbe ne sont pas modifiées par cet essai. La préparation de mesure peut précéder ces 800 ms, comme dans la baseline. Si le défaut subsiste, conserver l'enregistrement avec les nouveaux repères ; ne pas déclarer la cause confirmée ni le correctif validé sur la seule base des tests Jest.

## Périmètre final

Trois fichiers applicatifs modifiés, trois fichiers de tests ajoutés et ce rapport ajouté. Aucun changement de dépendance, de fichier de verrouillage npm, de configuration native ni de fichier documentaire existant. La branche de diagnostic d'origine et la branche de PR #468 restent les références distinctes de cet essai.
