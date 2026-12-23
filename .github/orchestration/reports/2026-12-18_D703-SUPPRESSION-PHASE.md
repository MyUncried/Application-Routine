# 2026-12-18 — D703-SUPPRESSION-PHASE

## Identifiant et objectif
« Programme — suppression d'une phase : le programme raccourcit ; choix en fin fixe (D-703) ». Décision de Hermann : « Lorsqu'une phase est supprimée, la phase précédente s'étend d'autant. Il ne faut pas : une phase supprimée devrait raccourcir la durée du programme. »

## Branche et commit de départ
`programmes/lot-5-paliers-20261214`, départ `ec2ca508a`.

## Périmètre demandé
- **Fin libre** : sans question. Les phases suivantes avancent, la fin avance, aucune autre phase ne s'étend.
- **Fin fixe** : feuille d'actions native « Supprimer la phase <nom> ? » avec trois choix :
  - « Allonger <précédente> » ;
  - « Allonger <suivante> » ;
  - « Avancer la fin du programme ».

  Un choix sans objet n'apparaît pas. Pas de bouton Annuler : toucher en dehors annule.
- Source : registre ch. 07, branche de documentation, commit `d18a4e449`.

## Inventaire avant code
- **PRESERVE** :
  - le bouton « Supprimer la phase » de la carte, et le menu contextuel ;
  - l'enregistrement par « Enregistrer » ;
  - les règles d'ajout et de durée, en fin libre et en fin fixe ;
  - les conséquences existantes : échéances de routines repliées (D-698), repos bornés recalés (`snappedRests`), paliers Par phase « Non atteint », routines commencées (D-706) ;
  - la frise et le calendrier ;
  - le refus pour une phase passée ou en cours (M5), et pour la phase unique.
- **CHANGE** : seulement le report de la durée d'une phase supprimée (`removePhase`, nouveau paramètre `carry`), et la confirmation en fin fixe (`deletePhase` dans `ProgramSheetScreen`).
- **FORBIDDEN** : aucune autre règle, aucune nouvelle modale, aucune réécriture de composant.

## Constats
- Avant : la durée de la phase supprimée était rendue à la précédente, ou à la suivante pour la première (P6). À deux phases, la restante couvrait tout le programme (P-5). Le programme ne raccourcissait donc jamais.
- Feuille d'actions sur iOS 26 : le module natif RN (`RCTActionSheetManager`) crée une `UIAlertController`. Sur iPhone, le toucher en dehors ne ferme la feuille que si elle a une action d'annulation. iOS 26 n'affiche pas cette action et la déclenche au toucher en dehors. J'ai donc gardé le mécanisme des autres menus de l'écran (`cancelButtonIndex`). Ce comportement est à vérifier sur l'iPhone (point 153).

## Modifications réalisées
- `phaseMutations.ts` :
  - `PhaseCarry` (`END` / `PREVIOUS` / `NEXT`) ;
  - `removalCarries` donne les choix proposés ;
  - `removePhase(…, carry = "END")` recalcule la durée par `totalled` (somme des phases) ;
  - les repos sont recalés sur la phase qui reçoit la durée : la précédente, ou la suivante pour la première, avec `END`.
- `ProgramSheetScreen.tsx`, `deletePhase` : fin libre → `END` ; fin fixe → `ActionSheetIOS`, ou alerte native hors iOS.
- i18n fr/en : `deleteTitle`, `extendPhase`. « Avancer la fin du programme » existait déjà (`advanceEnd`).

## Preuves et tests
- Domaine, `phaseMutations.test.ts` :
  - fin libre : phase du milieu, première, dernière, et deux phases (la restante garde sa durée et son nom) ;
  - fin fixe : les 3 choix ;
  - choix absents pour la première et la dernière ;
  - échéances de routine repliées sur le programme raccourci.
- Écran, `ProgramScreens.test.tsx` :
  - fin libre : ni feuille ni alerte, fin inchangée après aller-retour ;
  - fin fixe : titre et options de la feuille, toucher en dehors sans effet, chacun des 3 choix, première et dernière phase, enregistrement.
- Les paliers Par phase « Non atteint » après suppression sont couverts par le test existant `RoutineLevelsSheet.test.tsx` (D-705), qui passe.
- Jest ciblé (domaine programmes, importeurs de `phaseMutations` et `ProgramSheetScreen`, `RoutineLevelsSheet`) : **253/253 PASS**.
- `tsc --noEmit` : propre. eslint sur les fichiers modifiés : propre.

## Hypothèses non démontrées
- Le toucher en dehors annule sur iPhone (iOS 26) : à vérifier, point 153.

## Synchronisation documentaire
- Classe **A** sur D-703.
- Aucune formulation contraire dans `docs/`, ni sur cette branche ni sur la branche de documentation.
- Les artefacts BMAD clos qui citent P-5 / P6 ne sont pas rouverts.
- `spec-d703.md` est complétée.

## Hors périmètre
- La suppression d'une phase passée ou en cours reste refusée (M5).
- « Terminer la phase » n'est pas modifiée.

## Vérifications sur iPhone
Elles sont décrites dans le cahier, aux points 152 et 153.

## Fichiers modifiés
- `src/domain/programs/phaseMutations.ts`
- `src/features/programs/ProgramSheetScreen.tsx`
- `frPrograms.ts`, `enPrograms.ts`
- `phaseMutations.test.ts`, `ProgramScreens.test.tsx`
- `spec-d703.md`

## Commit final et état Git
- Code : `bda7d19bd`. Ce rapport est dans le commit suivant, rattaché à `bda7d19bd`.
