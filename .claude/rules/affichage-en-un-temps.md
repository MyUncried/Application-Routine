# KODJO — Affichage en un temps (règle permanente)

> Demande de Hermann du 27/12/2026, après deux vidéos iPhone d'écrans affichés en plusieurs temps (page blanche, puis informations « dans un drôle d'ordre ») : « Là aussi des problème d'affichage de la page. Ne peux tu pas appliquer des principes d'affichage et des tests automatiques sur ce sujet ? »
>
> Décision du même jour sur le Calendrier, qui pose le principe (question : « quand les données sont en mémoire, l'onglet s'affiche aussitôt, complet, sans écran vide ; paliers et détails sont calculés avant l'affichage, et non ajoutés ensuite […] Je lance cette correction pour les Routines, l'Historique, l'Agenda et le Plan ? » ; réponse : « oui »). Rapport : `.github/orchestration/reports/2026-12-27_PERF-CALENDRIER-AFFICHAGE-IMMEDIAT.md`.
>
> Cette règle s'applique à tout code qui affiche un écran, un onglet, une feuille ou une modale : stories, corrections de recette, sous-agents. Elle est chargée par `CLAUDE.md`. Elle complète `.claude/rules/performance-listes.md` (règle 4 : caches invalidés par les écritures) sans la remplacer.

## Principe

1. **Un écran s'affiche en une seule fois, dans son état final.** Écran, onglet, feuille ou modale.
2. **Jamais d'écran vide quand les données sont en mémoire.**
3. **Jamais d'état intermédiaire**, en particulier :
   - ni contenu partiel puis complété (cartes puis paliers, frise puis routines, libellé puis compteur) ;
   - ni état provisoire puis corrigé (mode modifiable puis lecture seule, valeur par défaut puis valeur enregistrée, vue par défaut puis vue mémorisée) ;
   - ni structure de substitution remplacée ensuite (rangée de puces à la place de la frise, liste simple à la place du tableau).

## Données

4. **Données en mémoire = premier rendu complet.** Sont « en mémoire » :
   - les lectures gardées par un cache invalidé par les écritures (`ReadUntilWrite.peek`, `displayMemory` de `src/features/planning/calendarMemory.ts`, `fromMemory`) ;
   - les données déjà lues par l'écran appelant, transmises en paramètre ou par un relais.
   L'état initial (`useState`) est pris dans ces données, avant toute lecture asynchrone ; jamais un état vide complété par un effet.
5. **Sinon, l'écran n'affiche son contenu qu'une fois tout prêt.** Toutes les lectures et tous les calculs dont dépend le contenu (paliers, brouillon, vue mémorisée, catalogue, détails) sont terminés avant le premier affichage du contenu, puis posés en un seul lot. Le cadre permanent de l'écran (fond, en-tête fixe, onglets) peut être présent pendant l'attente ; le contenu, non.
6. **Une lecture en échec ne bloque pas l'écran** : il s'affiche avec ce qui est disponible, comme avant la règle.
7. **Relecture** : l'affichage précédent reste en place pendant une relecture (règle 4 de « Performance des listes »), puis il est remplacé en une fois.

## Exceptions

8. **Contenu déplié à la demande** (détail d'une carte, tiroir, ligne ouverte par un toucher) : peut rester calculé au dépli.
9. **Fondus standards** (`src/shared/ui/motion.ts`, transitions d'écran, apparition d'un bouton) : non concernés ; la règle porte sur le contenu, pas sur l'animation qui le présente.

## Contrôle

10. **Chaque écran concerné a un test automatique** avec l'outil commun `src/test-utils/displayInOneStep.tsx` :
    - `recordDisplay()` juste avant le `render`, `display.wrap(<Écran />)` comme élément rendu ;
    - lectures réelles (SQLite `NodeSqliteDatabase`) ou doubles ; une lecture retenue (promesse libérée plus tard) pour exhiber tout état intermédiaire ; une tâche à la fois (`setImmediate`) entre deux étapes ;
    - `expectDisplayedInOneStep(display, { final, forbidden, warm, within, except })` vérifie que le premier rendu non vide contient déjà tous les marqueurs de l'état final (`testID` ou textes) et que les suivants les gardent, qu'aucun marqueur interdit (état provisoire, structure de substitution) n'apparaît jamais, et, en cache chaud (`warm`), que le tout premier rendu est déjà l'état final. `within` / `except` limitent l'examen à la région de contenu quand le cadre permanent s'affiche avant les données.
    - Exemples : `src/features/programs/__tests__/ProgramSheet.affichageEnUnTemps.test.tsx`, `src/features/planning/__tests__/calendarAffichageImmediat.test.tsx`.
11. **Preuve du défaut** : pour une correction, le test est montré rouge sur le code d'avant, puis vert.
12. Le contrôle sur iPhone revient à Hermann ; il ne s'ajoute pas au cahier de recette, qui ne contient pas de tests visuels. Une suite verte ne prouve pas l'affichage sur l'appareil (mesures de mise en page, `onLayout`).

## Limites

- La règle ne change ni contenu, ni ordre, ni libellés, ni gestes, ni primitives natives. Rendre un écran « en un temps » peut retarder son premier affichage à froid (attente de tout le contenu) : c'est voulu.
- Un écran qui afficherait autre chose que son état d'avant (contenu, vue, règle métier) pour s'afficher plus tôt s'arrête avant le code (`CHANGE_REQUEST_REQUIRED`).
- Les durées d'animation restent celles de `src/shared/ui/motion.ts`.
