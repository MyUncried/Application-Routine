# Prompt Claude Code — Suppression de la ligne « Condition d'arrêt » (D-637, 14/12/2026)

À copier dans la session de développement (branche `feat/formats-presentation-champs`).

```
Mission : supprimer la ligne « Condition d'arrêt » de l'exercice libre (déplié et feuille) et de l'AMRAP. Décision D-637 de Hermann (14/12/2026).

Lis la décision : git fetch origin docs/planification-grille-creneaux && git show origin/docs/planification-grille-creneaux:"docs/Specifications-fonctionnelles/07 – Registre des décisions de conception.md" | grep -A 12 "D-637"

À faire, rien d'autre :
1. Retirer la ligne « Condition d'arrêt » (deux options) de l'exercice libre et de l'AMRAP. Le bouton « À l'échec » du clavier reste et porte seul la condition (cellule Cible des séries variables ; Cible commune des séries identiques, valable pour toutes les séries). La donnée Condition d'arrêt est conservée, seule la ligne disparaît.
2. Le bouton « À l'échec » du clavier n'apparaît que là où il est permis : présent en exercice libre et en AMRAP, y compris dans une boucle de plusieurs mouvements (D-607 point 7 remplace RM-271), absent en EMOM et en For time.
2b. « Résultat mesuré » : affichée en Durée dès qu'au moins une série a un objectif de durée ; masquée si toutes les séries sont « À l'échec » (et non plus selon la ligne). Séries variables mixtes : la mesure ne s'applique qu'aux séries à objectif.
3. Ne rien changer aux formats à condition imposée (For time, EMOM, Death by, Tabata, 30/30, HIIT), ni à Progression et Renforcement / À l'échec.
4. Adapter les tests ciblés ; ajouter un test pour la règle de « Résultat mesuré ».
```
