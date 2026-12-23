# Composant de fondu commun, passe 2 : tous les écrans (06/12/2026)

## Identifiant et objectif

Demande de Hermann (06/12/2026) : « oui, fais les tous. » (passe 2 du fondu commun, après la passe 1 `e2d555282`, rapport `2026-12-06_FONDU-COMPOSANT-COMMUN-PASSE-1.md`). Règle : « rien ne doit jamais se faire brusquement mais toujours en fondu […] pour toute la solution ».

## Branche et commit de départ

`recette/agenda-axe-20261124` @ `e2d555282`. Aucune fusion, aucun rebase, aucun push.

## Méthode

Un outil de repérage (hors dépôt) liste, fichier par fichier, chaque élément (`View`, `Text`, `Pressable`) monté sous une condition, avec sa condition et son `testID`. Chaque site est lu et retenu seulement s'il apparaît ou disparaît pendant l'usage (geste, saisie, choix, chargement, erreur). L'élément devient `FadeView` / `FadeText` / `FadePressable` (fondu porté par l'élément, mise en page inchangée). Un composant isolé qui apparaît (tableau, ligne) est enveloppé dans `Fade`.

Non retenus : variantes fixées à l'ouverture (icône, séparateur, ligne selon le type ou la nature) ; zones de touche invisibles (boucliers) ; actions révélées par le glissement d'une carte (elles suivent le doigt) ; textes des étapes de l'exécution et anneaux (ils ont déjà leur fondu de fin et de début d'étape, décision du 12/11) ; listes longues (une carte par mouvement ou séance : pas de fondu par carte, pour ne pas ralentir les listes).

## Sites passés en fondu (100 éléments, 36 fichiers)

| Zone | Éléments |
|---|---|
| Feuille des paramètres | tableau uniforme et « Chaque série » ; tableau des séries variables ; tableau des phases ; objectif de répétitions ; en-tête et case de cible selon le mode ; messages (durée refusée, maximum, EMOM, cycle des phases) |
| Exécution | Fin de séance : photo, destinataires, commentaire trop long, erreur ; erreur d'enregistrement ; boutons lecture / pause des vidéos |
| Bibliothèque | chargement d'un catalogue : comparaison, acceptation, message, invalide |
| Mouvement | aide au nom, description, assistant de nom, erreur ; médias : message et bouton d'autorisation ; erreur de chargement |
| Catalogue des mouvements | rail de formation d'une famille, erreurs, chargement, aucun résultat (liste et grille) ; zone des mouvements figés de la sélection |
| Agenda, Planifier, Journal | carte dépliée, erreurs, semaine vide, aucun résultat, case touchée ; Planifier : nom manquant ou pris, séances indisponibles, répétition et jours, cycle trop long, erreur ; sélection et filtre des routines vides |
| Profil, Programmes | messages du Profil ; confidentialité ; erreurs et aucun résultat ; date de fin, rappel d'enregistrement |
| Fenêtres de choix | Zones, Catégories, Labels : erreurs, avis, formulaire d'ajout, doublon, modification ; confirmation de suppression |
| Séances | nom déjà pris ; Exercice libre : croix, mouvements figés, aucun résultat ; carte de séance dépliée ; erreurs et aucun résultat du catalogue ; panneau de nature d'un Circuit ; réessai après erreur |

## Règle remplacée

PRE4-Q41 (feuille des paramètres : « aucune opacité animée », révélation par le bas seulement) est remplacée pour les apparitions par la règle générale du 06/12/2026 (« toujours en fondu », « pour toute la solution »). La révélation par le bas des lignes de la feuille est inchangée. Test annoté, attendu d'origine conservé.

## Non traité

- Éléments conditionnels qui ne sont ni `View`, ni `Text`, ni `Pressable` en tête (fragments de plusieurs lignes, composants maison) : la plupart des lignes de la feuille des paramètres apparaissent déjà par la révélation par le bas (`SheetMotionView`). Les autres fragments restent à passer : envelopper plusieurs lignes dans un même cadre changerait leurs écarts.
- Affichages conditionnels sur une seule ligne de code : 52 relus ; 7 apparitions passées en fondu (sections dépliées des filtres Mouvements et Séances, coche « déjà fait » d’Avant la séance, ordre de sélection et erreur de Planifier, erreur du choix de programme, erreur de Confidentialité) ; les autres sont des variantes fixes.
- La mise en page ne glisse pas encore quand un élément apparaît (les éléments dessous se décalent d'un coup) : chantier distinct, proposé.

## PRESERVE / CHANGE / FORBIDDEN

| PRESERVE | CHANGE | FORBIDDEN |
|---|---|---|
| Mise en page, styles, `testID`, accessibilité ; ouverture des écrans sans fondu ; révélation par le bas de la feuille ; fondus d'étape de l'exécution | Apparition / disparition en fondu des sites listés | Fusion, rebase, reset, push, stash ; enveloppe autour de plusieurs lignes |

## Preuves et tests

- `npx tsc --noEmit -p .` : 0 erreur. ESLint : imports `Text` devenus inutiles retirés ; aucune nouvelle erreur.
- Tests de toute l’application, par dossier (séances ; activités ; exécution et Bibliothèque ; Agenda, Profil, Programmes, choix et autres ; composants partagés, routes, domaine, infrastructure) : 26 tests en échec, tous préexistants (15 séances, 11 composants partagés et fenêtre des formats D-605), aucun nouveau. Suites des derniers fichiers convertis relancées : 342 verts.
- Test PRE4-Q41 de la feuille annoté (règle remplacée, voir plus haut).
- Jest ne joue pas les fondus : il prouve que rien n'est cassé, pas le rendu.

## Vérifications restant à faire sur iPhone

1. Feuille d'un exercice : basculer Identiques / Variables ; changer le mode ; message EMOM.
2. Planifier : activer la répétition, choisir la semaine ; nom déjà pris.
3. Fenêtre des Zones / Catégories : ajouter, doublon.
4. Fin de séance : ajouter une photo.
5. Catalogue des mouvements : rechercher sans résultat.

## Synchronisation code / documentation

Classe B (décision de Hermann) : règle du fondu appliquée ; PRE4-Q41 remplacée pour les apparitions. À reporter dans la documentation normative avec la règle générale : à reporter, non appliqué.

## Fichiers modifiés

Voir `git show --stat` du commit de livraison.

## Commit final et état Git

Commit dédié sur `recette/agenda-axe-20261124`, non poussé, aucune fusion. Hash donné dans le compte rendu.
