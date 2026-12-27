# KODJO — Cas de test des recettes iPhone (règle permanente)

> Décision de Hermann du 27/12/2026 (« Recettes iPhone — règle permanente […], à inscrire dans les règles du projet et à appliquer à toutes les listes de recette, y compris celles en cours »). Classe D. [Version corrigée par Hermann le même jour : le rendu n'est plus un motif de garder un cas, il fait partie des cas à retirer.] S'applique à toute liste de recette iPhone (cahier de recette en ligne, lignes « OK si … » proposées par les sous-agents, rapports de mission), y compris aux listes en cours. Chargée par `CLAUDE.md`.

## Garder un cas de test seulement s'il vérifie au moins l'une de ces choses

- un comportement nouveau ou modifié qui ne va pas de soi ;
- une règle métier ou une valeur calculée (comptage, date, palier, durée…) ;
- un cas limite réel de la règle.

## Retirer

- tout contrôle du rendu (alignement, couleur, contour, ombre, lisibilité) : Hermann le voit en testant et signale lui-même ce qui ne va pas ;
- les comportements standard d'iOS ou du composant (fermer en touchant le voile, défilement, clavier, ✕ qui ferme…) ;
- les conséquences évidentes d'un cas déjà testé et les variantes qui ne changent qu'une valeur ;
- ce que les tests automatiques prouvent déjà ;
- les migrations (déjà exclues).

## Forme

- Un cas = une ligne : où aller, quoi faire, quoi constater.
- Regrouper sur un même écran les constats qui se vérifient d'un seul geste.

Rien d'autre ne change.
