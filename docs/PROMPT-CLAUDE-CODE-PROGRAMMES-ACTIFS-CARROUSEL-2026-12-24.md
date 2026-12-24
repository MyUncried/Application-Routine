# Prompt Claude Code — Programmes actifs en carrousel (24/12/2026)

À copier-coller. Base : branche `integration/fortime-programmes-20261211` (vérifier le code réel avant de commencer).

```
Vue « Programmes actifs » en carrousel (Figma PROG 7g `15825:29106`, spec docs/DSF-PROGRAMMES-ACTIFS-CARROUSEL-2026-12-24.md, D-721). Lis la spec et l'écran Figma, puis ajoute une vue supplémentaire à l'onglet Programmes, sans toucher à la vue en liste du catalogue (conservée telle quelle, actions glissées comprises) :

Déjà développé, à réutiliser : ProgramCatalogueCard (photo du format, statut, progress), ProgramCatalogueFrieze, PainTrackingSymbol, ProgramSummary (phases, format, progress), formatPhoto, ExecutionFeedback (feeling, painAfter), échelle de douleur.

À faire :
1. Écran carrousel des programmes actifs : FlatList horizontale, cartes de 354 aux marges de 16, écart 12, la suivante dépasse, pagination par points. Ligne « Actifs (N) » + pastille « Terminés (N) › » (ouvre la liste existante filtrée sur Terminés ; la bascule se fait par un contrôle segmenté à deux options « Liste | Carrousel », option sélectionnée à droite, présent dans les deux vues ; dessiné dans Figma 78 × 32 : dans la liste (PROG 7f) à droite des pastilles Actifs · À venir · Terminés, dans le carrousel (PROG 7g) à gauche de « Terminés (N) › » ; l'option sélectionnée est à droite, donc l'ordre des deux options s'inverse d'une vue à l'autre). Ni recherche, ni filtre, ni tri.
2. Carte : photo 170 (statut, symbole douleur, trait de progression) ; nom 20 ; « dates · durée · Semaine N sur M » ; frise pleine largeur (noms en petites majuscules, durée « 4S » dans la bande, repère d'aujourd'hui) ; cadre « Tableau de bord & suivi › » ; « Prochaine séance · demain à 8h00 » puis le nom de la séance ; bouton « Gérer le plan et les phases › » (même destination qu'un appui sur une carte de la liste : configuration du programme).
3. Cadre Tableau de bord, deux blocs de même hauteur (42) séparés par un trait : à gauche anneau d'avancement (séances faites / prévues, ProgramProgress) + « 9 / 39 séances » + « 23 % réalisé » ; à droite « Douleur : N/10 » + pastille d'évolution (dernière mesure − première colonne ; verte si baisse, rouge si hausse, grise si stable) et dessous une colonne par séance récente (8 au plus, la plus ancienne à gauche, hauteur croissante avec la valeur), chacune de la couleur de la valeur sur l'échelle de douleur (painAfter). Douleur non suivie : même bloc avec le ressenti (feeling, 5 niveaux), colonne de la couleur du niveau (Très bien #2EA85C, Bien #80B74B, Neutre #FACC33, Mal #E87030, Très mal #DB332E) et sans pastille. Le chevron du cadre n'ouvre rien (tableau de bord reporté après le MVP). Programme non commencé : anneau vide, pas de colonnes.

Ne pas faire : remplacer, supprimer ni refactorer la vue en liste (ProgramCatalogue, cartes, recherche, filtre, tri, actions glissées, états vides). Le carrousel s'ajoute à côté ; au lancement, le comportement actuel (liste) est inchangé. Aucune nouvelle règle : ce qui manque dans la spec, tu le notes dans À CLARIFIER.

Tests ciblés sur le carrousel (données, ressenti à la place de la douleur, programme non commencé). Je valide sur iPhone.
```
