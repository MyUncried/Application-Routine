# KODJO — Bornage des routines d'un programme : règles et scénarios

Conception cible, non implémentée. Décision de référence : [D-635](Specifications-fonctionnelles/07%20%E2%80%93%20Registre%20des%20d%C3%A9cisions%20de%20conception.md) (PAL-09, D-633). Le comportement implémenté reste celui de D-564, D-566, D-567, D-576, D-583, D-587 et RM-275 jusqu'au lot d'implémentation.

## 1. Règles actées

| Règle | Contenu | Source |
|---|---|---|
| Bornage strict | Une routine rattachée à un programme ne génère aucune occurrence future hors de la période du programme. Elle peut commencer après le début, finir avant la fin et traverser plusieurs phases. | PAL-09 (principe), D-633 |
| Appartenance | Une routine appartient à zéro ou un programme ; elle appartient au programme, pas à une phase. | D-564, D-628, D-633 |
| Pas de segmentation | Une routine n'est jamais découpée en plusieurs routines. Qui veut garder des séances hors programme les planifie dans une routine indépendante. | Hermann, 10/12/2026 : « Ok pour abandonner la segmentation » |
| Rattachement d'une routine qui déborde | Deux choix : **Ajuster** (bornes ramenées à la période ; occurrences futures hors période retirées, nombre indiqué dans la confirmation) ou **Annuler** (aucune modification). Routine entièrement comprise : rattachement direct. | PAL-09, D-635 |
| Bornes liées au programme | Une borne de routine égale à celle du programme en dépend et la suit quand le programme change ; une date différente est une date propre, inchangée, et une incohérence est signalée. | Principe « recalculer uniquement les liens dépendants ; signaler les incohérences de dates fixes » (document indépendant v1.2, p. 6) ; Hermann, 10/12/2026 : « déjà défini dans le sens que tu proposes » |
| Protection du passé | Jamais : suppression d'une séance réalisée, modification d'une occurrence commencée, réaffectation d'une occurrence historique, recalcul des paliers appliqués, effacement des exceptions de planification. Occurrences futures et rappels recalculés. | D-536, PAL-09 |
| Recouvrements | Détecter et signaler, à la création et à toute modification des dates, de la fréquence ou de la composition : recouvrement de périodes, collision d'occurrences d'une même séance de référence entre routines, exécutions historiques. Ni suppression ni fusion automatiques ; maintien volontaire possible. | PAL-09 |
| Routines qui débordent déjà (données existantes) | La mise à jour ne les modifie pas. Le dialogue « Ajuster les dates » / « Annuler » s'affiche à leur prochaine modification ou à celle du programme. Aucune seconde routine n'est créée. | A-E3, Hermann, 10/12/2026 : « Pour le reste, c'est validé » ; « D635 est juste » |
| Phases et repos | Les phases n'agissent que sur le passage des paliers. Un repos inséré qui prolonge le programme est une modification de la fin du programme et déclenche les mêmes contrôles. | D-633 |

## 2. Matrice des scénarios

Statut : **Acté** (règle arbitrée) ; **Proposé** (découle des règles actées, à valider, voir § 4) ; **Sans objet**.

| ID | Situation et événement | Contrôles, message, options | Objets et occurrences futures | Paliers | Historique et rappels | Statut |
|---|---|---|---|---|---|---|
| B01 | Rattacher une routine entièrement comprise dans la période. | Aucun message. | Routine rattachée, inchangée. | Paliers possibles ensuite. | Inchangé. | Acté |
| B02 | Rattacher une routine qui commence avant le programme. | Occurrences futures antérieures au début comptées ; Ajuster ou Annuler. | Ajuster : début ramené au début du programme (borne liée). | — | Passé intact ; rappels des occurrences retirées supprimés. | Acté |
| B03 | Rattacher une routine qui finit après le programme. | Occurrences futures postérieures comptées ; Ajuster ou Annuler. | Ajuster : fin ramenée à la fin du programme (borne liée). Routine sans fin : idem. | — | Idem B02. | Acté |
| B04 | Rattacher une routine qui déborde des deux côtés. | Les deux débordements comptés séparément dans le message ; Ajuster ou Annuler. | Ajuster : deux bornes ramenées. | — | Idem B02. | Acté |
| B05 | Choix Ajuster. | Confirmation : nombre d'occurrences futures retirées. | Bornes ajustées ; occurrences futures hors période retirées. | — | Passé et occurrences commencées intacts ; rappels retirés. | Acté |
| B06 | Segmentation en deux routines. | — | — | — | — | Sans objet (segmentation abandonnée) |
| B07 | Segmentation en trois routines. | — | — | — | — | Sans objet |
| B08 | Choix Annuler. | — | Aucune modification ; routine non rattachée. | — | — | Acté |
| B09 | Début du programme avancé. | Bornes liées suivies ; contrôle de recouvrement avec les autres routines. | Les routines dont le début est lié au programme commencent plus tôt ; les autres gardent leur date. | — | Rappels créés pour les occurrences ajoutées ; recouvrement signalé. | Acté |
| B10 | Début du programme retardé. | Occurrences futures avant le nouveau début comptées ; confirmation de la modification, ou annulation. | Bornes ramenées au nouveau début ; occurrences futures hors période retirées. | — | Passé intact ; rappels retirés. | Proposé (O1) |
| B11 | Fin du programme avancée. | Occurrences futures après la nouvelle fin comptées ; confirmation ou annulation. | Bornes ramenées à la nouvelle fin ; occurrences futures retirées. | Paliers non atteints conservés sur la routine. | Idem B10. | Proposé (O1) |
| B12 | Fin du programme retardée. | Bornes liées suivies ; incohérences des dates propres signalées ; contrôle de recouvrement. | Seules les routines dont la fin est liée au programme sont prolongées. | Inchangés. | Rappels créés pour les occurrences ajoutées. | Acté |
| B13 | Bornes d'une routine rattachée modifiées (début ou fin, avancés ou retardés). | À l'intérieur de la période : mécanisme existant (D-536). | Sélecteurs de dates bornés par la période, comme à la création (D-576) : aucun débordement possible. | Paliers passés intacts (PAL-10). | Passé intact. | Proposé (O2) |
| B14 | Recouvrement de périodes sans collision d'occurrences. | Signalement informatif. | Aucune modification. | — | — | Acté (seuil O3) |
| B15 | Collision effective avec une autre routine (même séance de référence). | Signalement des occurrences en collision ; ajuster ou garder. | Aucune suppression ni fusion automatique. | — | Exécutions historiques distinguées. | Acté (seuil O3) |
| B16 | Maintien volontaire de deux occurrences identiques. | Choix « Garder les deux » mémorisé pour ces occurrences. | Les deux occurrences restent. | — | — | Acté |
| B17 | Modification de bornes avec occurrences passées. | — | Seules les occurrences futures sont recalculées. | Paliers appliqués conservés. | Passé intact, attribution inchangée. | Acté |
| B18 | Modification de bornes avec une occurrence commencée. | — | L'occurrence commencée reste telle quelle, même hors nouvelle période. | Prescription inchangée. | Intact. | Acté |
| B19 | Programme prolongé par l'insertion d'un repos. | Comme B12. | Comme B12. | Passages de palier décalés selon l'intégration du repos (D-633). | Rappels recalculés. | Acté |
| B20 | Modification de bornes sur une routine dotée de paliers. | Palier en cours et paliers restants identifiés. | Occurrences futures retirées ; paliers non atteints conservés. | Pas de recalcul rétroactif. | Paliers appliqués intacts. | Acté |
| B21 | Rattacher une routine sans aucune date dans la période. | Message « Aucune séance de cette routine ne tombe dans le programme », choix « Modifier les dates » ou « Annuler ». « Modifier les dates » ouvre la planification de la routine, dates bornées par le programme ; à l'enregistrement, la routine est rattachée. | Routine rattachée avec ses nouvelles dates. | — | Passé intact ; rappels recalculés. | Acté |
| B22 | Modification de fréquence créant une collision. | Contrôle de recouvrement. | Comme B15. | — | — | Acté (seuil O3) |
| B23 | Modification de composition créant une collision. | Contrôle de recouvrement. | Comme B15. | — | — | Acté (seuil O3) |
| B24 | Détacher une routine de son programme. | Confirmation. | Routine indépendante ; dates inchangées ; bornes liées deviennent des dates propres. | Paliers conservés, palier en cours inchangé ; un passage « à la transition de phase » devient manuel. | Exécutions passées restent attribuées au programme (D-574). | Acté |

## 3. Dispositions remplacées pour la cible

- D-564 : une routine rattachée n'a plus d'occurrences « sans programme » hors période.
- D-566 et D-587 : plus de choix « Les garder dans le calendrier ».
- D-567 : l'extension au-delà du programme n'est plus possible.
- D-576, complément « fin non bornée en modification » : la fin reste bornée.
- D-583 : tous les créneaux futurs de la routine sont dans la période.
- RM-275, DSF Plan (« Sans programme » pour une routine rattachée), chapitre 04 (avertissement « hors période ») : remplacés par le dialogue Ajuster / Annuler.
- PAL-09 (document indépendant) : la segmentation et ses scénarios S08 et S09 sont abandonnés.

Annotations datées dans chaque document ; textes d'origine conservés.

## 4. Points à valider

| ID | Question | Proposition | Pourquoi |
|---|---|---|---|
| O1 | Programme raccourci qui exclut des occurrences futures (B10, B11) | Confirmation avec le nombre d'occurrences retirées, ou annulation de la modification. | Même logique qu'au rattachement ; pas de suppression silencieuse. |
| O2 | Modifier une routine au-delà du programme (B13) | Dates bornées dans l'écran de planification. | Le débordement devient impossible : aucun dialogue nécessaire. |
| O3 | Seuil de collision | Même séance de référence, même jour. | L'heure change souvent sans qu'il s'agisse d'un doublon voulu. |
| O6 | Libellés | « Ajuster les dates » / « Annuler ». | Verbe d'action, cohérent avec les dialogues existants. |

## 5. Impacts Figma (non modifiés)

| Écran | Impact |
|---|---|
| PROG 5 Détail — planification hors période (12848:46839) | Ancien modèle (routine hors période) : à retirer, ou à transformer en dialogue Ajuster / Annuler. |
| P-Planifier une séance — Choix du programme (13092:50055), modale « Rattacher un programme » | Déclencheur du rattachement : dialogue Ajuster / Annuler quand la routine déborde. |
| PROG 16 à 19, bouton « + » « Ajouter une routine existante » | Même dialogue. |
| Zone de contexte des écrans PROG (Début, Durée, Fin) | Raccourcir le programme : confirmation des occurrences retirées (O1). |
| P-Calendrier — Plan (12983:19, 13005:14584, 13005:14750) | Une routine rattachée ne figure plus sous « Sans programme ». |
| Dialogue de recouvrement | À dessiner sur le modèle des fenêtres existantes de la planification (signaler, garder ou ajuster). |
