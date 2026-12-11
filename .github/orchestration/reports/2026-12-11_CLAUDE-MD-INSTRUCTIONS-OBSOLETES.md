# Instructions de `CLAUDE.md` devenues obsolètes avec BMAD — inventaire

- **Mission** : identifier, dans `CLAUDE.md` et les fichiers qu'il importe, les instructions des anciens protocoles (V1.3, VNext) qui interfèrent avec BMAD, et les règles encore applicables à conserver. Demande de Hermann du 11/12/2026, d'après le constat de ChatGPT dans le cadrage BMAD V2 (`.github/orchestration/reports/2026-12-11_PROGRAMMES-CADRAGE-BMAD-V2.md`, commit `c501c27e`).
- **Branche** : `docs/claude-md-instructions-obsoletes-20261211`, depuis `main` = `a8f26feb5e06899daf72fdf7cc95ed5a748353a3`.
- **Périmètre** : inventaire seulement. `CLAUDE.md`, `.github/AI_ORCHESTRATION.md` et `.github/AI_ORCHESTRATION_CONTINUITY.md` ne sont pas modifiés. Le nettoyage est décidé par Hermann.
- **Tests** : sans objet (documentation).

## 1. Comment ces instructions interfèrent

`CLAUDE.md` est chargé à chaque session. Ses lignes 2 et 3 importent en entier deux protocoles abandonnés, soit environ 730 lignes. Ces textes imposent :

- une machine à états (`PLAN_READY_FOR_REVIEW`, `PLAN_APPROVED`, etc.) ;
- un écrivain désigné et un verrou de worktree ;
- des checkpoints et une attestation de sources ;
- une revue ChatGPT avant toute écriture.

Ils contredisent le fonctionnement BMAD retenu le 11/12/2026, avec moins de cycles de revue et plus d'autonomie technique. L'agent doit donc arbitrer à chaque session entre deux méthodes. Ils coûtent aussi du contexte à chaque session.

## 2. Inventaire

| Emplacement | Contenu | Classement | Proposition |
|---|---|---|---|
| `CLAUDE.md` l.1 `@docs/AGENTS.md` | Lire la documentation Expo de la version utilisée | **Applicable** | Garder |
| `CLAUDE.md` l.2 `@.github/AI_ORCHESTRATION.md` | Protocole V1.3 complet | **Obsolète** (sauf 2 sections, § 3) | Retirer l'import, après avoir déplacé les 2 sections |
| `CLAUDE.md` l.3 `@.github/AI_ORCHESTRATION_CONTINUITY.md` | Reprise V1.3, relais et retour Work VNext | **Obsolète** en entier | Retirer l'import |
| `CLAUDE.md` l.5–67 « Livraison documentaire obligatoire » | Rapport Markdown par mission dans `.github/orchestration/reports/`, contenu minimal, chemin, hash, état Git, tests | **Applicable** (confirmé par le cadrage : « Garder les rapports Markdown livrés sur GitHub ») | Garder. Retirer seulement la mention de `DELIVERY_REPORT_GATE` et la note de consolidation du 03/09 qui renvoie à V1.3, V1.4 et la PR #33. Voir aussi § 4 |
| `CLAUDE.md` l.69–81 « Diagnostic historique obligatoire de VNext » | Pas de test jetable, `FIGMA_INITIAL`, `DIRECT_REAL_USER_REQUEST`, `PREPARE_REVISION`, comparaison historique des échecs VNext | **Obsolète** | Retirer. Seule la phrase « Ne jamais déclarer une preuve visuelle PASS à partir des tests fonctionnels » reste vraie, et la règle de synchronisation la couvre déjà (« Une suite de tests verte ne prouve pas une validation sur iPhone ») |
| `CLAUDE.md` l.83–85 `@.claude/rules/synchronisation-code-documentation.md` | Synchronisation code et documentation (classes A à D), décision du 28/10/2026 | **Applicable** | Garder |

## 3. Règles encore applicables contenues dans `AI_ORCHESTRATION.md`

Ces sections sont des règles techniques et produit, indépendantes du protocole. Elles disparaîtraient avec l'import et doivent donc être déplacées avant qu'il soit retiré. Je propose de les placer dans un fichier `.claude/rules/` importé par `CLAUDE.md`, sans vocabulaire de protocole.

1. **« Conservation des acquis / Change Control »** (l.327–344, REWORK06 du 04/09/2026), à garder sans le vocabulaire V1.3 :
   - un comportement accepté devient la référence ;
   - une correction locale n'autorise ni changement de primitive, ni remplacement de composant, ni refonte ;
   - une substitution indispensable doit être proposée et validée par Hermann avant le code ;
   - la liste PRESERVE / CHANGE / FORBIDDEN, dont le rapport démontre le respect ;
   - une suite Jest verte ne remplace pas une preuve sur appareil.

   Les états `CHANGE_REQUEST_REQUIRED` et `SCOPE_EXPANSION_REQUIRED`, ainsi que l'« autorisation ChatGPT », deviennent : arrêter et demander l'arbitrage de Hermann.
2. **« Priorité aux primitives natives de l'OS »** (l.346–357), à garder :
   - privilégier la primitive native iOS ou Android ;
   - ne jamais la remplacer par une imitation maison pour faciliter le style ou les tests ;
   - une dérogation est arbitrée avant tout code ;
   - les tests vérifient que la primitive native est bien utilisée.

Le reste du fichier est obsolète :

- rôles ChatGPT / Claude / GitHub ;
- machine à états, `PLAN_APPROVED`, écrivain, verrou `LOCAL`, mode `CLOUD` ;
- checkpoints, delta, `SOURCE_ATTESTATION` et paquet de contexte ;
- routage des commentaires GitHub, publication des sorties IA, revue et vérification finale ChatGPT ;
- stratégie de branche T01, `DELIVERY_REPORT_GATE` et audit du protocole.

Quelques principes restent valables, mais sont déjà portés par BMAD ou par les règles gardées : ne pas inventer de règle, ne pas anticiper une tranche ultérieure, aucun `reset`, `rebase` ou force-push spontané. S'ils doivent rester explicites, une ligne chacun dans le même fichier de règles suffit.

## 4. Points de vigilance pour le nettoyage

- **Rapport par mission ou rapport par livraison.** La règle de livraison de `CLAUDE.md` exige un rapport par mission, y compris pour un diagnostic. La règle de synchronisation, plus récente, dit « Pas de nouveau rapport par correction ». Les deux sont compatibles : le rapport porte sur la mission, et les corrections de recette sont consignées dans la spec du lot. Une phrase de clarification éviterait des rapports en trop.
- **Exception `EXCEPTION EXPRESSE — AUCUN RAPPORT DE MISSION`.** Elle n'est pas liée aux anciens protocoles : à garder si Hermann veut garder ce verrou.
- **Fichiers de l'outillage VNext.** Les fichiers dans `.github/orchestration/` (relais, inventaires, rapports) et les workflows `kodjo-*` ne sont pas chargés par `CLAUDE.md`, et n'interfèrent donc pas avec les sessions. Leur archivage est un autre chantier, qui touche la CI. Hors de cet inventaire.
- **Mention dans la règle de synchronisation.** Elle cite `_bmad/custom/bmad-build.toml` et `bmad-code-review.toml`. C'est cohérent avec BMAD, et rien n'est à changer.

## 5. Résultat

Aucun fichier applicatif ni d'instruction modifié. Seul ce rapport est ajouté.
