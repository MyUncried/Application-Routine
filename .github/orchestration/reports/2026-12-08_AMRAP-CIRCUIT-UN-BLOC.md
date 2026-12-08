# 2026-12-08 — AMRAP-CIRCUIT-UN-BLOC

## Identifiant et objectif

Question de Hermann du 08/12/2026, pendant la recette iPhone :

> « Création d'un circuit sur un AMRAP. On s'est dit qu'on ne modifiait pas le comportement actuel qui interdit un circuit sur un AMRAP à deux blocs, mais qui l'autorise sur un AMRAP à un bloc, est ce que je me trompe ? Car je n'arrive plus à créer un circuit sur un amrap à un bloc or il me semble qu j'y étais arrivé. Peux-tu vérifier tout ça ? »

Diagnostic seul : aucun fichier applicatif modifié.

## Branche et commit de départ

`feat/distance-lot-1-socle-exercice-libre` (worktree `C:\Dev\KODJO-DISTANCE`), départ `d07d9bf1b`. PR #468, sans fusion.

## Périmètre demandé / traité

Demandé : vérifier la règle et pourquoi la création échoue. Traité : la règle du domaine, la proposition « Créer → Circuit » de la Composition, les chemins d'enregistrement et de réédition d'une carte AMRAP. Les données de l'iPhone ne sont pas accessibles depuis le poste.

## Constats

1. **La règle n'a pas changé.** `cardIsFormatObject` (`formatObjectConversion.ts`) → `carrierToComposed`, cas AMRAP, D-626 (5) : une carte AMRAP à 1 bloc dont le repos entre blocs (caché) vaut 0 s ou 120 s devient un Format seul ; elle est proposée pour « Créer → Circuit » (`nestedFormatEntry`, `envelopeCandidates`, `layoutOperations.ts`). À plusieurs blocs, c'est un circuit de blocs (D-619) : refusée. Aucun commit depuis le 04/12 ne touche cette règle (commits du 07/12 : Récupération entre les blocs, champ distinct `blockRecoverySeconds`, sans effet sur ce test).
2. **Carte AMRAP neuve à 1 bloc : admise.** À la création, le repos caché est remis à 0 quand il n'y a qu'un bloc (`buildComposedModelElements`, `formatObjectRules.ts`). Vérifié par un test temporaire (non conservé) sur le chemin d'enregistrement réel : 1, 2 et 3 mouvements, avec Buy-in, avec Récupération 60 s → chaque carte est proposée.
3. **Exception connue (D-626 (5), mémoire du 04/12) : réédition.** `applyModelReedit` (`formatReedit.ts`) ne remet pas le repos caché à 0. Une carte passée à 2 blocs avec un repos autre que 120 s, puis ramenée à 1 bloc, garde ce repos caché : elle est alors refusée, alors qu'elle affiche « 1 bloc ». Hermann avait choisi le 04/12 de ne pas y toucher (les blocs passeront au Circuit).
4. La Composition n'ajoute aucun autre filtre (bouton « Circuit » actif dès qu'un candidat existe ; cadre de désignation présent sur les cartes de format, niveau Séance et Cycle).

## Preuves et tests

- `formatObject.step4.test.ts` : 54 / 54 (dont « AMRAP à un mouvement » et « AMRAP à deux mouvements » : Circuit créé, enregistré, relu, exécuté).
- Test temporaire du chemin d'enregistrement réel : 5 / 5, supprimé après exécution.

## Hypothèses non démontrées

La carte que Hermann n'arrive pas à mettre dans un Circuit est probablement dans le cas 3 (déjà passée à plusieurs blocs avec un repos modifié). Non vérifié : sa séance est sur l'iPhone.

## Éléments non corrigés / hors périmètre

Le cas 3 n'est pas corrigé (décision de Hermann du 04/12, règles D-626 (5) / D-619 gelées jusqu'aux blocs portés par le Circuit).

## Vérifications sur iPhone

Créer un AMRAP neuf à 1 bloc, l'enregistrer, puis « Créer → Circuit » : la carte doit être proposée. Si la carte en échec a déjà eu plusieurs blocs, c'est le cas 3.

## Synchronisation code / documentation

Aucune modification de code : sans objet.

## Fichiers modifiés

Ce rapport.

## Commit final et état Git

Voir le commit qui contient ce rapport (`git log`) ; branche poussée sur la PR #468.
