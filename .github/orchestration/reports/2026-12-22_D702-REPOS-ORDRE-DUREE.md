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

## Correction du 22/12/2026 — « Durée d'un repos » (registre D-702, commit ceb3c2166)

Remplace, dans cette mission, la durée d'un repos inséré en multiples de la période et la limite « inférieure à la période » d'un
repos intégré (D-690) ; les deux règles sont conservées annotées dans le registre.

- **Intégré, périodique** : roulette en jours, de 1 à l'intervalle de la récurrence moins un jour (« Autre » : la récurrence ; sinon
  N périodes), 56 au plus. Tous les 10 jours : 1 à 9 ; toutes les 4 semaines : 1 à 27.
- **Inséré** : aucune limite liée à la fréquence ; hebdomadaire : 1 à 8 semaines ; période personnalisée : 1 à 56 jours.
- **Ponctuel** : inchangé (durée et placement comme avant la mission ; l'ajustement précédent qui s'y appliquait est retiré).
- **Ajustement** (Placement, fréquence — segmenté, roulette des périodes, récurrence « Autre ») : durée ramenée à la valeur valide la
  plus proche (`fitDuration`), sinon inchangée. Hebdomadaire inséré : semaine entière la plus proche, au moins une.
- **Domaine** : `REST_LONGER_THAN_PERIOD` compare la durée d'un repos intégré à N périodes (au lieu d'une période) ; inséré : aucune.
- **Calendrier** (`programCalendar.ts`, `integratedPeriodRestDay`) : un repos intégré en début de période plus long qu'une période
  était coupé à la fin de la période (sondage : 9 jours toutes les 2 semaines → 7 jours) ; il déborde désormais sur la période suivante.
  Fin de période et premier repos à une date : déjà corrects, inchangés. Correction nécessaire pour que les durées autorisées soient
  réellement posées.
- **Récurrence cachée** : la récurrence « Autre » conservée d'un repos en rythme de période n'est plus agrandie quand sa durée
  l'atteint (la durée peut désormais la dépasser) ; « Autre » inchangé.
- **Retiré** : bornes « multiples de la période » et « inférieure à la période ». Interprétations précédentes caduques : borne de
  8 semaines (désormais donnée par Hermann), repos ponctuel inséré (inchangé).

### Tests

- `ProgramStructureCard.repos.d702` : 12/12 (bornes intégré en jours et en semaines, inséré hebdomadaire et personnalisé, 8 semaines,
  ajustements Placement et fréquence, domaine, calendrier).
- `src/domain/programs` + D-711 : 179/179.
- `ProgramScreens` : 87/88 ; l'échec est le test long « D-703, fin fixe : supprimer une phase » (délai dépassé sous charge), vert seul.
  Cinq tests anciens de la modale Repos mis à jour (ordre des lignes, « Insérés » désormais accepté en hebdomadaire, segmenté absent
  en inséré) ; règles remplacées citées en commentaire.
- tsc : 0 ; eslint (fichiers touchés) : 0.

### Synchronisation

Classe B : règle écrite par Hermann (ceb3c2166, branche de documentation non fusionnée) ; rien à appliquer ici.

### Recette iPhone (à soumettre)

1. Intégré, tous les 10 jours : 1 à 9 jours. 2. Intégré, toutes les 4 semaines : 7 jours possibles. 3. Inséré, hebdomadaire : 1 à
8 semaines, quelle que soit la fréquence. 4. Inséré, période de 10 jours : 1 à 56 jours. 5. Intégré de 9 jours tous les 10 jours, passé
à tous les 5 jours : 4 jours. Aucun test de migration.

### Fichiers (complément)

`src/domain/programs/programCalendar.ts`, `src/domain/programs/ProgramStructure.ts`, `src/features/programs/ProgramStructureCard.tsx`,
`src/features/programs/__tests__/ProgramStructureCard.repos.d702.test.tsx`, `src/features/programs/__tests__/ProgramScreens.test.tsx`.
