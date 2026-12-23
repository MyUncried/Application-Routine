# Lot « Format objet », étape 2 — commande « Exporter la base » (02/12/2026)

## Identifiant et objectif
Proposition de Claude acceptée par Hermann (« Pour l'étape 2, ok ») : exporter la base de l'iPhone pour valider la migration 046 sur une copie des données, avant toute modification du moteur.

## Branche et commit de départ
`feat/export-base` depuis `recette/agenda-axe-20261124` @ `b92ba99b2` (worktree `C:\Dev\KODJO-EXPORT`).

## Périmètre
Demandé et traité : entrée « Exporter la base » du menu développeur (secouer l'iPhone), en développement seulement. Hors périmètre : migration 046 (branche `feat/format-objet`, non livrée à l'iPhone avant validation).

## Modifications
- `src/shared/utils/devDatabaseExport.ts` : copie cohérente de `kodjo.db` par `VACUUM INTO` (journal WAL compris) sur une connexion dédiée, dans le cache de l'application, puis feuille de partage iOS (`Share.share({ url })`) ; en cas d'échec, alerte avec le message. La base de l'application n'est pas modifiée. Aucune dépendance ajoutée.
- `src/shared/utils/devSoundDiagnosticMenu.ts` : deuxième entrée du menu développeur (une seule liste enregistrée).
- `src/shared/i18n/hardcodedUserText.test.ts` : exclusion « menu de développement » comme pour le diagnostic des sons.

## Classe documentaire
D (outil de développement, sans effet sur le produit) : aucun document.

## Preuves et tests
- `devDatabaseExport.test.ts` (2 tests) : nom horodaté, `VACUUM INTO` sur connexion dédiée fermée, partage du fichier. `hardcodedUserText` vert. `npx tsc --noEmit` : 0 erreur.

## Hypothèses non démontrées
`VACUUM INTO` et le partage d'un `file://` du cache par `Share.share` sur iOS : à vérifier sur l'iPhone.

## Vérifications sur iPhone
Recharger l'app, secouer → « Exporter la base » → feuille de partage → AirDrop / Fichiers / Mail vers le PC ; le fichier `kodjo-export-AAAAMMJJ-HHMMSS.db` doit s'ouvrir (taille non nulle).

## Fichiers modifiés
Les trois fichiers ci-dessus, le test, ce rapport.

## Commit final et état Git
Indiqués dans le message de livraison.
