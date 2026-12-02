<!-- Rapport produit par `node scripts/format-objet-dry-run.mjs <copie> --out <fichier>` sur la copie de la base de l'iPhone fournie par Hermann le 02/12/2026 (version 45 ; empreinte SHA-256 du fichier fourni : 9f7488874379bfa3d6f6a6abde3091316cb095244d36f76259d3de8d3712cb0b, inchangée après la simulation). La base n'est pas committée. Mise à jour après la « Réponse B » de Hermann (point d'arrêt d'un circuit devenu Format déplacé après le Format ; ici, seul élément de la séance, il serait en fin de séance, emplacement non admis par RM-219 : retiré, il n'était pas joué). Contrôle complémentaire `migration046.realCopy.test.ts` (KODJO_DB_COPY) : les 31 séances relues par le dépôt après migration sont celles de la conversion : PASS. Les 396 violations de clés étrangères préexistantes (phases, zones et médias de mouvements supprimés) sont hors périmètre et non corrigées. -->

# Simulation de la migration 046 (Format objet) — 2026-12-02

Base : `kodjo-export-20261202-083539.db` (copie de travail temporaire ; le fichier fourni n'est pas modifié). Version lue : 45.

## Bilan

| | Nombre |
|---|---|
| Séances | 31 |
| Migrées (au moins un Format créé) | 13 |
| Sans format (seule la récupération des circuits est reprise) | 18 |
| **Non migrées, à arbitrer** | **0** |
| Formats créés | 21 |

## Contrôles

- Sauvegarde automatique : copie `kodjo.db.bak-v45-20261202T081210038Z` créée et contrôlée.
- Restauration : la copie se rouvre en version 45, tables de séances identiques à la base d'origine : **OK**.
- Exercices : 111 avant, 111 après ; séances 31 → 31 ; cycles 7 → 7 ; circuits 38 → 27 (circuits porteurs remplacés par des Formats).
- Clés étrangères : aucune violation nouvelle ; 396 violation(s) préexistante(s), hors des tables de la migration, laissées telles quelles (movement_phases → movements : 2, movement_body_zones → movements : 393, movement_media → movements : 1).
- Exécutions (instantanés et points de reprise) : inchangées.
- Idempotence (seconde application) : aucun changement.

## Séances non migrées (à arbitrer)

Aucune.
## Diagnostic EMOM (listes d'intervalles)

Aujourd'hui, le moteur ne joue que l'intervalle de base ; à l'étape 3, il jouera la liste par tour ou par série. Seuls les EMOM qui portent une liste sont listés.

Aucun EMOM ne porte de liste d'intervalles : aucune durée ne changera.

## Séances migrées (avant → après)

### EMOM Burpee

- EMOM « dans chaque intervalle » « EMOM » (2 tours) → Format EMOM « Dans chaque intervalle » [Bhujangasana (cobra), Burpee]

Avant :

- **Circuit groupé × 2** « EMOM » (modèle EMOM) · porteur EMOM {windowSeconds: 30}
  - Bhujangasana (cobra) — 10-10 rép. (charges 10-15 kg) · EMOM
  - Burpee — 20-20 s · EMOM

Après :

- **Format EMOM** « Dans chaque intervalle » {intervalSeconds: 30, rounds: 2} « EMOM »
  - Bhujangasana (cobra) — 10-10 rép. (charges 10-15 kg) · EMOM
  - Burpee — 20-20 s · EMOM

### For time test modifications

- For time en alternance f017d0be-d1b4-4ec2-93f5-c0df0081bf7f (4 tours) → Format For time [Adho Mukha Svanasana (chien tête en bas), Pont fessier￼, Roll Up, Étirement des extenseurs du poignet]

Avant :

- **Cycle × 1**
  - Burpee — 12-12 rép. (charges 5-7.5 kg)
  - **Circuit groupé × 1**
    - Contraction Rotule Dos — 22-33-11 s (charges 2-12-12 kg) · récup. 30 s
    - À créer — 22-22-22 s · récup. 30 s
- **Circuit alterné × 4** (modèle FOR_TIME) · porteur For time {restBetweenRoundsSeconds: 0}
  - Adho Mukha Svanasana (chien tête en bas) — 15-15 rép. · For time {circuitRole: 1}
  - Pont fessier￼ — 12-12-13-14 rép. (charges 5-5-0-0 kg) · For time
  - Roll Up — 20-20-30-30 s · For time
  - Étirement des extenseurs du poignet — 5-10-15 rép. · For time {circuitRole: 2}

Après :

- **Cycle × 1**
  - Burpee — 12-12 rép. (charges 5-7.5 kg)
  - **Circuit groupé × 1** · récup. du circuit 30 s
    - Contraction Rotule Dos — 22-33-11 s (charges 2-12-12 kg) · récup. 30 s
    - À créer — 22-22-22 s · récup. 30 s
- **Format For time** {restBetweenRoundsSeconds: 0, rounds: 4}
  - Adho Mukha Svanasana (chien tête en bas) — 15-15 rép. · For time {circuitRole: 1}
  - Pont fessier￼ — 12-12-13-14 rép. (charges 5-5-0-0 kg) · For time
  - Roll Up — 20-20-30-30 s · For time
  - Étirement des extenseurs du poignet — 5-10-15 rép. · For time {circuitRole: 2}

### For time test

- For time en alternance 99d338a9-aa35-4907-a50f-e3b4a41199a3 (2 tours) → Format For time [Adho Mukha Svanasana (chien tête en bas), Air squat, Box jump, Équilibre sur un pied]

Avant :

- **Cycle × 1**
  - **Circuit alterné × 2** (modèle FOR_TIME) · porteur For time {restBetweenRoundsSeconds: 0}
    - Adho Mukha Svanasana (chien tête en bas) — 12 rép. · For time {circuitRole: 1}
    - Air squat — 8-12 rép. · For time
    - Box jump — 5-5 rép. · For time
    - Équilibre sur un pied — 12 rép. · For time {circuitRole: 2}
  - Air squat — 5-5-5-5-5 rép. · récup. 30 s
  - Balasana (posture de l’enfant) — 1-2-3-4-5-6 rép. · récup. 30 s

Après :

- **Cycle × 1**
  - **Format For time** {restBetweenRoundsSeconds: 0, rounds: 2}
    - Adho Mukha Svanasana (chien tête en bas) — 12 rép. · For time {circuitRole: 1}
    - Air squat — 8-12 rép. · For time
    - Box jump — 5-5 rép. · For time
    - Équilibre sur un pied — 12 rép. · For time {circuitRole: 2}
  - Air squat — 5-5-5-5-5 rép. · récup. 30 s
  - Balasana (posture de l’enfant) — 1-2-3-4-5-6 rép. · récup. 30 s

### For time - Bitilasana

- Exercice For time Bitilasana (vache) → Format For time à un mouvement

Avant :

- Bitilasana (vache) — 10 rép. · For time

Après :

- **Format For time** {rounds: 1}
  - Bitilasana (vache) — 10 rép. · For time

### AMRAP Équilibre sur un pied

- Point d'arrêt dans 42af68c9-a110-493b-9c70-76e2708264f8 (1) → retiré : après le Format, aucun exercice ne le suit (RM-219 ; jamais joué)
- Circuit AMRAP 42af68c9-a110-493b-9c70-76e2708264f8 (2 blocs, repos 120 s) → circuit groupé de 2 tours contenant un Format AMRAP [Balasana (posture de l’enfant), Équilibre sur un pied], récupération du circuit 120 s

Avant :

- **Circuit groupé × 2** (modèle AMRAP) · porteur AMRAP {blockSeconds: 600, restBetweenBlocksSeconds: 120}
  - Balasana (posture de l’enfant) — 12 s · AMRAP {circuitRole: 1, incrementPerRound: 5} · récup. 30 s
  - Équilibre sur un pied — 12 s (charges 10 kg) · AMRAP {incrementPerRound: 1} · récup. 5 s
- Points d'arrêt : 1

Après :

- **Circuit groupé × 2** (modèle AMRAP) · récup. du circuit 120 s
  - **Format AMRAP** {durationSeconds: 600}
    - Balasana (posture de l’enfant) — 12 s · AMRAP {circuitRole: 1, incrementPerRound: 5} · récup. 30 s
    - Équilibre sur un pied — 12 s (charges 10 kg) · AMRAP {incrementPerRound: 1} · récup. 5 s

### For time

- For time en alternance 850a80a4-d0a5-4d36-8abf-4245deb88cd0 (2 tours) → Format For time [Adho Mukha Svanasana (chien tête en bas), Papillon (adducteurs)]

Avant :

- **Circuit alterné × 2** (modèle FOR_TIME) · porteur For time {restBetweenRoundsSeconds: 0}
  - Adho Mukha Svanasana (chien tête en bas) — 12-15 rép. · For time
  - Papillon (adducteurs) — 17-17 rép. · For time

Après :

- **Format For time** {restBetweenRoundsSeconds: 0, rounds: 2}
  - Adho Mukha Svanasana (chien tête en bas) — 12-15 rép. · For time
  - Papillon (adducteurs) — 17-17 rép. · For time

### HIIT

- EMOM « dans chaque intervalle » c3f35228-3256-47d4-b3c6-7d0e430b1714 (6 tours) → Format EMOM « Dans chaque intervalle » [Bhujangasana (cobra), Bitilasana (vache)]

Avant :

- **Circuit groupé × 6** (modèle EMOM) · porteur EMOM {windowSeconds: 60}
  - Bhujangasana (cobra) — 12-12-12-12-12-12 s (charges 12-12-12-12-12-12 kg) · EMOM
  - Bitilasana (vache) — 12-12-12-12-12-12 rép. · EMOM
- **Circuit alterné × 6** (modèle HIIT)
  - Deadlift (soulevé de terre) — 40-40-40-40-40-40 s (charges 12-12-12-12-12-12 kg)
  - Bhujangasana (cobra) — 40-40-40-40-40-40 s
- Points d'arrêt : 1

Après :

- **Format EMOM** « Dans chaque intervalle » {intervalSeconds: 60, rounds: 6}
  - Bhujangasana (cobra) — 12-12-12-12-12-12 s (charges 12-12-12-12-12-12 kg) · EMOM
  - Bitilasana (vache) — 12-12-12-12-12-12 rép. · EMOM
- **Circuit alterné × 6** (modèle HIIT) · récup. du circuit 0 s
  - Deadlift (soulevé de terre) — 40-40-40-40-40-40 s (charges 12-12-12-12-12-12 kg)
  - Bhujangasana (cobra) — 40-40-40-40-40-40 s
- Points d'arrêt : 1

### AMRAP

- EMOM « dans chaque intervalle » ab82e934-5a1e-48f1-bab3-b0e83bf5ac49 (6 tours) → Format EMOM « Dans chaque intervalle » [Balasana (posture de l’enfant), Bird-dog (bras-jambe opposés)]
- Circuit AMRAP 542f19cf-57ef-46a0-9132-d03d7a89ea48 (1 bloc, repos 120 s supprimé) → Format AMRAP seul [Bhujangasana (cobra), Box jump]

Avant :

- **Circuit groupé × 6** (modèle EMOM) · porteur EMOM {windowSeconds: 60}
  - Balasana (posture de l’enfant) — 25-25-25-25-25-25 s · EMOM
  - Bird-dog (bras-jambe opposés) — 12-12-12-12-12-12 s · EMOM
- **Circuit groupé × 1** (modèle AMRAP) · porteur AMRAP {blockSeconds: 720, restBetweenBlocksSeconds: 120}
  - Bhujangasana (cobra) — 23 s · AMRAP {circuitRole: 1, incrementPerRound: 0}
  - Box jump — 12 rép. (charges 0.25 kg) · AMRAP {incrementPerRound: 12}
- Box jump — 12 rép. · récup. 30 s
- Bitilasana (vache) — 2 rép. · récup. 30 s

Après :

- **Format EMOM** « Dans chaque intervalle » {intervalSeconds: 60, rounds: 6}
  - Balasana (posture de l’enfant) — 25-25-25-25-25-25 s · EMOM
  - Bird-dog (bras-jambe opposés) — 12-12-12-12-12-12 s · EMOM
- **Format AMRAP** {durationSeconds: 720}
  - Bhujangasana (cobra) — 23 s · AMRAP {circuitRole: 1, incrementPerRound: 0}
  - Box jump — 12 rép. (charges 0.25 kg) · AMRAP {incrementPerRound: 12}
- Box jump — 12 rép. · récup. 30 s
- Bitilasana (vache) — 2 rép. · récup. 30 s

### Renforcement

- Circuit AMRAP d265a378-145f-4a77-9835-98b7e1524493 (2 blocs, repos 120 s) → circuit groupé de 2 tours contenant un Format AMRAP [Bird-dog (bras-jambe opposés), Air squat], récupération du circuit 120 s
- Circuit alterné d'exercices EMOM 2fffcc40-fcd1-4497-bdf0-5cc2cc6800da (6 tours) → Format EMOM « À la suite » [Bitilasana (vache), Air squat]
- For time en alternance a35725b8-ee44-49a1-b276-7224146f5a27 (4 tours) → Format For time [Bitilasana (vache), Bhujangasana (cobra)]
- For time en alternance bc78c580-e2fb-460e-8b07-be91ee9c19d7 (3 tours) → Format For time [Étirement des extenseurs du poignet, Bitilasana (vache), Bhujangasana (cobra), Pont adducteur n3]
- Exercice Death by Bhujangasana (cobra) (dans un circuit) → Format Death by à un mouvement « À la suite »
- Exercice Death by Bird-dog (bras-jambe opposés) (dans un circuit) → Format Death by à un mouvement « À la suite »

Avant :

- **Circuit groupé × 1** (modèle UNTIL_FAILURE)
  - Box jump — 12-12-12 rép.
  - Bird-dog (bras-jambe opposés) — échec-échec-échec s (charges 11-11-11 kg)
- **Circuit groupé × 2** (modèle AMRAP) · porteur AMRAP {blockSeconds: 720, restBetweenBlocksSeconds: 120}
  - Bird-dog (bras-jambe opposés) — 25 rép. (charges 15 kg) · AMRAP {incrementPerRound: 2}
  - Air squat — 12 rép. · AMRAP {incrementPerRound: 1}
- **Circuit alterné × 8** (modèle TABATA)
  - Bird-dog (bras-jambe opposés) — 20-20-20-20-20-20-20-20 s
  - Bhujangasana (cobra) — 20-20-20-20-20-20-20-20 s (charges 15-15-15-15-15-15-15-15 kg)
  - Contraction Rotule Ventre — 20-20-20-20-20-20-20-20 s
- **Circuit alterné × 6** (modèle EMOM)
  - Bitilasana (vache) — 12-12-12-12-12-12 rép. · EMOM {intervalSeconds: 60}
  - Air squat — 12-12-12-12-12-12 s · EMOM {intervalSeconds: 60}
- **Circuit alterné × 4** (modèle FOR_TIME) · porteur For time {restBetweenRoundsSeconds: 0}
  - Bitilasana (vache) — 12-12-12-15 rép. · For time
  - Bhujangasana (cobra) — 12-12-12-15 rép. · For time
- **Circuit alterné × 3** (modèle FOR_TIME) · porteur For time {restBetweenRoundsSeconds: 0}
  - Étirement des extenseurs du poignet — 15 rép. (charges 12 kg) · For time {circuitRole: 1}
  - Bitilasana (vache) — 14-14-14 s · For time
  - Bhujangasana (cobra) — 12-7-15 rép. (charges 12-17-7 kg) · For time
  - Pont adducteur n3 — 14 rép. · For time {circuitRole: 2}
- **Cycle × 1**
  - **Circuit groupé × 1**
    - Bhujangasana (cobra) — 12 rép. · récup. 30 s
  - **Circuit groupé × 1**
    - Burpee broad jump — 2 rép. · récup. 30 s
    - Bitilasana (vache) — 12 rép. · récup. 30 s
  - **Circuit groupé × 1** (modèle DEATH_BY)
    - Bird-dog (bras-jambe opposés) — 12 rép. · Death by {incrementPerRound: 2, intervalSeconds: 60}
    - Bhujangasana (cobra) — 10 rép. · Death by {incrementPerRound: 2, intervalSeconds: 60} · récup. 60 s
- **Cycle × 1**
  - **Circuit groupé × 1** (modèle STRENGTH)
    - Bhujangasana (cobra) — 25-25 s
    - Bird-dog (bras-jambe opposés) — 15-15-15-15-15-15 rép.
    - Contraction genou mur — 15-15-15 rép. (charges 12-12-12 kg)
  - **Circuit alterné × 3** (modèle PROGRESSION)
    - Bhujangasana (cobra) — 12-12-12 rép. (charges 12-12-15 kg)
    - Bird-dog (bras-jambe opposés) — 2-2-2 rép.
- **Circuit groupé × 1** (modèle STRENGTH)
  - Bird-dog (bras-jambe opposés) — 15-15-15 rép.
- Bitilasana (vache) — 2 rép.

Après :

- **Circuit groupé × 1** (modèle UNTIL_FAILURE) · récup. du circuit 0 s
  - Box jump — 12-12-12 rép.
  - Bird-dog (bras-jambe opposés) — échec-échec-échec s (charges 11-11-11 kg)
- **Circuit groupé × 2** (modèle AMRAP) · récup. du circuit 120 s
  - **Format AMRAP** {durationSeconds: 720}
    - Bird-dog (bras-jambe opposés) — 25 rép. (charges 15 kg) · AMRAP {incrementPerRound: 2}
    - Air squat — 12 rép. · AMRAP {incrementPerRound: 1}
- **Circuit alterné × 8** (modèle TABATA) · récup. du circuit 0 s
  - Bird-dog (bras-jambe opposés) — 20-20-20-20-20-20-20-20 s
  - Bhujangasana (cobra) — 20-20-20-20-20-20-20-20 s (charges 15-15-15-15-15-15-15-15 kg)
  - Contraction Rotule Ventre — 20-20-20-20-20-20-20-20 s
- **Format EMOM** « À la suite » {intervalSeconds: 60, rounds: 6}
  - Bitilasana (vache) — 12-12-12-12-12-12 rép. · EMOM {intervalSeconds: 60}
  - Air squat — 12-12-12-12-12-12 s · EMOM {intervalSeconds: 60}
- **Format For time** {restBetweenRoundsSeconds: 0, rounds: 4}
  - Bitilasana (vache) — 12-12-12-15 rép. · For time
  - Bhujangasana (cobra) — 12-12-12-15 rép. · For time
- **Format For time** {restBetweenRoundsSeconds: 0, rounds: 3}
  - Étirement des extenseurs du poignet — 15 rép. (charges 12 kg) · For time {circuitRole: 1}
  - Bitilasana (vache) — 14-14-14 s · For time
  - Bhujangasana (cobra) — 12-7-15 rép. (charges 12-17-7 kg) · For time
  - Pont adducteur n3 — 14 rép. · For time {circuitRole: 2}
- **Cycle × 1**
  - **Circuit groupé × 1** · récup. du circuit 30 s
    - Bhujangasana (cobra) — 12 rép. · récup. 30 s
  - **Circuit groupé × 1** · récup. du circuit 30 s
    - Burpee broad jump — 2 rép. · récup. 30 s
    - Bitilasana (vache) — 12 rép. · récup. 30 s
  - **Circuit groupé × 1** (modèle DEATH_BY) · récup. du circuit 60 s
    - **Format Death by** « À la suite » {intervalSeconds: 60}
      - Bird-dog (bras-jambe opposés) — 12 rép. · Death by {incrementPerRound: 2, intervalSeconds: 60}
    - **Format Death by** « À la suite » {intervalSeconds: 60}
      - Bhujangasana (cobra) — 10 rép. · Death by {incrementPerRound: 2, intervalSeconds: 60} · récup. 60 s
- **Cycle × 1**
  - **Circuit groupé × 1** (modèle STRENGTH) · récup. du circuit 0 s
    - Bhujangasana (cobra) — 25-25 s
    - Bird-dog (bras-jambe opposés) — 15-15-15-15-15-15 rép.
    - Contraction genou mur — 15-15-15 rép. (charges 12-12-12 kg)
  - **Circuit alterné × 3** (modèle PROGRESSION)
    - Bhujangasana (cobra) — 12-12-12 rép. (charges 12-12-15 kg)
    - Bird-dog (bras-jambe opposés) — 2-2-2 rép.
- **Circuit groupé × 1** (modèle STRENGTH) · récup. du circuit 0 s
  - Bird-dog (bras-jambe opposés) — 15-15-15 rép.
- Bitilasana (vache) — 2 rép.

### Death by

- Exercice Death by Air squat → Format Death by à un mouvement « À la suite »
- Exercice Death by Contraction Rotule Dos → Format Death by à un mouvement « À la suite »

Avant :

- Air squat — 20 s (charges 2 kg) · Death by {incrementPerRound: 2, intervalSeconds: 60}
- Contraction Rotule Dos — 22 s · Death by {incrementPerRound: 22, intervalSeconds: 60}

Après :

- **Format Death by** « À la suite » {intervalSeconds: 60}
  - Air squat — 20 s (charges 2 kg) · Death by {incrementPerRound: 2, intervalSeconds: 60}
- **Format Death by** « À la suite » {intervalSeconds: 60}
  - Contraction Rotule Dos — 22 s · Death by {incrementPerRound: 22, intervalSeconds: 60}

### EMOM new

- Exercice EMOM Équilibre sur un pied (dans un circuit) → Format EMOM à un mouvement « À la suite »
- Exercice EMOM Farmers carry (dans un circuit) → Format EMOM à un mouvement « À la suite »

Avant :

- **Circuit groupé × 1** (modèle EMOM)
  - Équilibre sur un pied — 12-12-12-12-12-12 rép. (charges 1-1-2-2-3-3 kg) · EMOM {intervalSeconds: 60} · récup. 60 s
  - Farmers carry — 13-13-13-13-13-13 rép. · EMOM {intervalSeconds: 60}

Après :

- **Circuit groupé × 1** (modèle EMOM) · récup. du circuit 0 s
  - **Format EMOM** « À la suite » {intervalSeconds: 60, rounds: 6}
    - Équilibre sur un pied — 12-12-12-12-12-12 rép. (charges 1-1-2-2-3-3 kg) · EMOM {intervalSeconds: 60} · récup. 60 s
  - **Format EMOM** « À la suite » {intervalSeconds: 60, rounds: 6}
    - Farmers carry — 13-13-13-13-13-13 rép. · EMOM {intervalSeconds: 60}

### For time Burpee Demi-Squat

- For time en alternance 8fd6de89-41d8-46d8-9358-096b96e48bce (3 tours) → Format For time [Burpee, Demi-squat]

Avant :

- **Circuit alterné × 3** (modèle FOR_TIME) · porteur For time {restBetweenRoundsSeconds: 0}
  - Burpee — 10-11-12 rép. · For time
  - Demi-squat — 12-11-10 rép. · For time

Après :

- **Format For time** {restBetweenRoundsSeconds: 0, rounds: 3}
  - Burpee — 10-11-12 rép. · For time
  - Demi-squat — 12-11-10 rép. · For time

### AMRAP Bhujangasana 1’

- Exercice AMRAP Bhujangasana (cobra) → Format AMRAP à un mouvement

Avant :

- Bhujangasana (cobra) — 12 rép. · AMRAP {durationSeconds: 60, incrementPerRound: 2}
- Adho Mukha Svanasana (chien tête en bas) — 12-15-14 rép. (charges 12-25-12 kg) · récup. 30 s

Après :

- **Format AMRAP** {durationSeconds: 60}
  - Bhujangasana (cobra) — 12 rép. · AMRAP {incrementPerRound: 2}
- Adho Mukha Svanasana (chien tête en bas) — 12-15-14 rép. (charges 12-25-12 kg) · récup. 30 s

## Séances sans format

Tabata Deadlift ; Pont fessier à l’échec x3 ; Pont adducteur à l’échec x3 ; Tabata ; Push press ; Progression ; Étirement du quadriceps sur le côté ; Tabata x3 ; Test circuit cycle ; Test circuit cycle ; Strict pull-up (traction stricte) ; Test circuit déplacement ; Contraction Rotule Dos ; Contraction Rotule Dos deux ; Tabata Balasana Bhujangasana ; À l’échec ; Progression 3 exos ; Renforcement Box Burpee

