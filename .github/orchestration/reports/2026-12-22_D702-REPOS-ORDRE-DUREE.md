# 2026-12-22 — D-702 : ordre des lignes et durée d'un repos inséré (modale Repos)

- **Objectif** : ajustement minimal de la modale Repos (pas de refonte) — ordre des lignes ; valeurs proposées pour un repos inséré.
- **Branche** : `programmes/repos-ordre-duree-d702-20261222`, créée depuis `origin/programmes/lot-5-paliers-20261214` (4243c54ba).
- **Spécification** : registre ch. 07, D-702 (« Ordre des lignes d'un repos dans la modale Repos », « Durée d'un repos inséré entre les
  périodes ») et complément du 22/12 du DSF, commit 46de60c0b sur `docs/programmes-paliers-reconciliation-20261210` (non fusionnée).
- **Précisions de Hermann (22/12/2026)** : pas de nouveau contrôle ; repos inséré périodique — la Fréquence ouvre directement la roulette
  existante « Toutes les N semaines / périodes », sans segmenté ni « Autre » ; repos ponctuel inchangé ; position : celle donnée par
  Premier repos puis toutes les N périodes, par défaut après la N-ième période ; cas non couvert = comportement actuel.

## Périmètre traité (CHANGE)

1. Ordre des lignes d'un repos : Placement, Durée du repos, Fréquence, Premier repos (ligne « Date »), Dernier repos. Repos ponctuel :
   Placement, Durée, Fréquence, Date. Synthèse en tête inchangée.
2. Repos inséré : roulette de durée limitée aux multiples de la période (hebdomadaire : 1 à 8 semaines ; période de N jours : N, 2N… jours
   jusqu'à 56 jours), unité unique. Repos inséré périodique : Fréquence = roulette « Chaque semaine / Toutes les N semaines » (ou périodes)
   seule ; la ligne affiche cette même valeur.
3. Repos intégré périodique : durée en jours, de 1 à la période moins un jour (et sous la récurrence « Autre », règle existante).
4. Changement de Placement (et disponibilité de « Insérés ») : vers inséré — durée ramenée au multiple de la période le plus proche
   (au moins une période), « Autre » devient l'écart en périodes le plus proche, rythme « fin de période » (après la N-ième période) ;
   vers intégré — durée ramenée à la période moins un jour au plus, unité jours ; fréquence inchangée.
5. Domaine (`validateCalendarSetting`) : la règle « repos plus court que la période » ne s'applique plus au repos inséré (sinon aucune
   durée multiple de la période n'était possible). Texte d'origine conservé en commentaire.

## PRESERVE (vérifié inchangé)

Contenu et règles des lignes Premier / Dernier repos, échéances, repos ponctuels (segmenté de la Fréquence, borne de 8 semaines en
intégré), « Ajouter un repos », récurrence D-711 en Cycles avec allègement (tests D-711 verts), en-tête photo / croix / coche, tiroirs,
calcul du calendrier (`programCalendar.ts` non modifié).

## Interprétations à confirmer

- Borne de la durée d'un repos inséré : 8 semaines (56 jours), comme le repos ponctuel [choix de Claude].
- Un repos passé en inséré depuis « Début de semaine » est placé après la N-ième période (valeur par défaut donnée par Hermann).
- Repos ponctuel intégré : durée inchangée (jusqu'à 8 semaines, jours ou semaines) — « repos ponctuel géré comme aujourd'hui ».
- Repos ponctuel inséré : son segmenté de Fréquence reste ; s'il redevient périodique, il passe en « toutes les N périodes ».
- Un repos inséré périodique ne peut plus passer en « Une fois » directement (plus de segmenté) : passer par Placement « Intégrés ».

## Tests

`npx jest ProgramStructureCard.repos.d702 ProgramStructureCard.cycles.d711 programCalendar.rhythm` : 35/35 (7 nouveaux : ordre,
durées inséré hebdomadaire et 10 jours, intégré, fréquence sans segmenté, ajustements au changement de Placement, domaine).
`tsc --noEmit` : 0 erreur ; eslint (2 fichiers) : 0.

## Synchronisation code / documentation

Classe B : règle déjà écrite par Hermann (46de60c0b, branche de documentation non fusionnée) ; rien à appliquer ni à préparer ici.
Les bornes ci-dessus sont des interprétations signalées, pas des règles.

## Recette iPhone (à soumettre)

1. Ordre Placement, Durée, Fréquence, Premier repos, Dernier repos. 2. Inséré hebdomadaire : 1, 2… semaines ; « toutes les N semaines »
sans début / fin. 3. Période de 10 jours, inséré : 10, 20… jours. 4. Intégré de 2 jours passé en inséré : 1 semaine. 5. Intégré : jours,
plus court que la période. Aucun test de migration.

## Fichiers modifiés

`src/features/programs/ProgramStructureCard.tsx`, `src/domain/programs/ProgramStructure.ts`,
`src/features/programs/__tests__/ProgramStructureCard.repos.d702.test.tsx` (nouveau), ce rapport.
