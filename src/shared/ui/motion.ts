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
