# KODJO — Développement Distance et mesure GPS — programme en lots

## Contexte

La conception Distance / GPS est validée et documentée. Le Figma est finalisé. Tu développes maintenant l'intégration, en corrigeant en même temps, format par format, les écarts entre l'écran de composition développé et Figma.

**Sources de vérité (lis-les avant tout plan) :**
- Conception : `docs/KODJO-Conception-distance-GPS-2026-12-07.md` (PR documentaire #467, branche `docs/distance-gps-20261207` ; si elle n'est pas encore fusionnée, signale-le et travaille à partir de cette branche documentaire, sans la modifier).
- Registre ch07 : D-656 à D-665. Règles ch10 : RM-284 à RM-291. Contrats d'écran ch13 : CE-DIST-01 à CE-DIST-03, complément CE-UI-14, CE-UI-08. Formats : `docs/KODJO-Formats-entrainement-2026-11-02.md` § 16 et § 17.
- Figma : fichier `G6RY5Ebhgwb4AHIOYDwwvg`, page « Prototype MVP » (`510:101`). Écrans de référence cités par leur nom dans CE-DIST-01 à 03 (notamment « Exercice libre déplié — Distance, mesure GPS », « Distance : clavier numérique », « Exercice libre déplié — Durée, mesure du résultat » et ses variantes, « Format EMOM déplié dans un circuit, mouvement en durée — mesure du résultat », formats Tabata / 30/30 / HIIT / Progression dépliés, « Exécution d'une séance — Objectif en distance, GPS actif », « … — Objectif en durée, distance mesurée (GPS) », « Profil — Préférences », « Composition séance — Guidage sonore (modale) »). Design system : « DSF / Forms / Mode d'exécution », icônes `icon/localisation` et `icon/localisation-desactivee`.
- Prototype GPS : PR #466, branche `spike/distance-gps-20261204`, rapports `.github/orchestration/reports/2026-12-05_DISTANCE-GPS-SPIKE-*.md`. **Ne jamais fusionner cette PR.**

**Règles permanentes :** `CLAUDE.md` (rapport de mission versionné par lot, synchronisation code / documentation, conservation des acquis, priorité aux primitives natives iOS), documentation Expo v57 avant tout code. Aucune règle inventée : toute ambiguïté nécessaire = `CLARIFICATION_REQUIRED`, signalée avant code. Aucun navigateur ni contrôle visuel automatique ; les validations visuelles sont faites par Hermann sur iPhone.

## Organisation

- Une branche par lot, depuis la **branche de recette** à jour (elle porte l'exercice libre déplié, les formats et les migrations 046 à 048, absents de `main`) : `feat/distance-lot-<n>-<sujet>`. Pousser d'abord les commits de recette non poussés. **PR vers la branche de recette**, sans fusion ; le passage de la recette vers `main` suit son processus habituel.
- **Pour chaque lot : plan d'abord, puis arrêt.** Présente le plan (périmètre, fichiers, liste PRESERVE / CHANGE / FORBIDDEN, migrations, tests, risques, ambiguïtés) et attends la validation de Hermann avant d'écrire du code.
- Après implémentation : tests, rapport de mission (`.github/orchestration/reports/YYYY-MM-DD_DISTANCE-LOT-<n>.md`), commit, push, PR vers la branche de recette sans fusion, puis liste des vérifications à faire sur iPhone.
- Un lot ne touche qu'aux écrans de son périmètre. Un écran n'est développé qu'une fois : l'écart de composition et la distance d'un format se traitent ensemble.

## Lot 1 — Socle des données et exercice libre (un seul plan, une seule validation)

### Partie A — Socle des données (aucun écran visible)

**Premier commit du lot, isolé** : la migration de base de données, avec un test de migration montante sur une base existante. C'est la seule étape difficile à défaire sur l'iPhone de Hermann. Les autres changements du socle suivent dans des commits distincts.


- Mode d'exécution `DISTANCE` : migration de la contrainte SQL (`CHECK execution_mode IN ('DURATION','REPETITIONS')`, migration010) ; corriger `results.ts` (ligne ~133 : tout mode non Durée est aujourd'hui classé Répétitions).
- Prescription de distance : valeur et unité d'origine (m, km, ft, yd, mi), une unité par série, bornes 1 m – 180 km sur la valeur physique exacte, conversions exactes à la demande (1 ft = 0,3048 m ; 1 yd = 0,9144 m ; 1 mi = 1 609,344 m), aucun arrondi intermédiaire, 0 volontaire distinct de « non renseigné ».
- Choix de mesure par exercice (GPS / saisie, GPS activé par défaut), mesure du résultat d'un exercice en Durée (`Aucune` / `Nombre de répétitions` / `Distance parcourue`, sans cible), figés dans l'instantané d'exécution ; versionnement des paramètres.
- Résultats : valeur, unité, origine (GPS, saisie, correction), statut incomplet ; une seule valeur effective.
- Préférence Profil « Unités de distance » (Métrique / Impérial, initialisée selon la région, indépendante de la langue et de la charge) ; unité de saisie mémorisée par exercice ; préférence d'annonce d'approche (héritage Profil → Séance).
- Compatibilité des formats (conception § 5) dans les validations du modèle.
- Tests unitaires complets (conversions, bornes, compatibilités, migration montante sur une base existante).

### Partie B — Exercice libre (dans le même lot 1 ; référence, ses contrôles sont réutilisés ensuite)

Même démarche que les lots de composition ci-dessous (relevé des écarts, développement, recette iPhone) : option « Distance » du contrôle Mode avec bouton GPS (cercle plein / barré ; toucher l'option sélectionnée bascule) et message temporaire à chaque bascule ; tableau des séries au format de référence, valeur « 400 m », en-tête « Distance » ; saisie au pavé décimal iOS (`decimal-pad`) avec bouton d'unité dans la barre au-dessus du clavier (défilement : unités du Profil de la plus petite à la plus grande, puis l'autre système) ; « Mesure du résultat » en Durée à l'objectif uniquement, sous « Condition d'arrêt » (menu à trois choix, bouton GPS à droite du chevron, deux zones tactiles). Inclure « Profil — Préférences » (Unités de distance, annonce d'approche, libellé « Objectifs : durée, répétitions, distance ») et « Guidage sonore » de la composition.

## Lot GPS — Moteur de mesure (en parallèle des lots d'écrans, dès que le commit de socle du lot 1 existe)

- **Reprendre du prototype**, en les copiant dans la structure définitive et en les relisant : `distanceAccumulator`, `geo`, `distanceUnits`, `distanceRouting` et leurs tests ; `locationTask` (arrière-plan) ; configuration iOS dans `app.config.js` (textes d'autorisation, mode arrière-plan) et dépendances. **Ne pas reprendre** : contrôleur, runtime et pont du prototype, écran de diagnostic dans l'application publiée, `eas.json`, `recetteConfig`, `spikeEnabled`, branchements provisoires de l'écran d'exécution. Donne la liste fichier par fichier dans le plan.
- Règles : RM-286, RM-289. Mesure des seules étapes de travail en GPS ; cumul suspendu en pause, repos et récupération, nouvel ancrage à la reprise ; lots tardifs attribués par horodatage, exécution, série, côté et fenêtre ; cible atteinte avec mesure fiable : transition existante, une seule fois ; perte de signal : mesure incomplète, saisie de repli, jamais un échec ; poursuite en arrière-plan quand le GPS est actif et disponible, sinon Pause automatique existante ; sécurité de 2 h conservée, une progression GPS fiable valant activité ; coordonnées transitoires, jamais enregistrées ni journalisées.
- **Correction d'algorithme avant calibrage** : déclencher la fin de série sur le franchissement interpolé de la cible (déjà calculé par le prototype), et non sur le dernier ajout ; réduire le pas anti-dérive pendant le mouvement.
- **Calibrage** des réglages (précision max, âge, vitesse max, pas minimal, facteur anti-dérive, délai d'ancrage, perte, fraîcheur) : écran de diagnostic et export de journal sans coordonnées **uniquement dans une version de test** ; protocole sur iPhone (piste 400 m en 3 séries, trajet urbain, 10 min à l'arrêt dehors et à l'intérieur). Critères proposés, à faire valider par Hermann dans le plan : écart < 5 % sur distance connue ; dépassement de la cible < 5 m au passage de série ; dérive < 10 m en 10 min à l'arrêt, sans déclenchement. Valeurs figées dans le code ; journaux convertis en tests de non-régression.
- Android : qualifier la faisabilité en début de lot (permissions, service de premier plan, batterie) et en rendre compte avant de poursuivre.

## Réponses aux questions du plan du lot 1 (Hermann, 07/12/2026)

1. Partir de la branche de recette ; pousser d'abord ses commits ; PR vers la branche de recette.
2. Unité par série (remplace « une unité par exercice ») : le bouton d'unité ne s'applique qu'à la série en cours de saisie, aucune conversion des autres séries ; stockage en micromètres entiers avec l'unité de chaque série ; résumé de la carte et frise dans l'unité la plus lisible du Profil. Bouton d'unité : toucher = bascule m ↔ km (yd ↔ mi en impérial) ; appui long = menu contextuel iOS de toutes les unités, retour haptique, triangle indicateur dans le coin inférieur droit du bouton.
3. Décimales : 3 au plus en km et mi, 1 en m, ft et yd. Unité de départ : la plus petite du Profil (m ou ft).
4. Unité du résultat saisi : mémorisée sur l'exercice de la séance.
5. Origine : « correction » = valeur modifiée dans « Valeurs saisies » après la fin, seule la valeur effective est gardée ; repli d'une mesure GPS incomplète = « saisie », la distance partielle mesurée est conservée en trace.
6. Avant le lot final : exécution autorisée telle quelle avec « Suivant » ; l'objectif « 400 m » en haut à gauche s'il s'obtient sans adapter l'écran.
7. Initialisation : système de mesure d'iOS (Réglages › Langue et région), pas la langue ; Royaume-Uni = Métrique.
8. Nouvelle version 6 des paramètres.
9. Règles de compatibilité de base dans le lot 1 ; incréments AMRAP / Death by au lot 5.
10. Tabata, 30/30, HIIT : au lot 3.
11. Barre du clavier (séries variables en Distance) : « À l'échec » à gauche puis le bouton d'unité à sa droite, de même largeur ; « ← Précédent » et « Suivant → » remplacés par les chevrons iOS ⌃ ⌄ (deux cadres occupant ensemble la largeur d'un bouton), puis « Fermer » ; tous les éléments dans le même cadre bleu clair à bords arrondis ; même disposition pour tous les claviers (sans le bouton d'unité hors Distance). Écran Figma « Distance : clavier numérique ».

## Lots de composition — format par format

Pour chaque lot, dans cet ordre :
1. **Relevé des écarts** entre l'écran développé et les écrans Figma du format (lecture Figma via MCP, lecture du code) ; classer chaque écart : conformité au Figma / changement de règle (cite la décision) / non arbitré (`CLARIFICATION_REQUIRED`). Présente le relevé dans le plan.
2. **Développement** : correction des écarts et intégration de la distance du format, dans la même branche.
3. **Tests et recette iPhone** listée dans le rapport.

- **Lot 2 — Renforcement, Progression, Superset / Tri-set / Giant set, À l'échec** : mode Distance ; tableau des séries standardisé (Progression : cadre, en-tête, poignées et suppression en séries variables, pastille du nombre de séries en séries identiques, pas de « + Ajouter une série »).
- **Lot 3 — Tabata, 30/30, HIIT** : ligne Mode retirée, mention « (durée) » retirée, « Mesure du résultat » en menu (remplace l'objectif de répétitions, D-660).
- **Lot 4 — EMOM** : mode Distance à l'objectif ; exercice en Durée avec « Mesure du résultat » sous Mode.
- **Lot 5 — AMRAP, For time, Death by** : mode Distance (au moins un membre fixe en Répétitions ou Distance ; une distance mesurée en résultat ne compte pas ; incréments d'au moins 1 m).

## Lot final — Exécution et fin de séance (après le lot GPS et le lot 1)

- Écran d'exécution commun (CE-DIST-03, D-661) : objectif en haut à gauche ; mode Distance : distance au centre, bouton GPS au-dessus de l'unité, temps en ligne secondaire, anneau sur la distance ; Durée avec distance mesurée : chronomètre au centre, distance en ligne secondaire ; formats à horloge propre : horloge au centre ; ligne secondaire exclusive (la distance GPS remplace la consigne AMRAP / For time) ; états GPS spécifiés (recherche, mesure incomplète, figé en pause).
- Annonce d'approche (RM-290 : 100 / 50 / 10 m ou yd, règles de déclenchement et de réarmement).
- Modales de résultat avec unité ; « Valeurs saisies » de fin de séance limitées aux valeurs saisies à la main (D-665 ; si déjà livré par la demande de recette dédiée, vérifier seulement).
- Politique de confidentialité et textes d'autorisation conformes à la section « Localisation ».

## Livraison

Pour chaque lot : chemin du rapport, hash du commit, état Git, résultats des tests, PR ouverte sans fusion, recette iPhone à faire, classe de synchronisation code / documentation (A attendue ; toute règle nouvelle découverte = arrêt et question).
