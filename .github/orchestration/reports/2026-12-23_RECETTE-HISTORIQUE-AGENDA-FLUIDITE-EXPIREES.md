# Recette Historique et Agenda : défilement, photos, séances expirées — 23/12/2026

## Mission
- Identifiant : RECETTE-HISTORIQUE-AGENDA-FLUIDITE-EXPIREES. Demande de Hermann (verbatim) : « Le défilement est saccadé, et les photos mettent du temps à s'afficher. Par ailleurs toutes les photos ne s'affichent pas, et le statut ne me semble pas toujours correcte. Je vois de très nombreuses séances expirées dans l'historique, et de mémoire il n'y en n'a jamais eu autant ».
- Branche `claude/zealous-feynman-kv9ge9`, départ `5a8c5f000`. Sources : trois captures, une vidéo de 8 s, code.
- Périmètre demandé et traité : ces constats, dans les deux listes. Non traité : voir plus bas.

## Constats et corrections
| Constat | Cause | Correction |
|---|---|---|
| Défilement saccadé | Pendant une lecture, chaque événement de défilement redemandait des semaines (5 lectures pour 5 événements en test), jusqu'à 52 semaines dessinées d'un coup. Défaut antérieur aux nouvelles cartes, aggravé par leurs photos | Une demande à la fois ; jours ajoutés un par image ; un jour dont le contenu n'a pas changé n'est plus redessiné |
| Photos lentes, liste qui change | Vidéo : pendant environ 1,5 s, seules les séances déjà faites s'affichaient (« Demain »), puis la liste sautait à « Aujourd'hui » | Dernière lecture du catalogue reprise à l'ouverture ; aucune liste partielle |
| Photos absentes | La lecture de l'instantané d'une séance exécutée ignorait ses photos (les anciennes cartes n'en montraient pas) | Photos de l'instantané, sinon du catalogue |
| Expirées trop nombreuses | Reproduit : passer une routine de « lundi » à « tous les jours » créait après coup les jours passés (14 en seize jours), aussitôt expirés. Défaut antérieur ; D-714 les regroupe dans l'Historique | Une modification ne crée plus de créneau déjà expiré jamais prévu |

## Contrôle code / documentation
- Classe A pour les expirées (D-540 : le passé expiré n'est pas modifié par un changement de la routine), classe D pour le défilement et le chargement ; DSF Agenda complété. Le patch du registre de la livraison précédente reste préparé, non appliqué.

## Preuves et tests
- `tsc` : aucune erreur ; ESLint des fichiers modifiés : aucune alerte. Suites planning, programmes et `app/` : 789 PASS, 1 ignoré, 10 FAIL, tous dans `formatsWindowRoute.test.tsx`, déjà en échec sur `c5b9a4b74`.
- Garde-fou du défilement retiré : le test échoue (5 lectures) ; rétabli : 1 lecture.
- Attente modifiée : `occurrenceModification.test.ts` comptait un créneau inventé (6 août), non justifié par son commentaire.
- Suite complète non relancée (dernier passage complet : livraison `5a8c5f000`).

## Hypothèses non démontrées
- Part des expirées inventées : mesurée ensuite, voir « Complément ».
- Fluidité réelle : aucune mesure sur iPhone ; Metro en mode développement ralentit aussi l'application.
- Photos dont le fichier n'existe plus : vignette « Libre ».

## Non corrigé
- Créneaux inventés déjà présents : la correction ne vaut que pour les modifications à venir. Aucun nettoyage sans accord : rien ne les distingue avec certitude des séances manquées sans examiner la base.
- Statut : aucune erreur de calcul trouvée sur les captures ; à rattraper et à venir partagent le même bouton bleu, le cadre rouge qui les distinguait (D-599) ayant disparu de la maquette.
- Modifications du passé par le programme (dates, repos) : non examinées en détail.

## À vérifier sur iPhone
Défilement long des deux listes ; ouverture depuis un autre onglet ; photos des séances faites ; « Aujourd'hui » ; modification de la répétition d'une routine puis lecture de l'Historique.

## Fichiers modifiés
`CalendarWeekScreen.tsx`, `PlanningService.ts`, `sessionCatalogueProjection.ts`, `sameValue.ts` (nouveau), tests associés, DSF Agenda, ce rapport.

## Commit final et état Git
Commit contenant ce rapport ; hash et état donnés au compte rendu.

## Complément — copie de la base de Hermann (export du 23/12/2026, 19 h 54)
Lecture seule sur une copie hors dépôt, avec le calcul réel de l'Historique (fuseau Europe/Paris) ; test de mesure temporaire supprimé.

- 1 159 cartes : 985 séances lancées (129 terminées, 128 partielles, 728 arrêtées) et **174 expirées**, du 21/11 au 23/12.
- Expirées : **14 fausses** (date antérieure à la création de leur routine), dont 9 d'une seule routine, créée le 30/11 avec un début au 21/11 ; **12 indéterminées** (antérieures à la dernière modification, sans créneau figé) ; **148 prévues et non faites**. Les fausses expirées ne sont donc pas la cause principale du nombre affiché.
- Photos : 255 séances exécutées entre le 17/11 et le 02/12 ont un instantané sans photo ; leurs mouvements en ont une aujourd'hui. Avec le correctif, 730 cartes ont une photo par l'instantané, 1 par le catalogue, **254 restent sans photo** (séances supprimées du catalogue, sauf une).
- Statuts : aucune séance sans statut final. Aucune comparaison avec le déroulé réel de chaque séance.

Changement d'explication : l'Historique remonte désormais dans le passé au défilement, alors que l'ancien continuait vers les semaines suivantes. Cette différence de période, introduite par `5a8c5f000`, est la cause principale des expirées visibles.

### À clarifier (rien n'est développé)
- Expirées dans l'Historique : masquées par défaut avec un filtre, ou visibles (D-714 actuelle).
- Créer ou dupliquer une routine avec une date de début passée produit encore des créneaux expirés : aucune règle trouvée ; la duplication reprend la date de début d'origine.
- Photo actuelle du mouvement quand l'instantané n'en a pas.
- Suppression des 14 fausses expirées.
