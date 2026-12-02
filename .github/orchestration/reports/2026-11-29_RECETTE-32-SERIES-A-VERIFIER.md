# Recette 32 — séries recopiées « à vérifier » à l'entrée en alternance (29/11/2026)

## Identifiant et objectif

Constat de Hermann (recette iPhone du 29/11/2026, captures « Modifier une séance » / modale Bird-dog) : « Un exercice libre bird-dog, 12
répétitions, ajouté à un circuit Progression de 3 tours alternés : des répétitions identiques sont ajoutées, mais pas affichées dans la
modale. Il manque le tableau des séries variables avec les trois valeurs avec un statut "à vérifier". »

Arbitrage du même jour (trois questions posées par Claude, réponses recommandées retenues) :

- portée : tout Circuit alterné (Progression, Renforcement, À l'échec en alternance, Circuit libre) ;
- statut : toutes les valeurs, levé au ✓ de la modale (✕ le laisse) ;
- enregistrement : composition en cours seulement, rien n'est enregistré avec la séance.

## Branche et commit de départ

- Base : `recette/agenda-axe-20261124` @ `0e6b4c6e4` (lot 29, carte à deux lignes intégrée).
- Branche : `fix/recette-32-series-a-verifier` (worktree `C:\Dev\KODJO-R29`).

## Constats (diagnostic)

1. L'adaptation à l'entrée d'un Circuit alterné (`adaptExercise`) recopie la dernière série jusqu'à N ; une série identique reste
   « identiques » avec `count = N` (la carte affichait alors « 3 × 12 rép. »).
2. La modale d'un exercice de départ rapide (D-604) n'affiche que Mode, Charge, De chaque côté et Cadence : la ligne Séries et son
   tableau n'existaient que pour le Superset (`quickSeriesTable`). Même des séries variables y étaient donc masquées.
3. Aucun statut « à vérifier » n'existait pour les séries (seulement pour les phases, `phasesToVerify`).

## Périmètre traité

- `circuit.ts` : `adaptEnteringExercise(exercise, N)` = `adaptExercise` puis, si des séries ont été recopiées (N supérieur au nombre de
  séries, hors EMOM simple), séries variables (une ligne par tour, mêmes valeurs) et marque `seriesToVerify`. Appelée à l'entrée dans
  un Circuit alterné (ancien modèle `enterCircuit`, disposition générale `settleLayoutCircuitMembership`) et au passage en alternance
  (`applyNatureChange`, conversion confirmée de la disposition générale). Le changement du nombre de tours d'un Circuit déjà alterné
  garde `adaptExercise` seul.
- `SessionDraft.ts` : champ de brouillon `seriesToVerify?: true` (ni persisté ni comparé, comme `profileDefaultsPending`) et
  `withSeriesVerified`.
- `compositionPresentation.ts` : la marque rend la synthèse « Paramètre à vérifier » (orange), comme les phases à vérifier ; « à
  compléter » prime toujours.
- `useMovementExerciseIntake.tsx` : la modale de la Composition reçoit `seriesToVerify` ; le ✓ lève la marque.
- `ExecutionParametersSheet.tsx` : départ rapide en séries variables — ligne Séries et tableau affichés (comme `leanSeriesRow` des
  formats) ; Renforcement en séries variables : pas de ligne « Nombre de séries » en plus ; valeurs de la colonne Objectif sur fond
  orange (`KeyboardField.toVerify`) pendant toute l'ouverture si la marque est présente. Ces lignes ne s'affichent que dans la modale
  ouverte depuis la Composition (`quickVariableTable`, passé par `useMovementExerciseIntake`) : depuis l'écran du format, D-604 reste
  appliqué tel quel (le tableau est porté par l'écran du format) — constaté par deux tests existants de l'écran du format qui
  échouaient sans cette restriction.

## PRESERVE / CHANGE / FORBIDDEN

- PRESERVE : stockage et migrations (aucun fichier `data/`) ; calculs de durée ; gestes ; primitives natives (aucune remplacée) ;
  EMOM simple ; changement du nombre de tours ; réserve de Circuit ; modale hors départ rapide (inchangée hors couleur des valeurs).
- CHANGE : forme des séries à l'entrée en alternance (identiques → variables quand des séries sont recopiées) ; marque de brouillon ;
  affichage de la modale des départs rapides en séries variables ; carte « Paramètre à vérifier ».
- FORBIDDEN respecté : rien n'est enregistré ; aucune primitive remplacée.

## Classe documentaire

Classe B (évolution validée par la demande et l'arbitrage de Hermann) : registre ch. 07, ligne D-604, annotation datée (règle, portée,
hors règle). Formats § 9.7 : non modifié (le registre porte le complément ; la phrase « Charge et De chaque côté » est marquée
complétée dans D-604).

## Preuves et tests

- `npx tsc --noEmit` : aucune erreur.
- Nouveau : `src/features/sessions/__tests__/seriesToVerify.recette2911.test.tsx` (10 tests) — 1 × 12 entré à 3 tours → 12 · 12 · 12
  variables marqués ; aucune marque sans recopie ; EMOM sans marque ; ancien modèle et passage en alternance ; marque levée par ✓ et
  jamais comparée ; carte « Paramètre à vérifier » puis « 3 × 12 · 12 · 12 rép. » ; modale Progression / Renforcement / À l'échec en
  variables : ligne Séries et trois valeurs, pas de « Nombre de séries » ; valeurs orange avec la marque, normales sans.
- Tests existants mis à jour (annotés, ancienne attente conservée en commentaire) : `circuit.test.ts` — « Tours → Séries sans perte »
  et « entrée en Séries sans perte » attendent désormais des séries variables marquées.
- Suite complète `npx jest -w 1 --workerIdleMemoryLimit=800MB` : voir le message de livraison (échecs antérieurs connus, sans lien :
  CompositionScreen réhydratation, ExerciseScreen × 3, PRE-8 E.7, PRE4-1.1/AC25 jetons).
- Jest ne prouve pas le rendu sur iPhone.

## Hypothèses et éléments non traités (À CLARIFIER)

- Augmenter le nombre de tours d'un Circuit déjà alterné recopie aussi des séries : non marqué (hors du cas cité).
- La page d'un format (appui sur la ligne « N tours alternés ») ouvre la même modale sans la marque : valeurs non orange depuis cette
  page, et son ✓ ne lève pas la marque.
- VoiceOver n'annonce pas « à vérifier » sur les valeurs (comme pour les phases).
- La carte Bird-dog de la capture affiche « 3 × 2 rép. » : non expliqué par le constat (valeur saisie 2 ?) — à confirmer.

## Vérifications restant à faire sur iPhone

Ajouter un exercice libre 1 × 12 à la Progression de 3 tours alternés : carte orange « Paramètre à vérifier » ; modale : ligne Séries
« 3 séries variables » grisée et tableau 12 · 12 · 12 en orange ; ✓ : carte « 3 × 12 · 12 · 12 rép. » ; ✕ : carte toujours orange.
Même essai dans un Renforcement alterné et dans un Circuit libre alterné.

## Commit final et état Git

Renseignés dans le message de livraison.
