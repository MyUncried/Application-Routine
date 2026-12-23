# 2026-12-15 — PROGRAMMES-PERIODE-REPOS-D701-D702

## Identifiant et objectif

Développement BMAD de D-701 (période du programme dans la carte des dates, vocabulaire hebdomadaire/personnalisée, vues liste et tableau) et de D-702 (plusieurs repos par programme), d'après le registre et le contrat CE-PROG-02-C de la branche de documentation et les frames Figma PROG 13c à 13h.

## Branche et commit de départ

- Branche : `programmes/lot-5-paliers-20261214` (worktree `C:\Dev\kodjo-programmes-lot2`).
- Départ : `04bda445b`.
- Sources : `docs/programmes-paliers-reconciliation-20261210` @ `d1e757231` (non fusionnée) ; Figma `G6RY5Ebhgwb4AHIOYDwwvg`, nœuds 14409:25937, 14489:1425, 14687:26238, 14821:26963, 14827:26928, 14830:26981 (lecture seule).

## Périmètre demandé

D-701 et D-702 complets, primitives natives iOS, sans régression de la carte des dates, des thèmes (D-694), des échéances (D-698) ni des vues du plan ; synchronisation code/documentation ; tests (modèle et migration, non-recoupement, repos unique, vocabulaire, colonnes du tableau, liste par semaine en période personnalisée) ; liste de contrôles iPhone.

## Périmètre réellement traité

Tout le périmètre demandé. Détail et interprétations : `_bmad-output/programmes-periode-repos-d701-d702/spec-periode-repos-d701-d702.md`.

## Constats

- Le modèle passe d'un repos (`rest` + `restMode`) à une liste `rests[]`, chaque repos portant son placement ; la lecture des anciens réglages reste assurée (`normalizeCalendarSetting`), et la migration SQLite 063 convertit les réglages enregistrés.
- Le calendrier natif SwiftUI ne sait pas griser des jours isolés : le non-recoupement d'un repos unique est garanti par refus avec raison (À CLARIFIER n° 1 de la spec).
- Les 7 jours glissants deviennent « Personnalisée, 7 jours » (colonnes « P ») : conséquence directe de D-701.

## Preuves et tests

- `npx tsc --noEmit` : propre.
- `npx eslint` sur les fichiers modifiés : propre. Les 43 erreurs d'`eslint src` sont dans des fichiers que ce lot ne touche pas (`src/domain/sessions`, `src/features/activities`), antérieures.
- Jest (`-w 2`) : voir « Résultat Jest complet » ci-dessous.
- Nouveaux tests : `programCalendar.d702.test.ts` (7), `programCalendar.migration063.test.ts` (1), `restSummary.d702.test.ts` (3), `planDescription.test.ts` (+2 D-701), `ProgramScreens.test.tsx` (bloc D-690/D-702 réécrit : 15 tests, dont plusieurs repos, repos unique, glisser, ligne Période).

## Hypothèses non démontrées

- Rendu et gestes sur iPhone (aucune vérification visuelle automatique, conformément aux règles du projet).
- Le glisser à gauche est vérifié par l'action d'accessibilité de `SwipeActionsRow` ; le geste lui-même relève de ses tests et de l'iPhone.

## Modifications réalisées

Domaine (`ProgramStructure`, `programCalendar`, `phaseMutations`, `programCopy`), migration 063 et version de base 63, service et dépôt, écran du programme (ligne Période), carte des repos réécrite, synthèse des repos (`restSummary.ts`), phrase du réglage, vues liste et tableau, i18n FR/EN, tests adaptés (version 63 dans les tests de migration). Renumérotation du patch documentaire du lot 5 en D-703.

## Éléments non corrigés ou hors périmètre

- Contradiction D-698 « Pendant » (doc `41fb70bc4`) vs demande de Hermann (`413d836e5`) : À CLARIFIER, non traitée.
- Erreurs eslint préexistantes hors programmes.
- Aucune fusion de branche de documentation ; patch D-703 préparé, non appliqué.

## Vérifications restant à effectuer sur iPhone

1. Carte des dates : ligne « Période » entre « Date de fin fixe » et « Thème de couleurs » ; segmenté Hebdomadaire | Personnalisée, roulette « N jours », aides grises.
2. Refus du changement de période après une séance passée : raison sous la ligne.
3. Carte « Repos » : titre centré, « Ajouter un repos » bleu, synthèse sur deux lignes, chevron qui tourne, un seul repos déplié.
4. « Une fois » en tête de la roulette de fréquence ; ligne « Date » ; synthèse « 1 semaine le lun. 16 nov. ».
5. Date d'un repos unique sur un autre repos : refusée avec « Ce repos chevaucherait un autre repos. » (jours non grisés).
6. Glisser à gauche pour supprimer, sans confirmation, dans la modale.
7. Phrase « Par semaines calendaires, … » et « …, avec 2 repos. ».
8. Liste en période personnalisée : semaines calendaires et ligne « Début d’… · jeu. 15 » ; tableau « P5 » + date, titre « Progression par période ».
9. Programme existant après migration : son repos est le premier de la liste, calendrier inchangé.
10. Suppression d'une phase bornant un repos : borne recalée sur l'échéance la plus proche.

## Fichiers modifiés

88 entrées (`git status --porcelain` avant commit) : code et tests sous `src/`, `_bmad-output/programmes-periode-repos-d701-d702/`, `_bmad-output/programmes-lot-5/`, `_bmad-output/programmes-echeances/`, ce rapport. Liste exacte : `git show --stat` du commit de livraison.

## Commit final et état Git

Commit de livraison : voir le message final de la mission (le hash ne peut pas figurer dans le commit qui le produit). Branche poussée sur `origin/programmes/lot-5-paliers-20261214`, sans fusion.

## Résultat Jest complet

- `npx jest -w 2` (toute la base) : 664 suites, 8 457 tests ; 8 365 réussis, 47 ignorés, 45 en échec dans 20 suites.
- 3 échecs venaient de ce lot : `migration036`, `migration041`, `migration062` attendaient la version 62. Corrigés en 63, puis relancés : verts.
- Les 42 autres échecs, dans 17 suites, concernent des fichiers que ce lot ne modifie pas : `src/features/sessions`, `src/features/activities`, `src/features/execution`, `app/__tests__/formatsWindowRoute`, `SqliteSessionRepository`, `mfn*`, et `pre4Story11Controls` (empreinte de `tokens.ts`). Ils sont déjà notés comme existants dans `2026-12-13_PROGRAMMES-CARTE-ROUTINE-COPIE-D695-D696.md` et `2026-12-14_D638-ROUTINES-COULEURS-PROGRAMMES.md`. Ce lot ne les corrige pas. Leur présence à `04bda445b` n'a pas été revérifiée, faute d'un second worktree équipé.
- Suites des programmes, du planning et du domaine : vertes.

## Complément — fréquence en gras (écran Routines)

- Demande de Hermann (15/12/2026) : « Ecran Routines : mettre la fréquence de la carte de routine en gras ».
- Modification : `src/features/planning/JournalRoutineCard.tsx`, style `repetition` (Inter SemiBold, 600) sur la ligne de fréquence de la carte complète. La variante de sélection, utilisée dans le filtre des routines, n'affiche pas de fréquence et ne change pas.
- Synchronisation code / documentation : rendu seulement, sans règle métier ni contrat. Classe B de rendu, sur demande explicite. Elle est tracée ici, dans le commentaire du style et dans le cahier de recette (point 91). Aucun document normatif à modifier.
- Tests : `JournalRoutineCard.c2311.test.tsx` vérifie la graisse ; `npx jest -w 2 src/features/planning` : 283 réussis, 1 ignoré ; tsc et eslint propres.
- À vérifier sur iPhone : fréquence en gras sur les cartes de l'écran Routines, et pas de troncature nouvelle.

## Complément — filtre par lot dans le cahier de recette

- Demande de Hermann (15/12/2026) : ajouter au cahier « Recette Programmes lot 2 » le lot, comme dans le cahier « Recette Programmes ».
- Fait dans l'artifact (version `1797332198-ab64`) : filtre « Version » repris du cahier Programmes. Il propose « Toutes », puis chaque lot avec son nombre de points, les plus récents d'abord ; il ne montre que les points dont la version courante vient du lot choisi ; le choix est mémorisé.
- Correction : les points 81 à 91 partageaient la même clé d'enregistrement (« D-701 », « D-702 »). Chacun a maintenant sa propre clé, égale à son identifiant.
- Aucun fichier applicatif modifié ; aucun test applicable.

## Complément — points devenus sans objet dans le cahier

- Demande de Hermann (15/12/2026) : classer « Sans objet » les tests qui ne sont plus pertinents.
- Revue des points sans verdict : seul le point 76 (`d698-repos`) décrit un écran remplacé, l'ancienne carte de structure à un seul repos avec interrupteur. Il est classé Sans objet, avec une note qui renvoie aux points 85 à 87 et 90. Les autres points sans verdict décrivent un comportement encore en place.
- Constat : un OK a été enregistré à 10:54 sous l'ancienne clé commune « D-701 » (points 81 à 84), avant la correction des clés. On ne peut pas savoir à quel point il se rapporte ; il n'est rattaché à aucun.

## Complément — phase sélectionnée sur l'écran Programme

- Demande de Hermann (15/12/2026) : « Écran Programme, appui sur une phase : ne pas changer la couleur de fond, mais écrire le extérieur en bleu KODJO avec liseré bleu aussi plus épais. » Lu comme : texte en bleu KODJO.
- Départ : `fab5e8a23`.
- Modifications :
  - `ProgramPlan.tsx`, frise au jour : la phase sélectionnée garde son fond (blanc ou couleur de la phase) ; nom et durée en bleu (`colors.primary`, #0508E5) ; liseré bleu de 2.
  - `ProgramPlan.tsx`, calendrier : la bande garde son fond et ses hachures ; liseré bleu de 2 ; nom en bleu ; la séparation des jours dans la bande ne coupe pas le liseré.
  - `ProgramPhases.tsx`, en-tête des phases : liseré bleu de 2 au lieu de 1,5 ; nom et durée en bleu.
  - Le fond #E8EAFF et les hachures #6157B8 de la sélection sont retirés.
- Synchronisation code / documentation : classe B. La décision est consignée dans `_bmad-output/programmes-periode-repos-d701-d702/spec-periode-repos-d701-d702.md`. Les formulations #E8EAFF sont annotées comme remplacées dans `spec-programmes-frise-jour.md` et `spec-programmes-vues-descriptives.md`, avec le texte d'origine conservé.
- Tests :
  - `calendar.prog21`, `dayStrip.frise-jour` et `ProgramScreens` sont mis à jour.
  - `npx jest -w 2 src/features/programs` : 30 suites, 286 tests réussis.
  - tsc et eslint sur les fichiers modifiés : propres.
- Non vérifié : sur une phase sélectionnée qui contient un repos, les hachures peuvent croiser le liseré épais.
- À vérifier sur iPhone :
  - lisibilité du texte bleu sur les couleurs de phase foncées ;
  - épaisseur du liseré dans la frise au jour et dans le calendrier.
