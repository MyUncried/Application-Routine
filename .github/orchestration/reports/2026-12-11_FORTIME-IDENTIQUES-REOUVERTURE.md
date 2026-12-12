# Rapport de mission — FORTIME-IDENTIQUES-REOUVERTURE (11/12/2026)

## Identifiant et objectif

- Mission : `FORTIME-IDENTIQUES-REOUVERTURE`. Suite du point ouvert du rapport `2026-12-11_FORTIME-TABLEAU-PAUSE-CORRECTIONS.md`.
- Branche : `feat/formats-presentation-champs` (PR #473). Commit de départ : `1e2a5964c`.

## Périmètre demandé

Question posée à Hermann : « à la réouverture, veux-tu retrouver le mouvement en Identiques (Tour 1 seul actif, les autres grisés) ? Si oui, il faut enregistrer ce choix avec la séance, ce qui modifie la règle du 14/11. » Réponse : « Oui ».

## Périmètre traité

Pour un mouvement en tour d'un For time, le choix Identiques est conservé quand la séance est rouverte. Le reste ne change pas :
- les cibles sont toujours enregistrées tour par tour (FT-5, correction 1) ;
- le dernier tour reste sans pause (D-681) ;
- l'exécution ne change pas ;
- buy-in et buy-out ne changent pas.

## Constats et comparaison historique

- **14/11/2026, FT-5, correction 1.** En tour, Identiques n'est qu'un raccourci de saisie. L'enregistrement est en Variables, avec une valeur par tour (`forTimeParameters` : `role !== "TOUR"` ; `seriesForRounds`). À la réouverture, `forTimeValuesOf` lisait donc `VARIABLE`.
- **11/12/2026, commit `1e2a5964c`.** Ce commit grise les colonnes héritées en Identiques. Le retour en Variables à la réouverture devient alors visible : les colonnes redeviennent actives.
- **Pourquoi l'enregistrement n'est pas passé en séries `UNIFORM`.** Une série `UNIFORM` porte une seule pause, appliquée à toutes les séries. Le dernier tour aurait donc reçu une pause, contraire à D-681. L'expansion `composedExpansion` joue la pause de la ligne du tour. On garde donc le stockage tour par tour et on ajoute un réglage de membre qui retient le choix.
- **Attribution.** Ce n'est pas un défaut. C'est une évolution de règle (classe B), démontrée par la réponse de Hermann.

## Modifications

- `formats/registry.ts` : nouveau réglage de membre For time `identicalSeries` (FLAG, facultatif), pour les natures SERIES et TOURS.
- `formatModels.ts` : à l'enregistrement, un mouvement en tour en Identiques reçoit `identicalSeries: 1` dans son format.
- `formatReedit.ts` (`forTimeValuesOf`) : le mouvement est relu en `UNIFORM` si trois conditions sont réunies :
  - le réglage est présent ;
  - le rôle est Tour ;
  - tous les tours portent encore les valeurs du Tour 1 (la pause du dernier tour n'est pas comparée).

  Sinon, il est relu en Variables. Ainsi, une modification tour par tour faite ailleurs n'est jamais écrasée.
- `forTimeSeries.ts` : la règle FT-5 de l'en-tête est annotée comme remplacée.
- Documentation (classe B) :
  - registre ch07 : ajout de D-681 (10) et annotation de la correction 1 ;
  - `_bmad-output/pre11/for-time-regles-series-tours-2026-11-14.md` : FT-5 annoté.
- Test `forTime.series.pre11` :
  - l'enregistrement reste tour par tour et porte `identicalSeries: 1` ;
  - la réouverture donne Identiques ;
  - l'autre mouvement reste en Variables ;
  - un tour modifié fait revenir le mouvement en Variables.

## Preuves et tests

- `npx tsc --noEmit` : aucune erreur.
- `jest --maxWorkers=2 forTime.series.pre11` : 10/10 PASS.
- `jest --maxWorkers=2 src/domain/sessions src/domain/execution src/infrastructure/database -t "For time|FOR_TIME|format|Format"` : 52 suites, 340 PASS.
- `jest --maxWorkers=2` sur `CompositionScreen.mouvementsFormats0612`, `FormatModelScreen*`, `formats.recette*`, `CompositionScreen.forTime*`, `FormatCard*` et `src/domain/sessions/formats` : 20 suites, 259 PASS, 32 ignorés.
- Suite élargie non relancée.

## Hypothèses non démontrées

- Le réglage est écrit par le récapitulatif du For time (écran des formats). Un mouvement ajouté en tour depuis la composition reste en Variables, comme avant.
- Persistance : le réglage passe par `encodeFormatSettings` et `decodeFormatSettings`, et il est validé par le registre. Aucun test SQLite natif n'a été lancé pour ce réglage.

## Hors périmètre

- Copie Figma `14430:1329` : toujours à trancher.

## Vérifications à faire sur iPhone

- Mettre un mouvement en boucle en Identiques, enregistrer, puis rouvrir : il doit être en Identiques, avec Tour 1 seul actif.
- Lancer la séance : chaque tour joue la pause du Tour 1, sauf le dernier.

## Fichiers modifiés

- `src/domain/sessions/formats/registry.ts`
- `src/domain/sessions/formatModels.ts`
- `src/domain/sessions/formatReedit.ts`
- `src/domain/sessions/forTimeSeries.ts`
- `src/domain/sessions/__tests__/forTime.series.pre11.test.ts`
- `docs/Specifications-fonctionnelles/07 – Registre des décisions de conception.md`
- `_bmad-output/pre11/for-time-regles-series-tours-2026-11-14.md`
- ce rapport

## Commit final et état Git

Commit qui contient ce rapport, poussé sur `origin/feat/formats-presentation-champs`. Arbre propre après le push.
