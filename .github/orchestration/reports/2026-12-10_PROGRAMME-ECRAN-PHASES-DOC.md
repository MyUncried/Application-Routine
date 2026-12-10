# 2026-12-10 — PROGRAMME-ECRAN-PHASES-DOC

## Identifiant et objectif

Mission documentaire : propager dans la documentation de la solution la conception de l'écran du programme (phrase de réglage, phases, plan, sélection, paliers) arbitrée par Hermann les 9 et 10/12/2026 dans Figma (« PROG — 13 Phases — Option 4 ») et consignée dans le document Word v1.3 du 10/12/2026, p. 24–25.

## Branche et commit de départ

- Branche : `docs/programmes-phases-paliers-20261209`
- Commit de départ : `db4c02ed`

## Périmètre demandé

« Il faut maintenant mettre à jour le document de conception, puis la documentation de la solution. »

## Périmètre traité

- Document de conception Word v1.3 (hors dépôt, livré séparément).
- Registre (chapitre 07) : nouvelle décision **D-633**, annotations datées de D-630 (périodicité), D-631 (modale remplacée par la phrase), D-632 (choix du jour supprimé, points À CLARIFIER tranchés). Textes d'origine conservés.
- Propagation ciblée (lien D-628 à D-633 et paragraphe D-633) : DSF Programmes, INDEX, Programme catalogue/création/configuration, Programme recette, PRODUCT, chapitres 03, 04, 05, 06, 08, 09, 10, 11, 12, 13.

## Constats

- D-631 (modale « Intégration des périodes de repos ») et D-632 (jour de début de semaine modifiable, périodicité en semaines) sont contredits par les arbitrages du 10/12 ; annotés, non supprimés.
- La branche PR #464 (`docs/conception-paliers-integ-20261204`, D-650 à D-666) n'est pas réconciliée avec D-628 à D-633 ; aucun merge effectué.

## Preuves et tests

Aucun test applicable (modification documentaire uniquement). Contrôle : chaque remplacement a été vérifié par occurrence unique (script avec assertions) ; `git diff --stat` relu.

## Hypothèses non démontrées

Aucune nouvelle règle n'est tirée du code ; classe B (évolution validée par Hermann).

## Modifications réalisées / fichiers modifiés

Voir `git show --stat` du commit de livraison : registre 07, 14 documents dépendants, ce rapport.

## Non traité / hors périmètre

- Réconciliation PR #464 ↔ D-628 à D-633.
- Points À CLARIFIER listés dans D-633 (bornes des routines liées aux phases, matrice des paliers « À la transition de phase », ancrage du repos).
- Aucun code modifié.

## Vérifications sur appareil réel

Aucune (conception non implémentée).

## Commit final et état Git

Renseignés dans le compte rendu de livraison (commit contenant ce rapport, branche poussée sur `origin`).

## Complément du 10/12/2026 — bornes, paliers, repos

- Arbitrage de Hermann : bornes des routines par dates dans le programme ; « À la transition de phase » remplace fin/début de phase ; « Me demander de confirmer » supprimé ; repos sans point supplémentaire. Ancrage de la périodicité d'un repos ajouté en cours de programme fixé au début du programme.
- Registre : D-633 complété ; D-628 et D-629 annotés. Chapitre 13 complété.
- Figma : ligne « Me demander de confirmer » retirée de « PROG — 14 Paliers d’une routine — Matrice » (13973:25338), carte réduite, contenu remonté.
- Word v1.3 : section « Restant à préciser » remplacée par « Bornes, paliers et repos ».
- Aucun test applicable.

## Complément du 10/12/2026 — état vide de création

- Demande de Hermann : transformer l'écran PROG-13, devenu inutile, en écran vide de création.
- Figma : 12848:47314 renommé « PROG — 13 Créer un programme — État vide », contenu remplacé par la modale de l'écran sans phase (nom vide, sans routine, invitation). Identifiant conservé.
- Registre D-633 et chapitre 13 complétés ; Word v1.3 (références Figma) complété. Aucun test applicable.

## Complément du 10/12/2026 — période en trois blocs

- Demande de Hermann : alléger la zone de contexte en trois blocs Début / Durée / Fin ; essai validé.
- Figma : appliqué aux six écrans « PROG — 13 » (12848:47314, 14232:25861, 14068:26247, 14171:25857, 14207:25691, 14227:25776) ; écran d'essai supprimé.
- Registre : D-633 complété, D-582 annoté (cible). Chapitre 13 et Word v1.3 complétés. Aucun test applicable.

## Complément du 10/12/2026 — vues du plan et calendrier

- Décisions de Hermann : vue calendrier mensuelle (un mois à la fois), contrôle « Vue du plan » à trois symboles (frise au jour, frise à la semaine, calendrier), aucun pincement, ligne de titre avec flèches, repos hachurés en calendrier, règle du repos à une transition de phase, accès direct aux paliers depuis la carte de routine, renumérotation des écrans (PROG 16 à 21).
- Figma : écrans PROG 13, 16 à 21 ; composants « Contrôle — Vue du plan » (14267:26042, 14328:1329, 14267:26046).
- Registre D-633, chapitres 06, 12, 13, DSF Programmes et Word v1.3 mis à jour. Aucun test applicable.

## Complément du 10/12/2026 — marges de défilement (D-634)

- Décision de Hermann : marge haute et basse sur tout écran pour ne pas recouvrir les boutons d'action. Registre D-634, chapitre 13 et DSF Bouton flottant mis à jour. Aucun écran Figma ajouté. Aucun test applicable.

## Complément du 10/12/2026 — plein écran

- Décision de Hermann : l'écran du programme en plein écran. Figma : PROG 13, 16 à 21 passés en plein écran (fond catalogue et voile retirés, en-tête sous la barre d'état, marges 24 pt) ; PROG 13b reprend PROG 16 en fond. Registre D-633 et chapitre 13 mis à jour. Aucun test applicable.

## Complément du 10/12/2026 — gabarit standard et bouton Enregistrer

- Décision de Hermann : bouton « Enregistrer » en bas et positionnements standard de la composition. Figma : PROG 13, 16 à 21 reprennent l'en-tête fixe, le halo de la croix, l'action finale et le bouton flottant de la composition ; fond gris de l'en-tête retiré. Registre D-633 et chapitre 13 mis à jour. Aucun test applicable.

## Complément du 10/12/2026 — vérification finale de cohérence

- Contrôle des paragraphes D-633 dans DSF Programmes, PRODUCT, INDEX, documents Programme (catalogue, recette), chapitres 03, 08, 10, 13 et registre : alignés sur l'état final (plein écran, Enregistrer, trois blocs, vues du plan, calendrier, paliers depuis la carte de routine, D-634).
- Word v1.3 : statuts ORC-01/02, ORC-04/05, ORC-14, ORC-15 mis à jour.
- Points encore ouverts : ORC-06 (dates fermes/indicatives), ORC-09/10 (dernier palier, retour arrière), ORC-13 (nombre de transitions par palier), échéances fermes d'ORC-15 ; réconciliation PR #464 (D-650 à D-666).
- Aucun test applicable.
