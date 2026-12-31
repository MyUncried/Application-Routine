# COULEURS-FAMILLES-SPECIALITES — couleurs des familles de spécialités

Classe B (registre D-732). Source : demande de Hermann du 31/12/2026, recopiée textuellement ci-dessous.

> Couleurs des familles de spécialités (Hermann, 31/12/2026). Classe B, règle : registre D-732, Figma « Catalogue des séances — Carrousel structuré (proposition) » et variantes « État=Spécialité — … » du composant « DSF / Status & Tags / Catégorie sélectionnable ».
>
> 1. Une couleur par famille de SPECIALTY_GROUPS (src/domain/catalogue/dimensionReferentials.ts), dans un module unique (fonction pure specialtyFamilyColors(specialtyId) → { background, text }, testée) :
>    - force (Disciplines de force & poids de corps) : fond #E6ECF5, texte #2F4A6B
>    - conditionnement (Conditionnement & cardio) : fond #FCE8E6, texte #9B2C2C
>    - sante (Corps, santé & rééducation) : fond #E3F2EA, texte #2E6B4A
>    - sports (Sports spécifiques) : fond #F6EEDC, texte #7A5A1E
>    Spécialité inconnue ou absente (« Sans spécialité ») : pastille neutre actuelle.
> 2. Pastille de spécialité de la carte de séance (SessionCatalogueCard) : fond et texte de la famille de la spécialité affichée, sans contour ; « +N » dans la même couleur. Taille inchangée.
> 3. Fenêtre du filtre Spécialité (SessionFilterSheet et menu de la pastille Spécialité) et feuille Spécialités de la fiche mouvement (SpecialtyPickerModal, mêmes groupes) : pastille ronde de 10 pt, couleur de texte de la famille, devant le titre de chaque famille, comme les formats. Les puces de spécialité restent neutres.
> 4. Même pastille ronde dans les filtres de l'onglet Routines (JournalScreen) s'ils affichent les familles.
>
> PRESERVE : libellés, ordre, sélection, compteurs, limite de 3 spécialités, couleurs des formats.

## Mise en œuvre

- Module unique `src/domain/catalogue/specialtyFamilyColors.ts` : `specialtyFamilyColors(specialtyId)` (null si inconnue/absente) et `specialtyFamilyColorsOfGroup(familyId)`.
- Carte : fond et texte de la famille de la première spécialité ; « sans contour » rendu par un liseré de la couleur du fond, pour garder la taille exacte.
- Pastille ronde 10, écart 8 avant le titre de famille : `GroupTitle` partagé (`DimensionMenuGroup.dot`) — menu de la pastille Spécialité du catalogue des Séances, menu Spécialité de l'onglet Routines, feuille Spécialités de la fiche mouvement (`groupDot` de la source).

## Interprétations / non traité

- La section Spécialité de la feuille Filtres (`SessionFilterSheet`) affiche les 18 puces sans titres de famille : aucune pastille ajoutée (pas de titres créés, libellés et ordre préservés). À CLARIFIER auprès de Hermann.
- Filtre par routine de l'Agenda et de l'Historique, menu Spécialité du catalogue des Mouvements : non cités, inchangés. À CLARIFIER.
- Figma non consulté : couleurs et taille données par le texte.

## Doc-sync

Classe B. Complément D-732 (registre, branche de documentation) : préparé, non appliqué — « D-732 (31/12/2026) : couleurs des familles de spécialités (force #E6ECF5/#2F4A6B, conditionnement #FCE8E6/#9B2C2C, santé #E3F2EA/#2E6B4A, sports #F6EEDC/#7A5A1E) : pastille de spécialité de la carte de séance ; pastille ronde de 10 devant le titre de famille des fenêtres Spécialité ; inconnue/absente : neutre. »

## Complément 1 — feuille Filtres, Agenda, Historique, Mouvements (31/12/2026)

Questions et réponses de Hermann :
- « Feuille Filtres du catalogue : faut-il ajouter les quatre titres de famille, chacun avec sa pastille de couleur, dans la section Spécialité, ou la laisser telle quelle ? » — « Oui ».
- « Faut-il aussi la pastille de couleur devant chaque famille dans le filtre par routine de l'Agenda et de l'Historique, et dans le menu Spécialité du catalogue des Mouvements ? » — « Oui ».

Classe B. Feuille Filtres des séances (catalogue, Routines, filtre par routine, Planifier — même composant) : section Spécialité groupée par famille, titre précédé de la pastille ronde, puces neutres dans l'ordre du référentiel. [18 puces sans titres — remplacé.] Menus Spécialité du filtre par routine (Agenda, Historique) et du catalogue des Mouvements : pastille devant chaque titre de famille. Complément D-732 **préparé, non appliqué** : « D-732, complément du 31/12/2026 (« Oui ») : titres de famille avec pastille dans la section Spécialité des feuilles Filtres ; pastille aussi dans les menus Spécialité du filtre par routine et du catalogue des Mouvements. »
