# État des lieux — Compte, Supabase, bases de données et préparation de la Communauté

## Identification

- **Mission** : `ETAT-COMPTE-SUPABASE-COMMUNAUTE` (audit documentaire et technique, sans correction).
- **Objectif** : établir où en sont les discussions et la configuration (Supabase, comptes, bases de données) avant la Communauté.
- **Branche et commit de départ** : `claude/admiring-galileo-uegvxr`, `a8f26feb` (identique à `origin/main`).
- **Périmètre demandé** : conversations, sessions Claude Code, dépôt GitHub.
- **Périmètre traité** : dépôt (`main`, branche d'intégration), PR #446 et #460, liste des 42 sessions Claude Code et dernières pages de cinq d'entre elles, cahier de recette T1 en ligne, sondes sans écriture du serveur `kodjo-dev`.
- **Non accessible** : conversations claude.ai et ChatGPT (seules leurs traces dans GitHub ont été lues) ; administration Supabase (jeton refusé, voir § 3).

## 1. Synthèse

| Sujet | État |
|---|---|
| Conception de la Communauté | Prête à planifier ; décisions CPT-17 à CPT-30 et CPT-33 |
| T1 Compte | Codé, déployé sur `kodjo-dev`, fusionné dans `main` le 29/11 (#460) ; **revue et recette non closes** |
| T2 à T6 (relations, partage, espaces, fil, publication) | Esquisses dans le plan ; aucun plan détaillé, aucune table, aucun code |
| Sauvegarde serveur des données privées | Lot suivant (CPT-06), non commencé |
| Production (`kodjo-prod`) | Prévue (formule Pro, Paris) ; aucune trace de création |

## 2. T1 : revue indépendante non soldée

Dernier verdict publié sur la PR #460 : `[ChatGPT] CHANGES_REQUESTED` (25/11/2026, candidat `5071e2ed`), avec fusion différée. La PR a été fusionnée le 29/11 ; aucune contre-revue ni approbation n'y figure. Le verdict précise que **la recette iPhone/Android conditionne la clôture de T1 et le passage à T2**.

État des huit demandes, par lecture du code de `main` (aucune reproduction exécutée) :

| # | Demande | État | Preuve |
|---|---|---|---|
| 1 | Refuser le rattachement pendant une suppression, d'après `account_deletions` | **Ouvert** | `link_account` ne lit que `accounts.deletion_requested_at` (`20261127000001_t1_merged_identities.sql`) |
| 2 | Issue utilisable si le jeton Apple manque | **Ouvert** | `AccountService.signIn` : échec « Non bloquant » ; `deletion.ts` : échec `apple_token_missing` |
| 3 | Vérifier que le jeton Apple appartient au titulaire | **Ouvert** | `apple-token/index.ts` : jeton web accepté dès qu'il est non vide ; sujet Apple non contrôlé |
| 4 | Même identité de bout en bout | **Corrigé** | CPT-35, `p_provider` |
| 5 | Porte réévaluée au retour du réseau et après reprise | **Ouvert** | `AccountGate.tsx` : montage et premier plan seulement ; suppression reprise au premier plan sans `refresh` |
| 6 | Erreurs 5xx et limitation de débit transitoires | **Ouvert** | `classifyStatusResponse` : seul 503 est `indeterminate` ; `classifyRefreshError` : tout 4xx est un refus |
| 7 | Logo Google, pictogramme du fournisseur, lien de confidentialité | **Ouvert** | `SignInScreen.tsx`, `AccountSection.tsx` : texte seul, lien conditionné à une variable |
| 8 | Purge à 90 jours réellement programmée | **Non vérifiable** | La migration ne programme rien sans `pg_cron` ; état du serveur non lisible |

## 3. Supabase (`kodjo-dev`, Paris, formule Free)

- **Sondes du 26/12/2026** : le projet répond (non mis en pause) ; `deletion-status` et `apple-notifications` sont déployées ; `KODJO_SWEEP_TOKEN` est présent (réponse 401 sans jeton, et non 500).
- **D'après les rapports et sessions** : cinq migrations appliquées, quatre fonctions déployées, connexions Apple et Google configurées, notifications Apple reçues (27/11), balayage planifié à 200 (27/11).
- **Tables existantes** : `accounts`, `account_local_users`, `catalogues`, `apple_tokens`, `account_deletions`, `apple_notification_events`. Aucune table communautaire.
- **Accès d'administration** : `api.supabase.com` répond 401 « Invalid access token » avec le secret enregistré dans l'environnement. Migrations, RLS, extensions et tâches planifiées n'ont donc pas été relues directement.
- **Échéance** : la clé secrète Apple (connexion web, Android) est valable 180 jours. Configurée au plus tard le 25/11/2026, elle expire au plus tard vers le 24/05/2027.

## 4. Recette T1 (cahier en ligne, 40 points Compte)

- **20 OK, 1 KO, 19 sans verdict.** Derniers verdicts : 27/11/2026.
- **KO, E-02** (ouverture hors ligne) : relevé sans compte créé, donc hors des conditions prévues ; à refaire avec un compte lié, sur une build autonome.
- **Sans verdict** : tout Android (A-09, A-10, C-08), deux téléphones (D-03, D-04, E-03), Google iPhone sur installation vierge (A-04), B-02, B-03, C-02, C-04 à C-07, C-09, F-01 à F-03, G-01.
- Le fichier `_bmad-output/compte/recette-T1.md` est en retard sur le cahier en ligne, qui fait foi.

## 5. Bases de données

- **Local (SQLite)** : version 45 sur `main`, 76 sur `integration/fortime-programmes-20261211`. Les tables du compte sont en migration **042** (numéro 040 dans le plan, renuméroté).
- **Serveur (Postgres)** : schéma T1 seulement. Code compte et `supabase/` identiques entre `main` et la branche d'intégration.
- **Frontière actuelle** : seuls l'identité du compte et les identifiants d'Utilisateurs locaux quittent le téléphone.

## 6. À régler avant T2

1. **Contradiction** : `KODJO-Programme-catalogue-creation-configuration-2026-11-20.md` (Confidentialité, D-552) dit que le nom d'affichage reste privé ; CPT-26 affiche pseudo, prénom et nom partout. Harmonisation demandée avant T2 par la revue du 25/11.
2. **Emplacement** : le plan parle de l'onglet Communauté du Profil ; D-552 l'a remplacé par Compte · Préférences · Confidentialité. La Communauté est désormais une destination de la barre principale, visible et désactivée.
3. **Périmètre** : `PRODUCT.md` § 6 classe encore « groupes et communautés » et « partage de Séances » hors MVP, contrairement à CPT-07 et CPT-20.
4. **Écrans T2** : la liste est exigée avant la tranche (CPT-24) ; elle n'existe pas. Une page Figma « Communautaire » est citée dans la documentation ; son contenu n'a pas été inspecté.
5. **Notifications push** (CPT-23, CPT-30) : `app.config.js` retire `aps-environment` ; il faudra le rétablir, avec clé APNs, FCM et profils de signature.
6. **Juridique** : politique de confidentialité provisoire, mentions à compléter ; avis requis sur les douleurs et la visibilité par défaut (CPT-21, CPT-27).
7. **Statut du plan** : `plan-lot-compte.md` affiche encore `PLAN_READY_FOR_REVIEW` alors que T1 est approuvée, codée et fusionnée.

Différés avant T5 : contenu du résumé d'exécution et annonce d'un changement de pseudo (CPT-28).

## 7. Ordre recommandé

1. Corriger les six demandes ouvertes, vérifier la purge, puis obtenir la contre-revue.
2. Terminer la recette T1, Android compris.
3. Trancher le point 1 du § 6 et aligner les documents.
4. Lister les écrans T2, puis rédiger et faire approuver le plan T2.

## Hypothèses non démontrées

- Le jeton Supabase refusé est peut-être expiré ou révoqué : cause non établie.
- L'absence de contre-revue de #460 est constatée dans GitHub ; un accord donné ailleurs n'est pas exclu.
- Les sessions n'ont pas été relues intégralement : une discussion non consignée dans le dépôt a pu échapper à la recherche.

## Tests

Aucun test applicable : aucun fichier applicatif modifié.

## Modifications, éléments non corrigés et vérifications sur appareil

- **Modification** : création de ce rapport uniquement.
- **Non corrigé** : tous les écarts des § 2 et § 6 (hors périmètre).
- **Synchronisation code / documentation** : classe D, aucun comportement modifié.
- **Sur appareil réel** : les points sans verdict et le KO du § 4.

## Commit et état Git

Commit : celui qui ajoute ce fichier, communiqué dans la conversation. Branche : `claude/admiring-galileo-uegvxr`.
