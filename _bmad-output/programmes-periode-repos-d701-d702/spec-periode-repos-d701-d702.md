# Spec BMAD — Période du programme (D-701) et plusieurs repos (D-702)

- Branche de code : `programmes/lot-5-paliers-20261214` (départ `04bda445b`).
- Sources normatives : branche `docs/programmes-paliers-reconciliation-20261210` @ `d1e757231` — registre D-701, D-702 (annotations de D-690 et D-692), contrat CE-PROG-02-C. Non fusionnée ; non fusionnée par ce lot.
- Rendu : Figma `G6RY5Ebhgwb4AHIOYDwwvg`, page « Prototype MVP », PROG 13c (14409:25937), 13d (14489:1425), 13e (14687:26238), 13f (14821:26963), 13g (14827:26928), 13h (14830:26981).

## Livré

### D-701 — période

- Ligne « Période » dans la carte des dates, entre « Date de fin fixe » et « Thème de couleurs » ; segmenté natif « Hebdomadaire | Personnalisée » ; en Personnalisée, roulette native « N jours » (1 à 60). Aides grises : « Du lundi au dimanche, selon le calendrier. » / « Comptées à partir du début du programme. »
- Refus (séance passée ou commencée, durée de repos ≥ période) : la raison remplace l'aide sous la ligne ; la valeur ne change pas.
- Carte des repos : plus de lignes « Durée de la période » ni « Type de période ».
- Vocabulaire hebdomadaire : « Début de semaine | Personnalisé | Fin de semaine », « Toutes les N semaines », « Intégrés aux semaines | Insérés entre les semaines » ; phrase « Par semaines calendaires, avec 2 jours de repos en fin de semaine, une semaine sur 2, intégrés aux semaines. »
- Vue liste : toujours par semaine calendaire ; en Personnalisée, une semaine à cheval sur deux phases est rangée sous celle où elle commence, avec une ligne « Début d’Intensification · jeu. 15 ».
- Vue tableau : une colonne par période ; « S5 » / « Progression hebdo » en hebdomadaire ; « P5 » + date de début / « Progression par période » en personnalisée.

### D-702 — plusieurs repos

- Carte « Repos » : titre centré, une ligne par repos (synthèse sur deux lignes + chevron), « Ajouter un repos » (texte et « + » bleus) ; plus d'interrupteur, liste vide = aucun repos.
- Un seul repos déplié à la fois ; synthèse bleue et chevron tourné vers le bas.
- Lignes du repos déplié : Durée du repos, Fréquence, Premier repos (personnalisé), Dernier repos (D-698), Placement ; repos unique : « Une fois » en tête de la roulette de la fréquence et ligne « Date » à la place de Premier/Dernier repos.
- Non-recoupement : intervalles des repos périodiques disjoints ; un repos unique ne tombe sur aucun jour d'un autre repos ; échéances proposées filtrées ; date refusée avec la raison « Ce repos chevaucherait un autre repos. ».
- Placement par repos ; suppression au glisser à gauche, sans confirmation.
- Phrase : un repos, inchangée ; plusieurs, « …, avec N repos. »
- Phase supprimée : une échéance bornant un repos se recale sur l'échéance restante la plus proche (à égalité, la plus tôt).
- Migration 063 : `rest` / `restMode` → `rests` (le repos actuel devient le premier de la liste, `rest-1`) ; idempotente. Jours de repos = union de la liste.

## Contrôle code / documentation

| Comportement | Classe | Document |
|---|---|---|
| Ligne Période, vocabulaire, vues liste et tableau | B | D-701 @ `d1e757231` (déjà écrit par Hermann) |
| Liste de repos, repos unique, non-recoupement, glisser, recalage, migration | B | D-702 @ `d1e757231` |
| Schéma `rests[]`, migration 063, `restDays` du calendrier | D | — |
| Interprétations ci-dessous | C | À CLARIFIER dans cette spec |

Aucun patch documentaire supplémentaire : D-701 et D-702 sont déjà rédigés sur la branche de documentation. Le patch D-703 du lot 5 (`_bmad-output/programmes-lot-5/registre-D-703-paliers-D-698-precisions.patch`) reste **préparé, non appliqué** (vérifié par `git apply --cached --check` sur `d1e757231`).

## Interprétations et À CLARIFIER

1. **Calendrier natif sans jours grisés** : `DatePicker` (SwiftUI) n'accepte que des bornes min/max ; les jours des autres repos ne peuvent pas être grisés. Une date qui recouvrirait un autre repos est refusée avec sa raison sous la ligne. *À CLARIFIER* : acceptable, ou faut-il un autre affichage ?
2. **Repos ajouté par défaut** : le premier = 2 jours en fin de période, chaque période, intégré (défaut RP-1) ; les suivants = repos unique de 2 jours au premier jour libre.
3. **Synthèse** : bornes affichées seulement si elles diffèrent de Début/Fin du programme ; placement écrit seulement s'il est « inséré ».
4. **7 jours glissants** : désormais « Personnalisée, 7 jours » (colonnes « P », « Période N » dans le tableau) ; seul `CALENDAR` est « Hebdomadaire ». Les nouveaux programmes restent Hebdomadaire par défaut.
5. **Repos unique daté en période personnalisée** : sa date ne suit pas un repos inséré qui décale le programme.
6. **Libellés d'échéance ailleurs** : l'élision « d’ » n'est appliquée qu'à la ligne de changement de phase (« Début d’Intensification ») ; les autres libellés gardent « Début de Accumulation ».
7. **« Une fois » dans la roulette** : conforme à D-702, alors que Planifier a déplacé « Aucune » dans un segmenté ; à confirmer sur iPhone.
8. **Contradiction D-698** (commit de doc `41fb70bc4`) : la doc dit « Pendant » grisé à une échéance ; le code suit la demande de Hermann (`413d836e5`, Pendant reste actif). *À CLARIFIER* — non bloquant pour ce lot.

## Tests

- Domaine : `programCalendar.d702.test.ts` (modèle, non-recoupement, repos unique, union, recalage après suppression de phase).
- Migration : `programCalendar.migration063.test.ts`.
- Synthèse : `restSummary.d702.test.ts` ; liste/tableau : `planDescription.test.ts` (D-701) ; écran : `ProgramScreens.test.tsx` (bloc « D-690, D-702 »).

## Complément du 15/12/2026 — phase sélectionnée

> Hermann, 15/12/2026 : « Écran Programme, appui sur une phase : ne pas changer la couleur de fond, mais écrire le extérieur en bleu KODJO avec liseré bleu aussi plus épais. »

Lu comme : texte (nom et durée) en bleu KODJO (`colors.primary`), liseré bleu de 2 (au lieu de 1,5 ou du liseré fin), fond et hachures de la phase inchangés.

| Comportement | Classe | Document |
|---|---|---|
| Frise au jour (`DayPhaseFrames`), bandes et noms du calendrier, en-tête des phases (`PhaseHeader`) : fond de la phase conservé, texte et liseré bleus de 2 | B | Cette spec ; formulations #E8EAFF annotées comme remplacées dans `programmes-frise-jour/spec-programmes-frise-jour.md` et `programmes-vues-descriptives/spec-programmes-vues-descriptives.md` |
| Séparation des jours dans une bande sélectionnée : retrait égal au liseré de 2 | D | — |

*Interprétation* : « le extérieur » est lu « le texte ». Le liseré épais est tracé à l'intérieur de la bande ; les hachures d'un repos peuvent le croiser.

## D-702 — Présentation de la modale Repos (22/12/2026)

- Source : registre ch. 07, D-702, « Présentation de la modale Repos » (branche `docs/programmes-paliers-reconciliation-20261210`, commit `1632e1ad4`). Demande de Hermann du 22/12/2026, recopiée : « une image sur la modale, dans le même format que la modale de date ». Figma : PROG 13h (14830:26981), 13d (14489:1425), 13f (14821:26963) ; modèle : PROG 13l (15300:27930) ; photo : « Photo — Repos » (15542:28347).
- Classe **B** : la règle est déjà écrite sur la branche de documentation, rien à appliquer sur la branche de code.
- Code :
  - l'en-tête de la carte de création (`ProgramFormatHeader`) est réutilisé : photo, dégradé, titre « Repos » en blanc, croix à gauche et coche à droite sur la photo ;
  - il est fixé hors de la zone qui défile, comme dans la carte de création, avec la même hauteur (150), les mêmes marges et les mêmes coins (12, carte en deux parties) ;
  - le comportement de la croix et de la coche est inchangé ;
  - [Le titre texte « Repos » centré (`ModalHeader`) et son séparateur sont remplacés.]
- Composant : `ProgramFormatHeader` accepte aussi une photo et un titre fournis, avec des noms accessibles et des identifiants de test propres. La silhouette du profil n'est lue que pour un format. La carte de création est inchangée.
- Photo : `assets/programmes-formats/repos.jpg`, en JPEG comme les photos des formats. *Interprétation* : la source Figma est en paysage (1792 × 768) et les photos des formats sont carrées (640 × 640). Un recadrage carré couperait le sujet dans l'en-tête. La photo est donc gardée en paysage, ramenée à 640 px de haut (1494 × 640).
