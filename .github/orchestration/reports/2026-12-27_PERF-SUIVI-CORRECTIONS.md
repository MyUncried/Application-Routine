# 2026-12-27 — PERF-SUIVI-CORRECTIONS

## Objectif

Suivi consolidé des corrections de performance de l'affichage des écrans et des listes. Ce document est complété à chaque livraison.

- **Demande de Hermann, 27/12/2026** : réponse « Oui » à : « Je commence les corrections dans cet ordre, et j'inscris les bonnes pratiques comme règle permanente du projet ? ».
- **Complément du même jour** : « Intégrer l’audit indépendant de performance aux corrections en cours ».

## Sources

| Source | Emplacement |
|---|---|
| Diagnostic de l'ouverture du programme | `2026-12-27_DIAG-PERF-OUVERTURE-PROGRAMME.md` (commit 9ba545987) |
| Audit Claude des listes | `2026-12-27_AUDIT-PERF-LISTES.md` (commit 18fee4e31) |
| Audit indépendant (ChatGPT), constats F01 à F12 | `2026-12-27_AUDIT-PERFORMANCE-ECRANS-LISTES.md`, branche `audit/performance-listes-20261227`, commit 6c1bc9069, code audité 6d4687951 |
| Règle permanente | `.claude/rules/performance-listes.md` (49ce4a778), complétée ici par les précisions de la section 5.2 de l'audit indépendant |

## Point de départ

- Intégration en `4df4ad3c2` au lancement des corrections.
- Le code applicatif est identique à celui audité (6d4687951) : seuls des documents ont changé depuis.

## Apport de l'audit indépendant aux corrections en cours

| Apport | Prise en compte |
|---|---|
| **Concordance** | Mêmes causes principales : brouillon rejoué (F01), paliers de l'Agenda (F05), carrousel (F03), listes non virtualisées (F04), rechargements au focus (F02). |
| **Correction factuelle** | Sur les 735 appels du brouillon, 720 sont des SELECT. `applyEdit` est surtout de la lecture, pas « 70 % d'écritures ». Le diagnostic est corrigé (annotation datée). |
| **Estimation à requalifier** | Les 1 200 à 1 500 requêtes de l'Agenda sont une estimation sur volumes supposés, pas une mesure. Elles seront remplacées par le banc de la correction Agenda. |
| **Constats nouveaux, ajoutés aux chantiers** | F02 : double déclencheur `loadLevels` passant par `withDraft`. F06 : `listMovementChoices`, `FormatModelScreen` par éditeur. F07 : `persist` de Ma bibliothèque. F08 : envoi et `isInstalledMovement` par mouvement. F09 : capacité des caches médias et d'instantanés. F10 : plans de déplacement de la Composition. F11 : `prepare` de toutes les séances d'un parcours pour leurs noms. F12 : administration web. |
| **Virtualisation** | Elle est déjà prescrite par l'architecture (chapitre 12, l.1476) et n'est donc pas un ajout de l'audit. Les chantiers ne s'arrêtent plus à « seulement si identique » : ils cherchent une solution qui préserve familles, gestes, sélection, clavier et défilement, et ne remontent qu'une perte précise. |
| **Nuances (section 5.2)** | Intégrées à la règle comme précisions techniques, sans arbitrage fonctionnel : acquisition partagée, transaction de lecture admise pour un instantané cohérent, `Promise.all` borné, React Compiler, seuil de vigilance, état hors des cellules recyclables, autosauvegarde préservée, volume au-delà du compteur. |

## Chantiers

| Chantier | Branche | Constats couverts | État |
|---|---|---|---|
| Agenda, Historique, Journal, Planifier, Exécution | `perf/agenda-journal` | F02 (Planifier), F04 (Agenda, Journal), F05, F11, rappels | En cours |
| Programmes (modale, carrousel, liste, choix) | `perf/programmes` | F01, F02 (relais du brouillon), F03, F04 (programmes) | En cours |
| Catalogues Mouvements et Séances, bibliothèques, Composition | `perf/catalogues` | F02 (Catalogue), F04 (Mouvements, Séances, sélections), F06, F07, F08, F09, F10 | En cours |
| Administration web | à ouvrir | F12 | Suivi séparé, hors Routine BMAD |

## Classement F01 à F12

Statuts possibles : corrigé et vérifié, partiellement corrigé, restant, non applicable, mesure iPhone restante.

| Constat | Priorité | Statut | Preuve | Listes concernées |
|---|---|---|---|---|
| F01 Brouillon rejoué à l'ouverture | P1 | Restant, en cours (`perf/programmes`) | – | Modale du programme : frise, routines, paliers, Enregistrer |
| F02 Rechargements et doubles déclencheurs | P1 | Restant, en cours (3 chantiers) | – | Catalogue (3 segments), Planifier, modale |
| F03 Carrousel | P1 | Restant, en cours | – | Programmes actifs |
| F04 Grandes listes montées entières | P1 | Restant, en cours | – | Mouvements, Séances, programmes, Agenda et Historique, Journal, sélections |
| F05 Agenda : données au-delà du besoin | P1/P2 | Restant, en cours | – | Agenda, Historique, Journal, Plan |
| F06 Mouvements : acquisitions répétées | P1/P2 | Restant, en cours | – | Sélection de mouvements, Composition, éditeurs de format |
| F07 Ma bibliothèque : frappe et sauvegardes | P2 | Restant, en cours | – | Bibliothèque personnelle |
| F08 Bibliothèques et envoi | P2 | Restant, en cours | – | Bibliothèque installée, envoi |
| F09 Médias et caches sans capacité | P2 | Restant, en cours si possible | – | Catalogue des Mouvements, fiches, Historique (instantanés) |
| F10 Composition et tableaux | P2 | Restant, corrections locales seulement | – | Composition, tableaux de format |
| F11 Noms d'un parcours par `prepare` | P2 | Restant, en cours | – | Départ d'un parcours |
| F12 Administration web | P2 | Restant, suivi séparé | – | `tools/catalogue-admin` |

## Mesures

| Chemin | Avant (banc) | Après (banc) | iPhone |
|---|---|---|---|
| Brouillon, 5 routines | 735 appels, dont 720 SELECT | – | non mesuré |
| Brouillon, 10 routines | 1 405 appels, dont 1 380 SELECT | – | non mesuré |

Les mesures de banc (SQLite sous Node) quantifient le travail ; ce ne sont pas des délais iPhone.

## Points ouverts

À compléter à chaque livraison.

## Vérifications sur iPhone

À compléter à chaque livraison.

## Fichiers et commits

À compléter à chaque livraison.
