# Prompt Claude Code — Planification : lignes « Pendant » et « Jusqu’au » liées

Mission PLANIF-PENDANT-JUSQUAU. Rapport obligatoire dans `.github/orchestration/reports/2026-12-14_PLANIF-PENDANT-JUSQUAU-DEV.md`. Classe A (règles écrites : D-520, RM-047a, RM-257). Ne touche à rien d'autre.

**Constat** : sur « Planifier une séance », dès qu'on choisit « Pendant », la date de fin n'est plus affichée.

**À faire** : sous la ligne Répétition, remplace la ligne « Fin » (et son sélecteur à bascule) par deux lignes toujours affichées :
- « Pendant » : valeur « N semaines » (ou « N jours » si la Répétition est en jours) ; ouvre en dépliage la roulette native du nombre (1 à 520, sans unité) ;
- « Jusqu’au » : valeur « 11 oct. 2026 » ; ouvre en dépliage le calendrier.
Une seule ligne dépliée à la fois. Modifier l'une met l'autre à jour immédiatement, même dépliée (RM-047a) : N semaines civiles depuis la semaine du début, date = dimanche de la N-ième semaine ; une date en cours de semaine donne le nombre de semaines civiles qui la contiennent. Phrase de synthèse en haut : date de fin à jour.

**PRESERVE** : roulette native (`pickerStyle("wheel")`), calendrier, ligne Répétition, Rappel, Paliers. **CHANGE** : ligne Fin → deux lignes liées. **FORBIDDEN** : remplacer une primitive native, ajouter une modale.

**En jours** : « pendant N jours » inclusif (date = début + N − 1) en attendant l'arbitrage (À CLARIFIER, registre). Signale-le dans ton rapport.

Références Figma : écrans « Format en lignes, Jusqu’au déplié » et « …, Pendant déplié ». Tests ciblés sur la conversion dans les deux sens.
