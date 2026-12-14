# Prompt Claude Code — Charge : Avec / Sans dans l'en-tête de colonne

Mission CHARGE-ENTETE. Classe B (D-639, numéro provisoire, registre ch07). Rapport obligatoire : `.github/orchestration/reports/2026-12-14_CHARGE-ENTETE-DEV.md`. Ne touche à rien d'autre.

**Demande (Hermann)** : l'option Avec / Sans de la charge passe dans l'en-tête de la colonne Charge du tableau des séries, au lieu d'une ligne dédiée.

**À faire** (séries identiques et variables, mêmes règles) :
- En-tête de la colonne Charge : le mot « Avec » (bleu) ou « Sans » (gris), petit (9), au-dessus du titre « Charge ». Un appui sur l'en-tête, sur toute la largeur de la colonne, bascule Avec ↔ Sans.
- Supprime la ligne « Charge Avec / Sans » sous le tableau.
- Sans : colonne affichée, cellules en tiret gris non éditable (D-447), valeurs conservées (RM-236).
- Avec en séries identiques : la charge commune se saisit dans la cellule de la colonne (mécanisme de la cellule Charge, D-405). Plus de saisie dans l'option « Avec ». Passer à Avec ouvre la saisie de la cellule.
- Partout où un tableau de séries avec colonne Charge existe (exercice libre, Progression, autres formats). Si un format n'a pas de colonne Charge (ligne seule), laisse sa ligne et signale-le dans ton rapport.

**PRESERVE** : colonne Pause (valeurs, « 0'' » = pas de pause, sans Avec / Sans), barre du clavier, Suivant / Précédent, ordre des colonnes. **FORBIDDEN** : nouvelle modale, changement de primitive native, geste caché.

Tests ciblés : bascule, conservation des valeurs, saisie en identiques, accessibilité de la zone tactile. Rapport, commit, état Git.
