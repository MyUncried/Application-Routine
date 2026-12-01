# Calendrier — titre « Journal » renommé « Routines » (02/12/2026)

## Identifiant et objectif
Hermann : « Écrans du calendrier : Modifie le Titre "Journal" par "Routines" ».

## Branche et commit de départ
`fix/titre-routines` depuis `recette/agenda-axe-20261124` @ `57fba1fee`.

## Modification
`frPlanning.ts` `views.day` : « Routines » (onglet et titre de l'écran, `CalendarViewTabs`) ; `enPlanning.ts` : « Routines » (au lieu de « Log »). Les autres mentions du « Journal » dans les messages (aides, confirmations) ne sont pas des titres : inchangées.

## Classe documentaire
Classe B : D-554 et DSF Journal annotés.

## Preuves et tests
`npx tsc --noEmit` sans erreur ; `npx jest src/features/planning src/shared` : 503 réussis, 1 échec ancien (PRE4-1.1/AC25, empreinte des jetons, déjà en échec avant). `CalendarWeekScreen.integration` mis à jour (ancienne attente en commentaire daté).

## À vérifier sur iPhone
Calendrier : onglets « Routines · Agenda · Plan ».

## À clarifier
Les textes qui citent encore « le Journal » (messages, aides) doivent-ils aussi dire « Routines » ?

## Commit final et état Git
Renseignés dans le message de livraison.
