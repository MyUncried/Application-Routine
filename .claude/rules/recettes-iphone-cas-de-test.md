# KODJO — Cas de test des recettes iPhone (règle permanente)

> Décision de Hermann du 27/12/2026 (« Recettes iPhone — règle permanente […], à inscrire dans les règles du projet et à appliquer à toutes les listes de recette, y compris celles en cours »). Classe D. S'applique à toute liste de recette iPhone (cahier de recette en ligne, lignes « OK si … » proposées par les sous-agents, rapports de mission), y compris aux listes en cours. Chargée par `CLAUDE.md`.

## Garder un cas de test seulement s'il vérifie au moins l'une de ces choses

- un comportement nouveau ou modifié qui ne va pas de soi ;
- une règle métier ou une valeur calculée (comptage, date, palier, durée…) ;
- un rendu que seul l'œil peut juger (alignement, couleur, contour, lisibilité) ;
- un cas limite réel de la règle.

## Retirer

- les comportements standard d'iOS ou du composant (fermer en touchant le voile, défilement, clavier, ✕ qui ferme…) ;
- les conséquences évidentes d'un cas déjà testé et les variantes qui ne changent qu'une valeur ;
- ce que les tests automatiques prouvent déjà ;
- les migrations (déjà exclues).

## Forme

- Un cas = une ligne : où aller, quoi faire, quoi constater.
- Regrouper sur un même écran les constats qui se vérifient d'un seul geste.

Rien d'autre ne change.
