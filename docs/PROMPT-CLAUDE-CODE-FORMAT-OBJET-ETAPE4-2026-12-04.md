# Claude Code — finir l'étape 4 du lot « Format objet » : circuit autour d'un format (04/12/2026)

Mission : lever l'arrêt sur « circuit autour d'un format » (r, cf-creer, cf-perimetre). Décision **D-631** (chapitre 07 de `docs/Specifications-fonctionnelles/`, branche `docs/planification-grille-creneaux`, à lire sans la fusionner). Lis aussi `docs/AGENTS.md` et `CLAUDE.md`.

## Autorisation expresse de Hermann (04/12/2026)

Hermann choisit l'**option complète** : terminer l'étape 4 du lot « Format objet », telle que définie dans le plan de ce lot, sans la réinterpréter. Cette décision vaut l'autorisation distincte exigée par le protocole pour `CHANGE_REQUEST_REQUIRED` et `SCOPE_EXPANSION_REQUIRED`, **pour le seul périmètre ci-dessous**. L'option partielle (transformer un format à un seul mouvement en circuit ordinaire) est écartée.

## Règles à appliquer (D-631)

1. Un format posé dans la Composition est un **objet de la séance** (type Format : nom du modèle, modification en place).
2. Un **Circuit peut contenir un ou plusieurs formats** ; un format peut être posé dans un Circuit ou un Cycle comme un exercice (D-626, D-628).
3. **Un circuit ne contient jamais un autre circuit. Règle générale, pour tous les formats, sans cas particulier par format (ne code aucune liste de noms)** : un format à **un seul mouvement** est un exercice formaté et entre dans un Circuit ou un Cycle ; un format à **plusieurs mouvements** qui est un circuit standard sans identité de format (Tabata, 30/30, Renforcement, Superset, Progression, À l'échec, et tout format ajouté ensuite) n'entre pas (le Cycle sert à répéter l'ensemble) ; message et refus existants d'éligibilité réutilisés. Décide d'après la nature du format posé (nombre de mouvements, circuit standard ou objet Format), jamais d'après son nom. Les formats à identité propre (AMRAP, For time, EMOM, Death by) entrent comme objets Format (règle 2). Le Renforcement n'est qu'un exemple.
4. Séances existantes : **migration sans perte** ; aucune séance enregistrée ne change de contenu, de durée ni de résultat.

## Baseline gelée
- PRESERVE : calculs et résultats, développement du plan (`planExpansion.ts`), exécution et « Passer » / « Fait » (D-623, D-624), formats et leurs paramètres, modale de sélection des mouvements (inchangée), éligibilité D-626, écrans déjà développés, séances enregistrées.
- CHANGE : modèle de données du format (type Format, étape 4 du lot), validation et refus d'imbrication, présentation d'un format dans un Circuit tel que dessiné (écran « Format EMOM déplié dans un circuit »).
- FORBIDDEN : remplacer une primitive native, réécrire les tests en masse, élargir au-delà de l'étape 4. Tout besoin hors périmètre → `SCOPE_EXPANSION_REQUIRED`, avec la proposition.

Tests : les cas r, cf-creer, cf-perimetre repassent ; circuit autour d'un format (EMOM, AMRAP) créé, enregistré, rouvert, exécuté ; circuit autour d'un circuit refusé ; un format à un seul mouvement accepté et à plusieurs mouvements refusé, vérifié sur au moins trois formats différents (Renforcement, Tabata, Superset) ; migration d'une séance existante sans changement de durée ni de résultat ; tests existants inchangés. Une suite verte ne remplace pas la validation sur iPhone.

Livraison : classe de synchronisation B déjà documentée (D-631) ; rapport de mission dans `.github/orchestration/reports/` (PRESERVE / CHANGE / FORBIDDEN démontrés, plan de migration et son résultat, commit, état Git). À vérifier sur iPhone : création d'un circuit autour d'un format, réouverture d'une séance ancienne, exécution.

---

# Texte à coller dans la session Claude Code

Décision de Hermann (04/12/2026) : option complète. Termine l'étape 4 du lot « Format objet » (type Format ; un Circuit peut contenir des formats). Lis D-631 (chapitre 07, branche docs/planification-grille-creneaux, sans la fusionner) et docs/PROMPT-CLAUDE-CODE-FORMAT-OBJET-ETAPE4-2026-12-04.md : ils valent l'autorisation expresse pour ce seul périmètre. Règle générale pour tous les formats, sans liste de noms : un circuit ne contient jamais un autre circuit ; un format à un seul mouvement est un exercice formaté et entre dans un Circuit, un format à plusieurs mouvements qui est un circuit standard n'y entre pas (Renforcement n'est qu'un exemple). Migration sans perte des séances existantes. Commit dédié sans fusion, rapport de mission dans .github/orchestration/reports/.
