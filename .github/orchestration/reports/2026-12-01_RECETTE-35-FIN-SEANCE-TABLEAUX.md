# Recette 35 — Séance terminée, exercice libre, Composition, Déroulé, écran avant séance (01/12/2026)

## Identifiant et objectif

Recette iPhone de Hermann, cahier de recette (artefact `DYbwwvFJZPq2HHKm2W8dAy`, collection `results`), relu le 01/12/2026 :
« les tests sont réalisés jusqu'au lot 31 inclut », puis « le lot 32 est réalisé aussi ».
Objectif : corriger les tests KO et les nouveaux constats (I, j, h, i, k, l, j bis) du 01/12/2026.

## Branche et commit de départ

- Base : `recette/agenda-axe-20261124` @ `f3bccdc01` (recette 34 intégrée).
- Branche : `fix/recette-35-fin-seance-tableaux` (worktree `C:\Dev\KODJO-R29`).
- Travail réparti entre cinq sous-agents sur des fichiers disjoints, intégré et vérifié dans la session principale.

## Périmètre demandé / traité

| Point | Constat (citation abrégée) | Traitement | Cause |
|---|---|---|---|
| r34-libre-recherche (KO) | « Recherche d'un mouvement puis sa sélection à partir des résultats : ouvre une modale "Choisir ou créer un mouvement" » | Toucher d'un résultat pendant une recherche : choisit le mouvement et ouvre la page ; Entrée : « un seul résultat » = un seul mouvement trouvé (`rankMovements`), plus le nombre de cartes d'une pile de variantes | Plausible : le toucher ne faisait que choisir, puis « Terminé » du clavier déclenchait `submitName` ; démontrée pour la pile de variantes |
| j bis | « exercice libre … cliquer sur la photo doit ouvrir la fiche du mouvement » | `freeMovement.onPhotoPress` → `/movement-sheet` (même route que la page d'un format) | Démontrée (aucun rappel) |
| h + d578-repetitions (KO) | Séance terminée : seules les valeurs saisies sont modifiables ; valeur modifiée enregistrée | `isEditableCell` : répétitions modifiables seulement si saisies dans une modale ; séries validées en lecture seule (cadre en pointillés) ; seules les valeurs saisies prennent la correction | Scénario 2 (« non conservée ») **non reproduit** : bout en bout sur SQLite réelle, 7 → 5 bien enregistré. Hypothèse : le champ modifié était celui d'une série validée (modifiable avant ce lot), ou le récapitulatif sous le voile montre la saisie initiale |
| i | Déroulé : buy-in / buy-out plus larges que les tours | `formatTimeline.ts` For time : `weight` 2,5 → 1 | Démontrée |
| j | Réactiver « Ne plus afficher cet écran » dans le paramétrage de la séance | Groupe « Séance » dans la modale Guidage sonore, interrupteur « Afficher l'écran de démarrage de séance » (séance enregistrée seulement), appliqué par Valider ; masquage « en attente » relevé au lancement suivant (`resolvedDismissal`) | — |
| d582-recuperation (KO) | Sablier non aligné avec le texte | `OccurrenceCard.tsx` : durée et sablier centrés comme l'icône ⫽ | Démontrée (règle D-582 : bas du sablier sur la ligne de base) |
| k | Bords du cadre de cycle discontinus | `EnvelopeFrame` (`CompositionScreen.tsx`) : débord compté depuis la colonne de la séquence (carte : 10 au lieu de 6) | Démontrée (test échouant avant correction) |
| I | For time rouvert, un mouvement supprimé, nombre de tours inchangé | `formatReedit.ts` : un For time réduit à un mouvement garde son circuit, qui reprend tours, repos et temps limite | Démontrée (test échouant avant correction) |
| r30-echec-charge (KO) | « toucher 12 kg ne permet pas de le modifier » | **Non corrigé** : aucun défaut trouvé (modale ouverte depuis la vraie page À l'échec, séries identiques et variables) ; 3 tests de verrouillage ajoutés | Indéterminée : bundle périmé, ou « 12 kg » de la page du format plutôt que de la modale |
| l | Suivant / Précédent : par ligne puis par colonne | **Non modifié** : l'ordre de la modale est déjà ligne par ligne (D-434, `keyboardFieldOrder`), test ajouté ; la page d'un format (`FormatTables.tsx`) aussi | Indéterminée : écran et tableau à préciser |
| r32-* (« je ne comprends pas le test ») | Lot 30, séries recopiées « à vérifier » | Énoncés reformulés dans le cahier (voir livraison) | — |

## PRESERVE / CHANGE / FORBIDDEN

- PRESERVE : primitives natives (interrupteur natif, clavier, feuilles) ; création d'un mouvement par un nom inexistant (test « Pomp ») ; toucher sans recherche (choisit seulement) ; arbitrage du 28/11 (valeur de toutes les séries affichées écrite à l'Enregistrer) ; réglage global du Profil ; couleurs et légende du Déroulé ; autres formats que For time pour le point I.
- CHANGE : points ci-dessus.
- FORBIDDEN respecté : aucune primitive remplacée ; aucune migration de données.

## Classe documentaire

- Classe B : h, i, j, sablier — registre ch07 nouvelle ligne **D-610** (citations, règles, formulations remplacées) ; ch13 CE-FMT-02 annoté ; document Formats §15 règle 4 annoté.
- Classe A : recherche/photo de l'exercice libre, cadre de cycle, nombre de tours du For time.
- Non appliqué : la DSF de l'écran avant séance et la décision de fin de séance renumérotée D-613 sont sur la branche de documentation `docs/planification-grille-creneaux` (collision de numéros D-577/D-578/D-582 avec le registre de cette branche) ; l'entrée D-610 les cite.

## Preuves et tests

- `npx tsc --noEmit` et Jest complet : voir le message de livraison.
- Nouveaux tests : `formatTimeline.recette0112.test.ts` (1), `SessionGuidanceSheet.startScreen.test.tsx` (6), `endSession.forTimeValeurs.test.tsx` (scénarios 1 et 2, circuit Pause puis Arrêt), `ExecutionParametersSheet.recette0112.test.tsx` (3), `FreeExerciseScreen.d608` (+3), `FormatModelScreen.c3` (+1), `CompositionScreen.b4b` (+1).
- Tests mis à jour (ancienne attente en commentaire daté) : `endSession.d578`, `endSession.repetitionsDone` (séries validées non corrigées : [12, 12]), `OccurrenceCardComposition` (sablier centré), `CompositionScreen.b4b` (débord −10).
- Jest ne prouve pas le rendu ni le toucher sur iPhone.

## Hypothèses et éléments non traités (À CLARIFIER)

- d578 scénario 2 : cause non démontrée ; refaire le test après ce lot.
- r30-echec-charge : endroit exact touché à préciser.
- l : écran et tableau à préciser (capture).
- j : masquage possible aussi depuis la modale ; le réglage du Profil prévaut.
- I : le même cas (un seul mouvement restant) pourrait toucher le Superset ou l'AMRAP — non cité, non modifié.
- AMRAP « Max » : une valeur saisie après Suivant n'a pas de `partialKey` — à contrôler sur iPhone.

## Vérifications restant à faire sur iPhone

1. Exercice libre : rechercher, toucher un résultat → page des paramètres, sans « Choisir ou créer un mouvement » ; photo de la page → fiche du mouvement.
2. Séance terminée (For time) : tour validé → valeur en lecture seule ; tour arrêté et saisi → modifiable, valeur conservée.
3. Déroulé For time : buy-in, tours, buy-out de même largeur.
4. Écran avant séance masqué → Composition › réglages › « Afficher l'écran de démarrage de séance » → l'écran revient.
5. Carte d'exercice : sablier centré sur la ligne.
6. Ajout d'un cycle (circuit + carte) : contour continu.
7. For time rouvert, un mouvement supprimé, tours modifiés, enregistré : nouveau nombre de tours.

## Commit final et état Git

Renseignés dans le message de livraison.
