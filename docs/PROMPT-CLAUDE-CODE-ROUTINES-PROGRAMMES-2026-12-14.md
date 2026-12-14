# Prompt Claude Code — Routines : séparation et couleurs des programmes (D-638, 14/12/2026)

```
Mission : rendre la séparation des programmes et leur code couleur visibles dans l'onglet Routines. Décision D-638 de Hermann (14/12/2026). Figma : écran « Calendrier — Journal — MVP » (déjà modifié).

Texte de la décision : git fetch origin docs/planification-grille-creneaux && git show origin/docs/planification-grille-creneaux:"docs/Specifications-fonctionnelles/07 – Registre des décisions de conception.md" | grep -A 12 "D-638"

À faire, rien d'autre :
1. En-tête de programme : bande de 42 px de haut, à angles droits, sur toute la largeur de l'écran, à la couleur du programme à 12 %, avec deux barres verticales de 6 px (aux bords gauche et droit, comme les traits d'état des routines) de la teinte la plus foncée du programme (même teinte, saturation >= 60 %, luminosité 28 %) ; nom en gras en petites capitales imitées : tout en majuscules, première lettre de chaque mot en taille 15, le reste en taille 12, espacement +6 % et dates à droite, sans pastille ronde.
2. Retirer la pastille ronde : la couleur est portée par la bande et les barres.
3. Cartes de routine en verre argenté neutre (toutes, pas de teinte par programme) : cadre des dates en dégradé blanc → argent (#FAFAFA → #ECEEF2 → #D4D8E0), contour en dégradé blanc type reflets miroir (comme les boutons flottants verre de l'app), reflet blanc sur le bord haut, ombre légère ; corps de carte même verre plus translucide ; jauge argentée de 6 px (fond #CED3DC → #E2E5EB, partie faite #B0B7C4 → #707989 avec reflet haut). Traits épais gauche et droit : teinte foncée du programme (argent foncé #96A0AA → #707989 sans programme) ; ils ne codent plus l'état.
4. Espacement : 28 px au-dessus de chaque bande de programme (12 px pour la première) et 12 px entre la bande et la première routine. Écart entre deux cartes de routine : 6 px au lieu de 10 (marge haute et basse de chaque carte réduite de 2 px).
5. « Sans programme » : même bande en argent (dégradé #EEF0F4 → #DADEE6, sans liseré en haut ni en bas), barres argent foncé, même titre en petites capitales imitées.
Ne rien changer d'autre (pas de refonte, mêmes composants). Liste PRESERVE / CHANGE / FORBIDDEN avant de coder, rapport de mission, commit, puis chemin, hash, état Git, tests. À vérifier sur iPhone : lisibilité des bandes avec plusieurs programmes.
```
