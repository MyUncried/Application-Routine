# Claude Code — en-têtes de Circuit et de Cycle, Liste / Déroulé, clavier de saisie des séries, « Passer » en pause, et cahier de recette (02/12/2026)

Mission : appliquer D-618 à D-626 (chapitre 07 de `docs/Specifications-fonctionnelles/`, branche `docs/planification-grille-creneaux`, dernier commit, à lire sans la fusionner) et `docs/DSF-CIRCUIT-CYCLE-LISTE-DEROULE-2026-12-02.md`. Lis aussi `docs/AGENTS.md` (Expo v57 : lire les docs versionnées avant de coder) et `CLAUDE.md`. Commits dédiés, sans fusion.

Références Figma (page Prototype MVP, rangée des écrans de Composition) : « Exercice, format et circuit repliés (déroulé affiché) » `13531:24258`, « … (déroulé masqué) » `13635:24341`, « Format EMOM déplié dans un circuit » `13531:24564`, « … mouvement déployé » `13650:24348`, « Nombre de séries : clavier numérique » `13547:24251`, « Répétitions : clavier numérique » `13745:24860` ; contrôle Liste / Déroulé `13733:24539` (liste condensée) et `13733:24547` (déroulés affichés) ; écran d'abandon « Exécution d'une séance — AMRAP — En pause (arrêt ou abandon du format) » `13755:24887`. Les anciens écrans sont archivés dans la section « Archive — Composition et formats avant refonte ». Si un point du code diffère déjà de ces écrans, applique l'écran et signale-le ; si le code est déjà conforme, ne change rien.

## Partie 0 — Réutiliser l'existant (D-625), avant tout code

Principe : composants, écrans et la plupart des règles sont **déjà développés**. Cette mission est un **delta** sur une baseline gelée. Les écrans Figma fixent la structure et les règles nouvelles ; ils ne commandent **jamais** de redévelopper un composant, un écran ou une règle existants. Le composant standard KODJO existant fait foi : une différence entre l'écran Figma et lui (contenu d'une carte, libellé, espacement) est **signalée dans le rapport, pas appliquée**, sauf si elle découle de D-618 à D-624.

**Étape 0.1 — Inventaire (obligatoire, avant toute modification).** Pour chaque écran de la liste ci-dessous, établis dans le rapport un tableau « élément | composant ou règle existant (chemin) | conforme / écart | action ». Action permise : « rien » (déjà conforme), « réutiliser en l'adaptant (paramètre, style) » ou « nouveau » (seulement si rien n'existe, preuve à l'appui : recherche faite). « Nouveau » sans preuve de recherche = refus. Aucun écran déjà conforme n'est touché.

**Étape 0.2 — Composants et fichiers à réutiliser en priorité** (point de départ de la recherche ; vérifie-les, ne les recopie pas) :
- Écran et structure : `src/features/sessions/CompositionScreen.tsx`, `CompositionSequence.tsx`, `SessionCompositionTree.tsx`, `compositionRail.ts`, `compositionPresentation.ts`, `compositionLayout.ts`, `carrierPresentation.ts`.
- En-têtes : `CircuitHeader.tsx`, `CycleHeader.tsx`, `CircuitNatureMenu.tsx`, `ActivityRecoveryLine.tsx` (ligne de récupération), `StopPointChip.tsx`.
- Zone de contexte : `CompositionContextHeader.tsx` (puce Étiquette actuelle), `src/shared/ui/catalogueContext.ts`, `SegmentedControl.tsx`, `ListGridToggle.tsx`. Le contrôle Liste | Déroulé (D-621) est dit « identique à celui de l'application réelle » : cherche-le d'abord dans `shared/ui` et les écrans de catalogue ; ne crée un composant que s'il n'existe vraiment pas, en le plaçant dans `shared/ui` avec les tokens existants.
- Formats : `FormatsWindow.tsx`, `FormatModelScreen.tsx`, `FormatTables.tsx`, `ForTimeBlocks.tsx`, `FreeExerciseScreen.tsx`, `domain/sessions/formats/registry.ts`, `formatTimeline.ts`, `layoutOperations.ts`.
- Saisie : `src/features/activities/KeyboardAccessoryBar.tsx`, `KeyboardField.tsx`, `useSheetKeyboard.ts`, `NumberWheelPicker.tsx`, `DurationWheelPicker.tsx`.
- Composants Figma « DSF / … » correspondants (déjà développés) : Valeur modifiable, En-tête fixe, Halo blanc — retour et annuler, Guidage sonore, Bouton flottant — Créer, Bouton primaire, Zone de contexte, Carte « Exercice — Composition » (D-617).
- Jetons : `src/shared/ui/tokens.ts` ; aucune couleur ni taille en dur si un jeton existe.

**Étape 0.3 — Règles.** Pas de réimplémentation d'une primitive native ni d'un composant par une imitation (protocole : `NATIVE_PRIMITIVE_EXCEPTION_REQUIRED`). Pas de refonte, pas de réécriture massive des tests. Tout diff hors composant ciblé, styles dépendants et tests ciblés : `SCOPE_EXPANSION_REQUIRED`. Besoin de substitution : `CHANGE_REQUEST_REQUIRED`.

**Écrans de référence (page Prototype MVP, rangée des écrans de Composition ; noms actuels).** Écrans portant des changements nouveaux (Partie 1) :
- « Exercice, format et circuit repliés (déroulé affiché) » `13531:24258` et « … (déroulé masqué) » `13635:24341` ;
- « Format EMOM déplié dans un circuit » `13531:24564` et « … mouvement déployé » `13650:24348` ;
- « Nombre de séries : clavier numérique » `13547:24251` et « Répétitions : clavier numérique » `13745:24860`.

Écrans à **vérifier seulement** (structure déjà développée attendue ; n'applique que les écarts qui découlent de D-618 à D-624, signale les autres) : « Exercice libre déplié, séries variables » `13531:24738` ; « … séries identiques » `13543:24368` ; « Paramètres avancés dépliés (phases : même tableau) » `13574:24318` ; « Format AMRAP déplié (au niveau de l'exercice) » `13590:24362` ; « Paramétrage d'un exercice du format AMRAP (modale) » `13608:24324` ; « Buy-in déployé : paramètres d'un exercice libre » `13627:24347` ; « Format Death By déplié » `13664:24286` ; « Format For time déplié » `13677:24309` ; « For time : mouvement du buy-in déployé » `13685:1333` ; « For time : mouvement en boucle déployé » `13685:1528` ; « Format Tabata déplié, mouvement déployé » `13703:24378` ; « Format HIIT … » `13706:24547` ; « Format 30/30 … » `13705:24401` ; « Format Renforcement … » `13705:24627` ; « Format À l'échec … » `13705:24858` ; « Format Progression … » `13705:25071` ; « Format Superset … » `13705:25289`.

## Partie 1 — Développement

1. **En-tête de Circuit (D-618).** Deux lignes : « Circuit » (avec le chevron avant le nom), puis la nature (« Séries groupées » / « Séries alternées »). À droite, sur la première ligne : « N tours » (le chiffre en Inter Bold 18 bleu, à la taille de la durée, centré verticalement sur la ligne de la durée ; l'unité en 13) puis la durée. Aucune information de repos dans l'en-tête.
2. **Repos entre les tours (D-618).** Ligne de fin du Circuit, affichée quand le Circuit a plusieurs tours et un repos : sablier « Récupération » (11 pt) encerclé (rond de 20, trait `#7A7A80`) centré sur le rail, « Repos entre les tours » à x = 56 dans la séquence, trait horizontal de même style que le rail (1,33 pt, `#7A7A80`), durée modifiable à droite (« 1’00’’ », SemiBold 13, bleu). Vérifie si un élément de repos existe déjà dans le modèle ; ne crée pas de nouveau stockage.
3. **Cycle (D-619).** Le Cycle s'affiche au-dessus des formats et du Circuit qu'il enveloppe ; ligne « Cycle A », « N passage(s) » à droite, durée. Alignement : « N passage(s) » et « N tours » ont le même bord gauche, sur le chiffre (x = 207 à la référence 402, soit 183 dans la séquence). Calcule-le depuis la mise en page réelle, ne recopie pas la constante. Espace avant la première carte : 50 sous la bande du Cycle, 57 sous celle du Circuit ; lignes centrées verticalement.
4. **Durées de Circuit et de Cycle (D-620).** Gris ton sur ton avec le fond : `rgb(172,175,194)` sur le Circuit, `rgb(150,154,182)` sur le Cycle. Les durées des cartes restent en noir.
5. **Zone de contexte (D-621).** Le contrôle segmenté Liste | Déroulé (« Liste » sélectionnée à gauche, pastille blanche de 72 × 24, cercle de 20 avec le symbole de bascule 12 × 12) remplace la puce Étiquette. Vérifie si ce contrôle existe déjà dans l'application (il est identique à celui de l'application réelle) et réutilise-le. La conservation de l'Étiquette de séance n'est pas arbitrée : ne supprime ni la modale Étiquettes ni son modèle ; si la puce est le seul point d'accès actuel, laisse-la en l'état et signale-le dans le rapport (À CLARIFIER), sans inventer d'emplacement.
6. **Saisie des séries (D-622).** Écrans « Nombre de séries » et « Répétitions : clavier numérique » : clavier numérique iOS sans feuille, sans voile, sans barre d'action ; contenu remonté pour que le champ reste au-dessus de la barre du clavier (focus sur « Séries » puis sur « Répétitions »). La barre du clavier a quatre emplacements égaux : Précédent en 2, Suivant en 3, Fermer en 4, l'emplacement 1 vide. Ne l'applique que si le mécanisme actuel de la barre le permet sans remplacer la primitive native ; sinon, arrête-toi en `NATIVE_PRIMITIVE_EXCEPTION_REQUIRED` pour ce seul point. Les barres des écrans AMRAP et Progression, déjà développées, ne changent pas.
7. **Passer en pause et symbole « Fait » (D-623, D-624).** Appliquer le prompt dédié `docs/PROMPT-CLAUDE-CODE-ABANDON-FORMAT-2026-12-02.md` (bouton « Passer » en pause pour Death by, AMRAP, For time et EMOM ; symbole « Fait » du bouton de validation). Ne pas le refaire s'il est déjà livré.

8. **Exercice formaté dans un Circuit (D-626, tranche ARB-27).** À la sélection d'exercices pour poser un Circuit, accepte les Exercices formatés (AMRAP, For time, EMOM, Death by) : retire le refus provisoire (`eligibleExercise` dans `domain/sessions/layoutOperations.ts`, et le mode enveloppe de la sélection). Le Circuit créé est en séries groupées, réglages inchangés. Le glissement d'un Exercice formaté dans un Circuit groupé reste autorisé ; en séries alternées, la règle des Formats §6.1 est inchangée (seul l'EMOM). Ne change que cette éligibilité ; ajuste le test qui affirme le refus, sans réécriture massive.

Baseline gelée :
- PRESERVE : modèle et stockage, calculs de durée, de tours et de passages, règles de prescription, gestes (appui, appui long, glissé, déplacement, placement), accessibilité, carte d'exercice à deux lignes (D-617), claviers AMRAP et Progression, modale Étiquettes, Arrêt de la séance, feuilles de fin existantes.
- CHANGE : présentation des en-têtes de Circuit et de Cycle, ligne de repos, couleurs de durée, contrôle de la zone de contexte, barre du clavier de ces deux écrans, état En pause des formats.
- FORBIDDEN : remplacer une primitive native par une imitation, toucher aux calculs ou au stockage, réécrire les tests en masse. Tout besoin hors périmètre → `SCOPE_EXPANSION_REQUIRED`.

Accessibilité : les boutons « Passer » et « Fait » sont annoncés avec leur effet (voir le prompt dédié) ; les chiffres « N tours » / « N passages » restent annoncés avec leur unité.

Tests : en-tête sur deux lignes, chiffre de « N tours » à la taille de la durée ; ligne de repos présente seulement avec plusieurs tours et un repos ; alignement de « N passage(s) » et « N tours » sur le même bord gauche ; couleurs des durées ; contrôle Liste | Déroulé à la place de la puce, bascule entre les deux états ; « Passer » en pause (toujours présent, grisé s'il ne reste rien après) et symbole « Fait » en exécution : détail dans le prompt dédié. Une suite verte ne remplace pas la validation sur iPhone.

## Partie 2 — Cahier de recette

Repère le cahier de recette de la Composition / de l'exécution dans le dépôt ; ajoute (sans toucher aux autres sections) les cas ci-dessous, avec le résultat attendu et une case de résultat vide. Si le cahier n'est pas dans le dépôt, dis-le et fournis le texte dans le rapport.

| N° | Cas | Résultat attendu |
|---|---|---|
| A1 | Circuit de 2 tours avec repos | En-tête sur deux lignes ; « 2 tours » au chiffre bleu gras ; durée en gris ; ligne « Repos entre les tours » en bas, sablier sur le rail |
| A2 | Circuit sans repos ou à un tour | Aucune ligne de repos |
| A3 | Cycle au-dessus d'un format et d'un Circuit | « Cycle A » ; « 1 passage » et « 2 tours » alignés sur le chiffre ; durée du Cycle en gris |
| A4 | Passage à 10 tours / 10 passages | Les deux restent alignés sur le chiffre, le texte s'étend vers la droite |
| A5 | Zone de contexte de la Composition | Contrôle Liste | Déroulé, « Liste » à gauche sélectionnée ; plus de puce Étiquette |
| A6 | Toucher le symbole de bascule | Les illustrations de déroulé apparaissent / disparaissent sur les cartes |
| B1 | Saisie du nombre de séries au clavier | Clavier iOS seul, sans feuille ni voile ; le champ reste visible ; barre : Précédent, Suivant, Fermer |
| B2 | Suivant depuis « Séries » | Le focus passe à « Répétitions » |
| C1 | Sélectionner un exercice AMRAP (ou For time, EMOM, Death by) pour poser un Circuit | La sélection est acceptée ; le Circuit est créé en séries groupées |
| C2 | Passer ce Circuit en séries alternées avec un AMRAP, For time ou Death by | Refusé (Formats §6.1) ; avec un EMOM : accepté |

Livraison : classe de synchronisation A (le code rejoint D-618 à D-626). Le rapport contient le tableau d'inventaire de l'étape 0.1, la liste des écarts signalés non appliqués, et la preuve que chaque élément PRESERVE est inchangé. Rapport de mission dans `.github/orchestration/reports/` avec PRESERVE / CHANGE / FORBIDDEN démontrés, commit, état Git. À vérifier sur iPhone : lisibilité des en-têtes sur deux lignes, alignement du chiffre des tours et des passages, ligne de repos sur le rail, durées en gris, contrôle Liste | Déroulé et sa bascule, barre du clavier à quatre emplacements, état En pause et « Passer ».
