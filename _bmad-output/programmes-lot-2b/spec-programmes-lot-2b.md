# Programmes — lot 2b : recouvrements et collisions (spec BMAD)

- **Plan directeur approuvé** : PR #475, commit `ee597b0c3`, § « Lot 2b — Recouvrements (B14 à B16, B22, B23, O3) », table des lots (ligne 2b), § Migration / données (ligne 2b), matrice de couverture « B14–B16, B22, B23 ».
- **Sources normatives** : `docs/KODJO-Programme-bornage-routines-2026-12-10.md` (B09, B12 « contrôle de recouvrement » ; B14, B15, B16, B22, B23 ; O3 « Même séance de référence, même jour » ; point de conception « Dialogue de recouvrement : À dessiner sur le modèle des fenêtres existantes de la planification (signaler, garder ou ajuster) ») ; D-669 A11.
- **Branche** : `programmes/lot-2b-recouvrements-20261212`, empilée sur le lot 2 (`103f8d1f9`). Pas de fusion dans `main`, pas de fusion des branches de documentation.

## Arbitrages de Hermann (12/12/2026, réponses aux questions posées avant le code)

Recopiés textuellement (choix proposés, réponse retenue) :

1. **B14, portée** — « Même séance seulement (Recommandé) » : « Signaler uniquement si les deux routines utilisent une même séance (ex. « Gainage » dans les deux), à des jours différents. Deux routines aux séances différentes ne déclenchent rien. »
2. **B14, forme** — « Snackbar 2 s (Recommandé) » : « Après l'enregistrement, message noir temporaire (comme le changement de nom d'un parcours) : « Chevauche « Genou » sans séance en double ». Rien à toucher. »
3. **B15, seconde action** — « Modifier (Recommandé) » : « « Modifier » ferme la fenêtre et laisse la planification ouverte pour changer les dates ou les séances ; rien n'est enregistré. La fenêtre liste les dates en double (« 3 séances en double avec « Genou » : 14, 21, 28 janv. ») ».

Consigne de Hermann du 12/12/2026 : « je vais me coucher, s'il y a d'autres arbitrages, fait un choix et présente les moi à l'issue du développement ». Les choix faits sans lui sont listés plus bas (« Choix faits pendant le développement »).

## Stories

### S1 — Détection (domaine pur, `src/domain/planning/collisions.ts`)
- Collision effective (B15, O3) : occurrence à venir, non commencée, de la routine examinée et d'une autre routine, même séance jouée (active), même jour ; l'heure n'entre pas en compte.
- Recouvrement informatif (B14, arbitrage 1) : même séance à venir dans les deux routines sur une période commune, jamais le même jour.
- Historique : occurrences passées ou commencées jamais présentées.
- Paire gardée (B16) : identité `séance | jour | routine@clé | routine@clé` (ordre stable), indépendante du côté examiné ; une paire gardée n'est plus présentée, ni comme recouvrement ; elle tombe d'elle-même si une occurrence change de jour, de séance ou d'heure d'origine (la paire n'est plus la même).
- Routines archivées exclues. Jamais de suppression ni de fusion.

### S2 — Mémorisation « Garder les deux » (migration 051)
- Table `routine_collision_acceptances` (`pair_id` clé primaire, séance, jour, les deux occurrences, date d'acceptation), sans clé étrangère.
- Inventaire T4 du 12/12/2026 : `main` en 45 ; 046–049 (Formats) et 050 (lot 1) sur la branche de recette ; aucune migration au-delà de 50 sur les branches distantes → **051**.

### S3 — Planification (création, modification de dates, fréquence, composition ; B22, B23)
- À l'enregistrement d'une routine créée ou modifiée, après les confirmations existantes (D-536, « Ajuster les dates ») : collisions → fenêtre « N séances en double avec « nom » », dates en message, « Garder les deux » (bleu) / « Modifier » (arbitrage 3) ; aucune collision mais recouvrement → snackbar de 2 s sur l'écran qui reprend le focus (arbitrage 2).
- « Garder les deux » : écriture, puis paires mémorisées (identité définitive d'une routine créée).

### S4 — Période du programme étendue (B09, B12)
- À la coche de la modale du programme : collisions créées par les bornes liées qui suivent la nouvelle période → même fenêtre ; « Garder les deux » mémorise et poursuit (confirmation « N créneaux seront supprimés » éventuelle, puis écriture) ; « Modifier » ferme la fenêtre, rien n'est écrit.

## Choix faits pendant le développement (à présenter à Hermann)

| # | Choix | Raison | Classe |
|---|---|---|---|
| C1 | Libellés : « 1 séance en double avec « X » », « N séances en double avec « X » », « N séances en double » (plusieurs routines, une ligne « « X » : dates » par routine), « Garder les deux », « Modifier » ; snackbar « Chevauche « X », sans séance en double ». Au-delà de 5 dates : « … et N autres ». | Formulations proches de l'exemple validé (arbitrage 3). | C — à confirmer |
| C2 | « Garder les deux » en bleu (action principale non destructive), comme « Modifier les dates » (recette du 11/12). | Rien n'est supprimé. | C — à confirmer |
| C3 | Pas de contrôle pour une occurrence modifiée seule (Agenda, « cette séance ») ni pour une modification du seul programme d'une routine. | Le plan place le contrôle à la création et à la modification de la routine ; une occurrence déplacée à la main est un choix explicite. | C — à confirmer |
| C4 | Une paire gardée tombe si l'heure d'origine du créneau change (la clé de l'occurrence change), bien que l'heure n'entre pas dans le seuil O3. | Le plan identifie la paire par « routine et clé de chacune » ; la clé contient l'heure d'origine. | D (conforme au plan), signalé |
| C5 | Rattacher une routine à un programme ne déclenche pas de contrôle (ses dates ne changent pas, sauf « Ajuster les dates », qui ne fait que retirer des créneaux). | Aucune occurrence nouvelle. | D |
| C6 | Un recouvrement informatif n'est pas affiché quand une collision est présentée pour la même autre routine ; les recouvrements sont ajoutés après la fenêtre, dans la snackbar, s'il en reste. | Éviter deux signalements pour la même paire de routines. | D |

## Synchronisation code et documentation
- **Classe A** : S1, S2, S3, S4 appliquent des règles déjà écrites (B09, B12, B14–B16, B22, B23, O3) ; la fenêtre suit le point de conception « À dessiner sur le modèle des fenêtres existantes ».
- **Classe B** : arbitrages 1 à 3 du 12/12/2026 (portée et forme de B14, seconde action de B15). Ils précisent la matrice ; ils sont recopiés ici et seront reportés au registre (chapitre 07) et à la ligne « Dialogue de recouvrement » de `docs/KODJO-Programme-bornage-routines-2026-12-10.md` lors de l'intégration documentaire (même lot documentaire que B-1, B-2, M-1 et les décisions de la recette du lot 2). **Préparé, non appliqué** : pas de fusion des branches de documentation.
- **Classe C** : C1 à C3, à confirmer par Hermann.
- **Classe D** : C4 à C6 ; durée de notice portée par `postPlanningNotice` (`durationMs`) ; `DRAFT_ROUTINE_ID`.

## PRESERVE
Lot 2 tel que recetté (bornage, « Ajuster les dates », aperçu et confirmation au choix de la date, retrait confirmé) ; D-536 ; D-563 (noms) ; messages existants (5 s par défaut) ; migrations 001 à 050 inchangées.

## Suivi
| Story | État | Tests |
|---|---|---|
| S1, S2 | livrée | `programLot2b.recouvrements.test.ts` (collisions, historique, B22, B23, B16, B14, migration 051) |
| S3 | livrée | `PlanningScreen.integration.test.tsx` (fenêtre, « Modifier », « Garder les deux ») |
| S4 | livrée | `programLot2b.recouvrements.test.ts` (période étendue) |
