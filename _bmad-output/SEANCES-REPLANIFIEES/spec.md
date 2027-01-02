# Séances manquées replanifiées — D-721, DSF § 5 (01/01/2027)

## Demande de Hermann (texte exact, 01/01/2027)

> Séances manquées replanifiées (Hermann, 01/01/2027, D-721, DSF § 5 ; Figma « P-Planifier une séance — Séances replanifiées (proposition) »). Classe B.
> 1. « Replanifier » : Planifier s'ouvre avec la date d'aujourd'hui sélectionnée ; le calendrier de la ligne Début s'ouvre sur le mois de la date prévue du créneau manqué, cette date marquée en rouge.
> 2. Carte Séances manquées, créneau déjà replanifié mais pas encore réalisé : « N jours de retard » est remplacé par « Replanifiée · jeu. 7 janv. » ; « Ignorer » est retiré ; « Replanifier » devient « Modifier ». On ne peut plus créer de doublon. La ligne disparaît quand la séance est réalisée. Si la séance replanifiée est à son tour manquée, la ligne revient en retard et « Replanifier » modifie cette même séance.
> 3. « Modifier » ouvre la fenêtre Planifier de la routine d'origine. Cadre « Séances replanifiées » entre « Séance par créneau » et « Paliers », affiché s'il existe au moins une séance replanifiée non réalisée. Une ligne par séance : « Remplace le <date prévue> » à gauche, date et heure à droite en bleu, touchables séparément comme la ligne Début (calendrier déplié dans la ligne, roulette, pas de modale). Balayer la ligne vers la gauche (geste iOS) la supprime : le créneau redevient manqué.
> 4. Vue Routines : les routines ponctuelles créées par « Replanifier » (replacesSlot) n'ont plus de carte. Rien n'est ajouté sur la carte de la routine d'origine.
> PRESERVE : liaison replacesSlot, règle « réalisée = compte à la place du créneau », « Ignorer » pour les manquées non replanifiées.
> Recette iPhone : replanifier une manquée → statut « Replanifiée » et « Modifier » ; changer la date depuis la fenêtre de la routine ; supprimer la séance replanifiée → la manquée revient.
> Pas de test de migration, pas de contrôle du rendu.

## Réalisation

| Point | Code |
|---|---|
| 1 | `PlanningScreen` (ligne Début, mode `replaces`) → `MarkedDateCalendar` : `UICalendarView` du module local `modules/kodjo-calendar` — sélection = date du formulaire (aujourd'hui), `visibleDate` et `markedDate` = date du créneau manqué, marque `colors.danger`, borne basse = aujourd'hui. Module absent : `DateCalendar` inchangé. |
| 2 | `programDashboard.ts` (`MissedSession.replacement`, calculé par `pendingReplacementsOf`) ; `ProgramDashboardScreen` : texte « Replanifiée · <jour court> <date> », « Ignorer » masqué, « Modifier » ; replanifiée à son tour manquée : « N jours de retard », « Ignorer », « Replanifier ». Les deux actions d'un créneau déjà replanifié ouvrent `/planning?routineId=<routine d'origine>` (aucune nouvelle séance). |
| 3 | `ReplannedSessionsSection` (dans `PlanningScreen`, entre la grille et Paliers/Rappel) ; `PlanningService.pendingReplacements`, `moveReplacement`, `deleteRoutine` ; rangée `SwipeActionsRow` (geste natif partagé), action « Supprimer ». |
| 4 | `JournalScreen` : routines `replacesSlot` retirées de la liste (cartes, compteurs, filtres). |

PRESERVE vérifié : `replacesSlot` et `periodItemsOf` inchangés (la séance déplacée garde sa liaison ; test `seancesReplanifiees.d721`) ; « Ignorer » inchangé pour les manquées non replanifiées (test existant du 29/12 vert).

## Choix techniques

- Changements de la séance replanifiée (date, heure, suppression) enregistrés aussitôt : c'est une routine distincte de la routine affichée, et la fenêtre de la routine d'origine peut être en consultation seule (routine terminée, sans coche).
- `modules/kodjo-calendar` (Swift) : propriétés `markedDate`, `markedColor`, `minimumDate` ajoutées — **nouvelle compilation de l'application nécessaire** pour la marque rouge et la borne ; une application construite avant garde le mois d'ouverture (propriété `visibleDate` existante), la date antérieure touchée y est refusée en JavaScript.

## Synchronisation code / documentation

Classe **B** (évolution validée). Sources normatives déjà mises à jour par l'autre session sur `docs/programmes-paliers-reconciliation-20261210` (commits `5b46c2111`, `c914c666d` : DSF tableau de bord § 5, registre ch. 07 D-721) ; branche non fusionnée dans l'intégration — aucun patch à préparer ici, rien d'appliqué.

## Réponses de Hermann (01/01/2027)

- Enregistrement immédiat d'une date, d'une heure ou d'une suppression dans le cadre « Séances replanifiées » (la croix ne l'annule pas) : « replanification, changement de date / heure : ok ».
- Séance replanifiée à son tour manquée : garder « Ignorer » à côté de « Replanifier » : « oui ».
- Aucun changement de code : les deux réponses confirment le comportement livré.

## Séances replanifiées sur la frise du programme (Hermann, 02/01/2027) — classe B

Question posée : « Comment veux-tu voir les séances replanifiées sur la frise du programme ? » (sur la ligne de leur routine d'origine, avec un repère ; pas du tout ; comme maintenant, une ligne chacune).

Réponses textuelles de Hermann : « Sur la ligne de leur routine d'origine, avec quel repère ? », puis « 1 » pour : « Point bleu (je te le recommande) : un point bleu au jour où la séance a été replanifiée, à la place du point gris. Ça se lit d'un coup d'œil, sans rien ajouter. » — « Dans les trois cas, la ligne à part et la capsule disparaissent. »

Mise en œuvre (frise de « Modifier le programme » seulement) :
- la routine ponctuelle créée par « Replanifier » (D-721, `replacesSlot`) n'a plus de ligne ni de barre sur la frise ;
- sa séance est un point bleu KODJO, de la taille des points gris d'occurrence, dans la bande des points de la routine d'origine, au jour replanifié ; un point gris du même jour est remplacé ; le point est posé même hors de la barre d'origine ;
- routine d'origine absente du programme : la routine ponctuelle garde sa ligne (cas non tranché, comportement antérieur conservé) ;
- comptes, paliers, sélection, vues liste, tableau et calendrier : inchangés (les vues liste et tableau agrègent par exercice, le calendrier par jour : aucune n'affiche de ligne par routine).

Documentation **préparée, non appliquée** (DSF « Tableau de bord d'un programme » / frise, registre ch. 07 D-721, branche `docs/programmes-paliers-reconciliation-20261210`) — phrase à ajouter à D-721 : « Frise du programme (Hermann, 02/01/2027) : une séance replanifiée s'affiche par un point bleu sur la ligne de sa routine d'origine, au jour replanifié, à la place du point gris ; elle n'a pas de ligne à part. »

## Calendrier de « Replanifier » — retour au format de la ligne Début (Hermann, 02/01/2027, test 964)

Classe B. Texte de Hermann : « C'est la première fois que je vois ce format, je n'en veux pas. Remets le format précédent, et débrouille-toi pour que les lignes soient resserré telles qu'elles elles étaient avant, et si possible afficher le bouton rouge. » ; « Dans ce format, aucune des proportions n'est respectée, tu ne peux pas me proposer ce genre de format sans prévenir à l'avance. »

- Le calendrier de la ligne Début de « Replanifier » est celui de Planifier (même format, mêmes dimensions, lignes resserrées).
- [Remplacé : « le calendrier de la ligne Début s'ouvre sur le mois de la date prévue du créneau manqué, cette date marquée en rouge » (01/01/2027). Le calendrier de Planifier s'ouvre sur le mois de la date sélectionnée (aujourd'hui) et ne marque aucune autre date ; le point rouge n'est pas possible dans ce format.]

- Hermann, 02/01/2027, réponse « Option 1. » à la proposition : « la date manquée écrite en rouge, juste au-dessus du calendrier. Une petite ligne « Séance manquée le ven. 20 nov. » s'afficherait dans le tiroir de la ligne Début, entre « À une date / À une échéance » et le calendrier. » — ligne rouge « Séance manquée le <jour abrégé> <jour> <mois abrégé> » au-dessus du calendrier de Début ; calendrier inchangé, ouvert sur le mois d'aujourd'hui.
