# Récupérations d'un format : entre les blocs et entre les mouvements — 07/12/2026 (D-648)

- **Mission** : appliquer les règles rappelées par Hermann le 07/12/2026.
  - « La pause après les séries a sa propre ligne dans le tableau des séries. Lorsqu'il y a deux côtés, la ligne de la pause entre les côtés apparaît, éditable. À la fin d'un bloc de format, ou d'un exercice libre, il y a une ligne de récupération. »
  - « tabata + à la suite : c'est une récupération entre les mouvements, pas une récupération après le bloc tabata ».
  - « tu la places aussi […] C'est une récupération entre les blocs ».
- **Branche / départ** : `recette/agenda-axe-20261124`, `9e7e92660` (pause entre les côtés rétablie, rapport `2026-12-07_PAUSE-COTES-FORMATS.md`).
- **Origine du constat** : une Progression sans pause affichait « ≥ 1′22″ ».
  - Calcul : 72″ de travail, plus 10″ de pause entre les côtés et de Récupérations d'exercice, comptées sans ligne visible.
  - Ces valeurs n'avaient plus de ligne depuis que D-604 (25/11, `7d68c994c`) les a retirées de la modale du mouvement. L'écran du format ne proposait aucune ligne de remplacement.

## Vérification des règles d'origine

| Règle | Source | État avant |
|---|---|---|
| Pause après chaque série : ligne du tableau des séries | D-413 (bloc Séries) | Conforme |
| Pause entre les côtés : ligne visible et éditable sous « De chaque côté » Avec | PRE-5 story 2.5, RC-6 (19/10) | Régressée le 25/11 ; corrigée par `9e7e92660` |
| Récupération : paramètre de l'exercice, ligne visible | Registre ch07, PRODUCT.md, ch04 | Retirée des formats le 25/11 sans ligne de remplacement ; corrigée ici |

## Modifications (trois commits)

1. **`2235ffcd6` : donnée, base et moteur.**
   - `blockRecoverySeconds` sur le circuit et le format, dans les deux modèles de structure.
   - Schéma **048** : colonne `block_recovery_seconds` sur `tours` et `formats`.
   - Dépôt SQLite : lecture et écriture. Instantané d'exécution.
   - Moteur : une étape `RECOVERY` après le bloc entier (`planExpansion`, `composedExpansion`).
   - Durée : `computeStructureDuration`, comptée une fois par passage du bloc.
   - Opération de brouillon : `setLayoutFormatBlockRecovery`.
2. **`0b86bf992` : écrans.**
   - Ligne « Récupération » en dernière ligne des paramètres des onze formats, sur la page du format et dans le bloc déplié de la Composition.
   - Réponse `blockRecoverySeconds` : construite, relue (`modelStateOfCircuit`), rééditée (`applyModelReedit`) et comptée dans la Durée totale.
   - Un format d'un seul mouvement construit en exercice : la ligne règle la Récupération de cet exercice.
   - Sans mouvement, pas de ligne (règle du lot 24, 29/11, conservée).
3. **Commit de livraison** (ce rapport) : « Récupération entre les mouvements » en « À la suite » à plusieurs mouvements pour 30/30, HIIT, Renforcement, Progression et À l'échec, comme pour Tabata, EMOM et Death by. Elle est construite, relue et affichée après Exécution.
   - Documentation, classe **B** :
     - registre ch07, **D-648** ;
     - `src/infrastructure/database/README.md` (schéma 048).

## Preuves et tests

- `npx tsc --noEmit -p .` : 0 erreur à chaque commit.
- Étape 1 : `npx jest src/domain src/infrastructure` : aucun échec avant comme après (3327 tests ; 23 nouveaux, fichiers `*.blocRecup0712.test.ts`).
- Étape 2 : `FormatModelScreen.blocRecup0712.test.tsx` (25 tests). Attendus annotés : `tableauUnique`, `c3`, `mouvementsFormats0612`.
- Étape 3 : `formatModels.recupMouvements0712.test.ts` (6 formats). Attendus annotés : `tableauUnique`, `mouvementsFormats0612`.
- `npx jest src/features/sessions src/domain/sessions --maxWorkers=2` : seuls restent les 17 échecs préexistants connus (rail ×6, suppression, ExerciseScreen ×3, ExerciseRecovery ×2, a2b, e7, r7, CompositionScreen ×2) ; les 5 attendus nouveaux sont corrigés et verts.
- Le premier essai Jest de l'étape 2 a été arrêté faute de mémoire. L'essai a été refait avec `--maxWorkers=2`.

## Choix techniques et points ouverts

- L'étape moteur porte l'identité du format (comme les repos de circuit existants).
- Si une carte de format est posée en dernier dans un circuit, sa Récupération entre les blocs est jouée avant le repos entre les tours de ce circuit. C'est un cas limite, laissé tel quel.
- Le Déroulé illustratif de la fenêtre Formats (`formatTimeline.ts`) ne montre pas encore cette récupération.
- La ligne « Récupération » n'est pas au stade questionnaire, seulement au récapitulatif et dans le bloc déplié.
- Le chapitre 12 (architecture) n'est pas mis à jour : le schéma 048 est décrit dans le README de la base.

## Vérifications sur iPhone

1. Le schéma 048 s'applique au lancement.
2. Progression dépliée :
   - « Récupération entre les mouvements » après Exécution (À la suite) ;
   - « Récupération » en dernière ligne, « — » sans valeur ;
   - saisie : la Durée totale et la carte changent.
3. Une valeur de « Récupération » est jouée après le format à l'exécution, puis l'élément suivant démarre.
4. AMRAP, For time, EMOM et Death by : la ligne est en dernière position, et facultative.

## Fichiers, commit, état Git

`git show --stat` des trois commits. Branche non poussée, aucune fusion.
