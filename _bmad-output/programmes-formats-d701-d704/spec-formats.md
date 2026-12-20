# Création de programme : début un lundi en hebdomadaire (D-701) et formats revus (D-704)

Branche : `programmes/lot-5-paliers-20261214`, départ `86238d600`.
Source normative : `origin/docs/programmes-paliers-reconciliation-20261210`, commit `8c8f48389` (registre chapitre 07, D-701 « Début un lundi en hebdomadaire », D-704 carte de création). Figma (lecture seule) : PROG 12 (14841:27036), jeu de photos (14856:27076), PROG 13j, 13k (15300:27717), 13l (15300:27930), 13m (15310:27855).

## Demande de Hermann (20/12/2026), points principaux recopiés

« 1. Début un lundi en rythme hebdomadaire (D-701) — […] la roulette du Début ne propose que des lundis, affichés avec le jour (« lun. 21 déc. 2026 ») ; par défaut aujourd'hui si c'est un lundi, sinon le lundi suivant. Passer de Personnalisé à Hebdomadaire recale le Début sur le lundi suivant (le jour même s'il est un lundi), sans toast. Plus de semaine partielle au début : chaque phase fait exactement N × 7 jours, même durée sur la carte et la frise. En personnalisé, le Début reste libre. »

« 2. Formats (D-704) — Reprise (nouveau) […] Blocs : seul réglage « Durée » (9 semaines par défaut, 12 au plus) […] « Cycles avec décharge » devient « Cycles avec allègement » […] Objectif date : Fin = date de l'échéance (fin fixe, non désactivable, inchangé) ; Début réglable, jamais avant aujourd'hui (un lundi en hebdomadaire) ; Durée calculée, en gris […] Photos Reprise (femme, homme) : à exporter depuis le jeu de photos Figma. »

« Réutilise la page « Nouveau programme » et la carte de création telles qu'elles sont développées (ordre des lignes, « Structuré par phases », « Durée », « Rythme des phases » et sa phrase grise) ; aucune réécriture de composant, aucune nouvelle modale, aucune règle non demandée. »

## Inventaire

### PRESERVE
- Page « Nouveau programme » : présentation des cartes (photo, diagonales, frise, titre, phrase), « Ou partir de », verrou anti double toucher, ouverture de la carte sur la page des formats, fondu de l'écran.
- Carte de création : en-tête fixe (photo, croix, coche), lignes à 40, hauteur toute l'écran, croix (formats avant la première coche, sinon annulation), frise sans libellé.
- Programme libre : lignes et règles inchangées (« Structuré par phases », Durée, Fin, Date de fin fixe, Rythme des phases et sa phrase grise, Thème).
- Cycles : roulettes Nombre de cycles et Charge, bornes, Durée et Fin calculées.
- Moteur du calendrier (`computeProgramCalendar`, semaine partielle pour les programmes existants), mutations de phases, repos, versions.
- Personnalisée : Début libre au calendrier, comme aujourd'hui.
- Carte des dates d'un programme existant : présentation inchangée hors règle du lundi.

### CHANGE
- D-701 : en hebdomadaire, ligne Début = roulette native de lundis (`PlanningWheel`, déjà utilisée dans la carte) ; valeur affichée avec le jour ; défaut à la création = aujourd'hui si lundi, sinon lundi suivant ; Personnalisée → Hebdomadaire recale le Début sur le lundi suivant (même jour si lundi), sans message.
- D-704 : format Reprise (page, photos, carte : Durée seule, trois phases égales) ; Blocs actif (Durée seule, Volume / Intensité / Pic de forme) ; Objectif date actif (Fin = échéance au calendrier, Durée calculée en gris, fin fixe activée non désactivable, phases à rebours) ; Cycles avec décharge renommé « Cycles avec allègement » (« Allégée N », « A », aides « allégée »).

### FORBIDDEN
- Nouvelle modale, nouveau composant de saisie, réécriture de la carte ou de la page.
- Changement des règles du programme libre ou des cycles hors renommage.
- Migration ou recalage automatique des programmes existants.
- Toast ou message lors du recalage du Début.

## Interprétations (classe C, à valider)

1. Roulette des lundis : de 52 semaines avant à 104 semaines après le lundi de référence (Objectif date : à partir d'aujourd'hui seulement).
2. Programme existant en hebdomadaire qui ne commence pas un lundi : inchangé tant que le Début n'est pas modifié (aucune migration) ; la roulette se place sur le lundi suivant sans changer la valeur.
3. Reprise : Durée de 3 à 52 périodes (maximum non spécifié).
4. Blocs : Durée de 3 à 12 périodes (minimum de 3 pour les trois phases). Arrondi : Pic = arrondi de 20 % borné à 1–2 ; Intensité = arrondi de 35 % (1 au moins) ; Volume = le reste.
5. Objectif date : échéance par défaut = Début + 16 semaines − 1 jour (PROG 13l : lun. 21 déc. 2026 → 11 avr. 2027). Périodes = arrondi supérieur de (jours / période) ; Affûtage = arrondi de 15 % borné à 1–3 ; Développement = arrondi de 35 % (1 au moins) ; Base = le reste ; la dernière phase absorbe la semaine incomplète. Aide sous la Fin : « Jour J : les phases sont calculées à rebours. » (PROG 13l). Changer le rythme recalcule la répartition.
6. Ordre de la page : Programme libre, Reprise, Blocs, Cycles avec allègement, Objectif date. Diagonale de Reprise : verte (PROG 12).

## Étapes
1. Domaine `programFormats` : formats, répartitions, réglages. Tests. — fait
2. Début lundi (D-701) dans la carte. Tests. — fait
3. Page et carte : Reprise, Blocs, Objectif date, renommage. Tests. — fait
4. Synchronisation, recette, rapport.

## Synchronisation code / documentation
Classe A : D-701 et D-704 au commit `8c8f48389`. Interprétations ci-dessus : classe C.

Contrôle PRESERVE après code : page (présentation, verrou, ouverture sur les formats), en-tête fixe, lignes à 40, croix, programme libre (lignes et règles), cycles (roulettes, bornes), moteur du calendrier, personnalisée au calendrier : inchangés (tests `ProgramNew.d704`, `ProgramScreens`). Deux tests anciens « Hebdomadaire, début un mardi » ramenés à un début un lundi : ce scénario n'est plus possible en hebdomadaire (D-701). Android : roulette native indisponible pour la liste des lundis, le calendrier reste et le jour choisi est ramené au lundi suivant.
