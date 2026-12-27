/**
 * Règle générale des mouvements de KODJO — décision de Hermann du 06/12/2026 :
 * « Il faut une règle générale de vitesse pour tous les mouvements, je ne peux pas demander à chaque fois de régler la vitesse. Et
 * c'est la même chose pour les apparitions et disparitions, rien ne doit jamais se faire brusquement mais toujours en fondu. Il faut
 * absolument une règle générale, si possible paramétrer généralement, et qu'on s'y tienne pour toute la solution. »
 * Réponse au choix des valeurs : « Trois niveaux ».
 *
 * Toute animation de l'application prend sa durée ICI, et nulle part ailleurs :
 * - `MOTION_MOVE_MS` — tout déplacement ou glissement (carte qui s'écarte, se range, se remet en place, indicateur, défilement de
 *   colonnes, retour d'un balayage, agrandissement d'un champ) ;
 * - `MOTION_FADE_MS` — toute apparition ou disparition, toujours en fondu (jamais brusque) ;
 * - `MOTION_ZONE_MS` — ouverture ou fermeture d'une zone (Circuit, format, feuille, branche du Catalogue).
 *
 * Exceptions (ce ne sont pas des durées de mouvement) : ce qui suit le doigt pendant le geste (ressorts de suivi) ; ce qui suit
 * le clavier du système (durée donnée par iOS) ; les transitions natives des modales (`animationType`, primitive native) ;
 * l'écoulement du temps de l'exécution (anneau du minuteur, pulsation de chaque seconde) ; les durées d'affichage (notification) et
 * les temps d'attente (arrêt avant ouverture, calme après une dépose).
 *
 * « Réduire les animations » (réglage iOS) reste respecté : immédiat.
 */
export const MOTION_MOVE_MS = 500;
export const MOTION_FADE_MS = 600;
export const MOTION_ZONE_MS = 800;
/**
 * Hermann, 22/12/2026 (prompt « Transition unique et fluide de la carte de format », point 5 : « durée courte et cohérente avec les autres
 * tiroirs (environ 250 à 320 ms) ; mêmes valeurs dans les deux sens ») : passage de la carte de format compacte à la carte dépliée (et
 * inversement), un seul mouvement continu. Exception explicite à `MOTION_ZONE_MS` pour ce seul mouvement.
 */
export const MOTION_MORPH_MS = 300;
/**
 * Hermann, 27/12/2026 — question : « Pour les seuls onglets du haut (Calendrier, Catalogues, Profil), on passe le fondu de 600 à 300 ms ? » ;
 * réponse : « ok ». Fondu d'arrivée de l'onglet affiché quand on change d'onglet du haut d'un écran à onglets (Catalogues : Mouvements ·
 * Séances · Programmes ; Calendrier : Routines · Historique · Agenda · Plan ; Profil : Compte · Préférences · Confidentialité).
 * Exception explicite à `MOTION_FADE_MS` pour ce seul fondu : écrans, barre d'onglets du bas, panneaux et listes restent à
 * `MOTION_FADE_MS`. [Changement d'onglet du haut au fondu de `MOTION_FADE_MS` (600) — remplacé.]
 */
export const MOTION_TAB_FADE_MS = 300;
/**
 * Hermann, 23/12/2026 (boutons − / + des steppers de l'exercice libre) : « Il faudrait que lorsqu'on appuie dessus ils grossissent et
 * reviennent à leur taille immédiatement ». Retour d'appui, exception explicite : chaque moitié (grossir, revenir) dure cette valeur.
 */
export const MOTION_PRESS_POP_MS = 90;
/** Agrandissement du bouton au sommet du retour d'appui (Hermann, 23/12/2026 : « tu peux augmenter encore l'effet grossissant »). [1,2 — remplacé.] */
export const MOTION_PRESS_POP_SCALE = 1.4;
