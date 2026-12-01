# Recette 36 — charge À l'échec, écrans avant et après la séance, alignement dans les circuits (01/12/2026, soir)

## Identifiant et objectif

Cahier de recette (artefact `DYbwwvFJZPq2HHKm2W8dAy`, collection `results`), relu le 01/12/2026 au soir après « J'ai testé jusqu'au lot 33, en partie pour ce dernier lot » puis « corrige les écarts et les remarques à reprendre ».

## Branche et commit de départ

- Base : `recette/agenda-axe-20261124` @ `62954bdcf` (merge de `origin/main` 3dca02796, non poussé à la demande de Hermann).
- Branche : `fix/recette-36-echec-alignement-fin` (worktree `C:\Dev\KODJO-R29`).
- Trois sous-agents sur des périmètres disjoints ; intégration, documentation et vérification dans la session principale.

## Périmètre demandé / traité

| Point | Citation (abrégée) | Traitement | Cause |
|---|---|---|---|
| r30-echec-charge v2 (KO) | « Pas de focus quand on appuie sur le champ kg » | `FormatModelScreen.tsx` : `chargeBelow(row, true)` pour À l'échec seulement → `ChargeValue` touchable | **Démontrée** : `ChargeValue` sans `tappable` → `TableCell` `barOnly` → `pointerEvents="none"` sur le `TextInput` (règle du 05/11 « la charge s'atteint avec Précédent / Suivant ») ; test échouant avant correction |
| d | Écran de démarrage : « ce n'est plus un voile c'est un écran qui apparaît et disparaît en fondu » | `ExecutionScreen.tsx` : l'écran d'exécution n'est plus dessiné sous « Avant la séance » ; `Reanimated.View` FadeIn / FadeOut 300 ms, mouvement réduit respecté | — (couleurs et centrage déjà faits par 3dca02796) |
| c-1 | Séance terminée : « pas de fond d'écran derrière le voile » | Rien dessiné sous `EndSessionScreen` ; fond opaque blanc sous les voiles | — |
| c-2 | « n'affiche pas l'écran de synthèse des résultats de la séance, cela fait doublon » | Ancien bloc de fin d'`ExecutionScreen.tsx` (nom, statut, durée, exercices, Fermer) retiré ; navigation après Enregistrer inchangée | **Démontrée** : le bloc restait dessiné sous les voiles 50 % / 35 % et lisible au-dessus de la carte de fin (D-616 non appliqué au code) |
| r32-carte v2 (4 remarques) | À l'échec N tours, Death by, HIIT | **Non modifié** : classe C, À CLARIFIER (voir plus bas) | En alterné, le code suit déjà les règles ; les essais semblent faits en « À la suite » (exécution par défaut de À l'échec, HIIT, Death by → Circuit standard groupé, sans règle d'alignement ni message) |
| a, b | Clavier sur « Pause entre les côtés » ; hauteur de la ligne Mouvement | Rien à faire : r34-clavier-bas et r34-libre-hauteur sont OK dans le cahier | — |
| l | Ordre Suivant / Précédent | Toujours À CLARIFIER (la capture jointe montre le cadre de cycle, constat k, OK) | — |

## PRESERVE / CHANGE / FORBIDDEN

- PRESERVE : couleurs vert / orange / rouge de l'écran de fin (D-615) ; couleurs et centrage de « Avant la séance » (3dca02796) ; charges des autres formats atteintes par Précédent / Suivant ; navigation après Enregistrer ; `TextInput` natif et clavier `decimal-pad`.
- CHANGE : points ci-dessus.
- FORBIDDEN respecté : aucune primitive native remplacée ; aucune migration.

## Classe documentaire

- Classe B : nouvelle ligne **D-627** au registre ch. 07 (citations, règles, formulations remplacées) ; D-613 annoté ; DSF Avant la séance annotée (§ « reste visible en fond ») ; document Formats (règle du 05/11 sur la charge) annoté pour À l'échec.
- Classe C : les 4 remarques r32-carte v2 (À CLARIFIER).

## Preuves et tests

- Voir le message de livraison pour `npx tsc --noEmit` et Jest complet.
- Ajoutés / modifiés : `FormatModelScreen.tableauUnique` (+2 : À l'échec touchable, Renforcement inchangé), `beforeSession.d577` (écran seul, fondu, rien sous l'écran de fin), `endSession.d578` (fond opaque), `ExecutionScreen.chain`, `.pre10`, `.forTime.pre11`, `.forTimeDuree`, `.emom.pre11`, `.amrapRemarques` (la synthèse retirée : vérifications reportées sur l'écran de fin) ; anciennes attentes gardées en commentaire daté.
- Jest ne prouve ni le toucher iOS ni le fondu.

## À CLARIFIER

1. r32-carte v2, pour chacun des 4 essais : mode d'exécution du circuit (« À la suite » ou « En alternance ») ; si « À la suite » :
   - À l'échec, HIIT : un exercice qui entre doit-il recevoir N séries recopiées, en orange (comme l'alterné) ?
   - Death by : l'exercice entré doit-il suivre les règles du format (départ, incrément) ; l'incrément doit-il rester vide (« à compléter ») comme l'AMRAP ?
   - Sortie d'un Death by « À la suite » : même dialogue que l'alterné (format ou libre) ?
   - Sortie d'un HIIT : faut-il un message (aujourd'hui : redevient libre sans message, Formats §13) ?
2. Écran de fin : garder vert / orange / rouge, ou bleu neutre comme le démarrage ?
3. AMRAP : sans la synthèse, les tours validés par « + Tour » apparaissent en cases vides dans les valeurs saisies (comportement existant de `capturedValues`).
4. Constat l (ordre Suivant / Précédent) : écran et tableau à préciser.

## Vérifications restant à faire sur iPhone

1. Page À l'échec : toucher « (12 kg) » → clavier sur la charge ; valeur conservée après Terminé.
2. Lancer une séance : l'écran avant la séance apparaît en fondu, sans écran d'exécution dessous ; il disparaît en fondu au départ.
3. Fin de séance : rien derrière le voile ; après Enregistrer, pas d'écran de synthèse.

## Fichiers modifiés

`src/features/sessions/FormatModelScreen.tsx`, `src/features/execution/ExecutionScreen.tsx`, `EndSessionScreen.tsx`, `BeforeSessionScreen.tsx` (commentaire), tests listés ci-dessus, docs : registre ch. 07, `DSF-AVANT-SEANCE-2026-11-27.md`, `KODJO-Formats-entrainement-2026-11-02.md`, ce rapport.

## Commit final et état Git

Renseignés dans le message de livraison.
