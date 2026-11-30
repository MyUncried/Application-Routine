# Mission FORMAT-OBJET-UNIQUE-DOC — mise à jour documentaire du 30/11/2026

## Identifiant et objectif
- Identifiant : `FORMAT-OBJET-UNIQUE-DOC` (30/11/2026).
- Objectif : consigner dans la documentation et le registre les décisions validées par Hermann le 30/11/2026 sur le Format, objet unique de la composition (D-618 à D-621). Classe de synchronisation code/documentation : **B** (évolution validée, demande explicite).

## Branche et commit de départ
- Branche de travail `docs/format-objet-unique`, créée depuis `origin/main` au commit `98cff5a7`.

## Périmètre demandé
Mise à jour de la documentation et du registre : modèle de structure (séance, cycle, circuit, format), Format conteneur de 1 à n mouvements, AMRAP sans blocs, buy-in par passage, compatibilité groupé/alterné, EMOM, For time, Death by. Domaine, migration et écran de Composition : hors mission (ordre convenu : documentation, puis domaine et migration, puis écran).

## Périmètre réellement traité
Identique au périmètre demandé. Aucun fichier applicatif modifié.

## Constats
- Le modèle actuel stocke le Format à deux endroits (`activities.format_key` pour l'exercice, `tours.format_key` pour le circuit porteur, migration 017) ; la matrice d'ajout A5 distingue l'exercice formaté autonome et le circuit porteur.
- Le Cycle accepte déjà exercices et circuits porteurs : aucune règle de Cycle à changer.
- Les blocs AMRAP et le buy-in unique (« premier bloc ») sont inscrits dans la référence Formats (§1, §2, §3, §7), les chapitres 04, 06, 09, 10, 12 et 13.

## Preuves et tests
- Contrôle de préservation : pour chaque fichier modifié, chaque ligne d'origine est retrouvée dans le nouveau fichier (annotation ajoutée en fin de ligne ou paragraphe inséré ; aucune ligne supprimée).
- Recherche ciblée des formulations contradictoires (« plusieurs blocs », « Durée de chaque bloc », « Nombre de blocs AMRAP ») : les occurrences restantes sont des annotations, des documents historiques (matrice du 14/10, sources archivées, `docs/preparation/`) ou des mentions datées non normatives.
- Tests applicatifs : sans objet (documentation seule).

## Hypothèses non démontrées
- La règle « un circuit alterné contient soit uniquement des exercices EMOM, soit aucun » repose sur un raisonnement (cadence à heure fixe) et non sur une source externe : la recherche web n'a donné que des pages génériques.
- Le résultat du For time par passage et son buy-in refait à chaque passage prolongent la règle validée pour l'AMRAP ; Hermann a été invité à corriger si le For time doit se comporter autrement.

## Modifications réalisées
- Référence Formats : nouvelle section « 0 » normative (structure, compatibilité, AMRAP sans blocs, For time, Death by, EMOM) et 18 annotations datées sur les passages remplacés (texte d'origine conservé).
- Chapitres 04, 06, 09, 10, 12, 13 : annotations datées renvoyant à la référence Formats §0.
- Registre (chapitre 07) : section D-618 à D-621.

## Éléments non corrigés ou hors périmètre
- Chapitres 08 et 11, DSF historiques, matrice du 14/10, `docs/sources/` et `docs/preparation/` : non modifiés (historiques ou sans formulation normative contraire relevée).
- Code, schéma de base de données, migration et écran de Composition : à développer ensuite.
- Figma : non modifié ; l'écran « AMRAP — Questionnaire, plusieurs blocs » est annoté supprimé dans le chapitre 06 mais subsiste dans Figma.

## Vérifications restant à effectuer sur appareil réel
Aucune pour cette mission (documentation). La recette fonctionnelle relève du développement ultérieur.

## Fichiers modifiés
- `docs/KODJO-Formats-entrainement-2026-11-02.md`
- `docs/Specifications-fonctionnelles/04 – Modèle fonctionnel.md`
- `docs/Specifications-fonctionnelles/06 – Ecrans et navigation de la V1.md`
- `docs/Specifications-fonctionnelles/07 – Registre des décisions de conception.md`
- `docs/Specifications-fonctionnelles/09 – Modèle de données fonctionnel.md`
- `docs/Specifications-fonctionnelles/10 – Processus métier et règles métier transverses.md`
- `docs/Specifications-fonctionnelles/12 – Architecture technique.md`
- `docs/Specifications-fonctionnelles/13 – Contrats d’écran.md`
- `.github/orchestration/reports/2026-11-30_FORMAT-OBJET-UNIQUE-DOC.md` (ce rapport)

## Déclaration de synchronisation code/documentation
Classe B ; documents mis à jour : ci-dessus ; correction préparée mais non appliquée : aucune.

## Commit final et état Git
- Commit de contenu (documentation et registre) : `1c581538f3eeb131d652d28fa198e5edb312da0b`.
- Commit documentaire final rattaché : ce rapport complété du hash ci-dessus (hash visible via `git log -1 -- .github/orchestration/reports/2026-11-30_FORMAT-OBJET-UNIQUE-DOC.md`).
- État Git : branche `docs/format-objet-unique`, publiée en fast-forward sur `origin/main` ; arbre propre.
