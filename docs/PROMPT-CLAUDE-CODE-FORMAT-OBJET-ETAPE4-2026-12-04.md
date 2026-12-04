# Claude Code — finir l'étape 4 du lot « Format objet » : circuit autour d'un format (04/12/2026)

Mission : lever l'arrêt sur « circuit autour d'un format » (r, cf-creer, cf-perimetre). Décision **D-631** (chapitre 07 de `docs/Specifications-fonctionnelles/`, branche `docs/planification-grille-creneaux`, à lire sans la fusionner). Lis aussi `docs/AGENTS.md` et `CLAUDE.md`.

## Autorisation expresse de Hermann (04/12/2026)

Hermann choisit l'**option complète** : terminer l'étape 4 du lot « Format objet », telle que définie dans le plan de ce lot, sans la réinterpréter. Cette décision vaut l'autorisation distincte exigée par le protocole pour `CHANGE_REQUEST_REQUIRED` et `SCOPE_EXPANSION_REQUIRED`, **pour le seul périmètre ci-dessous**. L'option partielle (transformer un format à un seul mouvement en circuit ordinaire) est écartée.

## Plan du lot « Format objet » (référence)

La conception du lot est écrite dans la section 0 du document `docs/KODJO-Formats-entrainement-2026-11-02.md` **de la branche `docs/format-objet-unique`** (« Formats dans un circuit ou un cycle », objet Format unique, AMRAP sans blocs). **Attention** : les numéros D-619, D-620, D-626, D-627 de cette branche ne sont pas ceux de la branche courante (collision de numérotation, à renuméroter à la fusion) ; cite toujours la branche avec le numéro. Là où ce plan et D-631 diffèrent, **D-631 prévaut** : (1) Tabata, 30/30, HIIT, Renforcement, Progression, À l'échec et Superset sont aussi des formats, donc des objets ; (2) un circuit à séries alternées n'accepte plus que des exercices libres (l'admission d'un EMOM à un mouvement dans un circuit alterné disparaît) ; (3) un circuit à séries groupées accepte tous les formats.

## Règles à appliquer (D-631)

1. Un format posé dans la Composition est un **objet de la séance** (type Format : nom du modèle, modification en place).
2. Les modes « À la suite », « En alternance » et « Dans l'intervalle » sont des réglages **internes** du format (objet), pas des circuits posés par l'utilisateur : un format à plusieurs mouvements reste **un seul objet Format**.
3. **Un circuit ne contient jamais un autre circuit.** Un Circuit entoure des objets Format :
   - **Circuit à séries groupées : tous les formats et l'exercice libre, sans exception** (répétition en bloc du format), mélange de formats accepté.
   - **Circuit à séries alternées : exercice libre uniquement, et uniquement des exercices libres** (pas de mélange avec un format). Refusé pour tous les formats : Tabata, 30/30, HIIT, Progression, Superset, Renforcement, À l'échec, AMRAP, EMOM, Death by, For time.
   - Décide d'après la nature de l'objet posé (exercice libre ou format), jamais d'après une liste de noms codée en dur ; réutilise l'éligibilité existante (`eligibleExercise`, `layoutOperations.ts`) et ses messages. Remplace l'admission d'un exercice EMOM formaté dans un circuit alterné (D-626, § 6.1).
4. Séances existantes : aucune exigence de conservation. Hermann accepte une perte de données à la migration ; ne consacre ni code ni test à préserver les anciennes séances.

## Baseline gelée
- PRESERVE : calculs et résultats, développement du plan (`planExpansion.ts`), exécution et « Passer » / « Fait » (D-623, D-624), formats et leurs paramètres, modale de sélection des mouvements (inchangée), éligibilité D-626, écrans déjà développés.
- CHANGE : modèle de données du format (type Format, étape 4 du lot), validation et refus d'imbrication, présentation d'un format dans un Circuit tel que dessiné (écran « Format EMOM déplié dans un circuit »).
- FORBIDDEN : remplacer une primitive native, réécrire les tests en masse, élargir au-delà de l'étape 4. Tout besoin hors périmètre → `SCOPE_EXPANSION_REQUIRED`, avec la proposition.

Tests : les cas r, cf-creer, cf-perimetre repassent ; circuit à séries groupées autour de chaque format (au moins AMRAP, EMOM, Death by, For time, Tabata, Superset, Renforcement) et de l'exercice libre, créé, enregistré, rouvert, exécuté ; circuit à séries alternées accepté avec des exercices libres seuls, refusé avec n'importe quel format et avec un mélange libre + format ; circuit autour d'un circuit refusé ; tests existants inchangés. Une suite verte ne remplace pas la validation sur iPhone.

Livraison : classe de synchronisation B déjà documentée (D-631) ; rapport de mission dans `.github/orchestration/reports/` (PRESERVE / CHANGE / FORBIDDEN démontrés, commit, état Git). À vérifier sur iPhone : création d'un circuit autour d'un format, exécution.

---

# Texte à coller dans la session Claude Code

Décision de Hermann (04/12/2026) : option complète. Termine l'étape 4 du lot « Format objet » (type Format ; un Circuit entoure des formats). Lis D-631 (chapitre 07, branche docs/planification-grille-creneaux, sans la fusionner) et docs/PROMPT-CLAUDE-CODE-FORMAT-OBJET-ETAPE4-2026-12-04.md : ils valent l'autorisation expresse pour ce seul périmètre. Règles : le format et l'exercice libre sont des objets ; les modes À la suite / En alternance / Dans l'intervalle sont internes au format ; un circuit ne contient jamais un autre circuit ; circuit à séries groupées valable pour tous les formats et l'exercice libre sans exception ; circuit à séries alternées pour l'exercice libre uniquement, et seulement des exercices libres. Décide d'après la nature de l'objet, jamais d'après une liste de noms. Commit dédié sans fusion, rapport de mission dans .github/orchestration/reports/.
