# KODJO — Calendrier d'un programme : repos, phases et transitions

Conception cible, non implémentée. Décisions de référence : D-630, D-631, D-632, D-633, D-668 et D-669 ([registre](Specifications-fonctionnelles/07%20%E2%80%93%20Registre%20des%20d%C3%A9cisions%20de%20conception.md)). Ce document répond aux constats B03 et B04 de la [revue indépendante du 10/12/2026](../.github/orchestration/reports/2026-12-10_PROGRAMMES-PHASES-PALIERS-REVUE-INDEPENDANTE.md).

Il distingue :
- **Acté** : la règle découle directement d'une décision ;
- **Proposé** : la règle complète une décision là où elle ne tranche pas. [Les propositions P1 à P9 ont été validées par Hermann le 10/12/2026 (D-670) ; elles ont valeur de règle actée.]

Aucune règle de ce document ne modifie le comportement livré.

## 1. Définitions

| Terme | Définition | Statut |
|---|---|---|
| Début S, fin E | Dates du programme, bornes incluses. | Acté |
| Durée prescrite L | Nombre de jours saisi dans « Durée ». En repos intégré, L = nombre de jours du calendrier de S à E. En repos inséré, L = nombre de **jours d'entraînement** ; E est calculée. | Acté (D-633 : « intégré : date de fin inchangée » ; « inséré : jours d'entraînement préservés, date de fin reportée ») ; affichage proposé (P1) |
| Repos périodique | Durée r jours, cadence c jours (c = X jours, ou 7 × N semaines). Contrainte : 1 ≤ r < c. | Acté (D-633, D-669 A02) |
| Jour de repos | [Précisé le 11/12/2026 par D-674 : vaut pour les séances générées ; une séance placée ou modifiée à la main reste possible un jour de repos.] Jour sans occurrence ni rappel des routines du programme (D-630). | Acté |
| Jour actif | Tout jour du programme qui n'est pas un jour de repos. | Acté |
| Période | Glissante : N jours, comptés depuis S. Calendaire : semaine du calendrier de l'appareil ; la première et la dernière peuvent être partielles. | Acté (D-632, D-633, D-669 A06) |

## 2. Placement des repos

**Règle commune (actée, D-630, D-633, D-669 A02).** [Précisé le 12/12/2026 par D-690 : la date du premier repos F est choisie par l'utilisateur, par défaut S + c − r ; le k-ième repos (k ≥ 0) occupe les jours F + k·c à F + k·c + r − 1 ; les repos sont calés sur F, un changement de début ne les déplace pas ; une date de dernier repos facultative arrête la série : seuls les repos qui commencent au plus tard ce jour-là sont placés. ; repos calés sur les périodes (fin ou début de période, toutes les N périodes) : derniers ou premiers r jours de chaque N-ième période, premier repos dans la N-ième période.] Les repos se placent sur le calendrier, comptés depuis le début du programme. Le k-ième repos occupe les r **derniers jours** du k-ième intervalle de c jours, c'est-à-dire les jours S + k·c − r à S + k·c − 1. Le premier repos se trouve donc à la fin du premier intervalle. La position des repos est la même en intégré et en inséré : seule la fin du programme diffère.

**Intégré (actée).** Le calcul s'arrête à E. Un repos qui commence avant E et la dépasse est tronqué à E. Ce dernier point est **proposé (P2)**.

**Inséré (actée).** Les jours sont parcourus depuis S jusqu'à atteindre L jours actifs ; E est le jour du L-ième jour actif. Aucun repos n'est ajouté après le dernier jour actif.

**Calendaire + inséré (actée, D-632 ; règle d'alignement A03).** La durée du repos est un multiple de 7 jours. Un repos inséré décale donc les jours suivants d'un nombre entier de semaines. Chaque période garde ses 7 jours actifs, qui couvrent chacun des jours de la semaine dans l'ordre, et les phases restent alignées sur les semaines du calendrier, même si une période est coupée par un repos.

### Exemples datés (calculés)

| ID | Réglage | Résultat |
|---|---|---|
| E1 | Début mar. 15/09/2026, 6 semaines (42 j), repos 2 j tous les 10 j, intégré | Repos 23–24/09, 03–04/10, 13–14/10, 23–24/10 ; fin lun. 26/10 ; 34 jours actifs. Le premier repos suit 8 jours actifs (frise Figma). |
| E2 | Début lun. 14/09/2026, 10 semaines, repos 1 semaine toutes les 5 semaines | Repos 12–18/10 et 16–22/11 (semaines 5 et 10). Intégré : fin dim. 22/11, 8 semaines actives + 2 de repos = 10 (exemple D-631 A). Inséré : fin dim. 06/12, 10 semaines actives + 2 de repos = 12 (exemple D-631 B). |
| E3 | Début mar. 15/09/2026, 10 jours d'entraînement, repos 2 j tous les 5 j, inséré | Repos 18–19/09, 23–24/09, 28–29/09 ; fin mer. 30/09 ; 16 jours au total, se terminant par un jour actif (cas de la revue, B03 point 3). |
| E4 | Début lun. 14/09/2026, calendaire, 2 semaines d'entraînement, repos 7 j tous les 10 j, inséré (C07) | Repos 17–23/09, 27/09–03/10, 07–13/10, 17–23/10 ; fin dim. 25/10. Réglage permis mais peu utile (3 jours actifs pour 7 de repos) ; l'alignement sur la semaine est conservé. |

## 3. Phases

| Règle | Contenu | Statut |
|---|---|---|
| Durée d'une phase | Un nombre entier de périodes. En inséré, les jours de repos ne consomment pas la durée de la phase : la phase compte des jours actifs. En intégré, ils la consomment. | Acté (D-632, D-633) |
| Repos à une transition | Intégré : le repos appartient à la phase qui commence ; sa première séance suit le repos. Inséré : le repos se place entre les deux phases, sans bande ; la phase suivante commence juste après. [Précisé le 12/12/2026 : sur la frise au jour, le cadre d'une phase couvre ses jours calendaires, repos compris ; le repos inséré à une transition laisse un écart entre les deux cadres.] | Acté (D-633) |
| Transition de phase | Premier jour de la phase suivante. La reprise de la même phase après un repos n'est pas une transition. | Acté (D-629, D-630, D-668) |
| Fraction finale | Si les périodes des phases ne remplissent pas le programme, la dernière phase est étendue jusqu'à E. La fraction est calculée et affichée (« 2 sem. + 1 j ») ; elle ne se saisit pas dans la roue. | Acté (D-633) ; non éditable : proposé (P3) |
| Fraction initiale (calendaire) | Un début en milieu de semaine crée une première période partielle. Elle est rattachée à la première phase comme une fraction (« + 5 j »), sans compter comme une période saisie. | Période partielle permise : acté (D-669 A06) ; rattachement : proposé (P4) |
| Dépassement | Si les phases dépassent le programme, le dépassement est signalé avec « prolonger le programme » ou « réduire une phase », sans ajustement automatique. | Acté (D-633) |

## 4. Mutations de phase

| ID | Opération | Préconditions et résultat | Statut |
|---|---|---|---|
| M1 | Premier ajout | Crée deux phases. [Remplacé le 12/12/2026 par D-691 : coupe la phase unique au milieu ; elle garde son nom et la moitié supérieure.] Coupure au milieu, arrondie à la période ; la première reçoit la moitié supérieure. Désactivé si le programme compte moins de 2 périodes complètes, avec une invitation à allonger le programme. | Deux phases et désactivation : acté (D-633, D-669 A05) ; moitié supérieure : proposé (P5) |
| M2 | Ajouts suivants | Nouvelle phase à la fin, prise sur la précédente : elle reçoit la moitié inférieure des périodes de la phase précédente. Désactivé si la phase précédente n'a qu'une période. | Prise sur la précédente : acté (D-633) ; moitié inférieure et désactivation : proposé (P5) |
| M3 | Supprimer une phase future (trois phases ou plus) | Sa durée est rendue à la phase précédente ; à la phase suivante si c'est la première. Prend effet à l'enregistrement. | Proposé (P6) |
| M4 | Supprimer quand il reste deux phases | Retour à « Sans phase » ; [Remplacé le 12/12/2026 par D-691 : la phase restante couvre le programme et garde son nom ;] les paliers « À la transition de phase » passent en Manuel, avec un message. | Acté (D-633, D-669 A10) |
| M5 | Phase passée ou en cours | Pas de suppression. Une phase passée reste dans l'historique. La phase en cours se termine par « Terminer la phase ». | Proposé (P6) |
| M6 | Allonger ou raccourcir une phase | Phase suivie d'une autre phase : l'utilisateur choisit. Allonger : « Repousser le programme » (phases suivantes décalées, fin reportée) ou « Réduire la phase suivante » (fin inchangée ; grisé si la phase suivante ne peut pas céder assez, elle garde au moins une période). Raccourcir : « Avancer la fin du programme » ou « Allonger la phase suivante ». Dernière phase : pas de question, la fin du programme suit. Une échéance ferme n'est jamais déplacée : l'option qui la déplace est grisée et le conflit expliqué (D-669 A01). Les dates propres des routines ne bougent pas ; les bornes liées suivent (D-635). | Acté (D-670, D-635, D-669 A01) |
| M7 | Terminer la phase | Calendaire : fin à la fin de la semaine en cours. Glissant : la phase se termine aujourd'hui et la suivante commence demain ; les séances du jour restent dans la phase terminée. Confirmation courte. Avec un brouillon non enregistré, Enregistrer ou Annuler d'abord. Même choix que pour raccourcir (M6) : « Avancer la fin du programme » ou « Allonger la phase suivante », dans la même fenêtre que la confirmation. | Acté (D-633, D-669 A07, D-670) ; glissant : P7 validé |
| M8 | Changer de mode (glissant ou calendaire) | Interdit dès qu'une occurrence du programme est passée ou commencée. | Acté (D-633) |

## 5. Modifications en cours de programme

| Règle | Contenu | Statut |
|---|---|---|
| Ancrage | Tout repos, même ajouté en cours de programme, se compte depuis S. | Acté (D-633) |
| Prospectif | Ajouter, modifier ou supprimer un repos ne change que les jours à partir de demain. [Précisé le 13/12/2026 par D-693 : la structure (phases, périodes, repos) s'applique immédiatement, alignée sur les périodes ; seules les séances du jour restent inchangées.] Le passé, la journée en cours et les occurrences commencées sont intacts ; les occurrences futures et les rappels sont recalculés. | Prospectif et passé protégé : acté (D-536, D-630) ; « à partir de demain » : proposé (P8) |
| Échéance ferme | Un réglage qui reporte E (inséré, phase allongée) au-delà d'une échéance ferme est signalé, jamais appliqué silencieusement. | Acté (D-669 A01) |
| Unités | Semaines vers jours : conversion exacte (× 7). Jours vers semaines : proposé seulement si la valeur est un multiple de 7 ; sinon la valeur reste en jours. Jamais d'arrondi silencieux. | Proposé (P9), conforme à la revue B03 point 6 |

## 6. Paliers et repos (rappel)

| Règle | Statut |
|---|---|
| « À la transition de phase » : un passage par transition réelle, aucun à la seule sortie d'un repos ; dernier palier conservé. | Acté (D-668) |
| Palier en durée : le temps s'écoule pendant un repos intégré et il est suspendu pendant un repos inséré. Un passage qui échoit pendant un repos s'applique au premier jour actif suivant. | Acté (D-669 A04) |
| Palier « après N » : compte les créneaux complétés ; aucun créneau pendant un repos. [Précisé le 11/12/2026 par D-674 : un créneau placé à la main un jour de repos et complété compte.] | Acté (D-669 A09) |

## 7. Propositions P1 à P9 — validées le 10/12/2026 (D-670)

| ID | Proposition (validée) | Raison |
|---|---|---|
| P1 | En inséré, « Durée » affiche la durée d'entraînement prescrite et « Fin » la date calculée ; la conséquence entre parenthèses indique les jours de repos ajoutés. [Remplacé le 22/12/2026 (D-702) : « Durée » = Début → Fin, repos compris, ligne grise « dont N de repos ».] | Reprend l'exemple D-631 B (10 semaines prescrites, fin à 12 semaines). |
| P2 | En intégré, un repos qui dépasse la fin du programme est tronqué. | Pas de prolongement implicite en intégré (revue B03 point 2). |
| P3 | La fraction finale d'une phase est calculée, non saisissable. | Une phase porte un nombre entier de périodes (D-632). |
| P4 | La première semaine partielle en calendaire est une fraction de la première phase. | Symétrie avec la fraction finale (D-633). |
| P5 | Premier ajout : la première phase reçoit la moitié supérieure ; ajout suivant : la nouvelle phase reçoit la moitié inférieure de la précédente, au moins une période. | Règle déterministe pour « au milieu, arrondie » et « prise sur la précédente ». |
| P6 | Une phase future supprimée rend sa durée à la précédente (ou à la suivante si elle est la première) ; les phases passées et en cours ne se suppriment pas. | Protection de l'historique (D-536). |
| P7 | En glissant, « Terminer la phase » prend effet ce soir : la phase suivante commence demain. | Les séances du jour gardent leur prescription. |
| P8 | Une modification de repos s'applique à partir de demain. [Précisé le 13/12/2026 par D-693 : la structure (phases, périodes, repos) s'applique immédiatement, alignée sur les périodes ; seules les séances du jour restent inchangées.] | Aucune séance du jour n'est retirée ni ajoutée. |
| P9 | Passer de jours à semaines n'est proposé que pour un multiple de 7. | Aucun arrondi silencieux. |

## 8. Scénarios de recette couverts

C02 à C10 de la revue : M1 et M2 (C02, C03), fraction et première période (C04), compatibilité et changement de mode (C05, M8), E1 (C06), E4 (C07), repos à une transition (C08, § 3), modification en cours (C09, § 5) et « Terminer la phase » (C10, M7). C11 : échéance ferme (§ 5). C14 et C15 : § 6.
