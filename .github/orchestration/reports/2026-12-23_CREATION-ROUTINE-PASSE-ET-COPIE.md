# Création d'une routine : jamais dans le passé ; copie à partir d'aujourd'hui — 23/12/2026

## Mission
- Identifiant : CREATION-ROUTINE-PASSE-ET-COPIE. Branche `claude/zealous-feynman-kv9ge9`, départ `fe8afda73`.
- Demande de Hermann (verbatim) : « IL ne doit pas être possible de créer une routine avec une planification dans le passé. Le message doit être "Il n'est pas possible de planifier une séance dans le passé" (tu peux améliorer). Si on copie une routine qui, quelle qu'elle soit, la date de début doit être rapportée à aujourd'hui par défaut. » ; « et décaler en effet la fin pour garder la même durée. »
- Périmètre demandé et traité : création et copie d'une routine.

## Constats
Le calendrier du formulaire refusait déjà un début avant aujourd'hui, et le bouton « + » ramène un jour passé à aujourd'hui. La copie reprenait la date d'origine : c'était l'entrée vers le passé.

## Réalisé
- Création refusée si le début est avant aujourd'hui ou si aucun créneau n'est à venir ; message « Il n'est pas possible de planifier une séance dans le passé. Choisissez une date ou une heure à venir. »
- Routine répétée commençant aujourd'hui à une heure passée : premier créneau au suivant (interprétation).
- Copie : début aujourd'hui, fin « jusqu'au » décalée du même écart.
- Remplace la règle de `fe8afda73` (créneau passé rattrapable créé) et son message.

## Preuves
- `tsc` et ESLint : aucune erreur.
- Suites planification, programmes, domaine, textes et migrations concernées : seul échec, `legacyModeConfinement` (`RoutineLevelsSheet.tsx`), déjà présent dans le passage de référence. Suite complète non relancée depuis `fe8afda73`.
- Tests : refus (jour passé, heure passée), minute en cours acceptée, début reporté au créneau suivant, copie d'une routine passée ou à venir, message à l'écran.
- Préparations de tests adaptées (routine créée à sa date de début) ; attentes inchangées.

## Contrôle code / documentation
Classe B : D-540 au registre et DSF Agenda mis à jour, formulations précédentes marquées remplacées.

## Hors périmètre, non corrigé
- Modifier une routine, ajouter ou déplacer un seul créneau dans le passé : règles inchangées.
- Copie d'une séance unique dont l'heure est passée aujourd'hui : le message s'affiche à l'enregistrement, l'heure n'est pas changée d'office.

## À vérifier sur iPhone
Copie d'une routine terminée, d'une routine à venir et d'une séance unique ; message ; Agenda après une création répétée à une heure passée.

## Fichiers modifiés
`PlanningService.ts`, `PlanningScreen.tsx`, `Routine.ts`, `programCopy.ts`, textes fr/en, tests, registre, DSF Agenda, ce rapport.

## Commit final et état Git
Commit contenant ce rapport ; hash et état donnés au compte rendu.
