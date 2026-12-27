# KODJO — Performance des listes et des chargements (règle permanente)

> Décision de Hermann du 27/12/2026. Il a répondu « Oui » à la proposition d'inscrire comme règle permanente les bonnes pratiques de l'audit `.github/orchestration/reports/2026-12-27_AUDIT-PERF-LISTES.md`. Contexte, avec ses mots : « La performance s'est dégradée sérieusement sur l'ensemble […] de l'affichage des listes ».
>
> Cette règle s'applique à tout code qui lit des données pour un écran ou qui affiche une liste : stories, corrections de recette, sous-agents. Elle est chargée par `CLAUDE.md`.

Coût de référence : avec expo-sqlite 57, chaque `runAsync`, `getFirstAsync` ou `getAllAsync` fait 3 à 4 allers-retours natifs asynchrones. Une requête n'est jamais gratuite.

## Données

1. **Une lecture par écran, jamais par élément.**
   - Charger en lot : `WHERE x_id IN (…)`, regroupement par identifiant.
   - Interdit : un `await` de lecture dans une boucle sur des éléments affichés (programmes, routines, créneaux, familles…).
2. **Projection minimale.**
   - Lire seulement ce que l'écran affiche. Pour des noms : `SELECT id, name, status`, jamais l'assemblage complet du catalogue.
3. **Lire une fois, passer en paramètre.**
   - Une donnée déjà lue dans le même chargement (routines, historique des exécutions, calendrier) est transmise aux fonctions suivantes, jamais relue.
4. **Cache de lecture invalidé par les écritures.**
   - Un retour au premier plan ne relit que si une écriture a eu lieu depuis la dernière lecture (numéro de version ou événement de changement du service).
   - L'écran garde l'affichage précédent pendant une relecture.
   - Seul le contenu visible est relu, par exemple le segment affiché.
5. **Transactions réservées aux écritures.**
   - Une lecture n'ouvre jamais de transaction exclusive : sur l'appareil, cela ouvre une connexion neuve.
   - Un brouillon calculé « à blanc » n'est lancé qu'après une vraie modification, jamais à l'ouverture.
6. **Calcul borné à la fenêtre affichée.**
   - Occurrences, paliers et plans sont développés sur la période visible, pas sur toute la vie de la routine.
   - Recherche par `Map` ; pas de `find` ni de `filter` d'un grand tableau dans une boucle.
7. **Parallélisme et regroupement.**
   - Lectures indépendantes en `Promise.all`.
   - Un seul `setState` groupé à l'arrivée.
   - Une édition identique à la précédente ne relance aucun calcul.
8. **Aucune entrée-sortie pendant la frappe.**
   - Recherche et filtres travaillent sur les données en mémoire, avec `useDeferredValue` ou un délai.
9. **Les traitements de fond ne bloquent pas l'écran.**
   - Rappels, notifications et consolidations passent après la sauvegarde, sans la faire attendre.

## Rendu

10. **Liste virtualisée au-delà d'environ 20 éléments.**
    - `FlatList` ou `SectionList`, avec `keyExtractor`, `getItemLayout` si la hauteur est fixe, et `windowSize` borné.
    - Modèle interne : `CompositionChronology.tsx`.
    - Une `ScrollView` avec `.map` n'est admise que pour une liste courte et bornée.
11. **Lignes mémoïsées, props stables.**
    - Les fonctions et objets passés aux lignes sont stabilisés (`useCallback`, `useMemo`).
    - Aucun composant défini en ligne (`renderItem`, `ItemSeparatorComponent`) ne doit être recréé à chaque rendu.
12. **Rester compilable par le React Compiler** (`app.json`, `reactCompiler: true`).
    - Pas d'écriture de ref pendant le rendu.
    - Pas d'`eslint-disable` des règles React.
    - Règles des hooks respectées.
13. **Dérivations lourdes en `useMemo`.**
    - Jamais dans le corps du rendu, ni dans le JSX d'une ligne.
14. **État au plus près de son usage.**
    - Saisie, glissé et sélection vivent dans la ligne ou dans un sous-composant, pas dans l'écran racine.
15. **Rien de coûteux par élément.**
    - Une seule racine de gestes par écran.
    - Animations de mise en page réservées aux insertions et suppressions ponctuelles.
    - Pas de `setState` dans `onLayout` ni à chaque image de défilement : utiliser des refs ou des valeurs animées.
16. **Pas de remontage forcé** d'un écran par une clé pour le rafraîchir.

## Contrôle

17. **Budget de requêtes** : tout écran de liste nouveau ou modifié a un test en base réelle (`NodeSqliteDatabase`) qui compte ses requêtes au chargement. Ce nombre ne dépend pas du nombre d'éléments affichés.
18. **Mesure avant et après** : toute livraison qui touche une liste ou un chargement indique le nombre de requêtes avant et après. Le contrôle de fluidité sur iPhone revient à Hermann et ne s'ajoute pas au cahier, qui ne contient pas de tests visuels.

## Limites

- Cette règle ne change aucun comportement visible. Une optimisation qui modifierait l'affichage, l'ordre, une animation demandée ou une primitive native s'arrête avant le code (`CHANGE_REQUEST_REQUIRED`).
- Les durées d'animation restent celles de `src/shared/ui/motion.ts`.
