# Mission D-637 — Suppression de la ligne « Condition d'arrêt » (partout)

- **Type** : conception / documentation (classe B, décision explicite de Hermann, 14/12/2026). Aucun code applicatif.
- **Branche et commit de départ** : `docs/planification-grille-creneaux`, `36b7c9ca9`.
- **Périmètre demandé** : analyse de la nécessité de la ligne face au bouton « À l'échec » du clavier, par format ; effet sur « Résultat mesuré ». Après validation : retrait dans Figma, documentation, prompt Claude Code.
- **Périmètre traité** : idem.

## Constats
- Séries variables : « À l'échec » est déjà une valeur de la cellule Cible (D-666 (2), D-684). Séries identiques : le bouton du clavier bascule déjà la condition (recette du 08/12, remarque c). La ligne double donc le clavier.
- Formats : For time, EMOM, Death by, Tabata, 30/30, HIIT : condition imposée ou ligne déjà absente. Progression, Renforcement / À l'échec : cellule. Seuls l'exercice libre et l'AMRAP avaient la ligne.
- « Résultat mesuré » dépendait de la ligne (D-659, D-676) ; il dépend désormais de la valeur des cellules.

## Modifications
- Registre ch. 07 : section D-637 (numéro provisoire).
- `docs/KODJO-Formats-entrainement-2026-11-02.md` : annotations AMRAP (3 lignes).
- `docs/PROMPT-CLAUDE-CODE-CONDITION-ARRET-2026-12-14.md` : prompt.
- Figma (fichier G6RY5Ebhgwb4AHIOYDwwvg) : ligne retirée (titre, 2 options, filet) et contenu remonté de 40 px sur 11 écrans de l'exercice libre ; popover « Mesure du résultat » remonté de 40 px. Aucun écran AMRAP dessiné ne la portait. Écrans d'archive non touchés.

## Preuves et tests
Relecture structurelle Figma (positions, hauteurs, ancrage du popover : écart de 8 px conservé). Aucun test applicable (documentation). Rendu Figma non vérifié visuellement.

## Hypothèses non démontrées
Règle des séries variables mixtes : proposée par Claude, validée par Hermann sans test sur appareil.

## Hors périmètre / à faire
- D-659, D-666, D-676, D-684 sont sur `feat/formats-presentation-champs` : non modifiés ici, complétés par D-637 à la fusion.
- Développement : à faire par la session Claude Code (prompt fourni).
- Vérification sur appareil réel : comportement du clavier et affichage conditionnel de « Résultat mesuré ».

## Fichiers modifiés
Registre, formats, prompt, ce rapport.

## Complément 02:05
Constat de la session de développement : le code affichait la ligne aussi en EMOM (grisée) et en Death by (imposée) ; l'affirmation initiale « déjà absente » était inexacte. Hermann valide le retrait partout. Registre, annotations EMOM / Death by du document des formats et prompt mis à jour. Figma : aucun écran EMOM ou Death by ne portait la ligne.

## Complément 10:50
Diagnostic de la session de développement (rapport `2026-12-14_DIAG-BOUTON-ECHEC-PAR-FORMAT.md`, commit `0146c6edf`) : le bouton « À l'échec » suit la règle par format en séries identiques, mais s'affiche en séries variables quel que soit le format. Hermann valide la règle unique (D-637 (2a)) : retrait en séries variables pour For time, EMOM et Death by. Registre mis à jour.
