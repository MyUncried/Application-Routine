# Recette du 25/12/2026 — Paliers, rattachement, frise, repos (branche `fix/recette-2512-paliers`)

Base : `origin/integration/fortime-programmes-20261211` @ `f9c192368`. Sources normatives : registre ch. 07 (D-633, D-635, D-711, D-713) sur
`origin/docs/programmes-paliers-reconciliation-20261210` @ `f8dd2f340`, absente de la branche : correction **préparée, non appliquée** dans
`integration-documentaire-registre.patch` (`git apply --cached --check` sur un index temporaire de cette branche : OK). Le patch du lot 6
(`_bmad-output/programmes-lot6-repetition-jours/integration-documentaire-planification-suivie.patch`) ne s'applique plus à cette tête
(préparé pour `93a12b618`) : à reprendre avant le nôtre, indépendant (autres lignes de D-713).

## Écarts traités

| Écart | Demande de Hermann (verbatim) | Comportement | Classe |
|---|---|---|---|
| H | « Écran Paliers, paramètre Répétition, clavier ouvert : appuyer sur l'unité affiche les options jour et semaine mais il faut retirer le cadre englobant et le texte distance, conserver les deux options chacune dans un cadre de même largeur mais ajustée au minimum, et centrés horizontalement sur l'écran. » | Liste des unités sans cadre ni libellé (`unitMenu.bare`, barre du clavier partagée) ; cadres de la largeur du plus long libellé, centrés. Autres écrans inchangés. | B — D-713 annoté + complément |
| I | « écran Paliers, sélection du paramètre Répétition : la ligne jour devrait être sélectionnée par défaut en même temps. » | « Paramètres suivis » : cocher Répétition coche aussi Grille des séances (ligne « Jours ») ; chacune reste décochable seule. | B — complément D-713 |
| d711-ajout-cycle-v2 | « La frise montre le palier. La description de la routine sous la frise ne le montre pas, la routine ne le montre pas, l'écran des paliers le montre car les paliers ont été créés. » | Synthèse des paliers (carte sous la frise, ligne « Paliers » de la planification) lue avec les phases du brouillon, comme la frise et la fenêtre Paliers. Rien d'écrit avant la coche. | A — D-711 (« la nouvelle charge reçoit un palier ») |
| M | « Rattacher une routine plus courte qui n'a pas de palier : la routine ne dure pas tout le programme, pas de paliers sur la frise, 2 paliers déjà existants affichés dans le cadre de la routine, mais aucune ligne palier quand on ouvre la routine. » | Source de vérité : les paliers enregistrés de la routine (une routine détachée garde ses paliers, D-635). La frise projette désormais ceux d'une routine rattachée dans la modale (lue dans ce programme), comme la carte. | A — D-635, D-703 |
| M2 | « Oui, la croix d'un programme doit annuler tout ce qui a été fait depuis l'ouverture du programme. » | Routine rattachée dans la modale : ouverte déjà rattachée à ce programme (ligne « Paliers »), telle qu'elle sera ; instantané (routine, paliers) pris au rattachement ; modifiée depuis : « Enregistrer » actif, la croix confirmée la rétablit, la coche la garde. Nouveau programme : d'abord enregistré (supprimé par la croix), comme pour « + Planifier ». | B — D-633 précisé (patch) ; remplace la contre-recette du 23/11 (l) « la croix ne l'annule pas » |
| M3 | « Oui il faut l'étendre, il n'y a pas d'exception. » | Programme en cycles : routine existante rattachée, même plus courte, étendue à tout le programme — fin « Fin du programme », début « Début de Charge 1 » s'il est à venir, sinon aujourd'hui ; début déjà passé ou routine commencée : début gardé. Aperçu dans la modale (frise, routine ouverte), écrit à la coche. Routine sans répétition : inchangée (interprétation, à arbitrer). | B — D-711 point 7 remplacé (patch) |
| L | « l'écran est tronqué, on ne voit plus les phases en entier, le control segmenté coupe les vues. Le contenu de l'écran ne doit pas défiler si tout le contenu tient sur l'écran. » | (1) Tout tient : ni défilement, ni rebond, ni hauteur minimale. (2) La page n'ajuste sa réserve au clavier qu'au premier plan (clavier d'une feuille posée dessus : plus de défilement de la page). | (1) B — D-633 complément, remplace la règle du 19/12/2026 ; (2) D |
| cycles-repos-perso-v2 | « L'unité Semaine affiche aussi un multiple de 10 jours » (attendu : « la roulette ne propose que tous les 10, 20, 30… jours ») | Cycles en période personnalisée : « Autre » en jours seulement (unité « semaines » retirée), symétrique du point 227. | B — D-711 précisé |

## Non traité (questions)

- K (« il n'y a pas de bouton enregistrer ») : non reproduit (parcours rejoué en test : bouton présent). Cause non démontrée.
- [Question levée le 25/12/2026 — voir M2 ci-dessus.] M, routine ouverte : une routine rattachée dans la modale (programme non enregistré) s'ouvrait sans programme, donc sans ligne « Paliers ».
- [Question levée le 25/12/2026 — voir M3 ci-dessus.] M, « la routine ne dure pas tout le programme » : rattachement d'une routine existante à un programme en cycles.
