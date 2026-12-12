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

---

## Complément — recette iPhone du 12/12/2026 (corrections)

**Départ** : `ef461ddf6` (essai A′) sur `claude/awesome-brahmagupta-y0ytfs`, testé par Hermann via la branche d'essai `claude/essai-clavier-verre-programmes` (`6fb068879`, fusion avec `programmes/lot-2-bornage-20261211` pour la base de données v50).

**Retour de Hermann (classe B)** : « Le résultat est satisfaisant, mais il faut corriger certaines choses » — (1) tous les boutons flashent à l'appui d'un seul ; (2) « km » sans cadre dans la liste d'unités ; (3) km → valeur → valeur suivante : l'unité redevient « m » ; (4) boutons peu visibles sur fond clair ; (5) petite marque d'appui long absente sur le bouton d'unité de distance.

**Constats / cause (plausible, établie par lecture des sources, non mesurée sur l'appareil)** :
- RN 0.86 `RCTTextInputComponentView.updateProps` appelle `setDefaultInputAccessoryView` → `reloadInputViews` à chaque mise à jour des props du champ actif ; `GlassView` (`expo-glass-effect`) quitte la fenêtre puis réinitialise son effet (`effect = UIVisualEffect()`) avant de le réappliquer : rematérialisation de tous les verres (1), et un verre parfois non réappliqué (2).
- La marque (triangle) était positionnée dans le coin, coupé par l'arrondi de la capsule et `overflow: hidden` (5).
- (3) Non reproduit : test Jest sur la page Formats (choix km, saisie 5, Suivant) → l'unité reste km (« 5 km ») ; l'unité est conservée par mouvement, le champ suivant peut appartenir à un autre mouvement ou à un autre écran. Écran et champ à préciser par Hermann. Test de reproduction jetable supprimé.

**Corrections** (`KeyboardAccessoryBar.tsx` seulement) : `GlassView` retiré des boutons ; capsules blanches opaques, bordure 1 pt `rgba(60,60,67,0.28)`, ombre légère ; état appuyé propre au seul `Pressable` touché (`#D5D8DD`, « Fermer » opacité 0,7) ; « Fermer » capsule pleine `colors.primary` ; marque d'appui long replacée dans la capsule (`menuTriangleCapsule`). Barre toujours transparente et rattachée (synchronisation validée). Hors Liquid Glass : inchangé. Aucune primitive native remplacée, aucune dépendance ajoutée.

**PRESERVE / CHANGE / FORBIDDEN** : PRESERVE — rattachement `InputAccessoryView`, contenu, emplacements, appuis courts/longs, testIDs, barre grise hors iOS 26 (testés) ; CHANGE — rendu des boutons sous iOS 26 ; FORBIDDEN — autres écrans, logique d'unité.

**Documentation (classe B)** : registre D-686 (1) et (3) annotés, D-686 (4) ajouté (citation, règle, choix technique, point ouvert) ; contrat d'écran annoté.

**Tests** :
- `npx tsc --noEmit` : OK. ESLint sur les fichiers touchés : aucun problème.
- `KeyboardAccessoryBar.verreA1112` réécrit : 6/6 PASS (capsule bordée blanche, « Fermer » bleu, état appuyé du seul bouton, fallback gris, rattachement).
- `KeyboardAccessoryBar.*`, `FormatModelScreen.uniteListe1112`, `CarrierDurationSheet.keyboard0611`, `CompositionScreen.mouvementsFormats0612` : 74/74 PASS.
- `ExecutionParametersSheet*`, `EndSession*` : 501 PASS, 2 FAIL préexistants (`ExecutionParametersSheet.test` PRE4-3.8/AC7 et « barre : À l'échec… » D-434, `execution-sheet-keyboard-unit-slot` introuvable — identiques sur la base non modifiée).

**À vérifier sur iPhone** : un seul bouton réagit à l'appui ; cadre de « km » ; lisibilité sur fond clair ; marque d'appui long visible ; reproduction précise du point (3).

**Fichiers modifiés** : `src/features/activities/KeyboardAccessoryBar.tsx`, `src/features/activities/__tests__/KeyboardAccessoryBar.verreA1112.test.tsx`, registre ch. 07, contrats ch. 13, ce rapport. Report sur la branche d'essai `claude/essai-clavier-verre-programmes` par fusion.

**Clôture du point (3)** : Hermann, 12/12/2026 : « ok, le changement d'unité est normal, c'est parce que la cible avait une autre unité. » Aucun défaut ; registre D-686 (4) annoté. Aucun test supplémentaire applicable (documentation seule).

## Complément — second retour du 12/12/2026

**Demande (classe B)** : « Ca manque un peu d'élégance car il n'y a à la fois plus aucun effet glass / aucune transparence, et des bords trop marqués. Reviens sur le format initial, avec liseré blanc je crois, mais avec une légère ombre ».

**Modification** (`KeyboardAccessoryBar.tsx`) : capsules opaques retirées ; retour au `GlassView` par bouton (régulier, interactif ; « Fermer » teinté `colors.primary`) ; liseré blanc fin (`rgba(255,255,255,0.85)`, 2 × hairline) posé au-dessus du verre ; ombre légère sur la capsule (opacité 0,1, rayon 3, décalage 1), sans `overflow: hidden` pour ne pas la rogner ; marque d'appui long conservée dans la capsule. Hors Liquid Glass : inchangé.

**Hypothèse non démontrée / risque** : le redessin du verre lors du rechargement de la barre (`reloadInputViews` + réinitialisation `GlassView`) n'est pas supprimé ; le flash de tous les boutons peut réapparaître. Le liseré garde un cadre visible à chaque bouton. À juger sur iPhone.

**Tests** : `tsc` OK ; ESLint OK ; `KeyboardAccessoryBar.verreA1112` réécrit 6/6 PASS (verre interactif par bouton, « Fermer » teinté, ombre sans rognage, liseré blanc, fallback gris, rattachement) ; suites clavier, Formats, durée en place, Composition, `ExecutionParametersSheet*` : 569 PASS, 2 FAIL préexistants (`ExecutionParametersSheet.test` PRE4-3.8/AC7 et « barre : À l'échec… »).

**Documentation** : registre D-686 (4) annoté, D-686 (5) ajouté ; contrat d'écran annoté.

## Complément — captures iPhone du 12/12/2026 (02:28)

**Constat** (deux captures de Hermann, « Modifier une séance », liste des unités ouverte) : « Répétitions » et « Durée » ont leur capsule de verre ; « m » et « km » n'en ont pas — seule l'ombre est visible, le liseré blanc se confond avec le fond clair. Interprétation (plausible, non démontrée) : le verre de ces deux boutons n'a pas été dessiné par iOS (même mécanisme de redessin que D-686 (4)) ; les quatre boutons passent par le même code, l'échec est donc non déterministe.

**Modification** (`KeyboardAccessoryBar.tsx`) : voile translucide sous le verre (`rgba(255,255,255,0.45)` ; « Fermer » `colors.primary` à 85 %) et ombre un peu plus nette (opacité 0,14, rayon 4). La capsule reste visible même sans verre. Registre D-686 (5) annoté (classe D/précision technique, aucune règle changée).

**Tests** : `tsc` OK ; ESLint OK ; `KeyboardAccessoryBar*` et `ExecutionParametersSheet*` : 2 FAIL préexistants seulement ; `FormatModelScreen.uniteListe1112`, `CarrierDurationSheet.keyboard0611`, `CompositionScreen.mouvementsFormats0612` : 60/60 PASS (le test « For time » instable sous charge passe seul).

**À vérifier sur iPhone** : « m » et « km » ont leur capsule ; rendu du voile jugé assez « verre ».

## Complément — cause de la disparition de « m » et « km »

**Question de Hermann** : « Pourquoi les boutons m et km disparaissent complètement ? Mais pourtant Répétition et Durée se voient bien ».

**Cause (démontrée par le code et la documentation Apple)** : dans `ExecutionParametersSheet.tsx` (`keyboardUnitMenu`), les choix « m » et « km » ont `enabled: distanceContext !== undefined` — désactivés pour un mouvement sans distance (« Sauts 2 jambes »). `button()` leur applique alors `styles.disabled` (`opacity: 0.35`) sur tout le `Pressable`, donc sur le `GlassView`. Apple (UIVisualEffectView) : une opacité inférieure à 1 sur la vue d'effet ou l'un de ses parents empêche l'effet de s'afficher correctement, voire pas du tout. « Répétitions » et « Durée » sont actifs (opacité 1) : verre visible. Le constat précédent (« verre non dessiné, non déterministe ») est remplacé par cette cause.

**Modification** (`KeyboardAccessoryBar.tsx`, `BarPressable`, sous verre uniquement) : une opacité comprise entre 0 et 1 n'est plus posée sur le bouton ; elle est portée par une vue de contenu couvrant la capsule (`glassContent`). Verre, voile et liseré restent entiers ; seul le libellé est atténué. Le voile translucide du complément précédent est conservé.

**Reste connu** : les chevrons désactivés de la barre animée des Formats sont atténués par leur parent animé (`navOpacity`) ; leur verre peut aussi s'effacer (le voile garde la capsule). Non modifié.

**Tests** : `tsc` OK ; ESLint OK ; `KeyboardAccessoryBar.verreA1112` 7/7 PASS (nouveau test : « m », « km » désactivés gardent leur capsule à pleine opacité, contenu atténué à 0,35, verre hors de la vue atténuée) ; `KeyboardAccessoryBar*` + `ExecutionParametersSheet*` : 510 PASS, 2 FAIL préexistants ; Formats, durée en place, Composition : 60/60 PASS.

## Complément — vidéo iPhone du 12/12/2026 (02:33) : flashs

**Demande (classe B)** : « Cette vidéo montrer un défaut, c'est flash dans tous les sens... ».

**Analyse de la vidéo** (13,5 s, images extraites à 4 i/s) : à chaque changement de la barre (ouverture de la liste des unités, choix, panneau Système métrique / impérial par appui long, retour à la barre), tous les boutons en verre passent au gris foncé pendant environ 0,25 à 0,5 s, puis se redessinent ; les chevrons et boutons en fondu montrent aussi des capsules grises superposées.

**Causes** : (a) démontrée par les sources — `RCTTextInputComponentView.updateProps` → `reloadInputViews` à chaque mise à jour du champ actif ; `GlassView` réinitialise son effet à chaque retour dans la fenêtre ; (b) documentation Apple — une opacité inférieure à 1 sur un parent d'une `UIVisualEffectView` l'empêche de s'afficher correctement ; or la barre fait apparaître et disparaître ses boutons en fondu (règle des fondus du 06/12/2026). Attribution de chaque flash individuel à (a) ou (b) : plausible, non mesurée.

**Modification** (`KeyboardAccessoryBar.tsx`) : `GlassView` retiré des boutons ; capsule translucide dessinée par React Native (voile `rgba(255,255,255,0.6)`, liseré blanc, ombre 0,14/4) ; « Fermer » `colors.primary` à 90 % ; état appuyé du seul bouton touché (voile gris `rgba(205,210,220,0.85)`, « Fermer » à 65 %) ; bouton désactivé : libellé seul atténué. Détection iOS 26 conservée (`expo-glass-effect` pour la détection seulement). Aucune dépendance ajoutée.

**Option écartée sans nouvelle autorisation** : flou natif (`expo-blur` ou correctif natif d'`expo-glass-effect`) — nouveau module natif et nouvelle build ; resterait exposé aux fondus (même classe UIVisualEffectView).

**Tests** : `tsc` OK ; ESLint OK ; `KeyboardAccessoryBar.verreA1112` 8/8 PASS (aucun verre natif, capsule translucide, « Fermer » bleu, seul le bouton appuyé change, liseré, désactivé, fallback gris, rattachement) ; `KeyboardAccessoryBar*` + `ExecutionParametersSheet*` : 511 PASS, 2 FAIL préexistants ; Formats, durée en place, Composition : 60/60 PASS.

**Documentation** : registre D-686 (6) ajouté ; contrat d'écran annoté.

**À vérifier sur iPhone** : plus aucun flash ; rendu translucide jugé acceptable.

## Complément — réglage des opacités (12/12/2026)

**Demande (classe B)** : « Met : Fond d'un bouton 75% ; l'ombre à 30% ». **Modification** : `BAR_GLASS_VEIL` `rgba(255,255,255,0.75)` (au lieu de 0,6) ; `shadowOpacity` 0,3 (au lieu de 0,14). Registre D-686 (6) annoté. **Tests** : `tsc` OK ; `KeyboardAccessoryBar*` 16/16 PASS.

## Complément — choix A et fond à 80 % (12/12/2026)

**Question** : « Ne puis-je pas avoir le même effet glass que pour le bouton flottant ? » — réponse : même `GlassView`, mais le bouton flottant n'est ni rechargé par `reloadInputViews` ni placé sous un fondu ; un verre stable dans la barre exigerait un correctif natif d'`expo-glass-effect` + nouvelle build + fondus limités au contenu (option B). **Décision (classe B)** : « A. Avec fond du bouton à 89% » corrigé aussitôt en « 80% » — capsules translucides conservées, fond `rgba(255,255,255,0.8)`. Option B non engagée. Registre D-686 (6) annoté. **Tests** : voir ci-dessous.
`tsc` OK ; `KeyboardAccessoryBar*` 16/16 PASS.
