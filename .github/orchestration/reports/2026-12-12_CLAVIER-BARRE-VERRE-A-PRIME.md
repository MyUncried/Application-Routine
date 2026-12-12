# Mission CLAVIER-BARRE-VERRE-A-PRIME — barre du clavier iOS sur verre, rattachée sur tous les écrans (essai A′)

## Identifiant et objectif

- Identifiant : `CLAVIER-BARRE-VERRE-A-PRIME` (session du 11-12/12/2026).
- Objectif (Hermann, textuel) : « La barre d'options proposée ne me convient pas, esthétiquement (intégration barre d'option) et dans son comportement (par exemple vitesse) » ; « 1. La vitesse de déplacement du clavier 2. Une barre qui se fond totalement dans le clavier. Actuellement c'est une barre verticale sans arrondis, qui laisse deux espaces avec le clavier en ses bords arrondis, et qui n'a pas le même rendu. » ; « faisons un test avec A', et en s'assurant que les boutons sont effectivement parfaitement synchronisés avec le clavier, car ce n'est pas le cas tout le temps. »

## Branche et commit de départ

- Branche de travail : `claude/awesome-brahmagupta-y0ytfs`, recréée sur `origin/feat/formats-presentation-champs` (`6f04987c5`), qui porte la version à jour de la barre (liste des unités, appui long du système de distance — absents de `main`).

## Périmètre demandé

1. Présenter les options (A : module Swift sur mesure ; A′ : barre actuelle habillée de verre ; B : barre système UIKit ; C : barre clavier SwiftUI ; D : mode compatibilité) — maquettes publiées en artefact privé.
2. Essai A′ : barre qui se fond dans le clavier iOS 26, comportements actuels conservés, synchronisation parfaite avec le clavier.

## Périmètre réellement traité

- Comparaison des options, y compris la souplesse (appui court, appui long, transformations de la barre) ; choix A′ par Hermann.
- Habillage verre de la barre rattachée ; passage en barre rattachée des deux écrans qui utilisaient encore la barre flottante (RC-1).

## Constats

- **Cause démontrée du défaut de synchronisation** : deux écrans posaient encore la barre en JS au-dessus du clavier (mécanisme RC-1, translation animée d'après les événements `Keyboard`, qui suit le clavier avec retard) : `FormatModelScreen` (tableaux et lignes de paramètres des Formats, page et format déplié en place) et `CarrierDurationSheet` (durée en place de la Composition). Les autres écrans (feuille Paramètres d'exécution, exercice libre, phases du Mouvement, fin de séance) avaient déjà la barre rattachée (`InputAccessoryView`, 26/11/2026).
- Historique pertinent : le 08/12/2026, un `ContextMenu` SwiftUI (`@expo/ui`) posé dans la barre faisait planter l'app à l'ouverture du clavier — l'option C (SwiftUI) est donc risquée ; `GlassView` d'`expo-glass-effect` est une vue UIKit, déjà utilisée par le bouton flottant et les médias.
- Le registre (B9, D-447) avait abandonné « l'imitation du matériau vitré d'iOS 26 » : remplacé par décision explicite de Hermann (classe B, D-686).

## Modifications réalisées

- `KeyboardAccessoryBar.tsx` : sous Liquid Glass et en mode rattaché seulement, `InputAccessoryView` et barre transparentes ; chaque bouton (`BarPressable`) en capsule sur `GlassView` (interactif) ; « Fermer » en verre teinté `colors.primary`, texte blanc ; panneau du choix du système transparent, contenu de la barre masqué dessous. Sans Liquid Glass ou barre non rattachée : inchangé.
- `FormatTables.tsx` (`TableCell`) : barre rattachée (`useAttachedKeyboardBar`, `inputAccessoryViewID`, accessoire monté juste après le `TextInput`) quand l'écran la fournit.
- `FormatModelScreen.tsx` : barre fournie aux cases par `KeyboardAccessoryContext` (page et format déplié) ; barre posée au niveau de l'écran retirée ; plus de hauteur de barre à déduire (le cadre du clavier l'inclut).
- `CarrierDurationSheet.tsx` / `CompositionScreen.tsx` : `InlineDurationKeyboardBar` remplacée par la barre rattachée à la case (`InlineDurationField` reçoit `onNone`/`onClose`) ; réserves de défilement sans hauteur de barre ajoutée pour la durée en place et le format déplié.
- Documentation (règle de synchronisation, classe B) : registre ch. 07 (nouvelle D-686 ; annotation datée de B9) ; contrats d'écran ch. 13 (annotation datée de la révision D-447).
- Tests : nouveau `KeyboardAccessoryBar.verreA1112.test.tsx` (5 tests) ; ajustements : fond attendu transparent sous Liquid Glass (`ExecutionParametersSheet.test.tsx`), harnais de la durée en place (`CarrierDurationSheet.keyboard0611.test.tsx`), libellés de la barre rattachée exclus des textes de carte (`CompositionScreen.mouvementsFormats0612.test.tsx`, même principe que le 26/11 dans `FormatModelScreen.d603.test.tsx`).

PRESERVE / CHANGE / FORBIDDEN : PRESERVE — contenu, emplacements, appuis courts et longs, haptique, animations, accessibilité, primitive `InputAccessoryView`, barre grise sans Liquid Glass ; CHANGE — fond et habillage sous Liquid Glass, rattachement des Formats et de la durée en place ; FORBIDDEN — nouvelle dépendance, module natif, SwiftUI dans la barre, clavier personnalisé. Respecté (vérifié par le diff et les tests ciblés).

## Preuves et tests

- `npx tsc --noEmit` : OK.
- ESLint des fichiers modifiés : mêmes problèmes qu'avant (préexistants, comptes identiques fichier par fichier), aucun nouveau.
- Jest, suites des écrans touchés (`FormatModelScreen Composition Carrier ExecutionParametersSheet KeyboardAccessoryBar endSession EndSession MovementScreen formatKeyboard FormatTables ForTime`) : 2145 tests, 15 échecs, tous **préexistants** — identiques sur `6f04987c5` non modifié (worktree de comparaison) : `CompositionMovementFlow.integration` (2), `CompositionScreen.r7` (1), `compositionRail` (6), `compositionDeletion` (1), `ExecutionParametersSheet.test` (AC7, D-434 : 2), `CompositionScreen.test` (D-511, réhydratation : 2) ; un test For time de `mouvementsFormats0612` échoue sous charge et passe seul sur les deux versions (51/51).
- Nouveau test A′ : 5/5.

## Hypothèses non démontrées

- iOS peut laisser un fond plein derrière une `InputAccessoryView` transparente (signalé par d'autres développeurs sous iOS 26) : non vérifiable sans iPhone.
- Rendu et comportement de `GlassView` dans l'`InputAccessoryView` (vue UIKit : pas de plantage attendu, contrairement au SwiftUI du 08/12, mais non prouvé).
- Synchronisation des écrans déjà rattachés : si un décalage subsiste sur l'un d'eux, sa cause n'est pas identifiée par ce diagnostic.

## Éléments non corrigés ou hors périmètre

- `INLINE_FORMAT_BAR_RESERVE` reste ajouté pour l'exercice déplié en place (barre déjà rattachée avant cette mission) : réserve éventuellement superflue, non modifiée.
- Échecs Jest préexistants listés ci-dessus.

## Vérifications restant à effectuer sur iPhone (Hermann)

1. Feuille Paramètres d'exécution, tableau des Formats (page et format déplié), durée d'un circuit / compte à rebours dans la Composition, fin de séance, phases du Mouvement : la barre monte et descend exactement avec le clavier.
2. Rendu : boutons en verre, aucune bande grise, aucun vide aux coins du clavier ; présence éventuelle d'un fond plein derrière la barre.
3. Appui court sur l'unité (liste des unités), appui long (choix du système), « Sans limite », ±, À l'échec, chevrons, Fermer.
4. Aucun plantage à l'ouverture du clavier.

## Fichiers modifiés

- `src/features/activities/KeyboardAccessoryBar.tsx`
- `src/features/sessions/FormatTables.tsx`
- `src/features/sessions/FormatModelScreen.tsx`
- `src/features/sessions/CarrierDurationSheet.tsx`
- `src/features/sessions/CompositionScreen.tsx`
- `src/features/activities/__tests__/KeyboardAccessoryBar.verreA1112.test.tsx` (nouveau)
- `src/features/activities/__tests__/ExecutionParametersSheet.test.tsx`
- `src/features/sessions/__tests__/CarrierDurationSheet.keyboard0611.test.tsx`
- `src/features/sessions/__tests__/CompositionScreen.mouvementsFormats0612.test.tsx`
- `docs/Specifications-fonctionnelles/07 – Registre des décisions de conception.md`
- `docs/Specifications-fonctionnelles/13 – Contrats d’écran.md`
- `.github/orchestration/reports/2026-12-12_CLAVIER-BARRE-VERRE-A-PRIME.md` (ce rapport)

## Commit final et état Git

Commit de livraison unique (code, tests, documentation et ce rapport) sur `claude/awesome-brahmagupta-y0ytfs`, poussé sur `origin`. Hash et état final communiqués dans la réponse de clôture (un rapport ne peut pas contenir le hash du commit qui le contient).
