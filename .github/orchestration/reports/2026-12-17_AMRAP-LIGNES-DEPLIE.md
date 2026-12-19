# 2026-12-17 — AMRAP déplié : lignes des paramètres (D-707)

## Mission

- Objectif : demande de Hermann du 17/12/2026 sur le format AMRAP déplié dans la Composition.
  - Paramètres globaux : supprimer « Durée de chaque bloc » et « Nombre d'AMRAP ».
  - Mouvement en boucle : supprimer Rôle, Objectif, Incrément par tour ; ajouter Cadence en deuxième ligne des « Autres paramètres ».
  - Charge « Avec » : le champ Charge doit apparaître sous l'objectif.
- Branche : `feat/formats-presentation-champs`, départ `73b21ee6c`.
- Type : correction (code + documentation).

## PRESERVE / CHANGE / FORBIDDEN

- PRESERVE : page du format (non dépliée) ; valeurs enregistrées (durée, nombre d'AMRAP, rôle, incrément) ; tableau AMRAP ; autres formats.
- CHANGE : lignes du cadre global et de la feuille du mouvement, AMRAP déplié seulement ; règle d'application de « Avec ».
- FORBIDDEN : changement extrapolé (« Repos entre deux AMRAP » conservé, non cité) ; modification du For time.

## Constats

- Charge « Avec » sans valeur : la feuille refusait d'appliquer (charge requise), donc `loadOn` restait faux et le tableau n'affichait pas la charge. Même cause que le For time du 16/12. Test rouge avant correction, vert après.
- L'Incrément par tour manquant bloquait aussi l'application ; la ligne étant retirée, il n'est plus exigé dans la feuille (le tableau garde sa case rouge à saisir).

## Modifications

- `src/features/sessions/FormatModelScreen.tsx` : AMRAP déplié — cadre global sans Durée ni Nombre d'AMRAP.
- `src/features/activities/ExecutionParametersSheet.tsx` : `amrapInline` — ni Rôle, ni Objectif, ni Incrément ; Cadence dans « Autres paramètres » (après « De chaque côté ») ; « Avec » appliqué sans valeur.
- Test `CompositionScreen.mouvementsFormats0612.test.tsx` : lignes AMRAP attendues mises à jour ; deux tests ajoutés (paramètres globaux, Charge Avec / Sans).
- Documentation (classe B) : registre ch07 — D-707 ; ch13 (CE-FMT-02, cadre AMRAP) annoté.

## Preuves et tests

- `tsc --noEmit` : propre.
- `CompositionScreen.mouvementsFormats0612.test.tsx` : 55/55.
- 32 suites mentionnant AMRAP (sessions + activities), `--maxWorkers=2` : 675 réussis, 2 échecs préexistants (ExecutionParametersSheet AC7, D-434), 32 ignorés.

## Non traité / à clarifier

- Première phrase de la demande, « Mettre en forme les hauteurs, espacements entre et formats de lignes » : cible non identifiée (lignes du cadre global déjà à 35, feuille déjà alignée). Question posée à Hermann.
- « Autres paramètres » se referme après une saisie au tableau en AMRAP (correctif du For time du 16/12 non étendu, non demandé).

## Vérifications sur iPhone

- AMRAP déplié : cadre global sans Durée ni Nombre d'AMRAP ; mouvement : Mode, Charge, Autres paramètres (De chaque côté, Cadence) ; « Avec » fait apparaître la charge sous l'objectif.

## Commit final / état Git

Commit de livraison : voir `git log` (message « fix(amrap): … D-707 ») ; branche poussée, puis fusionnée dans `integration/fortime-programmes-20261211`.

## Complément du 17/12/2026 (D-707 (5))

- Demande : « Repos entre deux AMRAP […] n'est pas nécessaire » ; « Remplacer "Repos entre chaque tour de boucle" par "Repos entre les tours" ».
- Format déplié : ligne « Repos entre deux AMRAP » retirée, même au-delà d'un AMRAP enregistré (valeur inchangée).
- Libellé `loopRestSeconds` : « Repos entre les tours » (fr), « Rest between rounds » (en) — AMRAP seul utilise cette clé.
- Tests : tsc propre ; mouvementsFormats0612 + tableauUnique + i18n : 182/182.
- Docs : registre D-707 (5), ch13 annoté.
