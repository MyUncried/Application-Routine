# KODJO — Performance des listes et des chargements (règle permanente)

> Décision de Hermann du 27/12/2026. Il a répondu « Oui » à la proposition d'inscrire comme règle permanente les bonnes pratiques de l'audit `.github/orchestration/reports/2026-12-27_AUDIT-PERF-LISTES.md`. Contexte, avec ses mots : « La performance s'est dégradée sérieusement sur l'ensemble […] de l'affichage des listes ».
>
> Cette règle s'applique à tout code qui lit des données pour un écran ou qui affiche une liste : stories, corrections de recette, sous-agents. Elle est chargée par `CLAUDE.md`.

La règle d'architecture existante (chapitre 12, « Les listes utilisent un composant virtualisé lorsqu’elles peuvent croître ») reste la référence de la règle 10.

Précisions techniques du 27/12/2026, intégrées à la demande de Hermann (« Prise en compte des nuances du rapport »), d'après l'audit indépendant `.github/orchestration/reports/2026-12-27_AUDIT-PERFORMANCE-ECRANS-LISTES.md`, section 5.2. Elles précisent les règles sans en changer le sens et ne valent arbitrage fonctionnel sur aucun point.

Coût de référence : avec expo-sqlite 57, chaque `runAsync`, `getFirstAsync` ou `getAllAsync` fait 3 à 4 allers-retours natifs asynchrones. Une requête n'est jamais gratuite.

## Données

1. **Une lecture par écran, jamais par élément.**
   - Charger en lot : `WHERE x_id IN (…)`, regroupement par identifiant.
   - Interdit : un `await` de lecture dans une boucle sur des éléments affichés (programmes, routines, créneaux, familles…).
   - « Une lecture par écran » signifie une acquisition partagée par chargement. Plusieurs requêtes ciblées et groupées sont légitimes ; un énorme chargement global peut coûter plus cher malgré son petit nombre de requêtes.
2. **Projection minimale.**
   - Lire seulement ce que l'écran affiche. Pour des noms : `SELECT id, name, status`, jamais l'assemblage complet du catalogue.
3. **Lire une fois, passer en paramètre.**
   - Une donnée déjà lue dans le même chargement (routines, historique des exécutions, calendrier) est transmise aux fonctions suivantes, jamais relue.
4. **Cache de lecture invalidé par les écritures.**
   - Un retour au premier plan ne relit que si une écriture a eu lieu depuis la dernière lecture (numéro de version ou événement de changement du service).
   - L'écran garde l'affichage précédent pendant une relecture.
   - Seul le contenu visible est relu, par exemple le segment affiché.
   - L'invalidation couvre toutes les dépendances : écritures, imports externes, paramètres et fenêtre demandés, et passage du temps pour les états temporels. Un changement de date peut se recalculer depuis le cache, sans lecture SQL.
   - Une demande identique déjà en cours est partagée, pas relancée. Ignorer une réponse périmée n'annule pas le travail déjà lancé.
   - Chaque cache a une portée et une capacité définies.
5. **Transactions réservées aux écritures.**
   - Pas de transaction exclusive superflue pour lire : sur l'appareil, cela ouvre une connexion neuve. Une transaction de lecture reste admise quand plusieurs requêtes doivent voir un instantané cohérent.
   - Un brouillon calculé « à blanc » n'est lancé qu'après une vraie modification, jamais à l'ouverture.
6. **Calcul borné à la fenêtre affichée.**
   - Occurrences, paliers et plans sont développés sur la période visible, pas sur toute la vie de la routine.
   - La borne inclut les dépendances métier : rangs, exécutions déplacées, instantanés, paliers, repos, prochain créneau nécessaire à l'expiration. Ne jamais tronquer mécaniquement aux seules dates affichées.
   - Recherche par `Map` ; pas de `find` ni de `filter` d'un grand tableau dans une boucle.
7. **Parallélisme et regroupement.**
   - `Promise.all` réservé à un ensemble borné de lectures indépendantes. Remplacer des lectures par élément par des centaines de promesses ou de transactions concurrentes ne supprime pas la duplication.
   - Un `setState` groupé à l'arrivée sert la cohérence de l'affichage. Le nombre de `setState` n'est pas une mesure de coût.
   - Une édition identique à la précédente ne relance aucun calcul.
8. **Aucune entrée-sortie pendant la frappe.**
   - Recherche et filtres travaillent sur les données en mémoire, avec `useDeferredValue` ou un délai.
   - Résultats, sélection épinglée et « Tout sélectionner » partagent la même collection et la même version.
   - Une autosauvegarde prescrite (par exemple le titre de Ma bibliothèque) est conservée : on maîtrise son regroupement, en gardant la dernière intention et sans perte.
9. **Les traitements de fond ne bloquent pas l'écran.**
   - Rappels, notifications et consolidations passent après la sauvegarde, sans la faire attendre.

## Rendu

10. **Liste virtualisée au-delà d'environ 20 éléments.**
    - `FlatList` ou `SectionList`, avec `keyExtractor`, `getItemLayout` si la hauteur est fixe, et `windowSize` borné.
    - Modèle interne : `CompositionChronology.tsx`.
    - Une `ScrollView` avec `.map` n'est admise que pour une liste courte et bornée.
    - « Environ 20 » est un seuil de vigilance, pas une limite technique : il s'apprécie selon le coût d'une carte et la croissance possible. Menus, roulettes et petits ensembles fixes restent simples.
    - `getItemLayout` seulement si tailles et décalages sont exacts, séparateurs compris ; jamais de hauteur constante supposée pour une carte dépliable.
    - Les données qui doivent survivre au recyclage d'une cellule (saisie, sélection, brouillon, expansion) vivent hors de la cellule.
    - Pas de `removeClippedSubviews` sans vérification sur iOS. Pas d'`InteractionManager` (déprécié) : différer un travail ne le supprime pas.
11. **Lignes mémoïsées, props stables.**
    - Les fonctions et objets passés aux lignes sont stabilisés (`useCallback`, `useMemo`).
    - Aucun type de composant défini dans le parent (par exemple un `ItemSeparatorComponent` en ligne) ne doit être recréé à chaque rendu.
    - Le React Compiler fournit souvent cette stabilité : l'absence de `useMemo` ou `useCallback` manuel n'est pas un défaut en soi. On n'ajoute une mémoïsation manuelle que pour un coût constaté ou un composant non compilé.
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
    - Médias : préchargement du visible et des voisins, décodages concurrents limités, cache à capacité connue ; une ressource encore affichée n'est jamais libérée.
16. **Pas de remontage forcé** d'un écran par une clé pour le rafraîchir.

## Contrôle

17. **Budget de requêtes** : tout écran de liste nouveau ou modifié a un test en base réelle (`NodeSqliteDatabase`) qui compte ses requêtes au chargement. Ce nombre ne dépend pas du nombre d'éléments affichés.
    - C'est un garde-fou contre l'amplification pour un chargement ou une page donnés : une pagination peut légitimement faire croître le total.
    - Un nombre constant de requêtes ne prouve pas un volume borné : relever aussi les lignes lues, la durée sur le banc et, sur l'appareil, le nombre de cellules montées et la mémoire.
18. **Mesure avant et après** : toute livraison qui touche une liste ou un chargement indique le nombre de requêtes avant et après. Le contrôle de fluidité sur iPhone revient à Hermann et ne s'ajoute pas au cahier, qui ne contient pas de tests visuels.
    - Le compte rendu distingue la correction établie dans le code, le résultat mesuré sur banc et le résultat mesuré dans Routine BMAD sur iPhone.

## Limites

- Cette règle ne change aucun comportement visible. Une optimisation qui modifierait l'affichage, l'ordre, une animation demandée ou une primitive native s'arrête avant le code (`CHANGE_REQUEST_REQUIRED`).
- Les durées d'animation restent celles de `src/shared/ui/motion.ts`.
