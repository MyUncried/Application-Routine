# PROGRAMMES — pastille « Semaine prochaine » dans la vue liste (recette n° 15 du 13/12/2026)

## Identifiant et objectif

`PROGRAMMES-LISTE-SEMAINE-PROCHAINE` : demande de Hermann du 13/12/2026, « Mettre une pastille "Semaine prochaine" dans la vue liste ». Méthode : BMAD.

## Branche et commit de départ

`programmes/vues-descriptives-20261213`, `1e8d8422d`, arbre propre, synchronisé avec origin.

## Périmètre demandé et traité

- **Pastille « Semaine prochaine »** : ajoutée dans la liste par semaine. Traité.
- **Tableau** : non modifié, la demande ne portait que sur la liste.
- **Q-CAL1 (pastilles du calendrier)** : la proposition de Hermann est recopiée dans la spec. Elle attend sa confirmation entre « … » et « +N » ; rien n'est mis en œuvre.

## Constats

La liste avait déjà une pastille « Cette semaine » (`week.current`). La nouvelle pastille reprend son format.

## Modifications réalisées

- `planDescription.ts` : nouveau champ `next` de `DescriptiveWeek`. Il marque la première semaine qui commence dans les 7 jours suivant aujourd'hui, ce qui couvre aussi la période avant le début du programme. Il y a au plus une pastille.
- `ProgramPlanDescriptive.tsx` : pastille `program-plan-week-next-<index>`, avec le style de « Cette semaine ».
- i18n : `descriptive.nextWeek`, « Semaine prochaine » / « Next week ».
- Tests :
  - `planDescription.test.ts` : nouveau test couvrant trois cas : semaine suivant la semaine en cours, avant le début dans les 7 jours, et avant le début au-delà de 7 jours.
  - `ProgramScreens.test.tsx` : pastille sur la carte de la semaine 2, une seule.
  - `ProgramPlanDescriptive.test.tsx` : champ `next` ajouté au jeu de données.
- Spec BMAD : recette n° 15 et tableau de synchronisation.
- Patch documentaire régénéré.

## Synchronisation code et documentation

- **Classe** : B.
- **Document annoté** : registre, D-692 *Liste par semaine*.
- **Nouvelle base du patch** : `_bmad-output/programmes-vues-descriptives/doc-d633-calendrier-prog21-20261213.patch`, régénéré sur la nouvelle tête de `docs/programmes-paliers-reconciliation-20261210`, `6bacc88f8`.
- **Conflit résolu** : le commit `6bacc88f8` modifiait la ligne voisine *Tableau par phase*. J'ai gardé le texte de la branche pour le tableau et nos annotations pour la liste.
- **Vérification** : `git apply --cached --check` sur un index temporaire, OK.
- **Statut** : **préparé, non appliqué**.

### Incident pendant la régénération

- **Erreur** : une première tentative a écrasé le fichier de patch par un patch partiel.
- **Restauration** : le fichier a été restauré depuis le blob committé, qui s'appliquait bien sur `3944bf82c`.
- **Piège** : un `git checkout` du fichier le convertit en CRLF (`core.autocrlf=true`) et le rend inapplicable. La restauration a donc été faite octet pour octet, avec `git show HEAD:<fichier>`.
- **Vérification** : le patch final a été vérifié avant d'être committé.

## Preuves et tests

- `npx tsc --noEmit` : aucune erreur.
- `npx eslint src/features/programs` : aucune erreur.
- `npx jest -w 2 src/domain/programs src/features/programs src/shared/i18n src/domain/planning src/infrastructure/database/repositories` : 40 suites, 424 tests, PASS.

## Hypothèses non démontrées

- **Rendu de la pastille** : sur une ligne étroite, la pastille plus longue que « Cette semaine » réduit la place des dates, qui se tronquent sur une ligne. Ce rendu reste à voir sur iPhone.

## Non corrigé ou hors périmètre

- **Q-CAL1** : en attente de la réponse de Hermann.
- **Tableau** : pas de repère « Semaine prochaine ».

## Vérifications sur iPhone

1. Programme en cours, vue liste : « Cette semaine » sur la semaine en cours et « Semaine prochaine » sur la suivante.
2. Programme qui commence dans moins de 7 jours : « Semaine prochaine » sur la première semaine.
3. Dates de la semaine lisibles à côté de la pastille.

## Fichiers modifiés

- `src/features/programs/planDescription.ts`
- `src/features/programs/ProgramPlanDescriptive.tsx`
- `src/shared/i18n/resources/frPrograms.ts`
- `src/shared/i18n/resources/enPrograms.ts`
- `src/features/programs/__tests__/planDescription.test.ts`
- `src/features/programs/__tests__/ProgramScreens.test.tsx`
- `src/features/programs/__tests__/ProgramPlanDescriptive.test.tsx`
- `_bmad-output/programmes-vues-descriptives/spec-programmes-vues-descriptives.md`
- `_bmad-output/programmes-vues-descriptives/doc-d633-calendrier-prog21-20261213.patch`
- ce rapport

## Commit final et état Git

- **Commit** : un seul, qui contient le code, les tests, la spec, le patch et ce rapport. Son hash figure dans le compte rendu à Hermann.
- **État** : branche poussée, arbre propre.
