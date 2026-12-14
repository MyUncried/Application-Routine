# Mission D-638 — Routines : séparation et couleurs des programmes

- **Type** : conception / documentation (classe B). Aucun code applicatif. Branche `docs/planification-grille-creneaux`, départ `b7e4d4e12`.
- **Demande** (Hermann, 14/12/2026, capture de l'écran développé) : séparation des programmes et code couleur trop discrets ; modification directement sur l'écran Figma.
- **Constats** : le développement respectait Figma ; pastille pastel de 10 px, en-tête sans fond, 4 px entre groupes, blocs de dates identiques pour tous les programmes.
- **Modifications** : Figma « Calendrier — Journal — MVP » (bandes teintées, pastilles saturées, blocs de dates teintés, +20 px avant les en-têtes 2 et 3, soit 24 px) ; registre D-638 ; prompt `docs/PROMPT-CLAUDE-CODE-ROUTINES-PROGRAMMES-2026-12-14.md`.
- **Preuves** : relecture structurelle des positions et hauteurs ; rendu non vérifié visuellement. Aucun test applicable.
- **Hypothèses non démontrées** : lisibilité avec plusieurs programmes de teintes proches ; palette réelle des programmes.
- **Hors périmètre** : autres écrans utilisant des en-têtes de programme (Plan, Agenda) non modifiés.
- **À vérifier sur iPhone** : rendu des bandes et des blocs teintés.
- **Fichiers** : registre, prompt, ce rapport.

## Complément 10:25
Retour de Hermann : titre du programme disparu (la bande, insérée dans l'auto-layout de l'en-tête, avait repoussé le titre hors de l'écran), cartes de routine à remettre d'origine (patchwork), bande sur toute la largeur avec deux barres verticales de la teinte la plus foncée. Corrigé : bande en positionnement absolu pleine largeur d'écran, deux barres de 6 px, espace de 20 px porté par le padding de l'en-tête, cartes de routine rétablies (#eaeaff, prolongement à 18 %). Rendu non vérifié visuellement.

## Complément 10:30
Demande de Hermann : retirer la pastille ronde (couleur déjà portée par les bandes). Figma : pastille supprimée, nom recalé à gauche. Registre, prompt mis à jour. Rendu non vérifié visuellement.

## Complément 10:35
Demande de Hermann : plus d'espace avant et après la bande. Figma : 40 px avant (12 px pour la première), 12 px après. Registre et prompt mis à jour. Rendu non vérifié visuellement.

## Complément 10:40
Demandes de Hermann : bande de programme plus haute (42 px) ; traits verticaux des cartes à la couleur foncée du programme ; essai de cadre neutre verre argenté à reflets sur une carte. Figma : fait ; essai de verre limité à « Dos et mobilité » (dégradé blanc/argent, contour dégradé, reflet intérieur en haut, ombre légère) ; non décidé, non reporté au prompt. Rendu non vérifié visuellement. Point ouvert : les traits des cartes ne codent plus l'état.

## Complément 10:45
Erreur de Claude : l'affirmation « il n'existe pas de palette de thèmes de couleur pour les programmes » était fausse. Le thème de couleurs par programme existe, documenté et développé (D-694 : 9 thèmes de 6 couleurs, sur d'autres branches non fusionnées dans la branche de documentation). Les couleurs de l'essai Figma (recalculées à partir de la première couleur du thème) ne sont pas celles des thèmes ; à remplacer. Le prompt `PROMPT-CLAUDE-CODE-ROUTINES-PROGRAMMES-2026-12-14.md` ne doit pas être utilisé avant arbitrage de la couleur du thème portée par la bande.

## Complément 10:40
Décision de Hermann : le verre argenté est déployé sur toutes les cartes de routine ; « Sans programme » reprend ce thème (bande argentée, barres argent foncé). Registre et prompt mis à jour. Reste à arrêter : la couleur du thème de programme portée par la bande (D-694). Rendu non vérifié visuellement.

## Complément 10:45
DSF `docs/DSF-ROUTINES-PROGRAMMES-COULEURS-2026-12-14.md` créé (valeurs exactes des effets), entrée ajoutée à `docs/INDEX.md`, prompt réécrit de façon autonome. Point à valider : couleur du thème portée par la bande (proposition : couleur n° 1 en aplat, barres sombres). Figma non rafraîchi sur ce point : ses bandes viennent de l'essai.

## Complément 10:50
Hermann valide la règle de couleur (couleur n° 1 du thème en aplat, barres foncées dérivées). Figma rafraîchi : bandes et traits des cartes avec Océan #D3E6F5 / barres #1A4D74 et Nature #D3E2CC / barres #38721D. Plus aucun point ouvert. Rendu non vérifié visuellement.
