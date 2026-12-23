# Calendrier : défilement continu dans les deux sens — 23/12/2026

## Mission
- Identifiant : CALENDRIER-DEFILEMENT-CONTINU. Branche `claude/zealous-feynman-kv9ge9`, départ `25502b3df`.
- Demande de Hermann (verbatim) : « quand j'atteins la fin ou le début d'une semaine continuer le mouvement de glissement doit continuer de faire défiler la liste, sans avoir besoin de cliquer sur les flèches du menu ».
- Périmètre demandé et traité : les deux listes du calendrier (Agenda et Historique, même code).

## Constats
La liste se prolongeait seulement vers les semaines suivantes. Quatre semaines vides de suite arrêtaient aussi le mouvement, la liste ne grandissant pas.

## Réalisé
- En remontant, les semaines précédentes sont lues avant d'atteindre le début, puis dessinées jour par jour, du plus proche au plus ancien. Les cartes à l'écran restent en place (`maintainVisibleContentPosition`, conservation native).
- Semaines ajoutées toutes vides : le reste, jusqu'à la limite, est lu en une fois.
- Limite technique : 52 semaines de chaque côté de la semaine ouverte ; au-delà, flèches ou calendrier. L'Historique s'arrête toujours à aujourd'hui.
- Message « semaine vide » affiché à la place de la semaine ouverte, entre les semaines ajoutées avant et après.
- La bande des jours suit. Flèches, calendrier et « Aujourd'hui » inchangés.

## Preuves
- `tsc` et ESLint : aucune erreur. Écran du calendrier : 39 PASS, dont deux nouveaux (remontée dans l'Agenda et l'Historique, semaines vides franchies, bande à jour). Autres suites de planification : 282 PASS, 1 ignoré. Suite complète non relancée.
- La conservation de la position est native : les tests vérifient qu'elle est demandée, pas son effet.

## Contrôle code / documentation
Classe B : DSF Agenda (« Listes ») mis à jour, ancienne formulation marquée remplacée.

## Hypothèses non démontrées
Fluidité et élan du geste au moment où des jours s'ajoutent au-dessus, non mesurés sur iPhone.

## À vérifier sur iPhone
Remonter vite puis lentement sur plusieurs semaines, dans les deux listes : pas de saut, pas d'arrêt ; bande des jours ; retour par « Aujourd'hui ».

## Fichiers modifiés
`CalendarWeekScreen.tsx`, son test, DSF Agenda, ce rapport.

## Commit final et état Git
Commit contenant ce rapport ; hash et état donnés au compte rendu.
