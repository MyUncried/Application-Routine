# Cartes expirées : mention retirée — 23/12/2026

## Mission
- Identifiant : CARTES-EXPIREES-SANS-MENTION. Branche `claude/zealous-feynman-kv9ge9`, départ `4f8f93acd`.
- Demande de Hermann (verbatim) : « Sur les cartes expirées, l'information "Créneau non réalisé" est redondante avec le symbole et sans intérêt, il me semble. »
- Périmètre demandé et traité : bas des cartes expirées, séance seule et parcours.

## Constats
L'icône d'horloge porte déjà l'état, et son libellé « Expirée » est lu par le lecteur d'écran.

## Réalisé
« Créneau non réalisé » (et sa traduction anglaise) retiré. Hors programme : plus de bas de carte. Dans un programme : programme et phase, comme les autres cartes. Icône et cartes affichées inchangées.

## Preuves
`tsc` et ESLint sans erreur ; bas de carte, écran du calendrier et textes : résultats au compte rendu. Suite complète non relancée.

## Contrôle code / documentation
Classe B : DSF Agenda (tableau du bas de carte) mis à jour ; correctif du registre D-714 aligné, préparé et non appliqué.

## Hypothèses, hors périmètre
Aucune hypothèse. Planche Figma `15744:28825` non modifiée : elle peut encore montrer l'ancienne mention.

## À vérifier sur iPhone
Une carte expirée hors programme et une expirée d'un programme.

## Fichiers modifiés
`agendaFooter.ts` et son test, `frPlanning.ts`, `enPlanning.ts`, DSF Agenda, `registre-d714.patch`, ce rapport.

## Commit final et état Git
Commit contenant ce rapport ; hash et état donnés au compte rendu.
