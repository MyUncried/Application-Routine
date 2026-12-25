# D-711 — Cycles avec allègement : une routine sur tout le programme, semaines allégées calculées

Source : `origin/docs/programmes-paliers-reconciliation-20261210` @ `6738d3ce5` (registre ch. 07, D-711 ; D-704, D-705, D-708, D-709). Figma : PROG 18c (15353:27979), 18d (15358:28077), 18e (15358:28412), « P-Planifier une séance — Format en lignes, Semaines allégées » (15353:28310). Décisions de Hermann du 20/12/2026, dont (verbatim, 20/12/2026) :
- « « + » ajoute un cycle : dans ce format, le « + » d'une phase et l'appui long « Ajouter avant / après » ajoutent un cycle entier (Charge N puis Allégée N) ; supprimer une charge supprime aussi son Allégée (règles de fin libre / fin fixe de D-703 appliquées à la durée du cycle). La routine se prolonge, la nouvelle charge reçoit un palier copié du précédent. »
- « Séries, tableaux et tours : séries identiques réduites (4 → 2), tableau de séries variables réduit à ses premières lignes (4 → 2), tours des circuits et des cycles réduits aussi, même arrondi au supérieur, au moins 1. »

Prérequis D-704 (« Cycles avec allègement », « Allégée N ») : livré (`6e72d2a6d`).

## Inventaire

PRESERVE
- Planification « format en lignes » (cadres, lignes, roulettes, séance par créneau, rappel, résumé), hors programme en cycles : inchangée.
- Fenêtre / tiroir Paliers, mode « Par phase », dérivation des passages (D-705, D-708, D-709), « Non atteint ».
- Frise (barres, étiquettes de palier, points de créneaux) hors programme en cycles.
- Moteur d'occurrences (repos intégrés / insérés, exclusions, occurrences commencées ou déplacées).
- Mutations de phases (fin libre / fin fixe, D-703) pour les autres programmes.
- Application d'un palier à une séance (D-707).

CHANGE (programme en cycles seulement)
1. Marque des phases d'un programme en cycles (rôle Charge / Allégée), posée à la création.
2. Planification d'une routine : Début verrouillé (Début de Charge 1, ou aujourd'hui en cours de programme ; heure modifiable), Pendant et Jusqu'au verrouillés sur la fin du programme, phrase grise, ligne « Semaines allégées » (menu natif).
3. Réglage « Semaines allégées » enregistré par routine, daté (semaines à venir seulement).
4. Paliers créés d'office (Par phase, un par charge) ; roulette limitée aux charges ; rappel gris sous le tableau.
5. Séance d'une semaine allégée : séries, tableaux et tours réduits (arrondi supérieur, au moins 1) ; Pause : aucun créneau.
6. « + » / « Ajouter avant / après » : un cycle entier ; suppression d'une charge : avec son Allégée ; palier ajouté pour la nouvelle charge.
7. Frise : trame, pointillés et badge (séries réduites) ; barre coupée reliée par un pointillé (Pause).
8. Synthèse de la routine : mention des semaines allégées.

FORBIDDEN
- Aucune nouvelle modale ni réécriture de composant ; aucun changement hors programme en cycles ; aucune règle non demandée.
- Pas de test de migration dans la recette iPhone.

## Choix techniques (classe D)
- Rôle des phases dans le réglage JSON (`PhaseSetting.cycle`) : aucune migration du programme ; programme en cycles = au moins une phase marquée.
- Réglage de la routine : colonne `routines.deload_json` (migration 072), liste datée `{ from, mode }`.
- Jours allégés dérivés au chargement des routines (comme les jours de repos), jamais enregistrés.

## Interprétations (classe C, à confirmer)
- Programmes « Cycles avec décharge » créés avant ce lot : sans marque, traités comme des programmes libres (aucune migration).
- Changement du réglage : effet à partir d'aujourd'hui ; une semaine allégée déjà commencée suit le nouveau réglage pour ses jours à venir.
- « Début de Charge 1 » affiché même pour la première phase, comme le demandent D-711 et Figma. Ailleurs, la règle de la recette du 17/12/2026 reste en vigueur (début de la première phase affiché « Début du programme »).
- Pendant : grisé, il affiche la durée (« 12 semaines », comme sur Figma) ; Jusqu'au (« Fin ») : « Fin du programme ».
- Cycle inséré en fin fixe (« Ajouter avant / après ») : le cycle le plus court (1 période de charge + l'allégée) est pris sur la phase qui suit si elle garde au moins une période ; sinon, confirmation pour reporter la fin.
- Noms des phases après l'ajout ou la suppression d'un cycle : renumérotés (« Charge N », « Allégée N ») ; un nom changé par l'utilisateur est gardé.
- Suppression demandée sur une Allégée : supprime aussi son cycle entier. Elle n'est proposée que si aucune des deux phases n'a commencé.
- Paramètres suivis par les paliers créés d'office : tous les paramètres éligibles de la séance, sauf « Niveau » (mouvement).
- Frise : la « couleur de la routine » est la couleur du contour de la barre (gris foncé, ou bleu si la routine est sélectionnée), puisque les barres n'ont pas de couleur propre.
- Android : la ligne « Semaines allégées » ouvre la liste du système (repli du menu natif iOS).

## Livraison (20/12/2026)
- Synchronisation code / documentation : **classe A** sur D-711 (registre @ `6738d3ce5`), **classe C** pour les interprétations ci-dessus, **classe D** pour le technique. Aucun document normatif modifié.
- Tests : `deloadVolume.d711`, `deloadCycles.d711`, `occurrencesDeload.d711`, `cycleLevels.d711.persistence`, `PlanningScreen.cycles.d711`, `dayStrip.deload.d711`, `ExecutionService.levels` (cas D-711), `migration072.deload`, ainsi que les suites existantes des fichiers touchés.

## Corrections de recette du 22/12/2026 (cahier « Recette Programmes lot 2 »)
- Point 203, classe A (règle 6, « la nouvelle charge reçoit un palier copié du précédent ») : appliquée dès le brouillon (frise, Paliers),
  sans écriture avant la coche.
- Point 204, classe B. Décision de Hermann (verbatim, réponse du 22/12/2026) : « Les paliers à venir glissent : ils gardent leurs valeurs
  et sont réaffectés à la charge suivante. Exemple : on supprime Charge 2 ; P2 passe sur l'ancienne Charge 3 (renommée Charge 2), P3 sur
  l'ancienne Charge 4, et ainsi de suite. - Le ou les derniers paliers qui se retrouvent sans charge passent en « Non atteint » (D-705) ;
  leurs valeurs sont conservées. - Si un cycle est ajouté ensuite, un palier « Non atteint » faute de charge est réaffecté à la nouvelle
  charge, avant toute copie du palier précédent. - Les paliers franchis et le palier actif ne bougent pas (D-709). »
  Documentation : registre ch. 07, D-711 point 6, mis à jour par Hermann (commit `7eefcc1d3`, branche
  `docs/programmes-paliers-reconciliation-20261210`) ; rien d'autre à propager.
  Choix techniques (classe D) : palier franchi ou actif = palier qui a un passage enregistré (critère de `clearVanishedPhases`) ;
  glissement à l'enregistrement du programme et aperçu sur le brouillon.
- Points 208 et 209, classe D : fermeture de l'écran du programme différée jusqu'à la fin de la transition de retour d'une feuille.
- Point 209 (blocage, suite), classe D : au blocage, seul le contenu du conteneur en fondu de l'écran du programme était invisible et
  inerte (le « + », hors du fondu, restait affiché et actif). Le fondu terminé, le conteneur n'a plus de style animé (opacité 1 portée
  par React). Validé sur iPhone par Hermann : « Plus aucun blocage ».
- Fermeture de l'écran du programme créé depuis un format, classe D (rendu, aucune règle de gestion). Hermann : « Il faut conserver le
  fondu » ; « je ne veux rien voir de l'écran du format des programmes lorsque je ferme l'écran des programmes. Rien. Juste la page des
  catalogues. » La page « Nouveau programme » est posée par-dessus le catalogue (`transparentModal`, au lieu du plein écran qui retirait
  le catalogue de l'affichage et donnait un voile gris) ; à la fermeture, elle devient transparente et se ferme en fondu avec l'écran.
  Validé sur iPhone par Hermann : « la c'est bon ».

## Corrections de recette du 25/12/2026 (points F, G, J, N)
Décisions de Hermann (verbatim, recette du 25/12/2026) :
- F : « Programme, terminer une phase : quand on sélectionne la phase, l'option terminer la phase existe toujours alors qu'on a déjà appuyé sur Terminer la phase. Il faut que l'option soit « Phase terminée manuellement », grisée et inactive »
- G : « popover semaine allégée : remplacer Pause par Aucune séance, même chose pour le texte de synthèse. »
- N : « programme en cycle, appui long sur une phase pour ajouter un cycle : remplacer « une phase » par « un cycle » dans le popover. »
- J : « Programme cycle, semaine allégée en Pause : des séances restent planifiées sur les semaines allégées, visibles sur les différentes vues et dans l'agenda. »

Classement (synchronisation code / documentation) :
- F, classe B : carte de la phase sélectionnée, phase en cours déjà terminée → « Phase terminée manuellement », grisée (couleur grisée des champs de valeur) et inactive. Une phase qui finit d'elle-même cette semaine garde « Terminer la phase » et le message du point 105 (16/12/2026) [« garde « Terminer la phase » » après ce message — remplacé le 25/12/2026, test 718 ; voir ci-dessous]. Réponse de Hermann du 25/12/2026 (« Oui, si la phase est déjà terminée. ») : même option, grisée et inactive, dans le menu de l'appui long (option `disabled` du menu natif). [Interprétation « menu inchangé » — remplacée.] Choix technique (classe D) : marque `terminated` posée par `terminatePhase` dans le réglage du calendrier (JSON), aucune migration.
- Test 718 (25/12/2026), classe B — Hermann : « je termine une phase qui doit se terminer dans la semaine. Lorsque je fais un appui long, le popover affiche toujours l'option de terminer la phase, au lieu de mentionner que le cycle est déjà terminé ». Phase qui finit d'elle-même cette semaine : « Terminer la phase » reste proposé et affiche toujours « La phase se termine déjà dimanche. » (point 105) ; à « OK », la phase reçoit la marque de fin manuelle, sans changer de dates ; carte et appui long montrent ensuite « Phase terminée manuellement », grisée et inactive. Brouillon modifié : message seul, rien d'écrit (A07) [interprétation]. Registre chapitre 07 absent de la branche : à reporter avec le patch `recette-2512-registre07.patch` (préparé, non appliqué).
- G, classe B : libellé « Aucune séance » dans le menu « Semaines allégées » et dans la phrase de synthèse de la planification (« ; semaines allégées : aucune séance ») ; valeur `PAUSE` du modèle inchangée. Réponse de Hermann du 25/12/2026 (« Oui tous les deux pour être cohérent. ») : carte de la routine dans l'écran du programme, « aucune séance pendant les phases Allégée », et rappel de l'écran Paliers, « Semaines allégées : aucune séance. ». [« non modifiés » — remplacé.]
- N, classe B : appui long sur une phase d'un programme en cycles → « Ajouter un cycle avant », « Ajouter un cycle après » ; autres programmes inchangés ; « Supprimer la phase », « Terminer la phase » inchangés.
- J, classe A (règle 5 ci-dessus, « Pause : aucun créneau ») : cause démontrée en test — un programme créé depuis le format est enregistré au « + › Planifier une séance » sans ses phases (`createProgram` sans réglage) ; tant que la coche n'est pas touchée, aucune phase allégée n'est connue en base et les créneaux de la routine sont générés sur les semaines allégées (frise du programme, et toute vue lue avant la coche). Attribution : plausible pour le constat de Hermann ; un créneau resté dans l'Agenda après la coche n'a pas été reproduit (vidéo non consultée). Correction : un programme en cycles est enregistré avec ses phases dès ce « + ». Le moteur d'occurrences (filtre D-711) n'est pas modifié ; création, modification « Pause » et enregistrement du programme vérifiés en base réelle.

Documentation normative : le registre ch. 07 (D-703, D-711) n'existe que sur `docs/programmes-paliers-reconciliation-20261210` (@ `f8dd2f340`). Correction **préparée, non appliquée** : `recette-2512-registre07.patch` (vérifié par `git apply --check --cached` sur un index temporaire de cette branche).
