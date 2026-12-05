# KODJO — Contre-revue indépendante de la conception Distance et GPS

- **Mission** : `DISTANCE-GPS-CONCEPTION-CONTRE-REVUE`. Contre-revue en lecture seule de `KODJO_Conception_distance_GPS_2026-12-05.docx` (v1.0 du 05/12/2026), désignée ci-dessous par « la conception » (§ = section du document).
- **Date** : 05/12/2026.
- **Réviseur** : Claude Code (Opus 5.5), session `session_01CHGR5SCT3ecsdmGMoLjcbZ`.
- **Type** : revue sans correction. Aucun fichier applicatif, aucune source GitHub ni aucun nœud Figma n'a été modifié.

## 0. Cadre de la mission

| Élément | Valeur |
|---|---|
| Dépôt | `MyUncried/Application-Routine` |
| `origin/main` lu | `55131e268337d94cc328985a91a5ed0adba837b9`, identique au HEAD local, qui est détaché (`HEAD`) |
| Branche du spike lue séparément | `origin/spike/distance-gps-20261204` = `5022d5ff` (code `1ebe4e29`, recette `307978a5`) |
| Méthode d'accès | `git fetch` des deux références, puis `git show` / `git grep` / `git diff --stat` sur les références distantes ; `gh` en lecture (Issue #465, commentaire 7443841445, PR #466) ; Figma MCP en lecture (`get_metadata`, 6 `get_screenshot`) sur `G6RY5Ebhgwb4AHIOYDwwvg` |
| Opérations interdites, non effectuées | checkout, stash, reset, restore, commit, push ; aucune écriture GitHub ou Figma ; PR #466 non fusionnée |
| Périmètre demandé | Axes A à J de la consigne, format de rapport §5.1–5.7 |
| Périmètre traité | Axes A à J. **Limites** : la page Figma « Archives — Écrans retirés du prototype » (5778:3435) n'a pas été ouverte ; l'état sélectionné du contrôle Mode n'a été vérifié que sur 6 captures ; les décisions conversationnelles DIST/UNI/FMT-D/GPS n'existent pas dans GitHub (voir E03) |

---

## 5.1 Verdict général

### **ARBITRAGES COMPLÉMENTAIRES NÉCESSAIRES**

Pour l'essentiel, la conception est solide et fidèle à l'existant. Les principes de conservation sont respectés : pas de nouveau moteur, pas de format de course, pas de tracé. Les politiques de chaque format sont préservées, la conception reconnaît que le spike n'est pas une qualification, et le code expérimental n'est ni fusionné ni repris.

Un point empêche toutefois de finaliser Figma et le moteur sans décision du propriétaire.

**La conception repose sur une exécution écran verrouillé que l'existant interdit.** Une décision validée de Hermann (11/11/2026) met la séance en **Pause dès que l'application quitte le premier plan**, verrouillage d'écran compris (sources ci-dessous). Le spike a contourné cette règle (`gpsSpikeKeepsRunning`). Or la conception ne la mentionne pas, alors que tout le scénario de course à pied, téléphone en poche, en dépend.

- Règle documentée : `docs/Specifications-fonctionnelles/08 – Conception fonctionnelle détaillée.md:825`.
- Code : `src/features/execution/ExecutionScreen.tsx:318-323`.

Deux autres arbitrages, plus limités, sont nécessaires (§5.4) :
- l'application du GPS de séance aux exercices de distance en intérieur ;
- les seuils d'annonce vocale en impérial.

Le reste relève de corrections de rédaction, de reprises de règles existantes et de compléments d'inventaire Figma.

---

## 5.2 Matrice de conformité

| Axe | Statut | Sources vérifiées | Constats | Action nécessaire |
|---|---|---|---|---|
| **A. Unités et prescription** | PARTIELLEMENT CONFORME | §1 ; `07 – Registre…:18,28` (règle 7, unité de charge) ; `docs/preparation/langues/J3-PLAN-UNITE-DE-CHARGE-2026-11-24.md:40-82` ; `ExecutionParameters.ts:71,81-84` | Le référentiel à cinq unités, l'indépendance des préférences et la conservation de l'origine sont cohérents. Trois défauts : (1) la divergence voulue avec le modèle de la charge, où une unité de profil s'applique et une conversion a lieu au changement, n'est pas explicitée ; (2) la borne 1 m contredit la grille en ft et en yd ; (3) les cumuls calculés sur des valeurs arrondies au mètre dérivent. | E05 |
| **B. Formats** | PARTIELLEMENT CONFORME | §2 ; `KODJO-Formats-entrainement-2026-11-02.md:152-178, 789-810, 904-942` ; `formatModels.ts:523-552` ; `capabilities.ts:140-235` ; D-607, D-624–626 | La matrice des douze modèles est cohérente avec les politiques existantes (EMOM À l'objectif seul, Death by À l'échec imposé, For time toujours à l'objectif, Tabata/30/30/HIIT en Durée seule). Elle omet trois points : la règle AMRAP « au moins un exercice de la boucle en Répétitions », l'AMRAP simple limité aux Répétitions, et la clôture de la comparaison For time, laissée ouverte. | E06 |
| **C. Paramètres et résultats complémentaires** | PARTIELLEMENT CONFORME | §3 ; `executionCalculations.ts:51,119-147,240-251,368-377` ; `plan.ts:253-262` ; `10 – Processus…:1902-1909, 2427-2428` ; `ExecutionParameters.ts:259-264` (`repetitionsGoal`, D-607(3)) | Les principes sont justes : pas de durée inventée, pas d'inversion durée → séries. Il manque la classe de durée d'une série Distance, la règle de sécurité de 2 h pour les longues distances, le contrôle d'intervalle EMOM et Death by, et le réemploi explicite de `repetitionsGoal`. | E07, E15 |
| **D. GPS et moteur** | **NON CONFORME** | §4 ; `08 – Conception…:825, 841-849` ; `ExecutionScreen.tsx:318-330` ; diff `55131e26..1ebe4e29` ; plan du spike (commentaire 7435604515, l. 95) ; `PRODUCT.md:409` | Contradiction avec la Pause automatique au passage en arrière-plan. Le GPS de séance s'applique aux distances en intérieur. Le maintien de la localisation pendant les repos (condition de survie en arrière-plan) n'est pas distingué de la suspension du cumul. Les données tardives ne sont pas traitées. Android n'est pas qualifié. | ARB-1, ARB-2, E01, E02, E08, E10 |
| **E. Capitalisation du spike** | PARTIELLEMENT CONFORME | §6 ; revue finale `…FINAL-REVIEW.md:11-41` ; rapport `…IMPLEMENTATION.md:288-474` ; `distanceAccumulator.ts:36-44,125,157-170` ; commentaire 7443841445 | Les chiffres sont exacts : 30 m à 10 min, 48,9 m à 11 min 45 s, retards de 1,0 / 5,5 / 3,0 s, dépassements de 2,8 / 15,4 / 6,0 m, écart de −3 à −5 %, perte de 92 s, 48 suites / 347 tests. L'interdiction de fusion et de reprise est bien rappelée. Plusieurs réserves de la revue finale ne sont toutefois pas reprises, et le statut de chaque mesure (constat, indication, hypothèse) n'est pas qualifié partout. | E09 |
| **F. Guidage sonore** | PARTIELLEMENT CONFORME | §4 ; `guidanceSettings.ts:11,116-127` ; `fr.ts:1660-1667` ; `13 – Contrats d'écran.md:6343-6385` ; D-530, D-623 ; rapport `…IMPLEMENTATION.md:408-421` | La décision 100/50/10 m est bien intégrée au mécanisme existant : nouvelle annonce, héritage Profil → Séance, valeur par défaut « vrai ». Les règles complémentaires restent « à préciser » alors qu'elles se déduisent de l'existant, sauf l'impérial. | E13, ARB-3 |
| **G. Résultats et suivi** | PARTIELLEMENT CONFORME | §5 ; D-613, D-615, D-616 (`07 – Registre…:3426-3429`) ; D-262 ; MFN-13 (`10 – Processus…:582-588`) ; `results.ts:74-86,133` ; `migration045.ts:7` | Mauvaise référence : D-616 au lieu de D-613. Le « suivi par exercice existant » et les agrégations n'existent pas dans le MVP. Le cumul déclaratif déroge à la règle « pas de total » de D-613. | E04, E11 |
| **H. Programmes et paliers** | NON VÉRIFIABLE (compatible en principe) | §3 (Paliers) ; `05 …:510` (source Programme V1.2 absente) ; `DSF-PROGRAMMES-2026-11-23.md` ; `git grep "palier\|iso-structure"` : aucune occurrence pour les programmes | La règle de la conception est minimale et prudente : éligibilité à iso-structure, mode inchangé, pas de développement. Aucune règle de palier n'existe sur `main` pour la contrôler. | Ajouter « unité conservée » (§5.6, C-09) ; rien d'autre |
| **I. Inventaire Figma** | PARTIELLEMENT CONFORME | Les 49 nœuds F01–F14 existent, tous hors archive ; page 510:101 (31 134 nœuds) ; Design system 2291:2 | La page n'a pas de section « Propositions » : le statut actif ou proposition n'est pas démontrable. Le composant Mode du design system est obsolète. D'anciennes modales non archivées n'affichent que Durée et Répétitions. Il manque les modales de résultat partiel. L'ordre des options de Mode est incohérent. | E14, §5.5 |
| **J. Impacts transverses** | PARTIELLEMENT CONFORME | §9 ; `PRODUCT.md:409` ; `docs/legal/KODJO-Politique-confidentialite-PROVISOIRE-2026-11-25.md:3,36` ; `app.json` ; `migration010.ts:481` ; `KODJO-Formats…:174,511` ; `13 – Contrats…:6165` | La liste de propagation est juste mais incomplète. Il y manque la politique de confidentialité, les permissions natives (Info.plist, Android), le point ouvert « Distance » à remplacer et la contrainte CHECK SQL. Les décisions DIST/UNI/FMT-D/GPS ne sont pas traçables dans GitHub. | E03, E12, §5.7 |

---

## 5.3 Registre des écarts

Gravité : **B** = bloquant, **M** = majeur, **m** = mineur. Catégorie (méthode §4) : 1 contradiction, 2 omission, 3 incohérence avec l'existant, 4 risque technique, 5 UX Figma, 6 plan technique, 7 extension.

| ID | Gravité | Constat | Évidence | Conséquence | Correction recommandée |
|---|---|---|---|---|---|
| **E01** | **B** (cat. 1) | La conception suppose une exécution écran verrouillé. Elle s'appuie sur l'essai 5 (8 min 14 s) et sur le comportement « écran verrouillé » de la table du §4. Or la règle validée met la séance en Pause dès la sortie du premier plan ; iOS ne distingue pas le verrouillage. Le spike neutralisait cette règle. | `08 – Conception fonctionnelle détaillée.md:825` (Hermann 11/11 : « la séance passe en Pause dès que l'application quitte le premier plan. À CLARIFIER : iOS ne distingue pas le verrouillage de l'écran ») ; `ExecutionScreen.tsx:318-323` (main) ; spike `ExecutionScreen.tsx` `if (state === "background" && !gpsSpikeKeepsRunning())` (`1ebe4e29`) ; conception §4 et §6 | Sans décision, la course téléphone en poche est impossible. La séance se met en Pause au verrouillage, ce qui suspend aussi le cumul et la transition automatique. Le moteur ne peut pas être finalisé et l'écran F10 non plus. | **ARB-1**. Puis inscrire l'exception au registre et à la page 08, en remplaçant la mention du 11/11 et en conservant le texte d'origine. |
| **E02** | M (cat. 2) | Le GPS, réglage de séance, s'applique à toute période de travail en Distance (§4). Une séance qui mêle course extérieure et rameur, tapis ou ski-erg mesure aussi ces derniers par GPS. La mesure est alors nulle ou ne contient que de la dérive (30 à 49 m observés à l'arrêt). La transition automatique ne se déclenche pas et le résultat enregistré est faux. L'exemple « Rameur 2 min, 500 m » du §3 est lui-même dans ce cas. | Conception §1 (« aucun filtrage a priori de la fiche Mouvement »), §3 (exemple Rameur), §4 ; `…IMPLEMENTATION.md:387-400` (dérive en intérieur) | Résultats faux, correction manuelle systématique, ou abandon du GPS pour toute la séance | **ARB-2** |
| **E03** | M (cat. 3) | Les décisions DIST-01…24, UNI-01…13, FMT-D01…16, GPS-01…04, « complément étape 3 » et « guidage d'approche » n'existent dans aucune source GitHub. `git grep "FMT-D0"` ne trouve rien. L'Issue #465 ne porte que les principes GPS (l. 16-20) et la citation 100/50/10 m. | Conception §Sources l. « Décisions conversationnelles » ; `git grep` sur `origin/main` ; Issue #465 ; `…IMPLEMENTATION.md:411-415` (décision 100/50/10 m classée B, non inscrite au ch. 07) | La contre-revue ne peut pas confronter la conception à ces décisions (NON VÉRIFIABLE). Figma et la propagation se fonderaient sur des identifiants non citables. Cela contrevient à la règle « une décision prise en conversation est recopiée textuellement » (`.claude/rules/synchronisation-code-documentation.md`, point 2). | Avant la finalisation de Figma, recopier textuellement ces décisions au registre (ch. 07), avec date et auteur, puis citer les D-xxx attribués dans la conception. |
| **E04** | M (cat. 3) | Le §5 « Suivi et agrégations » prévoit d'« intégrer… au suivi par exercice existant ; vitesse/allure moyennes et évolution au fil des séances ou paliers ». Aucun suivi par exercice ni aucune agrégation n'existe dans le MVP. Le détail déplié du Suivi est hors MVP (D-262), et les records et la « saisie généralisée des résultats chiffrés » sont hors périmètre (MFN-13). Le Suivi Figma n'affiche que les mesures Nombre et Durée. | `10 – Processus…:582-588` (MFN-13) ; `08 – Conception…:870-900` ; Figma 12572:21231, 3401:86, 1842:2 ; conception §5, F14 | Création implicite d'un module de suivi, contraire à la consigne « pas de nouveau module de suivi sportif » et aux décisions de périmètre | Limiter le MVP Distance à deux éléments : (a) les valeurs par série de l'écran de fin (D-613) ; (b) l'éventuelle mention de la distance réalisée dans la carte de séance du Suivi. Renvoyer l'évolution et les moyennes de vitesse/allure au lot Suivi/records (MFN-13). Garder la formule pondérée du §5 comme règle de calcul future. Voir C-07. |
| **E05** | M (cat. 3 + 4) | **Unités.** (a) La charge suit la règle 7 : une unité de profil, une conversion de toutes les valeurs au changement, la valeur d'origine conservée pour le retour (U2). La Distance (UNI-07) stocke au contraire valeur et unité par prescription, sans conversion au changement de préférence. Le modèle de la charge n'est donc pas réutilisable ; la conception ne le dit pas. (b) La borne minimale de 1 m contredit la grille (« ft jusqu'à 60 : 1 ft », « yd jusqu'à 25 : 1 yd ») : 1 ft = 0,30 m, 2 ft = 0,61 m, 3 ft = 0,91 m et 1 yd = 0,91 m sont sous 1 m. (c) L'exemple « 25 yd normalisée à 23 m » montre une normalisation arrondie au mètre. Un total calculé sur ces valeurs dérive : 6 × 25 yd = 150 yd = **137,16 m**, alors que 6 × 23 = **138 m**. Cela contredit « sans dérive » (UNI-07). (d) La borne haute en mi (180 km = 111,847 mi) n'a pas de règle d'arrondi : 111,9 mi dépasse 180 km. | Conception §1 ; `07 – Registre…:18,28` ; `J3-PLAN-UNITE-DE-CHARGE-2026-11-24.md:40-82` ; facteurs exacts du §1 | Incohérence de bornes visible dans le sélecteur ; totaux et comparaisons historiques faux de quelques mètres ; risque de reprise à tort du code de conversion J3 | Voir C-01 à C-03 : normalisation exacte pour les calculs, bornes vérifiées sur la valeur exacte, déclaration explicite de la divergence avec la charge. Il n'y a rien à arbitrer : UNI-07 tranche déjà le principe. |
| **E06** | M (cat. 2 + 3) | **Formats, règles existantes non reprises.** (a) L'AMRAP impose déjà « au moins un exercice de la boucle en Répétitions… sinon le nombre de tours se calcule d'avance » ; la matrice ne l'étend à la Distance que pour le For time. (b) L'AMRAP simple est « Mode Répétitions » ; la matrice dit « Oui » sans le modifier explicitement. (c) La comparaison For time est laissée ouverte (§2, « doit être comparée »), alors qu'elle se clôt à partir des sources : FMT-D09 est une extension compatible de la règle du 16/11. Le texte existant contient cependant un reliquat contradictoire (« Une boucle entièrement en Durée est possible si un buy-in ou un buy-out reste en Répétitions ») et le message « dernier Exercice en Répétitions » doit être adapté. (d) Le tableau Death by d'un seul mouvement indique encore « Répétitions (Durée grisé) », en contradiction avec la règle postérieure de la l. 934. | `formatModels.ts:523-552` ; `KODJO-Formats…:170,178,904,934` ; `10 – Processus…:1402` (RM-FMT-30) ; conception §2 | Contrôles de composition incohérents : la Distance n'est pas comptée comme non fixe en AMRAP, ou le refus ne s'applique qu'au For time | Voir C-04 et C-05 ; corriger le reliquat For time et la l. 904 pendant la propagation. Ces corrections relèvent de la classe A (conformité). |
| **E07** | M (cat. 2) | **Calculs et sécurité.** La conception dit « préserver les calculs existants » sans classer la série Distance. Or (a) les classes de durée `exact / estimated / lowerBound / omitted / incomplete` et la phrase « exact / ≈ / ≥ » n'ont pas de prédicat pour la Distance ; (b) la sécurité de 2 h sans interaction s'applique aux étapes sans durée nominale. Une prescription de 25 km à 180 km la déclenche, même avec GPS. (c) Le contrôle bloquant de la fenêtre EMOM et le non-lancement d'un rang Death by ne disent pas comment compte un membre Distance. | `executionCalculations.ts:51,119-147,240-251` ; `plan.ts:253-262` ; `10 – Processus…:1902-1909, 2427-2428` ; `KODJO-Formats…:805,810,940` | Mise en Pause de sécurité en plein semi-marathon ; durée de séance affichée « exacte » à tort ; avertissements EMOM incohérents | C-06. Règle déductible de l'existant, aucune décision nouvelle nécessaire. |
| **E08** | M (cat. 4) | **Cycle de vie de la localisation.** La conception veut « suspendre le cumul » pendant pause et repos, puis l'« arrêt du suivi quand il n'est plus nécessaire ». Avec la seule permission « Lorsque l'app est active », arrêter la localisation pendant un repos en arrière-plan laisse iOS suspendre l'application. Sons, transitions et redémarrage de la mesure deviennent alors impossibles. Le plan du spike maintenait volontairement le suivi pendant les repos pour cette raison. Les **données tardives** (lot reçu après la transition ou la pause, avec un horodatage antérieur) ne sont pas traitées non plus. | Plan du spike, commentaire 7435604515 l. 95 ; `…FINAL-REVIEW.md:33-34` (attribution aux bornes, lots tardifs) ; conception §4 | Une perte d'exécution en arrière-plan reste possible ; des segments peuvent être attribués à la mauvaise série | C-08 : distinguer « cumul suspendu » et « localisation arrêtée » ; ajouter la règle d'attribution par horodatage. |
| **E09** | M (cat. 2) | **Réserves de la revue finale absentes du §6.** (1) Déclencher sur le franchissement estimé plutôt que sur le dernier point. (2) Attribution aux bornes et lots tardifs ou relancés. (3) Signal « émis » distinct de signal « entendu », et interruptions audio ou musique d'une autre application. (4) Absence de données sensibles dans les messages d'erreur et les journaux exportés. (5) Isolation de la configuration native et autoliaison des modules à ne pas transposer. (6) Coût batterie du suivi pendant les repos. (7) Cibles du plan approuvé : latence ≤ 3 s, zéro déclenchement à l'immobilité. (8) AC02 testé **en intérieur seulement** ; le 50 m est issu d'une confusion avec l'objectif du test. | `…FINAL-REVIEW.md:19,21,25,31-37` ; `…IMPLEMENTATION.md:297,359-367,428-431,466-467` ; commentaire 7435604515 l. 77-83 | La recette du lot principal oublierait des critères déjà identifiés | C-10 : compléter le tableau du §6 et qualifier chaque ligne (constat / indication / hypothèse / à qualifier). |
| **E10** | M (cat. 2 + 4) | Le MVP cible iOS **et Android**. Le spike n'a été conduit que sur iPhone. La conception ne mentionne Android que pour la boîte d'autorisation native (§8) et ne pose aucune exigence de qualification Android : service de premier plan, notification persistante, optimisation de batterie, permission de localisation en arrière-plan. | `PRODUCT.md:409` ; `…FINAL-REVIEW.md:21` ; `…IMPLEMENTATION.md:137` | Le lot risque d'être déclaré conforme sur la seule preuve iOS | Ajouter au §6 une ligne « Android : faisabilité non démontrée, à prototyper ou qualifier en tout début de lot ». Le mécanisme natif relève du plan technique. |
| **E11** | m (cat. 3) | La référence D-616 est erronée. D-616 supprime les anciens écrans de synthèse. La zone « Valeurs saisies » par série (une ligne par exercice, colonnes S1…Sn, répétitions modifiables, durées en lecture seule, **aucun total**) relève de **D-613**, et les états partielle/arrêtée de **D-615**. Le « cumul déclaratif global » du §5 est donc une exception à D-613, pas à D-616. | `07 – Registre…:3426-3429` ; conception §5 (deux occurrences de « D-616 ») | Propagation documentaire mal ciblée | C-07 |
| **E12** | m (cat. 2) | Impacts transverses manquants au §9 : (1) la politique de confidentialité provisoire, « à mettre à jour avant chaque tranche qui ajoute un traitement », qui ne couvre aucune localisation ; (2) les chaînes de permission natives (`NSLocationWhenInUseUsageDescription`, permissions Android) ; (3) le point ouvert « Distance » et la « Limite connue » à remplacer, avec la reconnaissance de la « Distance descriptive, attribut cumulable » comme notion distincte ; (4) la contrainte `CHECK execution_mode IN ('DURATION','REPETITIONS')`, qui impose une migration, et `results.ts:133`, qui classe tout mode non-Durée en Répétitions. | `docs/legal/…PROVISOIRE-2026-11-25.md:3,36` ; `app.json:13-75` ; `KODJO-Formats…:174,511` ; `13 – Contrats…:6165` ; `migration010.ts:481` ; `results.ts:133` | Oubli possible d'une obligation juridique ou d'une contrainte bloquante en développement | §5.7 |
| **E13** | m (cat. 6, avec un point d'arbitrage) | **Guidage d'approche** : règles laissées « à préciser » alors qu'elles se déduisent de l'existant (cible inférieure à un seuil, seuils franchis dans un même lot, priorité, réinitialisation, mesure non fiable, faisabilité à 10 m). Le libellé existant « Objectifs de durée et de répétition » doit aussi être étendu. | `guidanceSettings.ts:11,125` ; `fr.ts:1660-1667` ; `08 – Conception…:800-830` (D-530 : un seul signal) ; `…IMPLEMENTATION.md:418-421` | Comportements divergents entre Figma et le code | C-11. L'impérial seul demande **ARB-3**. |
| **E14** | m (cat. 5) | **Inventaire Figma** : voir le détail au §5.5. (1) Aucune section « Propositions » : le statut actif ou proposition des cadres 13xxx n'est pas démontrable. (2) Le composant `DSF / Forms / Mode d'exécution` (5544:5036) affiche « Durée · Répétitions · À l'échec », sans Distance et avec « À l'échec » comme mode. (3) D'anciennes modales non archivées n'affichent que Durée et Répétitions : 13336:27582, 13300:26522, 8656:34070. (4) L'ordre du contrôle Mode diffère : Distance · Répétitions · Durée pour Tabata/30/30/HIIT, Durée · Distance · Répétitions ailleurs. Distance y est affichée alors que ces formats sont en Durée seule (`formatModels.ts:545-548`). (5) Il manque les modales génériques « Répétitions partielles » (8928:15098) et « Objectif atteint ? » (12021:26898), pivots du mode déclaratif. | Métadonnées Figma de 510:101 et 2291:2 ; captures 13703:24378 et 5544:5036 | Travaux Figma incomplets, ou fondés sur un composant obsolète | §5.5 |
| **E15** | m (cat. 2) | **Résultat complémentaire.** La matrice le limite à Tabata/30/30/HIIT, alors que le §3 le généralise au mode Durée. On ne sait pas s'il est admis pour un membre en Durée d'EMOM, d'AMRAP, de For time ou de Death by, ni pour le mouvement « Repos » (Durée seule, D-625(6)). Le précédent `repetitionsGoal` (D-607(3)) n'est pas cité comme mécanisme à généraliser. | Conception §2–3 ; `ExecutionParameters.ts:259-264` ; `07 – Registre…:3420,3524` | Doute sur les écrans F05 à F07 | C-05 (règle proposée : partout où la Durée est admise, sauf « Repos ») |

Aucun autre écart n'a été retenu. Les points suivants ont été contrôlés et sont **conformes** :
- facteurs de conversion ;
- distinction 0 / non renseigné / À l'échec ;
- dédoublement « de chaque côté » ;
- cadence et phases inchangées ;
- EMOM « À l'objectif uniquement » ;
- Death by à l'échec ;
- buy-in et buy-out joués une fois (D-626) ;
- absence de tracé et de coordonnées ;
- PR #466 conservée en brouillon ;
- chiffres du spike.

---

## 5.4 Arbitrages réellement nécessaires

### ARB-1 — Séance GPS et passage en arrière-plan ou écran verrouillé (bloquant)

**Question.** Lorsque le GPS est activé sur la séance, la séance doit-elle encore se mettre en Pause quand l'application quitte le premier plan, verrouillage compris ?

| Option | Avantages | Inconvénients |
|---|---|---|
| **A — Exception de séance** : si le GPS de la séance est actif et la permission accordée, la sortie du premier plan ne met plus en Pause, pendant toute l'exécution. Si le GPS est indisponible (repli déclaratif), la règle du 11/11 s'applique. | Règle simple, prévisible, conforme à la faisabilité observée (8 min 14 s) ; aucune nouvelle commande | Un appel téléphonique pendant la course ne met plus la séance en Pause automatiquement ; l'utilisateur garde la Pause manuelle |
| **B — Exception limitée aux périodes de Distance** : la Pause automatique est levée seulement si l'étape en cours est une période de travail mesurée en distance | Plus proche de la règle du 11/11 | Incohérent en pratique : un verrouillage pendant un repos entre deux 400 m met la séance en Pause, alors que l'utilisateur court téléphone en poche ; règle difficile à expliquer |
| **C — Règle inchangée** : GPS seulement écran actif | Aucune modification | Rend le cas d'usage principal inutilisable ; contredit le constat du spike |

**Exemple.** 6 × 400 m, pause d'une minute, téléphone verrouillé en poche. Avec A, les six séries s'enchaînent et les annonces sont jouées. Avec B, la séance se met en Pause si l'écran se verrouille pendant une pause. Avec C, elle se met en Pause dès le premier verrouillage.

**Recommandation : A.** C'est la seule option compatible avec l'usage visé et avec la décision GPS-01/02 (le GPS est un réglage persistant de la séance). Elle ne rouvre pas la règle du 11/11 hors des séances GPS, et le « petit écran flottant » reste un sujet distinct.

**Conséquences.**
- Mettre à jour `08 :825` en remplaçant le texte et en conservant l'original, puis ajouter l'entrée au registre.
- Adapter le gestionnaire `AppState` de l'exécution au plan technique.
- Ajouter un cas de recette « appel entrant pendant une séance GPS ».
- Faire figurer dans Figma un message d'information au premier lancement d'une séance GPS, facultatif.

### ARB-2 — GPS de séance et exercices de distance en intérieur (majeur)

**Question.** Dans une séance dont le GPS est actif, comment traiter un exercice de distance qui ne se déplace pas (rameur, tapis, vélo d'appartement) ?

| Option | Avantages | Inconvénients |
|---|---|---|
| **A — Statu quo documenté** : le GPS mesure toutes les distances ; l'utilisateur désactive le GPS de la séance ou corrige la valeur en fin de séance | Aucun mécanisme nouveau | Résultat faux par défaut (dérive enregistrée comme mesure GPS) ; pas de transition automatique ; annonces d'approche déclenchées par la dérive |
| **B — Choix de la mesure par exercice** : dans les paramètres Distance, une ligne « Mesure : GPS / Déclarative », visible seulement si le GPS de la séance est actif, avec GPS par défaut. Le réglage reste enregistré dans l'exercice, sans choix à l'exécution. | Corrige le défaut sans toucher au principe GPS de séance ; cohérent avec « aucun choix à chaque lancement » | Un contrôle de plus dans F02 et F04 à F07 |
| **C — Attribut de la fiche Mouvement** (« se déplace ») | Automatique | Contredit « aucun filtrage a priori de la fiche Mouvement » ; touche le Catalogue et les Bibliothèques |

**Exemple.** Séance « Hyrox » : 1 km de course, puis 1 000 m de rameur, puis 1 km de course. Avec A, le rameur enregistre par exemple 35 m « mesurés » et la transition n'a pas lieu. Avec B, le rameur est déclaratif et les deux courses sont mesurées.

**Recommandation : B.** Le besoin est démontré par la dérive mesurée en intérieur et par l'exemple Rameur de la conception elle-même. B ajoute le minimum et ne rouvre ni GPS-01/02 ni la règle sur la fiche Mouvement. A reste acceptable si le propriétaire préfère ne rien ajouter ; il faut alors l'écrire explicitement dans la conception.

**Conséquences de B.**
- Un champ de plus dans les paramètres d'exécution du mode Distance.
- Un état de plus dans F02 et dans le sélecteur.
- Un prédicat « période mesurée » dans le moteur.
- Aucun effet sur les formats.

### ARB-3 — Seuils d'annonce d'approche en unités impériales (mineur)

**Question.** Comment exprimer les annonces 100/50/10 m quand la prescription est en ft, yd ou mi ?

| Option | Avantages | Inconvénients |
|---|---|---|
| **A — Nombres ronds dans l'unité impériale** : 100/50/10 **yd** pour yd et mi, et pour ft (100 yd = 91,4 m, proche de la décision) | Annonces naturelles (« 50 yards ») ; écart faible avec la décision métrique | Seuils physiques légèrement différents (−8,6 %) |
| **B — Seuils métriques convertis** (109, 55, 11 yd) | Distance physique identique | Annonces peu naturelles |

**Recommandation : A.** La décision du 05/12 portait sur des repères parlés (« 100, 50, 10 ») plus que sur une distance physique exacte.

**Conséquence.** Une ligne dans la règle d'annonce, plus les libellés vocaux EN et FR, puisque la voix suit la langue de l'interface (règle 4).

**Aucun autre arbitrage n'est nécessaire.** Tous les autres points se résolvent à partir des sources existantes (§5.6) ou relèvent de Figma et du plan technique.

### Arbitrages rendus par le propriétaire (05/12/2026, conversation de la contre-revue)

Réponse recopiée textuellement :

> « 1. Ok pour option A
> 2. Ok
> 3. Ok, cela doit découler des valeurs proposées en impérial dans les sélecteurs. »

| Arbitrage | Décision | Portée |
|---|---|---|
| **ARB-1** | **Option A retenue.** Si le GPS de la séance est actif et la permission accordée, la sortie du premier plan, verrouillage compris, ne met pas la séance en Pause, pendant toute l'exécution. Si le GPS est indisponible (repli déclaratif), la règle du 11/11/2026 (`08 :825`) s'applique inchangée. | Remplace partiellement `08 :825` pour les seules séances GPS. Lève l'écart bloquant E01. |
| **ARB-2** | **Option B retenue** (recommandation acceptée par « Ok »). Les paramètres Distance d'un exercice portent une ligne « Mesure : GPS / Déclarative ». Elle est visible seulement si le GPS de la séance est actif, vaut GPS par défaut et est enregistrée dans l'exercice, sans choix à l'exécution. | Complète GPS-01/02 sans les rouvrir. Lève E02. Ajoute un état à F02 et F04–F07. |
| **ARB-3** | **Option A retenue, précisée** : en impérial, les seuils d'annonce d'approche **découlent des valeurs proposées par les sélecteurs impériaux**, au lieu de convertir 100/50/10 m. Avec la grille actuelle, cela donne 100, 50 et 10 yd. La correspondance exacte pour chaque unité (ft, yd, mi) est fixée avec la conception Figma du sélecteur. | Complète C-11, règle (7). Annonces EN et FR. |

Effets sur ce rapport :
- E01 et E02 sont levés **sur le principe**. Leur propagation reste à faire : registre (ch. 07), page 08 l. 825, contrats d'écran.
- C-13 se résout ainsi : ajouter au §4 de la conception (1) la règle ARB-1 sous le titre « Arrière-plan et verrouillage » et (2) la ligne « Mesure » d'ARB-2.
- Le verdict de la conception devient **CONCEPTION À CORRIGER AVANT FINALISATION**. Plus aucun arbitrage n'est ouvert ; restent les corrections C-01 à C-14 et l'inscription des décisions au registre (E03).
- Ces décisions ne sont **pas encore inscrites dans GitHub**, car la mission interdit d'écrire dans GitHub. Elles doivent être recopiées textuellement au registre lors de la propagation.

---

## 5.5 Liste consolidée des travaux Figma

Statut : tous les nœuds F01–F14 existent et sont **hors des deux sections d'archive** (13752:24887, 12428:26577). La page n'a aucune section « Propositions » ; « actif / proposition » reste donc une inférence par plage d'identifiants (13xxx = refonte). Avant finalisation, il est recommandé de classer explicitement les cadres de refonte dans une section dédiée.

| Priorité | Écran ou composant | Node ID | Action | Modification ou état attendu |
|---|---|---|---|---|
| **P1 — Composants communs** | | | | |
| P1 | **DSF / Forms / Mode d'exécution** *(ajout)* | 5544:5036 (fiche 5544:5027) | Modifier | Remplacer « Durée · Répétitions · À l'échec » par les trois modes Durée · Distance · Répétitions (À l'échec est une condition d'arrêt, pas un mode) ; fixer un ordre unique |
| P1 | Sélecteur de distance (F03) | — (à partir de Roulette 5544:5092, Modale de roulette 5544:5569, Valeur modifiable 5826:4106, claviers 13547:24251 / 13745:24860) | Créer un état ou contrôle | Saisie libre et choix rapides ; unités hors système ; valeur vide ; borne minimale vérifiée sur la valeur exacte (refus de 1–3 ft et de 1 yd) ; borne haute en mi ; réutiliser les primitives natives |
| P1 | Profil — Préférences (F01) | 1992:684 | Modifier | Ligne « Unité de distance » métrique/impériale dans « Langue et unités », à côté de « Unité de charge » kg · lb (D-569). La ligne de charge, prévue par J3, n'est pas encore implémentée. |
| P1 | Profil — Préférences (suite) | 12093:25010 | **Conserver** *(retrait de F01/F09)* | Aucun réglage de distance n'y est nécessaire |
| **P2 — Composition** | | | | |
| P2 | Exercice libre (F02) | 13543:24368, 13531:24738, 13574:24318 | Compléter | États Distance (cible, unité commune, 0, À l'échec, à renseigner, charge, côtés) ; Durée + complément(s) ; ligne « Mesure » si ARB-2 = B |
| P2 | Renforcement, Superset, À l'échec, Progression (F04) | 13705:24627, 13705:25289, 13705:24858, 13844:24930, 13844:25132, **13705:25071** *(ajout : variante de base Progression)* | Modifier | Tableaux en distance, À l'échec sans cible |
| P2 | Tabata, 30/30, HIIT (F05) | 13703:24378, 13705:24401, 13706:24547 | Modifier | Distance et Répétitions présentées comme **objectifs complémentaires**, pas comme modes sélectionnables (Durée seule, `formatModels.ts:545-548`) ; aligner l'ordre du contrôle |
| P2 | EMOM, AMRAP, buy-in (F06) | 13650:24348, 13608:24324, 13627:24347 | Modifier | Distance et unités ; incrément signé AMRAP ; refus Durée étendu à « dernier membre en Répétitions ou Distance » |
| P2 | EMOM et AMRAP repliés au niveau Format | 13531:24564, 13590:24362 | **Conserver** *(retrait)* | Pas de contrôle Mode ; seule la phrase de synthèse change, ce que couvre la ligne F08 |
| P2 | For time, Death by (F07) | 13685:1333, 13685:1528, 13664:24286 | Modifier | Message de refus étendu à la Distance ; incrément Death by ≥ 1 m ; objectif de départ |
| P2 | For time replié | 13677:24309 | **Conserver** *(retrait)* | Pas de contrôle Mode |
| P2 | Anciennes modales hors archive *(ajout)* | 13336:27582 (Renforcement, Mode Durée/Répétitions), 13300:26522 (HIIT), 8656:34070 (30/30) | **Archiver ou confirmer** | Si elles sont remplacées par la refonte, les déplacer en archive ; sinon les compléter avec la Distance |
| P2 | Composition repliée et Déroulé (F08) | 13531:24258, 13635:24341, 13818:24906 | Modifier | Phrase de synthèse de la carte en deux lignes (D-617) en distance ; durée « ≥ » ou omise sans fausse durée |
| P2 | Réglage GPS de séance (F08) | 12132:27436 / 12175:25882 *(proposition d'emplacement)* | Modifier | Précédent D-623 : le groupe « Séance » de la modale Guidage sonore porte déjà un réglage propre à la séance, copié dans l'instantané. C'est un emplacement existant possible ; le choix reste au propriétaire. |
| **P3 — Guidage, exécution, résultats** | | | | |
| P3 | Guidage sonore (F09) | 12132:27436, 12175:25882 | Modifier | Ligne « Annonces d'approche » activée par défaut ; libellé « Objectifs de durée, de répétition et de distance » |
| P3 | Exécution séance et exercice (F10) | 1992:8132, 4968:8188 | Créer des variantes | Distance à l'objectif avec GPS, sans GPS, signal en attente ou dégradé ; Distance à l'échec ; coin dynamique (D-529) |
| P3 | Pause (F10) | 12280:26387, 12283:26364 | Créer des variantes | Distance cumulée figée ; pas d'état supplémentaire si ARB-1 = A |
| P3 | Formats en exécution (F11) | 8982:15643, 8982:15775, 8982:15849, 8982:15917, 8982:15383, 8982:15513 | Compléter | Distance avec limite de temps simultanée ; complément en Durée |
| P3 | EMOM repos déclaré | 8982:15709 | **Conserver** *(retrait)* | Le repos n'est pas modifié par la Distance |
| P3 | Progression en exécution *(ajout facultatif)* | 8982:15983, 8982:16049 | Facultatif | Cas type « 6 × 200 m » ; F10 peut suffire |
| P3 | Résultat de série, AMRAP, Death by (F12) | 8937:35362, 11992:25170, 11992:25309 | Modifier | Saisie déclarative ou partielle de distance ; mesure absente ou incomplète |
| P3 | **Répétitions partielles, Objectif atteint ?** *(ajout)* | 8928:15098, 12021:26898 | Modifier | Équivalents en distance : partiel déclaré ; « Objectif atteint ? » sans GPS |
| P3 | Fin de séance, valeurs par série (F13) | 13461:27870, 13512:1329 | Compléter | Colonnes Sn en distance, modifiables pour les valeurs déclarées ou mesurées ; deux grandeurs si Durée + complément ; origine GPS/déclarée |
| P3 | Fin de séance, évaluation initiale | 1992:8718, 13441:48061, 13441:48253 | **Conserver** *(retrait)* | Ces états ne portent pas les valeurs ; aucune modification nécessaire |
| **P4** | | | | |
| P4 | Suivi (F14) | 12572:21231, 1992:5510, 2117:190 | **Conserver** (au plus, une mention de distance dans la carte) | Aucun nouvel onglet ni détail par exercice (D-262, MFN-13, E04) |
| — | Permissions | Boîte native | Aucun dessin | Seul l'état de repli « GPS indisponible » est à représenter, dans F10 |

Les deux colonnes « Composant commun réutilisable » et « Indispensable » de la consigne sont couvertes ainsi :
- les composants réutilisés sont cités dans la ligne P1 ;
- tous les travaux P1 à P3 sont indispensables, sauf la Progression en exécution, qui est facultative ;
- P4 est conditionnel.

---

## 5.6 Corrections à apporter au document de conception

| # | Section | Texte actuel | Formulation proposée | Justification / dépendances |
|---|---|---|---|---|
| C-01 | §1 « Valeur d'origine » + exemple de conversion | « 25 yd … normalisée à 23 m au mètre près » | « La valeur et l'unité prescrites font foi. La représentation normalisée sert aux calculs **sans arrondi intermédiaire**, par exemple en millimètres entiers, ce qui est exact pour ft, yd et mi. Les totaux et comparaisons se calculent sur cette valeur exacte ; l'arrondi n'intervient qu'à l'affichage. » | E05(c) : 6 × 25 yd = 137,16 m et non 138 m. Le format exact relève du plan technique. |
| C-02 | §1 « Bornes » | « Cible positive 1 m à 180 km, résolution 1 m » | « Bornes vérifiées sur la valeur exacte convertie : minimum 1 m, soit **4 ft** et **2 yd** au minimum ; maximum 180 km, soit 111,8 mi, 196 850 yd et 590 551 ft, arrondis vers le bas. La grille impériale commence à ces minimums. » | E05(b, d) ; ergonomie du sélecteur dans Figma |
| C-03 | §1 « Profil » | « Indépendant de la langue et de l'unité de charge » | Ajouter : « Contrairement à la charge (registre ch. 07, règle 7 ; plan J3), un changement de préférence **ne convertit aucune prescription** : il change seulement l'unité proposée par défaut et l'unité des cumuls. Le code de conversion de J3 n'est pas réutilisé. » | E05(a) ; UNI-07 |
| C-04 | §2, ligne For time + « Cas et contrôles transverses » | « La règle For time existante doit être comparée… » | « Comparaison faite : FMT-D09 étend la règle du 16/11 (`KODJO-Formats…:170`, RM-FMT-30). Au moins un membre de rôle Tour est en Répétitions **ou Distance** ; buy-in et buy-out exclus. Le refus vise le « dernier membre en Répétitions ou Distance ». La phrase « Une boucle entièrement en Durée est possible si un buy-in ou un buy-out reste en Répétitions » est un reliquat de la règle remplacée et doit être annotée comme remplacée. **La même extension s'applique à la boucle AMRAP** (`formatModels.ts:523-536`, Hermann 05/11). » | E06(a, c) ; classe A pour la propagation |
| C-05 | §2, lignes AMRAP, Death by, Tabata/30/30/HIIT | « AMRAP : Oui » | « AMRAP : Distance admise **y compris pour l'AMRAP simple**, aujourd'hui en Répétitions seules (`KODJO-Formats…:178`), car une distance ne permet pas de calculer les tours d'avance. Plancher de l'incrément signé : 1 m, par analogie avec 1 rép./1 s (l. 1113). Death by : incrément ≥ 1 m. **Résultat complémentaire** : admis pour tout membre en Durée, quel que soit le format, sauf le mouvement « Repos » ; il généralise `repetitionsGoal` (D-607(3)). » | E06(b), E15 ; la contradiction « incrément AMRAP ≥ 0 » / « signé » (l. 999 et 1111) préexiste et est à corriger à la propagation |
| C-06 | §3 « Calculs et présentation » | « préserver les calculs existants… » | Ajouter : « Une série Distance est une étape **sans durée nominale**, de la classe de durée `omitted` comme les Répétitions sans bip. La séance qui la contient affiche une durée « ≥ ». Dans le contrôle de fenêtre EMOM et le lancement d'un rang Death by, un membre Distance compte pour 0, comme un membre en Répétitions (`KODJO-Formats…:805,940`). La sécurité de 2 h sans interaction (`10 :1909`) ne s'applique pas tant qu'une mesure GPS progresse ; sans GPS, elle s'applique comme pour À l'échec. » | E07. La dernière phrase est une déduction de la finalité de la règle (détecter l'abandon) ; le propriétaire peut la confirmer sans arbitrage formel. |
| C-07 | §5 « Synthèse et clôtures » et « Suivi et agrégations » | « D-616 » (2 occurrences) ; « suivi par exercice existant ; vitesse/allure moyennes et évolution » | Remplacer D-616 par **D-613** (valeurs par série, aucun total) et **D-615**. Écrire : « Le cumul déclaratif global est une **exception à D-613** (classe B) ». Puis : « MVP Distance : distance réalisée par série dans l'écran de fin ; vitesse et allure **calculables** mais leur restitution (moyennes, évolution, comparaisons) relève du lot Suivi et records (MFN-13, D-262). » | E04, E11 |
| C-08 | §4, table, lignes « Pause / repos » et « Fin / arrêt » | « Suspendre le cumul » / « Arrêt du suivi quand il n'est plus nécessaire » | « Pendant la pause, le repos ou la récupération, **le cumul est suspendu mais la localisation peut rester active** si c'est nécessaire au maintien de l'exécution en arrière-plan. La localisation est arrêtée à la fin, à l'arrêt ou à l'abandon de la séance. Données tardives : un point est attribué selon son **horodatage d'acquisition** ; un point antérieur à une transition déjà appliquée ne rouvre pas la série ; un point postérieur à une pause n'est jamais cumulé. » | E08 ; ARB-1 ; le mécanisme relève du plan technique |
| C-09 | §3 « Paliers » | « Le mode n'est pas modifié par un palier » | Ajouter : « **ni l'unité** de la prescription. » Puis : « Les règles de palier sont NON VÉRIFIABLES sur `main` (source Programme V1.2 absente, ch. 05:510). » | Axe H |
| C-10 | §6, tableau AC et « Exigences techniques de reprise » | — | Ajouter les huit réserves de E09. Qualifier chaque ligne : *constat* (faisabilité iPhone, 8 min 14 s), *indication* (−3 à −5 %, fenêtres différentes), *non conforme* (AC02 au seuil approuvé de 10 m et zéro déclenchement, test intérieur seulement), *hypothèse* (constantes de `distanceAccumulator.ts:36-44`), *à qualifier* (AC03, AC05 à AC09, Android). Ajouter la cible du plan : latence ≤ 3 s. Ajouter la ligne Android (E10). | E09, E10 |
| C-11 | §4 « Guidage sonore », « À préciser » | liste ouverte | « (1) Seuls les seuils **strictement inférieurs** à la cible sont annoncés : 80 m donne 50 puis 10. (2) Si plusieurs seuils sont franchis dans un même lot, seul le **plus petit** est annoncé. (3) Aucune annonce d'approche si la transition de fin est déclenchée dans le même lot ; le signal de fin prime (un seul signal, D-530). (4) Les seuils sont réarmés à chaque nouvelle série, nouveau côté ou réinitialisation ; ils ne sont pas rejoués après une reprise de pause. (5) Aucune annonce si la mesure est dégradée ou incomplète. (6) L'annonce à 10 m est **à qualifier** : avec un pas de 14 m et jusqu'à 5,5 s de retard, elle peut tomber après la cible ; la règle (3) l'absorbe. (7) Impérial : ARB-3. Le libellé de la ligne « Objectifs… » est étendu à la distance. » | E13 ; aucune décision produit nouvelle hors ARB-3 |
| C-12 | §4 « Activation et mesure » | — | Ajouter : « La permission est demandée **à l'activation du GPS sur une séance**, sur le précédent des rappels (RM-051 à 053). Un refus laisse le réglage enregistré, et l'exécution se fait en mode déclaratif avec un message (C-08). Le réglage GPS est **copié dans l'instantané d'exécution** (précédent D-623 ; D-625(7)). Une séance partagée conserve le réglage, mais aucune donnée de position n'est jamais partagée (précédent CPT-21). » | E12 ; précédents existants |
| C-13 | §4 « Activation et mesure » | « Le GPS mesure les périodes de travail… » | Compléter selon ARB-2, puis selon ARB-1 (« Arrière-plan et verrouillage »). | ARB-1, ARB-2 |
| C-14 | §7, en-tête | « Utiliser les frames hors archive… » | Ajouter la note de §5.5 : aucune section « Propositions » ; le composant 5544:5036 est obsolète ; les modales 13336:27582, 13300:26522 et 8656:34070 sont à archiver ou à compléter. | E14 |

---

## 5.7 Impacts documentaires et techniques

**Dépendances confirmées**, à traiter après validation de la conception et de Figma :

1. **Registre ch. 07** : inscrire DIST, UNI, FMT-D et GPS, l'annonce d'approche et ARB-1 à ARB-3 (E03). Annoter la règle 7 de la charge pour la distinguer de la Distance.
2. **`KODJO-Formats-entrainement-2026-11-02.md`** :
   - remplacer le point ouvert (l. 174) et la « Limite connue » (l. 511), en distinguant la « Distance descriptive » cumulable ;
   - étendre la règle For time (l. 170, reliquat compris) et l'AMRAP simple (l. 178) ;
   - corriger l'incrément AMRAP (l. 999 contre l. 1111) et le tableau Death by (l. 904).
3. **Page 13 – Contrats d'écran** : l. 6165 (même point ouvert) et l. 6343-6385 (Guidage sonore : nouvelle annonce, libellé).
4. **Page 10 – Processus et règles transverses** :
   - RM-FMT-30 (l. 1402) ;
   - classes de durée RM-071/072/112 (l. 2427-2428, 2635) ;
   - sécurité (l. 1902-1909) ;
   - relevés « Non renseignée / Déclarée / Chronométrée », en ajoutant « Mesurée GPS » (l. 1910-1927).
5. **Page 08 – Conception détaillée** : l. 825 (ARB-1) et l. 841-849 (arrière-plan).
6. **D-613** : exception du cumul déclaratif.
7. **`PRODUCT.md` et `INDEX.md`** : périmètre MVP Distance ; Android (l. 409).
8. **Glossaire FR/EN** (`GLOSSAIRE-EN-2026-11-23.md`) : Distance, unités, annonce d'approche, mesure GPS, déclarée.
9. **Politique de confidentialité provisoire** (l. 3, 36) : traitement transitoire de la localisation.
10. **Configuration native** : `app.json` / `app.config.js` (chaînes de permission iOS, permissions et service de premier plan Android) ; dépendances `expo-location` et `expo-task-manager`. **Ne pas reprendre** l'isolation de variante du spike (E09-5).
11. **Données** :
    - `ExecutionMode` (`ExecutionParameters.ts:71`) et `SeriesTarget`, qui n'a pas d'unité et doit en recevoir une par exercice ;
    - `EXECUTION_PARAMETERS_VERSION` (l. 59) et ses lecteurs (l. 983, 1494) ;
    - contrainte `CHECK` (`migration010.ts:481`) : nouvelle migration après `DATABASE_VERSION = 45` ;
    - préférences de guidage (`migration029`) : nouvelle clé d'annonce ;
    - préférence d'unité de distance, à coordonner avec la colonne `load_unit` prévue par J3, non encore implémentée.
12. **Moteur** :
    - `plan.ts:253-262` (fin d'étape `TIMED` / `MANUAL`, et nouvelle fin par distance) ;
    - `projection.ts:201,628,645` ;
    - `results.ts:133`, à corriger : tout mode non-Durée y est classé Répétitions ;
    - `executionCalculations.ts` ;
    - `formatModels.ts:523-552` ;
    - `capabilities.ts` (`memberModes`) ;
    - `ExecutionScreen.tsx:318-330` (ARB-1).
13. **Tests et recette** : AC reportés (§6 et E09), Android, cas par format, non-régression des politiques de format et de la Pause hors GPS.

**À vérifier pendant la préparation du plan technique** (hypothèses non démontrées) :
- la conservation de la mesure initiale après correction : aujourd'hui, les corrections écrasent `execution_results.payload_json` (`migration045.ts:7`) ;
- le comportement audio en arrière-plan : `ExecutionSounds.ts:58` est réglé à `shouldPlayInBackground: false`, alors que `enableBackgroundPlayback: true`, et le spike attribue la lecture à la catégorie `playback` sans trace native ;
- le mécanisme Android ;
- la version des instantanés (`sessionSnapshot.ts:34`).

---

## Hypothèses non démontrées et éléments NON VÉRIFIABLES

- Le contenu et l'existence des décisions conversationnelles DIST/UNI/FMT-D/GPS-01…04 : absentes de GitHub (E03).
- Le statut « proposition » ou « actif » des cadres 13xxx : déduit seulement de la plage d'identifiants et du titre de l'archive.
- Les règles de palier et d'iso-structure des programmes : aucune source sur `main`.
- Les résultats AC10 (tests du spike) n'ont pas été reproduits ; les journaux bruts de l'appareil sont inaccessibles.
- L'option sélectionnée dans les contrôles Mode n'a pas été vérifiée hors des 6 captures.

## Vérifications restant à effectuer sur appareil réel

Toutes ces vérifications relèvent du lot principal, pas de cette revue :
- AC02 en extérieur au seuil de 10 m en 10 min, avec zéro déclenchement ;
- parcours étalon indépendant (AC01) ;
- latence de déclenchement ≤ 3 s ;
- concurrence entre Suivant et la transition automatique (AC03) ;
- réinitialisation, côtés, refus, révocation et précision réduite (AC05/06) ;
- formats et résultat complémentaire (AC07) ;
- batterie sur 30 à 60 min, avec et sans GPS (AC08) ;
- abandon, fermeture forcée et reprise (AC09) ;
- appel entrant pendant une séance GPS (ARB-1) ;
- musique d'une autre application ;
- Android complet.

## Classe de synchronisation code / documentation

Sans objet : aucune livraison de code. Les corrections C-04 à C-06 relèveront de la classe A lors de la propagation, et ARB-1 à ARB-3 et C-07 de la classe B.

## Fichiers modifiés

- `.github/orchestration/reports/2026-12-05_DISTANCE-GPS-CONCEPTION-CONTRE-REVUE.md` (ce rapport) : nouveau fichier, seul fichier du commit de livraison. Aucun autre fichier n'a été créé ou modifié. Les modifications locales préexistantes signalées par l'utilisateur n'ont pas été touchées ; `git status` affichait un arbre propre au démarrage.

## Commit final et état Git

- **Commit final** : un commit documentaire unique, qui ne contient que ce rapport. Il a pour parent `55131e26`. Son hash ne peut pas figurer dans le fichier qu'il contient ; il est communiqué dans le compte rendu de mission.
- **Autorisation** : la consigne initiale interdisait tout commit et tout push, alors que `CLAUDE.md` exige un rapport committé. L'arbitrage a été demandé avant clôture. Le 05/12/2026, l'utilisateur a choisi l'« option 1 » : commit de ce seul rapport, **sans push**, avec une branche locale dédiée `docs/contre-revue-distance-gps` pour conserver ce commit, fait en HEAD détaché. Aucun checkout n'a été effectué.
- **État Git** : HEAD détaché, avancé de `55131e26` au commit du rapport ; `origin/main` = `55131e26` ; `origin/spike/distance-gps-20261204` = `5022d5ff`, mis à jour par `git fetch`. Le commit n'est pas poussé.

## Tests

Aucun test applicable : la mission est une revue documentaire en lecture seule, et aucun code n'a été exécuté ni modifié.
