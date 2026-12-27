# 2026-12-27 — AUCUNE-RETOUR-REPETITION

## Mission

- **Demande de Hermann**, 27/12/2026, vidéo `ScreenRecording_12-27-2026_04-15-14` : « Test 797 - Programme cycle, changement de la répétition d'une routine à aucune, puis de aucune à répétition : la durée de la routine se trouve réduite sans raison apparente. Repasser à répétition. Test fait sur ce programme pour Course Tabata et pour Air squat + Renforcement. »
- **Branche** : `fix/aucune-retour-repetition`, créée depuis `integration/fortime-programmes-20261211` @ `dd4ae02f0`.

## Constat (vidéo)

1. Air squat + Renforcement, répétée toutes les semaines jusqu'au 28 févr. 2027.
2. Passage à « Aucune », enregistrement.
3. Réouverture, retour à « Programmée » : la phrase de synthèse indique « jusqu'au 23 janvier 2027 », et la barre de la frise s'arrête au 23 janvier.

## Analyse historique

- `draftFromRoutine` (`planningDraft.ts`) donne à une routine sans répétition une fin par défaut de `DEFAULT_END_WEEKS` après le début, et efface l'échéance (`endMilestone: null`).
- En cycles, la fin d'une routine répétée vient de l'échéance « fin du programme », posée à la création (`PlanningScreen`, ajustement `cycleDefaultFor`).
- Après un enregistrement en « Aucune », cette échéance est perdue. Remettre une répétition reprenait alors la fin par défaut d'une routine sans répétition.
- **Attribution démontrée** :
  - défaut latent depuis que la création en cycles pose `PROGRAM_END` (D-711 / D-719) ;
  - rendu visible par `4b8af5d7c` (AUCUNE-SANS-PALIERS), qui a ouvert le passage « Aucune » puis retour dans ce parcours ;
  - le test ajouté échoue sans la correction et réussit avec elle.

## PRESERVE / CHANGE / FORBIDDEN

- **PRESERVE** :
  - passage à « Aucune » et ses paliers (D-715, recette du 27/12) ;
  - retour à la répétition hors cycles, ou sans enregistrement intermédiaire (la fin du formulaire est conservée) ;
  - créneaux d'agenda (occurrence).
- **CHANGE** : en cycles, remettre la répétition d'une routine qui n'a plus d'échéance rétablit la fin par défaut d'une routine de cycles : fin du programme, comme à la création.
- **FORBIDDEN** : programmes hors cycles (non cités), documents normatifs.

## Classe

A — conformité à la fin par défaut d'une routine de programme en cycles, déjà appliquée à la création (D-711 / D-719, « Jusqu'au : fin du programme »). Aucun document modifié.

## Tests

- `npx tsc --noEmit -p .` : aucune erreur.
- `npx jest src/features/planning/__tests__/PlanningScreen --maxWorkers=2` : 3 suites, **68/68 PASS**.
- Test ajouté dans `PlanningScreen.cycles.d711` : routine enregistrée « Aucune », rouverte, répétition remise → fin le 27/10/2030 (fin du programme), échéance `PROGRAM_END`. Ce test échoue sur le code d'avant la correction (vérifié).
- Cahier de recette : nouvelle ligne n° 805.

## À vérifier sur iPhone

Rejouer le parcours de la vidéo sur Air squat + Renforcement et Course Tabata : la barre doit aller jusqu'au 28 févr. 2027.

## Fichiers modifiés

- `src/features/planning/PlanningScreen.tsx`
- `src/features/planning/__tests__/PlanningScreen.cycles.d711.test.tsx`
- ce rapport
