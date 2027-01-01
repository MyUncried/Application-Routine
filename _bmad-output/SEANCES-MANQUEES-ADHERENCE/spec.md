# Séances manquées déplacées dans l'écran Adhérence — lot du 01/01/2027

## Demande de Hermann (01/01/2027, recopiée textuellement)

> Séances manquées déplacées dans l'écran Adhérence (Hermann, 01/01/2027, D-721, D-728, DSF § 5 et § 10 ; Figma « Programme · Suivi — Adhérence (proposition) » et « — Programme (proposition) »). Classe B.
> 1. Écran Programme : supprimer la carte « N SÉANCES MANQUÉES ». À sa place (sous Cumul à ce jour), carte « PAR ROUTINE » en lecture seule. Une ligne par routine : nom, « réalisées / planifiées » sur tout le programme (ex. « 1 / 6 »), barre 4 pt : réalisées bleu, manquées orange, à venir gris. Pas de taux, pas de chevron, pas d'action. Routines dont tous les créneaux sont passés et réalisés : ligne repliée « N routines terminées ⌄ ». Mention « Séances réalisées, manquées et à venir, sur tout le programme ».
> 2. Écran Adhérence, carte Par routine : sous la ligne de chaque routine, dans le même cadre, une ligne par créneau manqué de cette routine, en retrait de 12, séparée par un filet. À gauche : date prévue (12), dessous « N jours de retard » (11, orange texte). À droite : « Ignorer » (gris), « Replanifier », « Faire maintenant » (12 Semi Bold, bleu). La séance la plus en retard en premier. Un créneau replanifié non réalisé : « Replanifiée · <date> » (gris) et « Modifier » seul (comportements du prompt précédent).
> 3. « Faire maintenant » lance la séance. Elle est enregistrée comme séance replanifiée aujourd'hui, liée au créneau (replacesSlot) ; une fois réalisée, elle compte à la place du créneau manqué.
> 4. Verdict : le lien « N séances manquées à traiter → » (manquées ni ignorées ni replanifiées) fait défiler l'écran jusqu'à la carte Par routine.
> PRESERVE : règles et taux de l'Adhérence, recommandation en pied de Par routine, « Ignorer » = toujours compté comme manquée.
> Recette iPhone : « Faire maintenant » lance la séance, puis la ligne disparaît une fois la séance terminée ; l'écran Programme n'a plus d'action sur les séances manquées.
> Pas de test de migration, pas de contrôle du rendu.

## Synchronisation code / documentation

- **Classe B** (évolution validée). Sources normatives déjà mises à jour par l'autre session sur `docs/programmes-paliers-reconciliation-20261210` (non fusionnée ici) : DSF « Tableau de bord d'un programme » § 5 et § 10 (commits `c56e76691`, `8ece4e449`), registre ch. 07 (D-721, D-728).
- **Préparé, non appliqué** : `registre-lien-verdict.patch` — la ligne « Revue du 01/01/2027 » du registre envoie encore le lien du verdict « vers la carte Séances manquées de l'écran Programme » ; le patch la remplace par le défilement jusqu'à la carte Par routine (ancien texte conservé entre crochets). `git apply --cached --check` vérifié sur un index temporaire de la branche docs.

## Décisions de la même revue du 01/01/2027 mises en œuvre avec ce lot

Le lien du point 4 n'avait pas d'emplacement dans le code : le verdict en tête n'existait pas. Mis en œuvre d'après la DSF § 10 (revue de Hermann du 01/01/2027, registre) et Figma « 00 · Verdict » :
- verdict toujours présent au-dessus des autres cartes, icône de suggestion ; « À corriger : » + constat + « Voir <cartes concernées>. » quand une règle des pieds d'action (D-728) est déclenchée ; sinon « Rien à corriger : » + la raison ;
- lignes de routine de la carte Par routine (Adhérence) sans chevron ni navigation (même revue).

## Interprétations (non tranchées par la demande, la DSF ni Figma)

- Formulations du verdict hors des deux exemples de la DSF : routine et jour de routines différentes (deux phrases, celle du pied d'action de chaque carte) ; baisse sur 2 semaines (phrase du pied d'action) ; « Rien à corriger » quand une routine et un jour sont sous 80 % à des taux différents (« Mobilité est à 75 % et le vendredi à 0 %, mais pour une seule séance manquée. ») ; aucune séance échue (« aucune séance prévue n'est encore passée. »).
- « À traiter » : une séance replanifiée à son tour manquée revient « en retard » (D-721) ; elle compte de nouveau parmi les séances à traiter.
- Ordre des lignes de la carte Par routine de l'écran Programme : le plus de séances prévues d'abord, puis le nom (Figma : 14, 12, 6).
- « N routines terminées » replié par défaut, même si toutes les routines sont terminées (la demande ne reprend pas la règle « dépliée d'office » de l'Adhérence).
- « Faire maintenant » sur un créneau dont la séance replanifiée est à son tour manquée : cette même séance est déplacée à maintenant (aucune autre créée, règle « pas de doublon » de D-721).
- Programme terminé : créneaux manqués en lecture, date seule, sans action (règle du 28/12/2026 reprise de l'ancienne carte).
- Lignes de la carte Par routine de l'Adhérence : ratio « (r/p) » à côté du taux conservé (décision du 30/12/2026) ; Figma le montre encore sous le nom.

## Réponses de Hermann (01/01/2027)

- Formulations du verdict hors des exemples de la DSF : « oui pour l'instant » (validées provisoirement).
- Séance replanifiée à son tour manquée comptée de nouveau parmi « à traiter » : « oui ».
