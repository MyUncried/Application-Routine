# Fiche Mouvement — familles gestuelles d'un mouvement créé, ordre unique de la Classification (31/12/2026)

Classe B. Demandes de Hermann du 31/12/2026, recopiées textuellement :

> Pour quelle raison, l'ordre des options de classification est-elle différente entre une fiche importée et une fiche créée ? Et par ailleurs, la famille gestuelle doit être renseigné pour une famille créée aussi.

Question : « Quel ordre unique veux-tu pour les deux fiches ? » — Réponse :

> Spécialité, catégorie, zone, famille gestuelle, matériel.

Question : « Pour les familles gestuelles d'un mouvement créé, préfères-tu un choix multiple limité à 3, comme la Spécialité, ou sans limite ? » — Réponse :

> Choix multiple limité à 3, avec au moins une famille obligatoire pour un mouvement du catalogue publié.

## Règles appliquées

1. Ordre unique de la carte Classification (consultation, création, modification) : Spécialité, Catégorie, Zones corporelles, Familles gestuelles, Matériel ; Niveau inchangé après. Spécialité masquée en consultation sans spécialité (27/12/2026, conservé).
2. Mouvement personnel : la ligne Familles gestuelles ouvre une fenêtre centrée (modèle de la Spécialité du 27/12) ; valeurs = familles des catalogues installés ; groupes de la fenêtre du filtre Famille gestuelle des Mouvements (une zone de la fiche, familles des mouvements qui la portent) puis les autres familles sans titre ; trois au plus, ligne grise « 3 familles au plus » ; facultatif ; persistance migration 084 (`movement_gestural_families`).
3. Mouvement importé et fiche ouverte depuis la Composition : lecture seule (familles saisies d'un mouvement personnel affichées dans la Composition).
4. Filtres : familles saisies comptées dans le catalogue des Mouvements (pastille, fenêtre, chiffres) et le filtre par routine (Agenda, Historique), même clé que les catalogues.
5. « au moins une famille obligatoire pour un mouvement du catalogue publié » : la publication d'un catalogue existe (autorisation système d'une fiche, synthèses de Bibliothèque et de catalogue, outil d'administration `tools/catalogue-admin`). Règle ajoutée à `sheetPublicationAllowed` : sans famille gestuelle, la fiche n'est pas publiable ; l'outil l'indique. Le chargement sur le téléphone n'est pas bloqué.

## Choix retenus par Claude (techniques ou de présentation, sans décision produit)

- Familles proposées hors des zones de la fiche : groupe final sans titre, pour qu'aucune famille ne soit inaccessible (patron des zones et matériels « autres »).
- Une famille présente sous deux zones n'apparaît qu'une fois (sous la première), comme les autres fenêtres de la fiche.
- Ordre d'affichage des familles choisies : ordre des catalogues.
- Le partage d'une bibliothèque personnelle (carte grisée, non développée) n'est pas concerné.

## PRESERVE / CHANGE / FORBIDDEN

| Élément | Statut |
| --- | --- |
| Libellés, placeholders (« Définir », « Non renseigné », « Aucun »), séparateurs, Niveau, règle Spécialité masquée en consultation | PRESERVE |
| Fenêtres Catégorie, Zones, Matériel, Spécialité ; filtres existants (règles OU/ET, chiffres) | PRESERVE |
| Ordre des lignes ; ligne Familles gestuelles d'un mouvement personnel ; autorisation de publication d'une fiche | CHANGE |
| Rendre la famille obligatoire à l'enregistrement d'un mouvement personnel ; bloquer le chargement d'un catalogue ; nouvelle primitive | FORBIDDEN |

## Synchronisation documentaire

- `docs/DSF-MOUVEMENTS-CREATION-EDITION-2026-10-27.md` : nouvelle section « Familles gestuelles et ordre de la Classification — 31/12/2026 » ; formulations « Familles gestuelles grisées / n'ouvre rien » annotées remplacées.
- `docs/Specifications-fonctionnelles/13 – Contrats d’écran.md` (CE-MVT-01) : note datée.
- `docs/DSF-AGENDA-PLANNING-2026-11-19.md` (filtre par routine) : familles saisies comptées.
- `docs/KODJO-Format-catalogue-mouvements-v1.md` : autorisation système d'une fiche — au moins une famille gestuelle.
- Registre (chapitre 07, entrées D-722 et suivantes sur la branche de documentation) : complément **préparé, non appliqué** :
  « Compléments du 31/12/2026 — familles gestuelles des mouvements personnels et ordre de la Classification (Hermann) : « Spécialité, catégorie, zone, famille gestuelle, matériel. » ; « Choix multiple limité à 3, avec au moins une famille obligatoire pour un mouvement du catalogue publié. » Ordre unique de la carte Classification (consultation, création, modification). Mouvement personnel : familles gestuelles saisies dans une fenêtre centrée (familles des catalogues installés, groupées sous les zones de la fiche), facultatives, trois au plus ; comptées dans les filtres Famille gestuelle (Mouvements, filtre par routine). Fiche de catalogue publiée : au moins une famille gestuelle (autorisation système de la fiche). Migration 084, additive. Classe B. »

## À clarifier

Aucun.
