# Mission D-635 — For time : Pause entre les séries facultative, tableau unique

## Identifiant et objectif
D-635 (11/12/2026). Autoriser la Pause entre les séries en For time à titre facultatif, supprimer le doublon tableau en lignes / tableau en colonnes, représenter l'état « Pause sélectionnée » dans Figma, mettre la documentation à jour.

## Branche et commit de départ
`docs/planification-grille-creneaux`, commit `1ec8d694`.

## Périmètre demandé / traité
Demandé : Figma (écran avec la pause sélectionnée et sa ligne de sélection) et documentation. Traité : idem ; aucun fichier applicatif touché.

## Constats
- L'écran Figma « For time : mouvement en boucle déployé » n'avait que le tableau en colonnes ; le tableau en lignes existe dans l'application développée (capture de Hermann) : doublon avec le tableau en colonnes, le nombre de séries étant le nombre de tours en For time.
- D-604 avait retiré la Pause de la modale du For time.

## Preuves et tests
Aucun test applicable (conception et documentation). Contrôle Figma par relecture structurelle des positions (les captures ne peuvent pas être téléchargées depuis la session).

## Hypothèses non démontrées
- Libellé de la ligne du tableau « Pause — » (valeur saisie : « Pause 30’’ »), à confirmer à la recette.
- Le réordonnancement des séries (poignée du tableau en lignes) disparaît ; la correction se fait en modifiant les valeurs.

## Modifications réalisées
- Figma : `13685:1528` reçoit la ligne « Autres paramètres » (dépliée) avec les sous-lignes « De chaque côté » et « Pause entre les séries » (Sans sélectionné, à droite) ; nouvel écran `14430:1329` : sous-ligne sur Avec (à droite) et « Pause — » sous la charge des tours 1 et 2 (pas sur le dernier).
- Docs : registre ch07 (D-635), référence Formats (modale For time et tableau des champs), contrats d'écran (modale ouverte depuis le tableau).

## Éléments non corrigés ou hors périmètre
- Autres écrans For time (`13677:24309`, `13685:1333`) non modifiés.
- Développement du changement (suppression du tableau en lignes) : hors périmètre.
- Écran Figma `13685:1528` : l'option Charge est sur Sans alors que « (20 kg) » est affiché ; écart préexistant, non traité.

## Vérifications restant à effectuer sur appareil réel
Affichage de la ligne « Pause » sous la charge à la largeur d'un iPhone, avec une valeur saisie.

## Fichiers modifiés
`docs/Specifications-fonctionnelles/07 – Registre des décisions de conception.md`, `13 – Contrats d’écran.md`, `docs/KODJO-Formats-entrainement-2026-11-02.md`, ce rapport.

## Classe de synchronisation code / documentation
**B** — évolution validée de Hermann (11/12/2026) ; documents mis à jour : ceux listés ; aucune correction préparée mais non appliquée.

## Commit final / état Git
Voir le compte rendu de clôture (hash communiqué à la livraison) ; branche `docs/planification-grille-creneaux`, arbre propre, poussée sur `origin`.

## Complément (00:28)
La Pause entre les séries avait d'abord été placée comme ligne autonome sous « De chaque côté » ; déplacée sous « Autres paramètres » comme dans l'application développée (demande de Hermann).

## Complément (00:37)
À la demande de Hermann, l'écran `13685:1528` montre la pause sélectionnée (Avec, à droite) et la ligne « Pause — » sous la charge (tours 1 et 2). L'écran `14430:1329`, créé plus tôt dans la mission, lui est désormais identique ; conservé en attente de décision.

## Complément (00:41)
Ligne « Séries » (Identiques / Variables, Variables à droite) ajoutée sous « Mode » sur `13685:1528` et `14430:1329` ; absente de Figma auparavant. Ligne « Rôle » non représentée (décision de Hermann : l'utilisateur ne change pas le rôle d'un exercice).

## Complément (00:50)
Tableau en colonnes : titre « Pause » à gauche, valeurs 1’00’’ / 1’30’’, lignes charge et pause en police normale, Identiques / Variables centrés. Sous-ligne « Cadence » au format de l'exercice libre (Autre / 1’’ / Sans, Sans par défaut) ajoutée sous « Autres paramètres » sur `13685:1528` et `14430:1329`. Contrôle Figma par relecture structurelle uniquement.

## Complément (00:55)
Règles ajoutées au registre (D-635 points 6 à 8 : affichage conditionnel charge / pause, centrage vertical, Identiques / Variables) et prompt `docs/PROMPT-CLAUDE-CODE-FORTIME-TABLEAU-PAUSE-2026-12-11.md`. À CLARIFIER : modification d'une colonne suivante en séries Identiques. Écran Figma `13685:1528` : le centrage vertical des lignes n'est pas redessiné (règle documentée seulement).

## Complément (01:00)
Constat : la branche de code `feat/formats-presentation-champs` porte déjà D-679 et D-680 (For time) ; le prompt est réécrit comme delta sur ces décisions (pause par colonne remplace la pause unique de D-680 (2)). Numérotation D-635 provisoire.

## Complément (09:58)
Figma : ligne « Exécution » placée après « Temps limite » sur les quatre écrans For time dépliés (`13677:24309`, `13685:1333`, `13685:1528`, `14430:1329`). Classe A : la référence Formats donne déjà cet ordre (Nombre de tours, Repos entre les tours, Temps limite, puis Exécution).

## Complément (10:20)
Phrase « Au moins un exercice reste en répétitions… » : absente de Figma (recherche sur toute la page), présente dans le code (`lastRepetitionsLocked`) ; retrait demandé par Hermann, consigné dans le prompt avec l'option Durée grisée à la place du message.

## Complément (10:35)
Vocabulaire : « Séries » → « Tours », « Pause entre les séries » → « Pause entre les tours » (Figma `13685:1528`, `14430:1329`, registre D-635 points 9 et 10, Formats, contrats d'écran, prompt). Buy-in / buy-out : mêmes paramètres que la boucle sauf la pause ; la pause n'était pas dessinée sur `13685:1333`. Écart non traité : le panneau du buy-in sur `13685:1333` ne montre que Mode, Charge et De chaque côté (ni Tours, ni Cadence).

## Complément (10:50)
Figma aligné sur le développement : ordre du Mode Distance / Durée / Répétitions sur les trois écrans For time dépliés comportant la ligne (mouvement en boucle, copie pause sélectionnée, mouvement du buy-in). Classe A (conformité au développé).
