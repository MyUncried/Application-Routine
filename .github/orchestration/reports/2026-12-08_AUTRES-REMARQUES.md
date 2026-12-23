# 2026-12-08 — AUTRES-REMARQUES

## Identifiant et objectif

Recette iPhone du 08/12/2026, Hermann : « J'ai réalisé les autres tests, il faut corriger les points qui sont dans autres remarques ». Source : zone « Autres remarques » du cahier de recette (document `results/constats`, version 2935, 08/12/2026 17:08) :

> a) changement d'unité dans le clavier : lorsqu'on a saisi une unité de longueur, puis qu'on passe d'une unité à l'autre sans quitter le focus, la valeur doit être est convertie dans l'unité choisie.
> b) clavier du tableau des séries variables : lorsqu'on sélectionne la valeur "A l'échec", elle n'apparaît pas immédiatement dans le champs, il faut attendre de fermer le clavier pour voir apparaître la valeur. On a donc l'impression que ça ne marche pas.
> c) clavier du tableau des séries fixes : le bouton "à l'échec" doit être présenté aussi.
> d) Ouverture du clavier : lorsqu'il se ferme le contenu de l'écran saute à sa position initiale au lieu de glisser de manière synchronisée avec le clavier.
> e) Ecran de synthèse de séance : l'information du nombre de tours TN ou de séries SN doit toujours être affichée.
> f) Format "Paramètres à compléter" : un liseré rouge doit faire le tour du cadre du format, replié ou déployé du déployé.
> g) Clavier incrément : AMRAP : le symbole +/- n'est pas centré verticalement dans son cadre. Death by : le bouton +/- n'apparaît pas, à la place on a l'option "Répétition / Durée" ; la valeur de l'incrément n'est pas centrée horizontalement dans son cadre.
> j) à noter des problèmes persistant de performance […]

## Branche et commit de départ

`feat/distance-lot-1-socle-exercice-libre` (worktree `C:\Dev\KODJO-DISTANCE`), départ `698149ee2`. PR #468, sans fusion.

## Périmètre demandé / traité

a à g traités, sauf le bouton ± du Death by (g, 2e point) : arrêté pour arbitrage (règle écrite contraire, voir plus bas). j : note de performance déjà relevée le 04/12, sans demande de correction ; non traitée.

## Constats et modifications

- **a — Unité convertie.** Le bouton d'unité gardait le nombre tapé avec la nouvelle unité (règle écrite : conception Distance § 3, « le nombre tapé garde sa valeur avec la nouvelle unité »). Désormais la valeur tapée est validée puis affichée convertie (même longueur) : feuille des paramètres (`setDistanceCellUnit`, `ExecutionParametersDraft.ts`) et écran de fin de séance (`EndSessionScreen.tsx`). L'appui long (choix du système) est inchangé.
- **b — « À l'échec » affiché aussitôt.** Clavier ouvert, une case à l'échec affichait « 00:00 » ou « 0 » atténué jusqu'à la fermeture. Nouvelle propriété `focusedEmptyDisplay` de `KeyboardField` : « à l'échec » affiché tant que rien n'est tapé (séries variables et Cible commune).
- **c — « À l'échec » en séries identiques.** Cible commune du tableau des séries identiques de l'exercice libre déplié : bouton « À l'échec » au premier emplacement de la barre ; il bascule la Condition d'arrêt (`setStopCondition`) là où elle est modifiable (ni imposée, ni refusée, ni For time). Limité à l'exercice libre déplié : dans la modale, la case de la Cible disparaît à l'échec (règle existante), le bouton y retirerait la case en saisie.
- **d — Clavier qui se ferme.** Cause : la place réservée au clavier sous la liste de la Composition était retirée d'un coup à `keyboardWillHide` ; la liste défilée dans cette place revenait aussitôt en butée. La réserve est désormais une vue en fin de liste (`composition-keyboard-reserve`), retirée pendant la descente du clavier (durée de l'événement, courbe du clavier) ; posée d'un coup à l'apparition (comportement inchangé).
- **e — Série / Tour toujours écrit.** `enteredValueRows` (`endSession.ts`) : « S n » / « T n » écrit sur chaque ligne. Exercice et Cycle gardent la non-répétition.
- **f — Format à compléter.** `FormatCard` : propriété `incomplete`, liseré rouge de la carte d'exercice à compléter autour de toute la carte (repliée ou dépliée), teinte du format gardée ; calculé comme la teinte d'un Circuit replié (`collapsedCircuitTone` : un mouvement à compléter, ou un dépassement d'intervalle EMOM).
- **g — AMRAP, ± centré.** Les signes « + » et « − » de la barre étaient des caractères, dont la place dans la ligne dépend de la police. Ils sont dessinés (traits de 2, bras de 11, centres à 9), groupe centré exactement dans le bouton.
- **g — Death by, valeur centrée.** Incrément du tableau du Death by : valeur centrée dans sa case (elle était calée à droite, règle du 26/11 sur la dernière colonne ; en-tête de colonne inchangé).

## Arbitrage nécessaire (non traité)

g, Death by : « le bouton +/- n'apparaît pas, à la place on a l'option "Répétition / Durée" ». Règle écrite contraire : `docs/KODJO-Formats-entrainement-2026-11-02.md` l. 718 et 1111 — « l'incrément du Death by reste positif », « Le Death by conserve un incrément positif, au minimum +1 dans l'unité choisie (§13 du complément du 5 novembre) » ; bornes du domaine `increment` ≥ 1. Un incrément négatif changerait le calcul du Death by (objectif départ + incrément × (rang − 1)) et sa fin. Question posée à Hermann ; rien n'est changé d'ici là.

## Preuves et tests

- Activités et fin de séance (`src/features/activities`, `endSession`) : 1 102 réussis avant les points d à g ; après, `ExecutionParametersSheet*`, `KeyboardAccessoryBar.signe0812`, `recette2611soir`, `distance*`, `tableauFluide0812`, `endSession.valeursSaisies0812` : réussis (voir commit).
- Tests ajoutés : « autres remarques b et c » (`tableauFluide0812`), unité convertie (`endSession.valeursSaisies0812`, `ExecutionParametersSheet.distance`).
- Tests mis à jour (règle remplacée) : « 00:00 » à l'échec → « à l'échec » (4 cas) ; « T1 écrit une fois » → toujours écrit ; incrément du Death by plus calé à droite ; signes ±.
- Formats : `FormatModelScreen*`, `formats.recette*`, `FormatCard*` : réussis (test d'alignement de l'incrément du Death by mis à jour).
- Composition (`CompositionScreen*`, 769 tests) : 756 réussis, 5 échecs dont 3 préexistants (`r7`, `CompositionScreen.test` ×2), 1 instable déjà signalé (`recette1`, fermeture attendue par une minuterie réelle ; réussi à deux relances isolées) et 1 dû à la réserve du clavier (`circuitActions0411`, marge basse → vue de réserve), mis à jour. Sous-ensemble relancé après correction : 332 / 332.
- Exécution (`src/features/execution`) : 264 / 264.
- Tiroir des paramètres avancés : le conteneur n'est plus prévenu qu'aux changements de mouvement (aucun rendu au montage ni au démontage d'un tiroir immobile).
- `npx tsc --noEmit -p .` : 0 erreur.

## Hypothèses non démontrées

- d : la cause est déduite du code (réserve retirée d'un coup) ; non tracée sur l'iPhone.
- g (AMRAP) : le décalage vertical des caractères n'a pas été mesuré ; des traits dessinés se centrent par construction.
- Aucun test automatique ne juge le rendu ni le mouvement.

## Vérifications sur iPhone

a : saisir 400 m, toucher l'unité → 0,4 km (feuille et fin de séance). b : séries variables, « À l'échec » → « à l'échec » dans la case, clavier ouvert. c : exercice libre déplié, séries identiques, toucher la Cible → « À l'échec » dans la barre. d : Composition, champ d'un exercice libre déplié en bas de liste, fermer le clavier → la liste redescend avec lui. e : fin de séance avec un circuit → T1 sur chaque ligne. f : format avec un mouvement à compléter → liseré rouge, replié et déplié. g : ± AMRAP centré ; incrément du Death by centré dans sa case.

## Synchronisation code / documentation

- a, e : classe B (demandes explicites). Sources normatives sur la branche non fusionnée `docs/distance-gps-20261207` (conception Distance § 3 et § 9, registre D-665, contrat CE-UI-08) : patch **préparé, non appliqué**, `git apply --check` réussi sur un index temporaire : `.github/orchestration/reports/patches/2026-12-08_AUTRES-REMARQUES-docs-distance-gps.patch`.
- b, c : classe B — annotation datée de D-434 (`docs/Specifications-fonctionnelles/07 – Registre des décisions de conception.md`), texte d'origine conservé.
- f : classe B — complément daté en § 13 de `docs/KODJO-Formats-entrainement-2026-11-02.md`.
- d : classe A (règle existante : le clavier et le contenu glissent ensemble, d607-clavier).
- g : classe B pour le centrage de l'incrément du Death by (règle du 26/11 « dernière colonne alignée à droite » remplacée pour cette case, annotée dans le code) ; D pour le dessin du ±.

## Fichiers modifiés

`src/domain/activities/ExecutionParametersDraft.ts`, `src/features/activities/ExecutionParametersSheet.tsx`, `src/features/activities/KeyboardField.tsx`, `src/features/activities/KeyboardAccessoryBar.tsx`, `src/features/execution/EndSessionScreen.tsx`, `src/features/execution/endSession.ts`, `src/features/sessions/CompositionScreen.tsx`, `src/features/sessions/FormatCard.tsx`, `src/features/sessions/FormatModelScreen.tsx`, tests associés, `docs/Specifications-fonctionnelles/07 – Registre des décisions de conception.md`, `docs/KODJO-Formats-entrainement-2026-11-02.md`, le patch ci-dessus, ce rapport.

## Commit final et état Git

Voir le commit qui contient ce rapport ; branche poussée sur la PR #468.
