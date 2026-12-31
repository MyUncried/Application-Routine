# Lot TABLEAU-DE-BORD-COMPLETES — écran Complètes du tableau de bord (31/12/2026)

Classe B (évolution validée). Branche de travail `wt/complètes-20261231`, issue de `integration/fortime-programmes-20261211` (`b85794539`).

## Demande de Hermann (31/12/2026) — elle fait foi

> Tableau de bord — écran Complètes (Hermann, 31/12/2026). Classe B. Règles : DSF-TABLEAU-DE-BORD-PROGRAMME § 11, registre D-729 et D-733 (branche docs/programmes-paliers-reconciliation-20261210). Figma : « Programme · Suivi — Complètes (proposition 3 — visuels) », états « … (proposition 2 — sous le seuil) » et « … (proposition 3 — action en observation) ».
>
> **0. Navigation** — La tuile Complètes sélectionne et affiche l'écran Complètes dans le même écran, comme Adhérence. En-tête et tuiles restent fixes.
>
> **1. Calculs** (fonctions pures, seuils en constantes nommées) — Séance non terminée = partielle ou abandonnée. Exercice non terminé = < 80 % de la cible (répétitions, temps, distance), ou passé, ou en cours lors de l'abandon ; les exercices non commencés sont exclus. « Pas le temps » (D-733) : compté dans Nature et la liste ; exclu de Durée, Progression et Fatigue. Seuil : Durée, Progression et Fatigue à partir de 5 séances non terminées ; Douleur dès 1 exercice interrompu désigné douloureux (D-723) avec une douleur ≥ 6, sinon même seuil ; sous le seuil, un seul encart neutre : « Peu d'interruptions (N sur R). Les tendances apparaîtront si les arrêts se répètent. » Une carte de piste n'apparaît que si un écart net déclenche son action (taux ≥ 2 × référence) ; sinon une ligne grise « Rien de marquant côté … ». Lignes limitées aux données suivies ; sans suivi de la douleur, comparaison sur le ressenti Mal / Très mal.
>
> **2. Cartes, dans l'ordre** — a) Nature (toujours) : « N séances non terminées sur R » ; frise : bleu terminée, `#F3C08A` partielle, `#E58C26` abandonnée ; légende avec les nombres ; une ligne de deux blocs séparés par un filet : anneau « Raison déclarée » (style du Cumul ; Fatigue `#8E5CD9`, Douleur `#D9467A`, Pas le temps `#5B7DB1`, Trop difficile `#1F9E89`, Autre `#8C6A55`) et barres « Famille gestuelle · taux d'échec » `#2A9DC4`, 5 au plus. b) Tolérance et douleur : zones ≤ 5 `#F4F5F8` ; > 5 `#FDF0E1`, textes `#B45309` ; dans chaque zone « 17 % d'arrêts » + « 4 séances interrompues sur 23 » ; nuage de points (bleu terminée, orange interrompue, empilés par niveau) ; axe 0 · Douleur ≤ 5 · 5 · Douleur > 5 · 10 ; douleur après ≥ douleur avant + 2 → anneau orange, légende « douleur +2 pendant la séance » ; pied : une phrase, puis une entrée par exercice désigné, 3 au plus (« Accélérations · Fractionné court · 2 séances »), chacune avec deux liens : « Réduire la cible → » (paliers → matrice des paliers, palier en cours, ligne de l'exercice ; sinon paramètres d'exécution dans la séance) et « Variante plus facile → » (même famille gestuelle, la remplace dans la composition). c) Durée : nuage x = durée prévue 15′…45′, y = moment de l'arrêt ; diagonale pointillée « fin de séance » ; terminées bleu translucide, interrompues orange ; alignement horizontal → repère « ≈ 25′ » et « Raccourcir les séances à 25′ → » ; le long de la diagonale → « Alléger la fin de séance → » ; légende « Séances · terminées · interrompues (hors manque de temps) ». d) Progression : haltères classés par écart — Cible (inchangée → en hausse : +10 % et ≥ 1 unité par rapport à la fois précédente), Charge prévue, Palier (précédent → en cours) ; mention « Ces facteurs évoluent souvent ensemble… » ; une action : « Revenir au palier N → », sinon « Réduire la cible → ». e) Fatigue : grille semaines × jours (bleu terminée, orange interrompue, contour orange manque de temps, gris aucune) ; paire « Au moins un jour de repos · 11 % » / « Séance la veille · 50 % · ×4,5 ». f) Séances non terminées (toujours) : les 2 plus récentes (date · routine et statut ; exercice · famille · catégorie ; fait / cible et cible du palier précédent ; étiquettes palier, douleur, ressenti, raison), puis « Voir les N séances » ; une ligne ouvre la synthèse de la séance.
>
> **3. Une action à la fois** — Ordre douleur > progression > durée > rythme. Seule la première carte en alerte porte ses liens et la pastille « Priorité » (`#0508E5`, blanc) à droite du titre ; les autres : « Priorité : régler d'abord <…> », gris, sans lien. Après application de l'action prioritaire (horodatée) : pastille « En observation » (`#EDF3FF` / `#2451BE`) ; pied « <Action> le <date>. On observe les 6 prochaines séances… » + « Encore N séances » ; les autres : « En attente : observation … en cours ». Nouvelle analyse après 2 semaines ou 6 séances.
>
> **4. Données D-733** (collecte, aucune question pendant l'exécution) — Fenêtre de confirmation d'abandon : « Abandonner » remplacé par Pas le temps · Douleur · Fatigue · Trop difficile · Autre (chacune abandonne et enregistre la raison) ; « Continuer la séance » conservé. Synthèse : pour chaque exercice écourté ou passé, « Pourquoi as-tu écourté <exercice> ? » facultatif, mêmes choix en puces. Option du programme « Effort de la séance » (désactivée par défaut) : roulette 0–10, Foster CR-10, sur l'écran de synthèse, à côté du ressenti. Douleur du lendemain : ne PAS développer.
>
> **PRESERVE** : écran Programme et Adhérence, tuiles, D-540, ressenti et D-724, échelle de douleur et D-723. **FORBIDDEN** : modale nouvelle, ratio aigu/chronique, seuil de douleur calculé.
>
> **Recette iPhone** : tuile Complètes ↔ Programme ; abandon avec raison ; exercice écourté puis raison en synthèse ; < 5 arrêts sans douleur forte → encart neutre ; un arrêt douleur 7 → carte Douleur avec Priorité ; appliquer « Réduire la cible » → carte en observation. « Pas de test de migration, pas de contrôle du rendu. »

(Texte recopié depuis la demande transmise à la session de travail ; mise en forme en paragraphes par point.)

## Synchronisation code / documentation

| Comportement | Classe | Documents |
|---|---|---|
| Écran Complètes (navigation, calculs, cartes, priorité, observation) | B | DSF du tableau de bord § 11 et registre D-729 : annotation d'application **préparée, non appliquée** (`integration-documentaire-main.patch`, `git apply --check` OK sur `docs/programmes-paliers-reconciliation-20261210`) |
| Raison d'un exercice écourté, Effort de la séance (D-733) | B | Contrat d'écran CE-UI-08 (chapitre 13) **appliqué** ; registre D-733 : annotation préparée, non appliquée (même patch) |
| Option « Effort de la séance » de la feuille du programme | B | idem D-733 |
| Tables `execution_stop_reasons`, `execution_exercise_reasons`, `execution_efforts`, `program_completion_actions`, colonne `programs.effort_tracking` (migration 085) | D | — |

## Interprétations techniques (sans décision produit)

- L'appui sur le lien de l'action prioritaire vaut « action appliquée » : horodatage enregistré, puis ouverture de la destination.
- Formes de la carte Durée : arrêts alignés à l'horizontale (écart ≤ 20 % autour de la médiane, au moins 3 points, 2/3 des arrêts) → repère arrondi à 5 minutes ; sinon, arrêts dans le dernier tiers de la séance → « Alléger la fin de séance ».
- Fenêtre d'observation : 6 séances réalisées après l'action, ou 14 jours.
- Ligne « Suivre la douleur pour comprendre ces arrêts → » (DSF § 11, règle citée par la demande) : seuil dépassé et douleur non suivie ; ouvre la feuille du programme.
- L'effort est collecté, non affiché dans Complètes (non demandé).

## À CLARIFIER

1. **Raison de l'arrêt** : « Arrêter la séance » arrête sans fenêtre de confirmation ; en créer une serait une modale nouvelle (FORBIDDEN). Non réalisé. En attendant, la raison d'une séance est celle du premier exercice écourté (l'exercice en cours lors de l'arrêt reçoit la question en synthèse). Stockage prêt (`execution_stop_reasons`).
2. **Destinations des liens** : matrice des paliers sans présélection du palier ni de la ligne ; composition de la séance sans ouverture directe des paramètres de l'exercice ni catalogue filtré sur la famille.
3. **Ligne de la liste** : aucun écran de synthèse d'une séance passée n'existe ; la ligne ouvre le Calendrier au jour de la séance.
