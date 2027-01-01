# 2027-01-01 — PLANTAGE-FILTRE-AGENDA-REPLANIF

## Identifiant et objectif

- Mission : diagnostiquer et corriger le plantage signalé par Hermann le 01/01/2027 à 18:51 (recette Routine BMAD, Metro 8081).
- Étapes de Hermann : tableau de bord du « Programme libre — 8 semaines » → carte « Séances manquées » → Replanifier « Force — bas du corps » (15 jours de retard) au lendemain, 2 janv., 19:00 → « 1 séance en double… » → « Garder les deux » → valider → sortir → Agenda → filtre par routine sur le nom de la routine → plantage dans le filtre.
- Consigne : ne pas modifier la date du jour présentée à l'ouverture de la feuille ; aucun changement de comportement visible au-delà de la suppression du plantage.

## Branche et commit de départ

- Dépôt : `C:\Dev\KODJO-INTEG-FT-PROG`, branche `integration/fortime-programmes-20261211`.
- Départ : `fd3a493a3` (avancé à `b0c441ccf` par une autre session pendant la mission, sans rapport avec le filtre).

## Périmètre demandé / traité

- Demandé : cause, reproduction par test (SQLite en mémoire ou rendu), correction, diagnostic historique, ligne du cahier.
- Traité : parcours complet rejoué ; cause **non démontrée** ; aucune correction de code appliquée (pas de cause à corriger) ; test de non-régression ajouté ; ligne du cahier ajoutée.

## Constats

1. **Ce que crée la replanification** : une routine ponctuelle (répétition nulle) du programme, nom généré « Force — bas du corps », `replacesSlot` `{ routineId, occurrenceKey, sessionId }` (le paramètre de route `replaces` est bien décodé par `parseReplacedSlot` dans `app/planning.tsx` ; stockage `replaces_slot_json`, migration 081), fréquence issue de la grille par défaut (`{ x: 2, n: 2, positions: [1, 2] }`), rappel 15 min. « Garder les deux » enregistre la paire de collision (`acceptCollisions`) avec la séance replanifiée par le générateur le même jour (2 janv., 12:30).
2. **Chemin du filtre** : `CalendarWeekScreen` → `requestPlanningSheet({ kind: "routineFilter" })` → route `app/agenda-routine-filter.tsx` → `PlanningService.routineFilterChoices()` + catalogue + programmes actifs → `RoutineFilterSheet` (recherche `matchesJournalQuery`, filtres, tri, cartes `JournalRoutineCard`) → validation → `setAgendaRoutineFilter` → `buildAgendaGroups` filtré.
3. **Reproduction tentée (base SQLite réelle, générateur des programmes de test, services et dépôts réels)** :
   - brouillon exact de la feuille Planifier (`initialDraft` / `toRoutineDraft`), lié au créneau manqué de J-15 ; collisions détectées (1, puis plus à chaque répétition) et gardées ; parcours répété 3 fois (routines homonymes le même jour, même heure) ;
   - route réelle du filtre rendue (services réels, `ReferentialService` réel) ; nom « Force — bas du corps » saisi lettre par lettre (tiret cadratin compris) ; carte de la routine replanifiée cochée ; validation ;
   - Agenda rendu avec le filtre (routine replanifiée seule, puis toutes les routines « Force — bas du corps ») ;
   - résultat : **ni exception, ni `console.error`**, cartes attendues présentes. Le plantage n'est pas reproduit en Jest.
4. Aucun journal de l'iPhone ni de Metro n'est accessible (Metro 8081 appartient à une autre session ; aucune sortie enregistrée sur disque).

## Diagnostic historique (règle CLAUDE.md)

- Parcours exact : replanification D-721 (tableau de bord) puis filtre par routine de l'Agenda (D-539).
- Dernière preuve de succès comparable : **aucune conservée** (aucune ligne de cahier ni test couvrant « replanifier puis filtrer l'Agenda » avant ce jour).
- Premier échec conservé : le signalement de Hermann du 01/01/2027 18:51 (sans trace technique).
- Mécanismes du parcours modifiés récemment : replanification liée au créneau (D-721, 28/12, migration 081) ; « Filtrer par routine » — lignes du catalogue, pastille Programmes (`c1a50849b`, `61d63d48f`, 28/12) ; interrupteur « Uniquement ces formats » (`2c2843f58`, `d3834a07a`, 31/12) ; familles gestuelles lues par la feuille (`b85794539`, 31/12) ; mise en évidence `RevealProvider`/`RevealTarget` autour de l'Agenda et de ses cartes (`78b343d1f`, 31/12 23:21).
- Attribution : **indéterminée**. Aucun de ces mécanismes ne produit d'erreur JavaScript sur le parcours rejoué ; la couche native (feuille native, animations Reanimated, verre) n'est pas exercée par Jest et reste la zone non couverte.

## Hypothèses non démontrées

- Plantage natif (feuille native du filtre, animation de la liste ou des cartes, mise en évidence) — non vérifiable sans journal.
- État des données propre à l'iPhone (programmes de test générés à une autre date, replanifications ou ignorées antérieures) différent de la base rejouée.

## Vérification ciblée manquante (proposée)

- Récupérer l'erreur exacte : soit le message affiché par Metro 8081 au moment du plantage (écran rouge ou « Unhandled JS Exception » dans le terminal de la session qui tient Metro), soit le rapport de plantage iOS (Réglages › Confidentialité et sécurité › Analyse et améliorations › Données d'analyse, entrée de l'application datée 2027-01-01 18:51). Avec ce message, la cause se localise directement.

## Modifications réalisées

- `src/features/planning/__tests__/agendaFilterReplanned.test.tsx` (nouveau) : parcours complet de non-régression (replanifier ×3 avec collision gardée, filtre réel avec recherche lettre par lettre, validation, Agenda filtré ; aucune erreur).
- Aucun fichier applicatif modifié. Doc-sync : classe D (test seul), aucun document touché.

## Preuves et tests

- `npx jest src/features/planning/__tests__/agendaFilterReplanned.test.tsx --maxWorkers=2` : PASS (1/1).
- `npx eslint` (fichier ajouté) : 0 ; `npx tsc --noEmit -p .` : 0.

## Hors périmètre / non corrigé

- Le plantage lui-même (cause non démontrée).

## Vérifications sur appareil réel

- Rejouer le parcours sur iPhone avec Metro visible ; relever le message d'erreur ou le rapport de plantage.

## Fichiers modifiés

- `src/features/planning/__tests__/agendaFilterReplanned.test.tsx`
- `.github/orchestration/reports/2027-01-01_PLANTAGE-FILTRE-AGENDA-REPLANIF.md`

## Commit final et état Git

- Voir le commit qui contient ce rapport (message « test(agenda): parcours replanifier puis filtrer… »).
