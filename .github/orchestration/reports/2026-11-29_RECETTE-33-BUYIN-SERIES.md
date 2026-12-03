# Recette 33 — séries du buy-in et du buy-out rétablies (29/11/2026)

## Identifiant et objectif

Constat de Hermann (recette iPhone du 29/11/2026) : « Exercice Buy In et Buy Out : il fait pouvoir entre un nombre de series, fixes
ou variables, cette fonction était existante avant, je ne sais pas quand elle a été supprimée : - Page : 3 colonnes affichées à la
fois (présentation standard du tableau) - paramètres d'exécution : il faut la ligne du nombre de séries (fixes ou variables), et le
tableau associé. »

## Branche et commit de départ

- Base : `recette/agenda-axe-20261124` @ `f38c1bc49` (lot 30 intégré).
- Branche : `fix/recette-33-buyin-series` (worktree `C:\Dev\KODJO-R29`).

## Constats (historique)

- 14/11/2026 (soir), règle de Hermann : « Pour les exercices en buy in et en buy out, je dois pouvoir ajouter ou supprimer des séries
  dans la composition de séance » — ligne Séries dans la modale, nombre libre (au moins 1).
- 15-16/11/2026 : For time à tableau unique ; le nombre de séries du buy-in et du buy-out = nombre de colonnes S1…, trois visibles à la
  fois ; depuis le 16/11, réglé dans la modale (plus de − / +).
- **25/11/2026, D-604 point (2)** (commit `7d68c994c`, « séquence d'ouverture, modale selon le contexte ») : « For time en buy-in ou
  buy-out : Nombre de répétitions à la place de Séries » — la ligne Séries disparaît de la modale (`forTimeOnce` dans
  `ExecutionParametersSheet`). Le nombre de séries n'étant réglable que là, le bloc restait bloqué à une colonne ; le test d'origine
  (buy-in 2 séries, buy-out 3 séries) avait été conservé, désactivé.
- Attribution : démontrée (ligne de code et test désactivé datés du même lot D-604).
- Le reste de la chaîne n'a pas été touché : report du nombre de la modale vers les colonnes du bloc (`FormatModelScreen`,
  `buyInSeriesCount` / `buyOutSeriesCount`), trois colonnes visibles (`ForTimeBlocks`, `VISIBLE_COLUMNS = 3`), nombre non hérité
  des tours dans la Composition (`inheritsCircuitSeriesCount`).

## Périmètre traité / modifications

- `ExecutionParametersSheet.tsx` : `leanSeriesRow = forTimeSheet || showVariableTable` (tout exercice For time, buy-in et buy-out
  compris, a la ligne Séries — identiques ou variables — et son tableau). `forTimeOnce` supprimé, annoté.
- Rien d'autre dans le code : la page affiche déjà S1…Sn, trois colonnes visibles, défilement au-delà.

## PRESERVE / CHANGE / FORBIDDEN

- PRESERVE : rôle Tour (inchangé) ; pas de Pause, Récupération, Cadence en For time ; page du For time (inchangée) ; AMRAP, EMOM,
  Death by et départs rapides ; primitives natives ; stockage.
- CHANGE : modale d'un buy-in ou buy-out For time — ligne Séries et tableau rétablis.
- FORBIDDEN respecté : aucune primitive remplacée, aucune donnée migrée.

## Classe documentaire

Classe B (demande explicite de Hermann) :
- registre ch. 07, D-604 : point (2) marqué remplacé, annotation datée avec la citation ;
- `docs/KODJO-Formats-entrainement-2026-11-02.md` : deux formulations « Nombre de répétitions à la place de Séries » marquées
  remplacées (texte d'origine conservé).

## Preuves et tests

- `npx tsc --noEmit` : aucune erreur.
- Test réactivé : `FormatModelScreen.c3.test.tsx` « (e) buy-in à 2 séries, buy-out à 3 » — page S1-S2 / S1-S3, valeurs conservées et
  retrouvées à la réouverture.
- Tests mis à jour (annotés, ancienne attente en commentaire) : `ExecutionParametersSheet.format0711.test.tsx` (buy-out : ligne
  Séries présente) ; `FormatModelScreen.c3.test.tsx` (premier mouvement en buy-in : ligne Séries présente).
- Suite complète : voir le message de livraison.
- Jest ne prouve pas le rendu sur iPhone.

## Hypothèses et éléments non traités (À CLARIFIER)

- La maquette `11312:19895` (buy-in avec Nombre de répétitions) reste en l'état dans Figma : non modifiée.
- Sur la page, le nombre de séries est commun au bloc (colonnes), alors que dans la Composition chaque exercice du bloc garde le sien
  (recette du 14/11, m2) : comportement antérieur, non modifié.

## Vérifications restant à faire sur iPhone

For time avec un buy-in : modale du buy-in — ligne Séries « 1 série identique » ; passer à 4 séries, puis Variables : tableau de 4
lignes ; ✓ : la page affiche S1…S4, trois colonnes visibles, triangle de défilement. Même essai au buy-out, puis depuis la carte de
la Composition.

## Commit final et état Git

Renseignés dans le message de livraison.
