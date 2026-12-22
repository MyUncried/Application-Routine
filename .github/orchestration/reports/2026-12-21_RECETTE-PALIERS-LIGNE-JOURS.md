# Rapport de mission — RECETTE-PALIERS-LIGNE-JOURS (21/12/2026)

## Identifiant et objectif
- Identifiant : RECETTE-PALIERS-LIGNE-JOURS.
- Demande de Hermann (verbatim) : « Faire apparaître / disparaître la ligne du choix des jours juste au dessous de la ligne Jours ».
- Écran : feuille Paliers (`src/features/programs/RoutineLevelsSheet.tsx`), Figma PROG 14.

## Branche et commit de départ
- Branche : `programmes/lot-6-repetition-jours-20261221`.
- Départ : `8598cdcc5`.

## Périmètre demandé / traité
- Demandé : position de la ligne des pastilles des jours (L M M J V S D) ouverte par la case Jours d'un palier.
- Traité : exactement ce point ; documentation de D-713 annotée (classe B).

## PRESERVE / CHANGE / FORBIDDEN
- PRESERVE (inchangés, vérifiés par les 45 tests existants) : ouverture par la case Jours d'un palier non passé et en semaines,
  encadrement de la case, fermeture par la même case, changement de palier, contenu de la ligne (libellé « Jours » + `WeekdayPills`),
  valeurs et ▲ ▼, enregistrement, durées et courbe du mouvement (`CIRCUIT_REVEAL_DURATION_MS` / `CIRCUIT_HIDE_DURATION_MS`,
  `CIRCUIT_REVEAL_BEZIER`, réduction des animations), hauteur de la ligne (48), reste du tableau et cadre du passage.
- CHANGE : la ligne s'ouvre dans le tableau, juste sous la ligne Jours, sur toute la largeur ; elle repousse les lignes suivantes
  (intervalle sous la case Jours dans chaque colonne, éléments décalés) ; elle se referme de même. Filet du dessus porté par la ligne.
- FORBIDDEN (non touchés) : `PeriodDrawer` (composant partagé, inchangé), autres écrans, formats, données, migrations.

## Constats
- Avant : `PeriodDrawer` sous le tableau (après les colonnes), conformément au texte de D-713 « sous le tableau ».
- La demande change cette règle : classe B.

## Modifications réalisées
- `RoutineLevelsSheet.tsx` : avancement partagé (`useSharedValue`) créé avant le retour anticipé ; composant `DaysMotion` (mêmes durées
  et courbe que `PeriodDrawer`) ; intervalle animé sous la case Jours dans la colonne des libellés, Réf. et chaque palier ; ligne en
  position absolue sous la ligne Jours (`daysTop` = en-tête + lignes de Planification), hauteur animée, contenu calé en bas ; lignes
  d'éléments décalées du même avancement. Import `PeriodDrawer` et style `tableRule` devenus inutiles retirés.
- Test ajouté : ligne dans le tableau, à 32 + 3 × 34 du haut, accessible une fois ouverte.
- `spec-lot6.md` : point 5 des corrections du 21/12/2026 (décision verbatim, classes B et D).
- Patch documentaire `integration-documentaire-planification-suivie.patch` régénéré : annotations datées de D-713 « Jours »
  (registre ch. 07) et du complément D-713 (DSF-PROGRAMMES), texte d'origine conservé.

## Synchronisation code / documentation
- Classe B (règle de placement de D-713) ; classe D pour l'animation partagée.
- Source normative absente de la branche (`docs/programmes-paliers-reconciliation-20261210` @ `93a12b618`, non fusionnée) :
  correction **préparée, non appliquée** ; `git apply --cached --check` sur un index temporaire, patch committé : OK.

## Preuves et tests
- `npx jest src/features/programs/__tests__/RoutineLevelsSheet.test.tsx` : 46/46.
- `npx tsc --noEmit -p .` : OK.
- eslint (fichier et test) : 0 erreur ; 1 avertissement préexistant (`tableCellStyle` inutilisé dans le test).
- Aucun test de migration (aucune migration).

## Hypothèses non démontrées
- Fluidité du mouvement et absence de décalage visuel entre colonnes : à voir sur iPhone (Jest ne joue pas l'animation).

## Non corrigé / hors périmètre
- Aucun.

## Vérifications sur appareil réel
- Cahier « Recette Programmes lot 2 », point 248.

## Fichiers modifiés
- `src/features/programs/RoutineLevelsSheet.tsx`
- `src/features/programs/__tests__/RoutineLevelsSheet.test.tsx`
- `_bmad-output/programmes-lot6-repetition-jours/spec-lot6.md`
- `_bmad-output/programmes-lot6-repetition-jours/integration-documentaire-planification-suivie.patch`

## Commit final et état Git
- Code et documentation : `36fe34c59`. Rapport : commit qui contient ce fichier. Cahier : version `1797856377-2652` (point 248).
- État Git : voir compte rendu final (branche poussée vers `origin`).
