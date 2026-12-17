# KODJO — Contre-revue : programmes, phases et paliers

> [Historique — réconcilié le 10/12/2026 par D-671 ([réconciliation](KODJO-Paliers-reconciliation-2026-12-10.md)). Ce document provient de la PR #464 (branche `docs/conception-paliers-integ-20261204`), fermée sans fusion. Les numéros D-650 à D-655 et D-666 cités ici sont ceux de cette branche ; dans le registre de `main`, ils ne désignent pas ces décisions. Les règles en vigueur sont celles de la réconciliation et de D-628 à D-635, D-668 à D-671. Texte d’origine conservé.]


4 décembre 2026 · Hermann

Document revu : KODJO\_Conception\_programmes\_phases\_paliers\_2026-12-04.docx (version de travail du 4 décembre 2026). Document de travail partagé : [KODJO — Contre-revue programmes, phases et paliers](https://claude.ai/artifact/QudFz6xFdJNCnpdrhwckZW) ; ce fichier en est l'export du 4 décembre 2026.

## A. Synthèse exécutive

**Avis : CONCEPTION\_APPROVED\_WITH\_RESERVATIONS.** Le palier, porté par la routine avec une matrice de valeurs explicites, est mûr. La phase et la règle de rattachement bornée sont justifiées mais doivent être resserrées. L’absence de versions, seul point bloquant, est levée par le découpage en étapes de la section M ; les six arbitrages sont rendus (section K).

**Forces**

- Le palier est un concept simple : une configuration explicite de paramètres, sans héritage dynamique (PAL-04), appliquée aux occurrences futures. Il s’insère dans le moteur existant, qui résout la séance au lancement puis fige une copie de son contenu.
- L’iso-structure (PAL-12) borne la complexité : un changement de composition passe par une autre séance et une autre routine.
- La matrice (UX-PAL-02) correspond à la pratique du marché (semaines « périodisées » de Boostcamp, tableau de progression de Trainerize) et KODJO possède déjà le composant (format Progression).
- La phase structure un ensemble de routines : dates communes, décalage groupé, lecture du programme par blocs.
- Borner une routine rattachée à la période du programme (PAL-09) supprime l’ambiguïté actuelle d’une même routine à la fois dans et hors programme.

**Faiblesses**

- **Pas de versions** : phases successives, parallèles, synchronisées, dupliquées ; 10 déclencheurs ; dates fermes, indicatives, indéterminées ; segmentation, tout au même niveau.
- **Vocabulaire de la validation** : « occurrence validée » et « palier validé » n’existent pas dans KODJO. Une validation n’a pas besoin d’un statut : c’est une décision manuelle (passer au palier suivant). Les dépendances doivent viser un palier « franchi ».
- **Responsabilités de la phase trop larges** : synchronisation maintenue, déclenchement croisé phase ↔ palier. Le cœur utile est plus étroit (section D).
- **Segmentation trop générale** : segments « Avant » et « Après », suffixes systématiques, détection des recouvrements. Elle doit aussi conserver la rotation « x fois sur n » des séances, ce que le document ignore.
- **Planification dans les paliers** (fréquence, jours, horaire) : retenue (K3) ; le recalcul des occurrences futures à chaque passage de palier, l’ancrage des récurrences et le sort des exceptions restent à concevoir.

**Risques structurants**

1. Dates futures inconnues dans un moteur qui calcule les occurrences à partir d’une date de début et d’une répétition.
2. Rotation des séances décalée lors d’une segmentation, si le rang des occurrences n’est pas reporté.
3. Charge cognitive si toutes les possibilités arrivent ensemble.

**Maturité** : bonne sur le palier, moyenne sur la phase et le rattachement, faible sur l’orchestration conditionnelle.

**Recommandation globale** : trois étapes de mise en œuvre d’une même cible (section M). Étape 1 : paliers, planification comprise, et rattachement borné. Étape 2 : phases, successives ou parallèles, qui regroupent des routines. Étape 3 : enchaînements conditionnels entre phases et paliers, objectifs mesurables, dates prévisionnelles.

## B. Vérification de l'existant

**Commit vérifié : `main` = `55131e268337d94cc328985a91a5ed0adba837b9` (2 déc. 2026), le même que celui du document.** Aucune évolution de `main` depuis. Des branches non fusionnées sont plus récentes (`docs/planification-grille-creneaux`, D-631 ; `recette/agenda-axe-20261124`, D-635) ; aucune ne modifie le modèle Programme / Routine d'après leur registre.

**Sources consultées** (toutes au commit ci-dessus)

- Code : `src/domain/planning/Routine.ts`, `occurrences.ts`, `occurrenceExecutions.ts` ; `src/domain/programs/Program.ts`, `programMembership.ts` ; `src/domain/sessions/SessionDraft.ts`, `structure.ts` ; `src/domain/activities/ExecutionParameters.ts`.
- Documentation : registre ch07 (D-536 l. 2458, D-564 l. 2476, D-566 l. 2478, D-567 l. 2479, D-576 l. 3191, D-580 l. 2485, D-583 l. 3353, D-587 l. 3357, D-551 l. 3176) ; ch10 RM-273, RM-275 (l. 2835), RM-276 ; ch04 l. 212 (instantané au démarrage) ; RM-123 (duplication d'une routine).
- Figma, page « Prototype MVP » : « PROG — 13 Créer ou configurer un programme » `12848:47314` ; « PROG — 6 Détail d'un programme — Indicateurs et contenu » `12848:46920` ; « PROG — 5 Détail — planification hors période » `12848:46839` ; « Format Progression déplié, mouvement déployé » `13705:25071`.

**Modèle actuel reconstitué**

1. **Objets.** Programme (nom, objectif, période début–fin obligatoire, suivi de la douleur, statut calculé). Routine (un créneau : date de début, une heure, une répétition Jour ou Semaine, une liste ordonnée de séances référencées, retraits, occurrences enregistrées, rappel, programme facultatif). Séance (composition : exercices, circuits, cycles, points d'arrêt). Exécution (instantané de la séance au lancement, lien à l'occurrence).
2. **Cardinalités.** Programme 1 — 0..n Routines ; Routine 0..1 Programme (`programId`). Routine 1..n entrées → Séance (une séance peut servir à plusieurs routines). Occurrence : calculée, jamais stockée, sauf si modifiée à la main ou commencée.
3. **Rattachement.** Une routine appartient à un seul programme. Création depuis un programme : dates bornées par la période (D-576). Rattachement d'une routine existante : question D-566 si des créneaux à venir sont hors période.
4. **Période et hors programme.** L'appartenance est calculée par la date de l'occurrence (RM-275, `withinProgramPeriod`). Hors période, l'occurrence reste dans le calendrier, « Sans programme ». « Les supprimer » ramène les dates de la routine dans la période (D-567).
5. **Routines à plusieurs séances.** Toutes les séances partagent le créneau. Chacune a une fréquence « x fois sur n » qui filtre les occurrences du créneau (D-329) : **il n'existe pas de fréquence propre et indépendante par séance**, contrairement à ce que suggère le document (« fréquence par contenu », « fréquences propres aux séances »).
6. **Propagation.** La séance est référencée, pas copiée : toute modification s'applique à toutes les occurrences non commencées de toutes les routines qui l'utilisent. Au lancement, le contenu courant est résolu puis figé en instantané (ch04 l. 212).
7. **Exceptions d'occurrence (D-536).** Trois groupes modifiables à la main : date et heure ; séances (activation, ajout) ; rappel. **Aucune exception ne porte sur les paramètres d'exercice** (charge, répétitions…).
8. **Protection.** Une occurrence commencée est figée en entier. Les modifications de la routine ne touchent que les occurrences non commencées. Une suppression depuis l'Agenda laisse une trace (D-568).
9. **Duplication.** Routine : brouillon avec contenus, motifs, paramètres (RM-123). Programme : copie sans dates ni routines (D-571). Séance : duplication existante.
10. **Génération.** Fonction pure à partir de la date de début, de la répétition et de la borne de fin ; aucune occurrence future persistée (D-013). Un créneau ajouté hors répétition est enregistré (RM-273).

**Écarts entre le document et l'existant**

| Point du document | Existant | Conséquence |
| --- | --- | --- |
| « Fréquence par séance » | Rotation « x fois sur n » dans le créneau commun | Pas de fréquence par séance à faire varier ; comptage par créneau ; rang de rotation à reporter lors d'une segmentation |
| « Occurrence validée », « palier validé », H+24 | Statuts Complétée / Partielle / Arrêtée ; ressenti et douleur en fin de séance (D-613 à D-615, D-551) | Validation = décision manuelle de passer au palier suivant ; les dépendances visent un palier « franchi » |
| Exceptions d'occurrence à prioriser (PAL-11) | D-536 : pas d'exception sur les paramètres | La priorité est plus simple que le document ne le craint |
| Phases (nouvel objet) | « Phases » = phases d'un mouvement (D-446), déjà dans l'interface | Même mot, écrans distincts : risque faible |
| Matrice à concevoir | Tableau mouvements × séries existant (format Progression, séries variables) | Composant réutilisable |
| Substitution « de niveau compatible » | Familles de niveaux : « Plus facile / Plus difficile », « Changer de niveau » en séance | Qualification de difficulté déjà connue pour ce cas |
| Segment « Avant » / « Après » | Nom unique parmi les routines actives (D-580) | Suffixes obligatoires, et nouveaux conflits de nom |

## C. Contre-benchmark

**Dans les solutions examinées, la progression se décrit par des valeurs explicites étape par étape, et le passage d'une étape à l'autre est soit calendaire, soit décidé par un humain, soit calculé par un algorithme. Aucune n'offre de transition conditionnelle paramétrable par l'utilisateur.** Les sources sont des pages d'aide ou de produit consultées le 4 décembre 2026. Elles décrivent des fonctions, pas des usages mesurés.

| Solution | Objets et structure | Progression | Passage d'étape | Écarts, retards | Vérifié |
| --- | --- | --- | --- | --- | --- |
| [Boostcamp](https://www.boostcamp.app/features/program-builder) | Programme ≤ 18 semaines × 7 jours ; semaines « répétées » (un modèle) ou « périodisées » (semaine 1 à N écrites séparément) ; titres de phase = étiquettes | Valeurs écrites semaine par semaine ; % du 1RM ; suggestion automatique (Pro) | Calendaire (semaine suivante) | Remplacement d'exercice pendant le programme ; une modification publiée ne touche pas les utilisateurs déjà engagés | Oui (page produit) |
| ABC Trainerize ([programmes à la demande et à phases](https://www.trainerize.com/blog/how-to-increase-client-engagement-with-trainerize-on-demand-programs/), [vue Progression](https://www.trainerize.com/blog/introducing-the-new-progression-view-in-trainerize)) | Programme « à phases » = suite de phases datées contenant des séances planifiées ; programmes « à la demande » sans date, cumulables | Progression éditée par séance planifiée (« Edit Progressions ») | Calendaire | Passage conditionné à un critère : [demande d'évolution](https://ideas.abcfitness.com/forums/167887-coach-trainer-abc-trainerize/suggestions/50835959-criteria-based-training-program), donc non disponible ; modifier un programme ne met pas à jour le tableau de progression ([demande](https://ideas.abcfitness.com/forums/167887-coach-trainer-abc-trainerize/suggestions/48590132-automatic-progression-spreadsheet-changes-when-upd)) | Partiel (article d'aide B1 non accessible ici) |
| [TrainingPeaks](https://help.trainingpeaks.com/hc/en-us/articles/204071974-How-do-I-apply-my-plan) | Plan = semaines et jours numérotés, appliqué au calendrier par date de début ou de fin ; [plans dynamiques](https://help.trainingpeaks.com/hc/en-us/articles/204072414-Dynamic-Training-Plans) datés | Séances écrites dans le plan | Calendaire | Réappliquer = retirer puis appliquer à une autre date | Oui |
| [RP Hypertrophy](https://apps.apple.com/us/app/rp-hypertrophy/id1555614554) | Mésocycles ; jours numérotés, non datés | Cibles hebdomadaires planifiées puis ajustées selon congestion, courbatures, charge ressentie | Algorithmique | Non documenté | Partiel |
| [Fitbod](https://help.fitbod.me/hc/en-us/articles/360004429814-How-Fitbod-Creates-Your-Workout) | Pas de programme fixe : séance générée à chaque fois | Par exercice, selon la réussite et la récupération musculaire | Algorithmique | Allège après une interruption | Oui |
| [Garmin Coach](https://www.garmin.com/en-AU/blog/how-to-use-garmin-coach-training-plans-for-runners/) | Plan vers un objectif et une date | Adaptatif (performance, récupération) | Algorithmique | Non documenté | Partiel |
| Runna ([séances manquées](https://support.runna.com/en/articles/15012850-how-and-when-to-skip-a-run-managing-missed-sessions-in-your-training-plan), [réalignement](https://support.runna.com/en/articles/10026375-how-to-use-the-plan-realignment-feature)) | Plan vers une date de course | Adaptatif | Calendaire, recalculé | Au-delà de 3 séances manquées : sauter, décaler dans la semaine, prolonger (sans date fixe), reconstruire vers la même date de fin, ou continuer | Oui |
| Physitrack ([suivi](https://support.physitrack.com/article/376-lesson-3-tracking-client-progress), [modification](https://support.physitrack.com/article/295-how-to-add-exercises-to-an-existing-program)) | Programme d'exercices du patient, quotidien ou hebdomadaire | Le praticien modifie les paramètres ou les exercices | Manuel (praticien) | Suivi de l'adhérence, de la gêne par séance et de questionnaires (PROMs) | Oui |
| [MedBridge](https://www.medbridge.com/enterprise/home-exercise-program/) | Programme d'exercices à domicile | Non vérifié | Non vérifié | Non vérifié | Non |
| Nike Run Club | — | — | — | — | Non consulté |

**Réponses aux questions du benchmark**

- **Phase** = un bloc de temps qui contient des séances (Trainerize, Boostcamp, TrainingPeaks). Elle n'est jamais un objet conditionnel autonome dans les sources vues.
- **Séances** : copiées dans le plan (Boostcamp, TrainingPeaks) ou générées (Fitbod, Runna). KODJO est le seul à les référencer, ce qui explique sa règle de propagation.
- **Progression** : par exercice et par étape, dans une grille (Boostcamp, Trainerize). C'est la forme de la matrice KODJO.
- **Présentation des changements** : non documentée dans les sources ; Boostcamp versionne les programmes publiés.
- **Déclenchements** : date, humain ou algorithme. Le critère paramétrable est demandé par des coachs Trainerize, signe d'un besoin réel en rééducation, mais il n'est pas une pratique établie.
- **Retards** : seul Runna formalise la reprise (sauter, décaler, prolonger, reconstruire vers une date fixe). C'est le meilleur modèle pour ORC-06.
- **Fonctions absentes de la conception KODJO** : la reprise après interruption, guidée (Runna) ; le suivi de l'adhérence et de la douleur dans la durée (Physitrack, déjà partiellement prévu par D-551 et l'écran « PROG — 6 ») ; le versionnage d'un programme partagé (Boostcamp).

**Classification des organisations.** Seules deux sont des structures : un **ensemble de routines** (programme libre) et une **progression** (paliers). Le séquencement est une relation de dates ou de dépendance entre routines. Récurrent, cyclique, permanent et parallèle sont des façons de planifier ou de dupliquer des routines. Conditionnel et adaptatif manuel sont des modes de déclenchement. Adaptatif automatique et alternatif sont hors cible. Retenir deux axes suffit : **quoi** (routines et paliers) et **quand cela change** (date, durée, nombre d'occurrences, décision).

## D. Revue du modèle cible

**Deux nouveaux objets suffisent, le palier et la phase, à condition de leur donner des responsabilités étroites : le palier fait varier la prescription d’une routine, la phase regroupe des routines sur une période commune.** Les liens conditionnels entre les deux viennent ensuite.

**Structure.** Le programme reste un regroupement de routines : c'est conforme à l'existant et au marché. Le schéma de la figure 1 met « Règles d'orchestration » au même niveau que les objets : c'est une propriété des routines et des paliers, pas un objet à part.

**Phases.** La phase a une utilité propre que la routine seule n’a pas : elle **structure un ensemble de routines**. Exemple : « Phase 2 — Renforcement » regroupe trois routines qui démarrent et s’arrêtent ensemble ; si la phase 1 est prolongée d’une semaine, les trois routines suivent sans réglage individuel. Sans phase, il faudrait relier chaque routine à la précédente, une par une, et la lecture du programme par blocs disparaîtrait.

Responsabilités recommandées :

- **Une période** : date de début et de fin, ou « à la suite de la phase précédente » avec une durée. Les phases successives sont contiguës par défaut.
- **Des routines rattachées** : une routine de phase prend ses dates de la phase (début et fin liés) ; une routine transversale reste rattachée au programme seul.
- **Un passage** : par date, ou « Terminer la phase » à la main, qui démarre la suivante.
- **Hors V2** : synchronisation maintenue entre phases, et déclenchements croisés phase ↔ palier (V3). Les phases peuvent se chevaucher (phases parallèles) à condition qu'une routine n'appartienne qu'à une seule phase.

Une phase vide de routine reste permise, comme repère de lecture, sans alerte.

**Vocabulaire.** « Phase » désigne aussi les phases d’un mouvement (D-446). Les deux usages vivent dans des écrans distincts (modale d’un exercice, détail d’un programme) : risque faible, à préciser dans la documentation sans renommer.

**Routines.** Une routine rattachée est entièrement contenue dans la période du programme (PAL-09, section E), ou dans celle de sa phase si elle lui est liée. Elle peut démarrer plus tard : à une date, à la main, à la fin d’une autre routine, ou au franchissement d’un palier choisi d’une autre routine (K6). Tant que l’événement n’est pas survenu, elle est « en attente » et ne produit aucune occurrence ; l’événement fixe sa date de début et le moteur actuel reprend sans changement.

**Paliers.** Le modèle est juste : zéro ou une suite ordonnée par routine, un seul palier actif, des valeurs explicites. Trois précisions manquent :

- **Portée temporelle** : un palier ne s'applique qu'aux occurrences comprises dans la période du programme. Hors période, la séance de référence s'applique (cohérent avec RM-275).
- **Point d'application** : au lancement, quand la séance est résolue puis figée en instantané (ch04 l. 212). Les valeurs du palier actif ce jour-là remplacent celles de la référence pour les seuls paramètres ciblés. Rien n'est recopié dans les occurrences futures. [Précisé le 17/12/2026 par D-707 : « palier actif ce jour-là » remplacé par le palier en cours à la date du créneau ; le jour du lancement ne vaut que pour une séance sans créneau.]
- **Journal d'activation** : chaque passage de palier est un événement daté (palier, date, déclencheur, auteur). Il sert au comptage « depuis l'activation », au retour à un palier antérieur et à l'historique. C'est la seule donnée nouvelle indispensable en plus de la matrice.

**Groupe de paliers (PAL-05, PAL-08).** Sa suppression est justifiée. Deux exercices qui progressent à des moments différents se décrivent dans la même matrice, la valeur ne changeant qu'à la colonne voulue. Le seul cas non couvert est celui de deux déclenchements indépendants dans une même séance (exercice A franchi, B pas encore). Sa fréquence n'est pas démontrée, et le contournement (deux routines) existe. Ne pas réintroduire de groupe.

**Orchestration.** Répartition recommandée :

| Niveau | Règles portées | Version |
| --- | --- | --- |
| Programme | Période (existant) ; borne des routines et des paliers | V1 |
| Phase | Période ou « à la suite » ; fin par date ou à la main | V2 |
| Routine dans le programme | Début : date, lié à la phase, ou différé (fin d’une autre routine, dernier palier franchi) ; fin : date, phase ou programme | V1 (différé), V2 (phase) |
| Routine (planification) | Créneau, jours, heure, répétition, rotation : **variables par palier (K3)** | — |
| Palier | Valeurs ; condition de franchissement propre à chaque palier (à la main, durée, N occurrences complétées) ; confirmation facultative | V1 |
| Liens conditionnels | Phase qui active un palier ; palier franchi qui termine une phase ; conditions combinées | V3 |

**Simplifications proposées**

1. Validation = décision manuelle de passer au palier suivant ; pas de statut « validé ».
2. Une règle de franchissement par palier, proposée en commun par défaut et copiée à la création d’un palier (K6).
3. Pas de date prévisionnelle avant la V3 : une routine en attente affiche « En attente de … » dans le Plan et le Journal, sans créneau.
4. Phases successives ou parallèles ; une routine appartient au plus à une phase, ce qui écarte toute double prescription.

## E. Revue des décisions

**Sur 28 lignes (30 décisions, quatre ORC regroupées par paires) : 10 conformes, 12 partiellement conformes, 6 à clarifier, aucune non conforme.** Les réserves portent sur le périmètre de la segmentation (PAL-09), des phases (PHA) et des déclencheurs (ORC-03 à ORC-06), et sur le terme « validé ».

| Réf. | Décision examinée | Statut doc | Conclusion | Évidence | Risque | Recommandation | Arbitrage |
| --- | --- | --- | --- | --- | --- | --- | --- |
| PAL-01 | Nombre libre, 2 paliers préremplis | À arbitrer | CONFORME | Aucune norme ; protocoles cités : 5 à 6 étapes | Faible | Nombre libre, sans plafond ; créer 1 palier (copie de la référence), pas 2 | Non |
| PAL-02 | Numéro + nom facultatif | Acté | CONFORME | — | Faible | Garder | Non |
| PAL-03 | Copie du précédent ; couleur de difficulté | Acté | PARTIELLEMENT CONFORME | Rouge et vert = Manquée et Complétée dans l’Agenda (D-599) | Confusion des codes | Flèches ▲ ▼ et teinte neutre ; qualification automatique quand KODJO la connaît (section F) | Oui (K5) |
| PAL-04 | Valeurs explicites, sans héritage | Acté | CONFORME | Cohérent avec la copie figée au lancement | Faible | Garder | Non |
| PAL-05 | Une suite par routine, sans groupe | Acté | CONFORME | Cas des vitesses différentes couvert par la matrice | Faible | Garder | Non |
| PAL-06 | Ajout, insertion, suppression ; passé protégé | Orientation | PARTIELLEMENT CONFORME | Références par rang fragiles | Une dépendance vise le mauvais palier après insertion | Références par identifiant ; supprimer un palier visé par une dépendance = refusé avec explication ; actif et passés non supprimables | Non |
| PAL-07 | Référentiel des paramètres | À arbitrer | À CLARIFIER | Section F | — | Section F, planification incluse (K3) | Oui (K3) |
| PAL-08 | Conflit entre groupes supprimé | Sans objet | CONFORME | — | — | — | Non |
| PAL-09 | Routine bornée au programme ; segmentation | Acté dans son principe | PARTIELLEMENT CONFORME | Remplace D-564, D-566, D-567, D-587, RM-275 ; rotation « x fois sur n » (D-329) ; noms uniques (D-580) | Rotation décalée, routines multipliées | Principe gardé ; segment créé pour la seule partie future hors période ; rang de rotation reporté ; suffixe seulement en cas de nom déjà pris | Oui (K1) |
| PAL-10 | Paramètres modifiables en cours ; passé figé | Acté | PARTIELLEMENT CONFORME | Ajout d’un paramètre : valeur des paliers passés indéfinie | Valeurs « déduites » rétroactivement | Paliers passés : « — » (non suivi) ; actif et futurs : copie de la référence | Non |
| PAL-11 | Propagation de la référence selon l’état du palier | À arbitrer | À CLARIFIER | D-536 : aucune exception d’occurrence sur les paramètres | — | Règles déterministes ci-dessous | Oui (K4) |
| PAL-12 | Iso-structure ; substitution de niveau | Acté | PARTIELLEMENT CONFORME | Familles de niveaux existantes | Substitution hors famille ambiguë | Substitution limitée à la famille de niveaux du mouvement | Non |
| UX-PAL-01 | Deux étapes : sélection puis valeurs | Orientation | PARTIELLEMENT CONFORME | Matrice existante en composition | Écran de plus à chaque ajout | Matrice d’abord, « + Paramètre » ouvre la sélection en feuille | Non |
| UX-PAL-02 | Matrice principale | Acté | CONFORME | Format Progression `13705:25071` | Lisibilité mobile | Réutiliser le tableau du format Progression | Non |
| PHA-01 | Phase facultative, sans sous-phase | Orientation | PARTIELLEMENT CONFORME | Regroupe des routines sur une période (section D) | Responsabilités trop larges | Garder, avec les responsabilités de la section D, en V2 | Oui (K2) |
| PHA-02 | Routine transversale | Acté dans son principe | CONFORME | Déjà le cas sans phases | — | Garder | Non |
| PHA-03 | Phases parallèles | Orientation | PARTIELLEMENT CONFORME | Plusieurs programmes déjà possibles | Double prescription | Autorisées en V2 si leurs routines sont distinctes : une routine appartient au plus à une phase | Lié à K2 |
| PHA-04 | Duplication de phases | Orientation | PARTIELLEMENT CONFORME | Duplication de routine (RM-123) | Doublons de créneaux | Dupliquer la phase et ses routines de phase ; transversales jamais dupliquées | Lié à K2 |
| PHA-05 | Ordre libre de création | Orientation | CONFORME | — | — | Garder | Non |
| PHA-06 | Dates contiguës, synchronisation | Orientation | À CLARIFIER | — | Lien caché | Phase « à la suite » de la précédente = lien explicite ; pas de synchronisation entre phases parallèles | Lié à K2 |
| ORC-01/02 | Début et fin de routine | À arbitrer | PARTIELLEMENT CONFORME | Moteur : date de début obligatoire | Dates inconnues | Début différé = routine en attente ; date fixée par l’événement | Oui (K6) |
| ORC-03 | Déclencheurs de palier | À arbitrer | PARTIELLEMENT CONFORME | « Validé » absent du modèle | Terme ambigu | V1 : à la main, durée, N créneaux complétés ; validation = décision manuelle ; « franchi » à la place de « validé » | Oui (K6) |
| ORC-04/05 | Déclenchement de phase, tous / au moins un | À arbitrer | À CLARIFIER | Boucles possibles | Blocages, transitions multiples | V3 ; en V2, phase terminée par date ou à la main | Lié à K2 |
| ORC-06 | Dates fermes, indicatives, indéterminées | À arbitrer | À CLARIFIER | Runna : reconstruire vers une date fixe | Projections fausses | V1–V2 : fin du programme ferme, pas de date prévisionnelle ; V3 : prévisions | Oui (K6) |
| ORC-07 | Refuser dépendances bloquantes | Orientation | CONFORME | — | — | Contrôle de cycle entre routines et phases | Non |
| ORC-08 | Rien sur occurrence commencée | Principe existant | CONFORME | D-536 | — | Garder | Non |
| ORC-09 | Dernier palier maintenu | À arbitrer | PARTIELLEMENT CONFORME | — | — | Maintenu jusqu’à la fin de la routine | Non |
| ORC-10 | Retour à un palier antérieur | À arbitrer | À CLARIFIER | — | Réécriture du passé | Réactiver le palier (événement daté) ; ses valeurs futures restent modifiables | Non |

**PAL-11 — règles déterministes proposées**

- Une cellule du palier actif l’emporte toujours sur la référence, pour le paramètre ciblé.
- Une modification de la référence ne change jamais une cellule. Elle marque la ligne « Référence modifiée : 20 → 22 kg », dans la matrice et sur la routine du programme. L’utilisateur peut aligner une cellule, une ligne ou laisser.
- Les paramètres non ciblés suivent la référence, comme aujourd’hui.

| Cas | Règle |
| --- | --- |
| 1. Nom de la séance | Suit la référence ; aucune trace dans la matrice |
| 2. Paramètre non ciblé | Suit la référence pour les occurrences non commencées |
| 3. Paramètre ciblé | La cellule l’emporte ; ligne marquée « Référence modifiée » |
| 4. Mouvement de l’exercice changé | Si le mouvement est ciblé (substitution), la cellule l’emporte et la ligne est marquée ; sinon il suit la référence |
| 5. Élément ciblé supprimé | Ligne « Élément introuvable », ignorée au lancement ; la séance s’exécute avec ses autres valeurs ; alerte sur la routine |
| 6. Format changé | Lignes du format devenues incompatibles = « Paramètre incompatible », ignorées ; alerte |
| 7. Planification de la routine | Hors paliers ; règles D-536 inchangées |
| 8. Occurrence modifiée à la main | D-536 : dates, séances actives, rappel. Le palier s’applique aux séances présentes |
| 9. Exécution en cours | Instantané figé ; aucun effet |
| 10. Même séance dans plusieurs routines | Chaque routine applique ses propres paliers ; aucune interférence |

## F. Référentiel des paramètres éligibles

**Sont éligibles les valeurs numériques de l’exercice, du circuit et du cycle, la charge, la substitution de niveau et la planification de la routine (K3) ; la structure de la séance est exclue.** Les noms de champs sont ceux du code (`ExecutionParametersField`, `SessionDraftExercise`, `StructureCircuit`, `StructureCycle`, `Routine`) au commit `55131e2`. Légende : I = modifiable individuellement ; C = configuration indissociable ; L = calculé ou lecture seule ; X = exclu (iso-structure) ; A = à arbitrer.

| Objet | Paramètre exact | Classe | Type | Contraintes et dépendances | Effet sur la difficulté | Justification | Source |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Exercice | `seriesCount` (séries, régime identique) | I | Entier | Bornes de saisie existantes | ▲ si hausse | Progression de volume courante | `ExecutionParameters.ts` |
| Exercice | `target` (cible par série : durée, répétitions) | I | Nombre ou « Échec » | Type fixé par `mode` ; « Échec » non comparable | ▲ si hausse ; Échec = neutre | Cœur des progressions | idem |
| Exercice | `series` (régime variables : cible par série) | C | Liste | Une cellule ouvre le tableau des séries existant | Neutre (modifié) | Une valeur par série, indissociable | idem, spec 3-6 |
| Exercice | `mode` (durée, répétitions, distance) | X | Énuméré | Change la nature de la cible | — | Changement de structure | idem |
| Exercice | `loadEnabled` + `loadKg` | C | Booléen + kg | `loadKg` seulement si charge active | ▲ si hausse ; activer = ▲ | Charge indissociable de son interrupteur | idem |
| Exercice | `pauseSeconds` (pause entre séries) | I | Secondes | — | ▼ si hausse | Densité | idem |
| Exercice | `postActivityRecoverySeconds` | I | Secondes | — | ▼ si hausse | Récupération | `SessionDraft.ts` |
| Exercice | `sideMode`, `sideOrder` | X | Énuméré | Change le déroulé (unilatéral) | — | Structure du déroulé | `ExecutionParameters.ts` |
| Exercice | `sideRecoverySeconds` | I | Secondes | Si unilatéral | ▼ si hausse | — | idem |
| Exercice | `cadenceBeepIntervalSeconds` | A | Secondes | Sens variable selon le geste | Neutre | Effet ambigu | idem |
| Exercice | `countdownSeconds`, `endSeconds` | X | Secondes | Confort d’exécution | — | Sans lien avec la prescription | idem |
| Exercice | `workPhases` (durées des phases du mouvement) | C | Liste | Liées au mouvement | Neutre | Tempo : rare, indissociable | idem, D-446 |
| Exercice | Mouvement (`sourceMovementId`) | C | Référence | Même famille de niveaux ; paramètres compatibles | ▲ ou ▼ selon l’ordre des niveaux | Substitution de difficulté du geste | Familles de niveaux |
| Exercice | `format` | X | Format | — | — | PAL-12 | `structure.ts` |
| Circuit | `repeatCount` (tours ou séries du circuit) | I | Entier 1..99 | `nature` inchangée | ▲ si hausse | Volume | `structure.ts` |
| Circuit | `nature` (tours, séries) | X | Énuméré | — | — | Structure | idem |
| Circuit | Paramètres d’un format porté (intervalles Tabata, 30/30, durée AMRAP ou EMOM) | A | Selon format | Bornes propres à chaque format (D-606 à D-610) | Selon paramètre | À recenser format par format | Pages des formats |
| Cycle | `repeatCount` | I | Entier 1..99 | — | ▲ si hausse | Volume | `structure.ts` |
| Séance | `initialCountdownSeconds`, `finalPhaseSeconds` | X | Secondes | — | — | Confort | `SessionDraft.ts` |
| Séance | Points d’arrêt, ordre, ajout ou retrait d’éléments, activation | X | — | — | — | PAL-12 | `structure.ts` |
| Séance | Durée totale | L | Calculée | — | — | Résultat des autres valeurs | ch04 |
| Routine | `repetition` : unité, `every`, jours de la semaine | C | Répétition | Recalcul des occurrences futures à l’activation ; anticipation si la date est connue (K3) | ▲ si plus fréquent | Progression de fréquence | `Routine.ts`, K3 |
| Routine | `time` (heure du créneau) | I | Heure | Idem | Neutre | Organisation | idem |
| Routine | Rotation « x fois sur n » d’une séance | A | Motif | Rang des occurrences à conserver (D-329) | Neutre | À étudier avec l’ancrage (K3) | idem |
| Routine | `startDate`, borne de fin | X | Date | Portées par la routine, la phase ou les déclenchements | — | Pas deux règles concurrentes | idem |
| Routine | `reminderMinutes` | X | — | — | — | Sans lien | idem |

**Qualification de la difficulté.** Automatique pour les cibles, séries, tours, charge (▲ si hausse), pauses et récupérations (▼ si hausse), et pour la substitution dans une famille de niveaux. Neutre (« modifié ») pour le reste. Pas de qualification manuelle en V1.

## G. Revue UX

**La matrice est le bon choix, et KODJO possède déjà son composant ; les croquis du document s’en écartent et ajoutent un écran et un code couleur qui entrent en conflit avec l’existant.**

**Points d’entrée**

- **Principal** : la carte de la routine dans « PROG — 13 Créer ou configurer un programme » (section Planifications). Une ligne « Paliers » ou une mention « P2 / 4 » sur la carte ouvre la matrice.
- **Suivi** : « PROG — 6 Détail d’un programme » affiche déjà chaque routine avec « 18 / 24 ». Ajouter le palier actif sur cette ligne, sans nouvel écran.
- **Journal** : le détail de la routine propose « Passer au palier suivant » et « Revenir au palier précédent » (croquis figure 14, à gauche : bonne base).
- **Agenda** : afficher seulement le palier sur la carte (« P2 »), sans action. Changer de palier depuis une occurrence induirait une confusion avec l’exception d’occurrence (D-536), ce que le document signale à juste titre.
- **Plan** : rien en V1.

**Matrice**

- **Composant** : reprendre le tableau du format Progression (« Format Progression déplié, mouvement déployé » `13705:25071`) : lignes par mouvement, colonnes S1 à Sn, cellules éditables en bleu. Remplacer S1…Sn par P1…Pn. Le croquis du document (en-têtes bleu foncé, bouton bleu foncé) n’est pas dans le design system.
- **Identification** : grouper les lignes par séance puis par élément, avec l’en-tête de l’élément (« Circuit — Renforcement », « Squat ») comme dans le croquis 1. Un même mouvement présent deux fois porte son rang (« Squat (2) »).
- **Mobile** : première colonne de 110 et colonnes de 56 donnent 4 à 5 paliers visibles sur 402 de large ; au-delà, défilement horizontal avec première colonne figée. Pas de mode paysage. Le palier actif est centré à l’ouverture.
- **Cellules complexes** (séries variables, mouvement, phases du mouvement) : un toucher ouvre la feuille existante correspondante (tableau des séries, choix du niveau). Pas de nouvelle modale.
- **Colonne Référence** : en gris, lecture seule, comme dans le croquis.
- **Passé, actif, futur** : en-tête de colonne grisé pour les paliers passés (cellules en lecture seule), pastille bleue pleine sur le palier actif, futurs éditables.
- **Écarts de difficulté** : petite flèche ▲ ou ▼ dans la cellule, coulée dans le texte, sans fond rouge ou vert. Le vert et le rouge signifient déjà Complétée et Manquée dans l’Agenda (D-599).
- **Référence modifiée** : point orange sur l’en-tête de ligne, touché = « 20 → 22 kg, aligner ? ».
- **Colonnes** : « + Palier » en dernière colonne (copie de la précédente). Insérer et supprimer par appui long sur l’en-tête (menu iOS natif).

**Sélection des paramètres (UX-PAL-01).** Ouvrir directement la matrice, avec une seule ligne proposée et « + Paramètre ». Ce bouton ouvre en feuille la hiérarchie du croquis 1 (séance, élément, paramètre, valeur de référence). Cela retire un écran du parcours et rend l’ajout d’un paramètre en cours de programme identique à la création.

**Déclenchement.** Une ligne « Franchissement » dans la matrice, une cellule par palier (règle commune proposée par défaut), avec trois choix : « À la main », « Au bout de \[N\] jours » ou « de \[N\] semaines », « Après \[N\] créneaux complétés » ; et un interrupteur « Me demander de confirmer ». L’écran « Déclenchement phase 2 » du croquis (cases + tous / au moins un) est reporté en V3.

**Erreurs et conflits.** Une seule zone d’alerte sur la carte de la routine (« 1 paramètre à vérifier »), qui ouvre la matrice sur la ligne en cause. Pas de blocage de l’exécution.

**Charge cognitive.** Avec la V1 proposée, l’utilisateur apprend un seul mot nouveau, « palier », et une seule grille, qu’il connaît déjà en composition. Le document en ajoute cinq : phase, palier, déclencheur, échéance ferme ou indicative, segment.

**Règles fonctionnelles et choix graphiques.** Sont fonctionnels : le point d’entrée principal, la lecture seule du passé, l’application aux prochains créneaux, la qualification automatique. Sont graphiques : les flèches, le point orange, la largeur des colonnes.

## H. Couverture des cas d’usage

**La V1 proposée couvre entièrement 8 des 13 cas, sans phase ; la conception du document en couvre 7, et ses phases n’en couvrent aucun de plus. Le cas de la course dépend d’une donnée absente (appréciation à H+24).** Statuts donnés pour la conception du document (Doc) et pour la V1 recommandée en section D (V1).

| # | Cas | Structure KODJO | Paliers et déclenchement | Écarts au nominal | Doc | V1 | Manque |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | Entretien hebdomadaire | 1 programme, 1 à 2 routines | Aucun | Existant (D-536) | COUVERT | COUVERT | — |
| 2 | Musculation périodisée, 3 mois | 1 routine par séance type | Charge, séries ; P1 à P12, « au bout de 7 jours » ; semaine allégée = palier ▼ | Retard : palier temporel continue ; passage manuel possible | COUVERT | COUVERT | Rien ; les phases ne servent qu’à l’affichage |
| 3 | Mobilité par niveaux | 1 routine | Substitution de niveau + durées ; manuel ou N complétés | Retour au niveau précédent : réactivation | COUVERT | COUVERT | Familles de niveaux à jour |
| 4 | Routines dépendantes | Routines A puis B | B démarre à la fin de A ou au dernier palier de A franchi | A prolongée : B attend | COUVERT | COUVERT | — |
| 5 | Compétition, échéance ferme | Programme jusqu’à la date | Paliers temporels | Retard : alerte, pas de compression (doc) | PARTIELLEMENT COUVERT | PARTIELLEMENT COUVERT | Reprise guidée type Runna (sauter, reconstruire) |
| 6 | Rééducation à durée indéterminée | Programme à fin obligatoire (`Program.endDate`) | Paliers manuels | Prolonger le programme | À CLARIFIER | PARTIELLEMENT COUVERT | Fin « indéterminée » non prévue par le modèle ; contournement : fin lointaine |
| 7 | Axes parallèles | Plusieurs routines d’un même programme | Paliers propres à chaque routine | Indépendants | COUVERT | COUVERT | — |
| 8 | Routine permanente | Routine sans palier | — | — | COUVERT | COUVERT | — |
| 9 | Cycle par duplication | Paliers répétés (P1–P4 puis P5–P8 copiés) ou routines dupliquées | Temporel | Doublons de créneaux si duplication | PARTIELLEMENT COUVERT | COUVERT | Copier un bloc de colonnes de paliers |
| 10 | Vitesses différentes par exercice | 1 routine | Valeurs qui changent à des colonnes différentes | Déclenchements indépendants impossibles | PARTIELLEMENT COUVERT | PARTIELLEMENT COUVERT | Accepté (PAL-05) |
| 11 | Composition qui évolue | Routine A puis B (séance B) | B démarre au dernier palier de A | — | COUVERT | COUVERT | — |
| 12 | Interruption, reprise, adaptation | Toutes | Passage manuel, retour arrière | Rattrapage D-540 ; créneaux manqués non comptés | PARTIELLEMENT COUVERT | PARTIELLEMENT COUVERT | « Mettre en pause » un programme (décaler les dates) n’existe pas |
| 13 | Reprise de la course | Routine 1 (circuit course 30 s + marche 30 s, ou format 30/30) ; routine 2 (course continue) | R1 : tours 5 → 30 ; R2 : durée ≥ 10 min, début au dernier palier de R1 franchi | Gêne : rester, revenir, reporter (manuel) | PARTIELLEMENT COUVERT | PARTIELLEMENT COUVERT | Évaluation à H+24 ; changements de direction = troisième routine |

**Le protocole de course, à la lettre.** Il fixe : 30 s / 30 s, de 5 à 30 minutes selon la tolérance, puis 10 minutes continues, sans marche ni changement de direction, puis ± 5 minutes et vitesse selon la gêne, changements de direction à partir de 20 minutes, appréciation à H+24. Il ne fixe **pas** le pas de progression de la phase intermittente : le document le complète par +5 min par palier (P1 à P6), ce qui reste une hypothèse. KODJO couvre la structure, les deux paliers et la dépendance. Il ne couvre pas l’appréciation différée : sans recueil à H+24, la « validation » est une confirmation manuelle de l’utilisateur le lendemain. La réintroduction des changements de direction exige une autre séance, donc une troisième routine.

**Contre-exemples**

- **Régression automatique** : « si la douleur dépasse 4/10, revenir au palier précédent ». Courant en rééducation, non couvert par aucune version ; la donnée existe (douleur de fin de séance, D-551, D-613). Candidat V3.
- **Fréquence progressive** : « 2 fois par semaine, puis 3 ». Couvert par les paliers (K3).
- **Routine à deux séances en rotation** : « N créneaux complétés » compte des créneaux, pas des séances ; une séance désactivée sur un créneau ne compte pas. À écrire dans la règle.
- **Programme sans fin** : la période est obligatoire ; une rééducation ouverte doit choisir une fin, puis la prolonger.

## I. Impacts et séquencement

**La V1 proposée touche surtout le lancement d’une séance et la carte de routine ; la conception complète touche en plus le moteur de planification, les notifications et le calendrier.** Aucune estimation chiffrée : les éléments manquent.

| Domaine | V1 proposée | Conception complète | Difficulté intrinsèque ou ajoutée |
| --- | --- | --- | --- |
| Modèle fonctionnel | Palier, matrice, règle de passage, début différé | + Phase, liens phase–routine, conditions combinées | Ajoutée (phases) |
| Données | Tables paliers, cellules ciblées (identifiant d’élément + champ), journal d’activation ; routine : début différé | + Phases, conditions, dates indicatives, segments | Intrinsèque pour la V1 |
| Moteur de planification | Routine en attente sans créneau ; recalcul des occurrences futures et des rappels à chaque passage de palier (K3) | Dates indéterminées ; planification par palier ; recalcul en cascade | Ajoutée (planification dans les paliers, dates indicatives) |
| Moteur d’exécution | Appliquer les cellules du palier actif à la résolution, avant l’instantané | Idem | Intrinsèque, faible |
| Notifications | Rappel inchangé ; notification « Palier franchi » si confirmation demandée | + Rappels conditionnels, H+24 | Ajoutée |
| Occurrences | Comptage « créneaux complétés depuis l’activation » | + Segmentation, recouvrements | Ajoutée (PAL-09) |
| Historisation | Journal d’activation ; l’instantané d’exécution garde les valeurs appliquées | Idem + versions de phases | Intrinsèque |
| Suivi | Palier actif sur « PROG — 6 » | + Avancement par phase | — |
| Catalogues et modèles réutilisables | Dupliquer un programme sans routines (D-571) : les paliers ne suivent pas | Programmes modèles avec phases et paliers | À traiter quand le partage sera conçu |
| Duplication | Dupliquer une routine copie sa matrice (RM-123 à compléter) | + Duplication de phases | Intrinsèque |
| Partage, communauté | Une séance référencée rend la copie obligatoire au partage | Idem | Intrinsèque, hors V1 |
| Interfaces | Matrice (composant existant), ligne de règle, mentions « P2 » | + Écrans de phases, déclencheurs, segmentation | Ajoutée |
| Migration | Aucune donnée existante à convertir | Segmentation d’anciennes routines possible | — |
| Recette | Scénarios S02, S10, S11, S12, S14 du document | Les 14 scénarios | — |

**Dépendances et ordre recommandé**

1. **Arbitrages K1 à K6** (section K) : ils conditionnent le modèle.
2. **Référentiel des paramètres** (section F) validé, en particulier les paramètres des formats portés par un circuit.
3. **Figma** : matrice à partir du tableau du format Progression ; mention du palier sur la carte de routine (« PROG — 13 », « PROG — 6 », Journal, Agenda).
4. **Documentation** : registre, ch04 (objet Palier), ch10 (règles de passage, application au lancement), ch13.
5. **Développement V1** dans cet ordre : données et matrice ; application au lancement ; passage manuel ; passages temporel et par comptage ; début différé d’une routine.
6. **Observation de l’usage**, puis V2 (phases) et V3 (enchaînements conditionnels, dates prévisionnelles, reprise guidée, régression sur la douleur) : section M.

## J. Registre des constats

**20 constats : 1 bloquant, 6 majeurs, 9 mineurs, 4 opportunités.**

| ID | Criticité | Section ou décision | Problème | Évidence | Exemple | Conséquences | Options | Recommandation |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| CR-001 | Bloquant | Ensemble, « Ordre de travail » | Pas de versions ; tout est conçu pour une seule livraison | 10 déclencheurs, 6 configurations de phases, 3 modes de dates, segmentation | — | Conception impossible à stabiliser, recette très large | Découper en versions | Section M |
| CR-002 | Majeur | PAL-09 | Segmentation trop générale | D-564 à D-587, RM-275 remplacés ; rotation D-329 ; noms uniques D-580 | Routine « Gainage » coupée en trois avec suffixes | Routines multipliées, rotation décalée | a) segments avant et après ; b) segment pour la seule partie future hors période | b), rang de rotation reporté, suffixe seulement si le nom est pris (K1) |
| CR-003 | Majeur | PHA-01 à 06, ORC-04/05 | Responsabilités de la phase trop larges | Phases parallèles, synchronisation, déclenchements croisés | Phase 2 déclenchée quand trois paliers sont franchis | Blocages, transitions multiples, écrans nombreux | Resserrer | Phase = période + routines liées + passage par date ou à la main (V2) ; le reste en V3 (K2) |
| CR-004 | Majeur | PAL-07, § 14 | Fréquence, jours et horaire dans les paliers | `occurrences.ts` : génération pure depuis la répétition | « 2 fois / semaine, puis 3 » en P2 | Occurrences dépendantes de l’historique des paliers | a) inclure ; b) exclure, deux routines | a) retenu (K3) ; recalcul, ancrage et exceptions à concevoir |
| CR-005 | Majeur | ORC-01/02, ORC-06 | Dates futures inconnues dans un moteur à date de début obligatoire | `Routine.startDate` obligatoire | R2 démarre quand R1 franchit son dernier palier | Occurrences fantômes ou dates fausses | a) dates projetées ; b) routine en attente sans occurrence | b) (K6) |
| CR-006 | Majeur | PAL-11 | Priorité référence / cellule non tranchée | D-536 : pas d’exception sur les paramètres | Référence 20 → 22 kg, P1 = 20 kg | Valeurs imprévisibles | a) la référence écrase ; b) la cellule l’emporte, ligne marquée | b), règles section E (K4) |
| CR-007 | Majeur | PAL-09, D-564 | La règle actuelle place une même routine dans et hors programme | Plan : même routine sous la bande du programme et sous « Sans programme » ; carte « N créneaux, jusqu’au … » (D-583) | Paliers qui cessent le jour de la fin du programme | Lecture ambiguë, prescription qui change sans action | a) garder ; b) borner | b), avec CR-002 |
| CR-008 | Mineur | ORC-03, ORC-04/05, § 15 | Terme « validé » sans définition | `occurrenceExecutions.ts` : Complétée, Partielle, Arrêtée | « Après validation du dernier palier » | Ambiguïté | Statut ; décision manuelle | Décision manuelle ; « franchi » à la place de « validé » |
| CR-009 | Mineur | Vocabulaire | « Phase » déjà employé pour le mouvement | D-446 | — | Faible : écrans distincts | Renommer ; préciser | Préciser dans la documentation |
| CR-010 | Mineur | § 2, § 14 | « Fréquence propre à chaque séance » inexacte | `ContentFrequency` x / n dans le créneau commun | Séances A et B en alternance | Comptage par créneau ; rotation à préserver en segmentation | Corriger le document | Corriger ; règles de comptage et de rotation écrites |
| CR-011 | Mineur | PAL-03 | Rouge et vert déjà porteurs de sens | D-599 | Cellule rouge lue comme un échec | Mauvaise lecture | Flèches ▲ ▼ | Flèches (K5) |
| CR-012 | Mineur | PAL-06 | Références à un palier par rang | — | Insertion avant P3 | Déclenchement erroné | Identifiants stables | Identifiants ; suppression d’un palier référencé refusée |
| CR-013 | Mineur | PAL-10 | Valeur d’un nouveau paramètre dans les paliers passés | § 17 S11 | Ajout de « Repos » après P2 | Historique faux si recopié | « — » pour le passé | « — » (non suivi) |
| CR-014 | Mineur | S14, ORC-03 | Comptage sur une routine à plusieurs séances | Rotation x / n, séances désactivables (D-536) | Créneau à 2 séances dont une désactivée | Comptage ambigu | Compter les créneaux Complétés | Créneaux Complétés ; Partielle et Arrêtée exclus |
| CR-015 | Mineur | Cas 6, ORC-06 | Programme à fin indéterminée | `Program.endDate` obligatoire | Rééducation ouverte | Modèle à changer | a) fin facultative ; b) prolongation | b) |
| CR-016 | Mineur | § 15, § 3 | Protocole complété (+5 min) ; benchmark partiellement non vérifiable | Texte du protocole ; page B1 non accessible | P1 à P6 | Exemple pris pour prescription ; justification fragile | Signaler, revérifier | Signaler l’hypothèse ; revérifier B1 et B2 |
| CR-017 | Opportunité | UX-PAL-02 | Matrice déjà présente en composition | `13705:25071` | — | Moins de conception et de code | Réutiliser | Réutiliser |
| CR-018 | Opportunité | PAL-12 | Familles de niveaux existantes | « Plus facile / Plus difficile » | Pompes au mur → inclinées → classiques | Qualification automatique | Limiter à la famille | Limiter à la famille |
| CR-019 | Opportunité | V3 | Régression sur la douleur | Douleur saisie en fin de séance | « Douleur > 4/10 : revenir au palier précédent » | Usage réel en rééducation | Proposer, pas imposer | V3, en suggestion confirmée |
| CR-020 | Opportunité | ORC-06, cas 12 | Reprise après interruption | Runna : sauter, décaler, prolonger, reconstruire | 2 semaines d’arrêt | Programme décalé à la main sinon | « Mettre en pause » un programme | V3 |

## K. Décisions

**Les six arbitrages ont été rendus par Hermann le 4 décembre 2026.** Ils priment sur les recommandations des autres sections quand elles diffèrent, et sont enregistrés au registre des décisions sous D-650 (K1) à D-655 (K6).

**K1 — Routine qui déborde de la période du programme : bornée.**

- La routine rattachée garde son identité et son historique ; ses dates sont ramenées à la période du programme.
- Pour continuer en dehors, une nouvelle routine reprend la partie future hors période : même créneau, alternance des séances reprise au même point.
- Suffixe « (2) » seulement si le nom est déjà pris (D-580).
- Remplace D-564, D-566, D-567, D-587 et RM-275.

**K2 — Phase resserrée, développée à l’étape 2.**

- Une période : dates, ou « à la suite » de la phase précédente.
- Des routines qui en prennent les dates ; routines transversales possibles.
- Fin par date ou à la main ; prolonger une phase décale ses routines.
- Phases successives ou parallèles ; une routine appartient au plus à une phase.
- Liens conditionnels phase ↔ palier dans la cible, à l’étape 3.

**K3 — Planification dans les paliers.**

- Fréquence, jours, heure et autres paramètres de planification éligibles peuvent varier d’un palier à l’autre : changer de fréquence est une dimension de la progression, compatible avec l’iso-structure.
- Date de passage connue : l’Agenda applique par anticipation la planification du palier suivant.
- Date indéterminée (passage manuel ou conditionnel) : l’Agenda suit le palier actif ; à l’activation du nouveau palier, occurrences futures et rappels sont recalculés.
- Occurrences passées et commencées préservées ; exceptions manuelles futures traitées selon les règles existantes, après contrôle de compatibilité.
- Une routine distincte reste possible quand la composition évolue ; elle n’est pas imposée pour une évolution de planification.
- À étudier : modalités de recalcul, ancrage des récurrences, conservation des exceptions.

**K4 — La valeur du palier l’emporte sur la référence.**

- Valeurs explicites des paliers prioritaires (PAL-04), sans héritage dynamique, premier palier compris.
- Paramètres non suivis : suivent la référence pour les occurrences futures.
- Paramètres suivis : valeurs conservées ; tout changement de leur référence est signalé, ancienne et nouvelle valeur visibles dans la matrice, et identifiable au programme, à la routine et au palier.
- Palier actif : changements limités aux occurrences futures, tracés. Paliers terminés : configuration historique conservée (y compris la référence d’époque), grisée, non modifiable.
- L’utilisateur conserve ou aligne explicitement les cellules choisies ; aucun alignement automatique.
- Distinguer un changement non bloquant (signalé) d’une incompatibilité qui empêche d’appliquer la prescription : celle-ci est résolue explicitement avant l’exécution concernée. L’utilisateur peut confirmer l’exécution sans le paramètre si la composition reste valide ; la décision est tracée.

**K5 — Flèches ▲ ▼, sans fond coloré.** Qualification automatique quand KODJO la connaît (section F), mention neutre « modifié » sinon.

**K6 — Déclenchements.**

- Franchissement d’un palier : à la main ; après N jours ou semaines depuis son activation ; après N occurrences complétées de la routine à ce palier. Partielles, arrêtées, manquées et supprimées ne comptent pas.
- **Règle par palier** : une règle commune est proposée par défaut ; un nouveau palier copie la règle du précédent, puis elle devient indépendante. Les conditions peuvent figurer dans la matrice.
- « Me demander de confirmer » pour les déclenchements automatiques ; sans confirmation, le palier courant reste actif. Pas de statut de validation : un palier est « franchi ».
- Le dernier palier a aussi une condition ; par défaut, sa prescription s’applique jusqu’à la fin de la routine. Son franchissement peut démarrer une autre routine (plus tard, une phase).
- Démarrage différé d’une routine : à une date ; à la main ; à la fin effective d’une autre routine ; au franchissement d’un palier choisi d’une autre routine (pas forcément le dernier), sans arrêter cette dernière.
- Une routine en attente sans date ne génère pas de créneau confirmé ; une routine active produit ses occurrences selon son palier actif.
- Historiser activations, franchissements, confirmations et retours en arrière ; contrôler la cohérence des dépendances ; retour manuel à un palier précédent possible.
- Étape 2 (phases) : palier activé au début d’une phase, routine démarrée par une phase, phase déclenchée par des franchissements. Étape 3 : objectifs mesurables, évaluation automatique du ressenti, conditions combinées ET / OU, dates prévisionnelles.

## M. Proposition de versions

**Trois versions, chacune utilisable seule : V1 fait progresser une routine, V2 structure le programme en phases, V3 enchaîne automatiquement phases et paliers.** Chaque version s’appuie sur la précédente sans la modifier.

| Version | Contenu | Cas couverts (section H) | Hors version |
| --- | --- | --- | --- |
| **V1 — Paliers** | Matrice par routine (section F), planification comprise ; condition de franchissement par palier (à la main, au bout de N jours ou semaines, après N occurrences complétées) ; confirmation facultative (= validation manuelle) ; retour au palier précédent ; routine qui démarre à une date, à la main, à la fin d’une autre ou au franchissement d’un palier choisi d’une autre ; historique des activations et franchissements ; rattachement borné au programme (K1, option B) ; palier visible dans le programme, le Journal et l’Agenda | 1, 2, 3, 4, 7, 8, 9, 10, 11, 13 (sans H+24) | Phases ; dates prévisionnelles ; conditions combinées |
| **V2 — Phases** | Phases successives ou parallèles (une routine dans une seule phase) : période par dates ou « à la suite » ; routines de phase aux dates liées ; routines transversales ; fin par date ou à la main ; décalage groupé ; duplication d’une phase avec ses routines | 2 et 5 lus par blocs ; 12 mieux couvert (décalage groupé) | Liens phase ↔ palier |
| **V3 — Enchaînements** | Phase qui active un palier ; palier franchi qui termine une phase ; conditions combinées (toutes / au moins une) ; exception de règle par palier ; dates prévisionnelles distinctes des dates fermes ; reprise guidée après interruption ; régression proposée sur la douleur | 5 et 6 complets ; 12 complet | Adaptation automatique par algorithme ; parcours alternatifs |

**Ce que la V1 suppose de décider d’abord** : les décisions K1 à K6 (section K) sont rendues ; reste à valider le référentiel de la section F.

**Pourquoi les phases en V2.** La valeur immédiate pour l’utilisateur est la progression de la prescription, que seul le palier apporte. La phase organise des routines qui fonctionnent déjà sans elle, et elle gagne à être conçue une fois les paliers en usage, pour savoir ce que les utilisateurs veulent lire par blocs.

**Documentation.** Ce découpage est à reporter dans le document de conception (« Ordre de travail recommandé ») avant la mise à jour de la documentation officielle.

## L. Conclusion

**Avis : CONCEPTION\_APPROVED\_WITH\_RESERVATIONS.** Le palier est mûr ; la phase et le rattachement borné sont justifiés mais à resserrer. Le seul point bloquant, l’absence de versions (CR-001), est levé par le découpage en étapes (section M) ; les six arbitrages sont rendus (section K).

**Conditions d’une approbation définitive**

1. Découpage en versions adopté (section M) et reporté dans le document.
2. Décisions K1 à K6 reportées dans le document de conception, puis dans la documentation officielle (registre, ch04, ch10, ch13).
3. Terme « validé » remplacé par « franchi », et validation décrite comme une décision manuelle.
4. Référentiel de la section F validé, y compris les paramètres des formats portés par un circuit.
5. Corrections factuelles : fréquence par séance et règles de comptage et de rotation (CR-010, CR-014), hypothèse du protocole de course et sources du benchmark (CR-016).
6. Matrice dessinée dans Figma à partir du tableau du format Progression, avec les états passé, actif, futur et « Référence modifiée ».

**Limites de cette revue.** Le code et la documentation ont été lus au commit `55131e2` sur les points du périmètre, pas audités en entier. Les écrans Figma ont été consultés sans modification. L’article d’aide Trainerize B1 n’a pas pu être ouvert ; MedBridge n’a pas été vérifié en détail ; Nike Run Club n’a pas été consulté. Aucune donnée d’usage n’a été mesurée : les priorités sont des jugements de conception.

**Sources**

- Dépôt `MyUncried/Application-Routine` au commit `55131e268337d94cc328985a91a5ed0adba837b9` : [Routine.ts](https://github.com/MyUncried/Application-Routine/blob/55131e268337d94cc328985a91a5ed0adba837b9/src/domain/planning/Routine.ts), [programMembership.ts](https://github.com/MyUncried/Application-Routine/blob/55131e268337d94cc328985a91a5ed0adba837b9/src/domain/programs/programMembership.ts), [Compléments de la recette du Programme](https://github.com/MyUncried/Application-Routine/blob/55131e268337d94cc328985a91a5ed0adba837b9/docs/KODJO-Programme-recette-2026-11-23.md) ; `occurrences.ts`, `occurrenceExecutions.ts`, `Program.ts`, `SessionDraft.ts`, `structure.ts`, `ExecutionParameters.ts` ; registre ch07, ch04, ch10.
- Figma, fichier `G6RY5Ebhgwb4AHIOYDwwvg`, page « Prototype MVP » : `12848:47314`, `12848:46920`, `12848:46839`, `13705:25071`.
- Benchmark, consulté le 4 décembre 2026 : [Boostcamp](https://www.boostcamp.app/features/program-builder) ; [Trainerize, programmes](https://www.trainerize.com/blog/how-to-increase-client-engagement-with-trainerize-on-demand-programs/) ; [Trainerize, vue Progression](https://www.trainerize.com/blog/introducing-the-new-progression-view-in-trainerize) ; [Trainerize, critère de passage](https://ideas.abcfitness.com/forums/167887-coach-trainer-abc-trainerize/suggestions/50835959-criteria-based-training-program) ; [Trainerize, tableau de progression](https://ideas.abcfitness.com/forums/167887-coach-trainer-abc-trainerize/suggestions/48590132-automatic-progression-spreadsheet-changes-when-upd) ; [TrainingPeaks, appliquer un plan](https://help.trainingpeaks.com/hc/en-us/articles/204071974-How-do-I-apply-my-plan) ; [TrainingPeaks, plans dynamiques](https://help.trainingpeaks.com/hc/en-us/articles/204072414-Dynamic-Training-Plans) ; [RP Hypertrophy](https://apps.apple.com/us/app/rp-hypertrophy/id1555614554) ; [Fitbod](https://help.fitbod.me/hc/en-us/articles/360004429814-How-Fitbod-Creates-Your-Workout) ; [Garmin Coach](https://www.garmin.com/en-AU/blog/how-to-use-garmin-coach-training-plans-for-runners/) ; [Runna, séances manquées](https://support.runna.com/en/articles/15012850-how-and-when-to-skip-a-run-managing-missed-sessions-in-your-training-plan) ; [Runna, réalignement](https://support.runna.com/en/articles/10026375-how-to-use-the-plan-realignment-feature) ; [Physitrack, suivi](https://support.physitrack.com/article/376-lesson-3-tracking-client-progress) ; [Physitrack, modification](https://support.physitrack.com/article/295-how-to-add-exercises-to-an-existing-program) ; [MedBridge](https://www.medbridge.com/enterprise/home-exercise-program/).
