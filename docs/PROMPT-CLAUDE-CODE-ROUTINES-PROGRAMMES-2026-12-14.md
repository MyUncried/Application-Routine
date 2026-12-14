# Prompt Claude Code — Routines : séparation et couleurs des programmes (D-638, 14/12/2026)

```
Mission : rendre la séparation des programmes et leur code couleur visibles dans l'onglet Routines. Décision D-638 de Hermann (14/12/2026). Figma : écran « Calendrier — Journal — MVP » (déjà modifié).

Texte de la décision : git fetch origin docs/planification-grille-creneaux && git show origin/docs/planification-grille-creneaux:"docs/Specifications-fonctionnelles/07 – Registre des décisions de conception.md" | grep -A 12 "D-638"

À faire, rien d'autre :
1. En-tête de programme : bande arrondie (rayon 10) pleine largeur à la couleur du programme à 12 %, avec pastille, nom en gras et dates à droite.
2. Pastille de 12 px à la couleur saturée du programme (même teinte, saturation >= 55 %, luminosité 42 %).
3. Bloc de dates de chaque routine d'un programme : teinte légère du programme (14 % sur blanc ; prolongement du cadre à 6 %). Les traits épais gauche et droit gardent la couleur de l'état.
4. 24 px au-dessus de chaque en-tête de programme sauf le premier.
5. « Sans programme » : neutre, sans pastille ni bande.
Ne rien changer d'autre (pas de refonte, mêmes composants). Liste PRESERVE / CHANGE / FORBIDDEN avant de coder, rapport de mission, commit, puis chemin, hash, état Git, tests. À vérifier sur iPhone : lisibilité des bandes avec plusieurs programmes.
```
