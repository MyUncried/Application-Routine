# Carrousel des programmes, mêmes blocs pour tous — 24/12/2026

## Mission

- **Identifiant** : CARROUSEL-MEMES-BLOCS.
- **Demande de Hermann, textuelle** :

> « Écran catalogue des programmes carrousel : - l'écran doit toujours présenter les mêmes informations, dans les mêmes blocs sur le programme ait ou pas commencé. S'il n'y a aucune séance planifiée, écrire : aucune séance planifiée (ce qui ne devrait pas exister) - tous les blocs d'information doivent apparaître à l'écran. - rapprocher le nom du programme de la photo - mettre en pastille en bas à gauche le nombre de semaine en cours (semaine x sur y) - mettre le nombre de semaine sur la deuxième ligne après les dates, séparée par un point. »

- **Demandes reçues pendant la mission, textuelles** :

> « Le suivi de la douleur est déjà dans les indicateurs, retire le symbole en haut à droite de la photo » — « Les symboles de de calendrier dans le cadre de la prochaine séance et des réglages dans le cadre de la gestion du programme sont trop petits, leur donner une vraie taille standard pour ce type de symbole » — « Les deux chevrons à droite doivent être alignés et être de vrais chevrons tel qu'on en utilise déjà dans l'application »

> « Il manque l'information du type de programme, à mettre en bas à gauche de la photo, écrit en blanc »

- **Départ** : `claude/zealous-feynman-kv9ge9` à `0410c6beb`, avancée sans conflit sur `origin/integration/fortime-programmes-20261211` (`fed625cb1`), qui la contenait déjà et porte le carrousel.
- **Périmètre demandé et traité** : la carte du carrousel, les cinq points et les quatre demandes suivantes. La liste, la bascule et la zone de contexte ne changent pas.

## Constats

- La carte avait une hauteur imposée et coupait ce qui dépassait. Calcul, pour un écran de 874 : environ 575 points demandés avec la photo de 190. La capture de Hermann (19:31, version précédente) le confirme : carte de 528 points, bouton du bas coupé. Avec la correction, la photo y ferait environ 170.
- Même capture : « 0 / 34 séanc… » coupé. Le bloc des séances est élargi, et le texte se réduit au besoin.
- Le bloc « Prochaine séance » disparaissait sans séance à venir ; la semaine et les colonnes disparaissaient avant le début.

## Modifications

- `ProgramActiveCarousel.tsx` : blocs toujours présents, pastille « Semaine x sur y », durée après les dates, nom à 8 de la photo, photo à hauteur variable, défilement de secours.
- Même fichier : type de programme en blanc sous la pastille de la semaine, dégradé sombre.
- Même fichier : symbole de la douleur retiré de la photo ; calendrier de 24, réglages de 20 ; chevrons « Aller » de l'application, alignés.
- `programCarousel.ts` : huit colonnes, grises sans mesure.
- `frPrograms.ts`, `enPrograms.ts` : « Prochaine séance », « Aucune séance planifiée ».
- Tests de la carte adaptés et complétés.

## Contrôle code / documentation : classe B

- Mis à jour : chapitre 07 (section datée), chapitre 13 (CE-PROG-01).
- **Préparé, non appliqué** : `.github/orchestration/reports/patches/2026-12-24_CARROUSEL-DSF-D721.patch`, pour le DSF du carrousel, présent seulement sur `feat/composition-formats-rail-20261221`. Contrôlé avec `git apply --check` sur un index temporaire.

## Tests

- Carte du carrousel : 12 tests réussis. tsc et ESLint : aucune erreur.
- Suite complète sur le code final (terminée juste après la livraison `6f9ee79b7`) : 714 fichiers, 8 917 tests réussis, 49 ignorés, 1 échec connu et conservé (`ExecutionParametersSheet`, « PRE4-3.8/AC7 — texte agrandi »).
- Passage complet précédent, pendant les retouches : 714 fichiers, 8 916 réussis, 49 ignorés, le même échec.

## Choix à confirmer

1. Avant le début : « Semaine 0 sur y ».
2. Colonnes grises tant qu'il manque des mesures.
3. « Aucune séance planifiée » s'écrit aussi quand toutes les séances d'un programme sont passées.

4. Pastille de la semaine au-dessus du type de programme, les deux étant demandés en bas à gauche.
5. Type inconnu (programmes anciens) : rien n'est écrit.

## À vérifier sur iPhone

Rien n'a été essayé sur iPhone. À regarder : tous les blocs visibles jusqu'au bouton du bas ; hauteur de la photo ; pastille de la semaine sur la photo ; carte d'un programme à venir ; bouton flottant « Créer », qui peut couvrir le bout droit du bouton du bas ; passage d'une carte à l'autre.

## Non traité

- La carte de la liste garde le symbole de la douleur.
- Maquette Figma « PROG 7g » non modifiée.

## Livraison

- Fichiers : ci-dessus. Commit de code : `6f9ee79b7` ; résultat final des tests ajouté dans un commit documentaire. Arbre propre ensuite, aucune pull request.

## Complément : réponses de Hermann (24/12/2026)

> « 1. Oui 2. Pourquoi pas ? Le type de programme et le nombre de semaine où le programme c'est arrêté, sinon rien. 3. Oui »

- Départ : `8ed880944`. Classe B ; chapitres 07 et 13 mis à jour.
- « Semaine 0 sur y » avant le début : validé, inchangé.
- Carte de la liste, programme arrêté avant la fin : « 8/13 sem. », et « arrêté à la semaine 8 sur 13 » pour VoiceOver. Fichiers : `programPresentation.ts`, `ProgramCatalogueCard.tsx`, `frPrograms.ts`, `enPrograms.ts`, `programPresentation.test.ts`.
- Interprétation : l'arrêt concerne les programmes terminés, visibles seulement dans la liste. Un type inconnu y reste « Programme libre » (demande précédente) ; dans le carrousel, rien.
- Tests : écrans concernés seulement, avec l'accord de Hermann (réponse 3) : 13 fichiers, 201 réussis ; tsc et ESLint sans erreur. Suite complète non relancée.
- À vérifier sur iPhone : catalogue des programmes, « Terminés », un programme arrêté avant sa fin.
- Commit : celui qui contient ce complément ; arbre propre ensuite.

## Complément : fusion et spécification du carrousel (24/12/2026)

- À la demande de Hermann, `integration/fortime-programmes-20261211` avancée sans conflit à `58d0c55c6`.
- À la demande de Hermann, correctif de la spécification **appliqué** et poussé sur `feat/composition-formats-rail-20261221` : commit `120c51e99`. [« Préparé, non appliqué » plus haut : remplacé.]
- Documentation seule : aucun test applicable.
