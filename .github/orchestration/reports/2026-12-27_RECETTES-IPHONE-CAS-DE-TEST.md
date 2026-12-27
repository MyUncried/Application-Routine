# 2026-12-27 — RECETTES-IPHONE-CAS-DE-TEST

- **Objectif** : inscrire la règle permanente de Hermann sur les cas de test des recettes iPhone (version corrigée du 27/12) et l'appliquer aux listes en cours.
- **Branche** : `integration/fortime-programmes-20261211`, départ `cf538f354^`.
- **Classe** : D.

## Périmètre
- **Demandé** : règle dans les règles du projet, appliquée à toutes les listes de recette, y compris celles en cours.
- **Traité** :
  - `.claude/rules/recettes-iphone-cas-de-test.md`, importé par `CLAUDE.md` (`cf538f354`, puis version corrigée `dd0f770f0`) ;
  - cahier « Recette Programmes » (artifact) : les 43 lignes non testées sont triées.

## PRESERVE / CHANGE / FORBIDDEN
- **PRESERVE** : lignes déjà notées, historiques des lignes, numérotation, code applicatif.
- **CHANGE** : règle documentaire, lignes non testées du cahier.
- **FORBIDDEN** : toute modification de code ou de verdict.

## Constats et modifications du cahier
Nouvelle version du cahier : 1798403158-1f74.

- **Retirées (11)** :
  - 833 et 835 : migrations ;
  - 842 à 846 et 859 à 862 : contrôles de rendu « en un temps », déjà couverts par des tests automatiques par écran.
- **Fusionnées (3)** : 832 ← 841, 834 ← 836, 851 ← 852.
- **Partie rendu ou déjà testée retirée du texte (6)** : 466, 837, 847, 850, 853, 863.
- **Gardées telles quelles (20)** : 667, 789, 790, 791, 823, 824, 829, 830, 831, 838, 839, 840, 848, 849, 854, 855, 856, 857, 858, 864.

## Analyse historique
Sans objet : ce n'est ni un échec ni une régression.

## Preuves et tests
- La liste du cahier reste un JSON valide ; elle a été relue après modification.
- Aucun test automatique n'est applicable : la mission est documentaire.

## Hypothèses non démontrées
Aucune.

## Non traité
Aucun élément.

## À vérifier sur appareil réel
Rien.

## Fichiers modifiés
- `CLAUDE.md`
- `.claude/rules/recettes-iphone-cas-de-test.md`
- ce rapport

## Commit final et état Git
- Le commit final est celui qui contient ce rapport.
- La branche est synchronisée avec `origin`.
