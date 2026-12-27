import { useCallback, useContext, useEffect, useRef, useState } from "react";

import type { MovementClassification } from "@/domain/catalogue/catalogueFilters";
import { importedMovementClassifications, importedMovementEquipment } from "@/features/catalogue/importedMovements";
import { buildMovementDimensionData } from "@/features/catalogue/movementDimensionData";
import type { SessionService } from "@/features/sessions/SessionService";
import type { ReferentialService } from "@/features/reference-data/ReferentialService";
import { ReferentialServiceContext } from "@/features/reference-data/ReferentialServiceContext";
import {
  projectSessionForCatalogue,
  type CatalogueCardReferences,
  type CatalogueCategoryRef,
  type SessionCatalogueProjection,
} from "@/features/sessions/sessionCatalogueProjection";
import { useSessionService } from "@/features/sessions/SessionServiceContext";
import { databaseWriteVersion } from "@/shared/utils/writeVersion";

/**
 * Hook de chargement pur du Catalogue (T01-S06). Ne connaît ni
 * `expo-router` ni la navigation : c'est l'appelant (`CatalogueScreen`) qui
 * décide quand déclencher `reload`/`cancelPending`, typiquement au focus et
 * au blur d'un `useFocusEffect`. N'importe ni `SqliteSessionRepository`, ni
 * `Database`, ni `expo-sqlite` — le seul point d'accès aux données est
 * `useSessionService()`.
 *
 * PRE-8 (epic E, E.1 et E.2) : lit le Catalogue unifié (`listCatalogueSessions`, Séances actives et
 * archivées) et le projette (`projectSessionForCatalogue`) avec les Catégories du référentiel,
 * inactives comprises (une Catégorie retirée garde son nom sur les Séances qui la portent). `empty` :
 * aucune Séance du tout (Catalogue réellement vide, Q-E6) ; le filtrage est l'affaire de l'écran.
 * Référentiel absent ou en échec : aucune catégorie, jamais un blocage du Catalogue.
 *
 * E.4 / E.5 : une relecture (retour au premier plan, action du glissé) garde la liste affichée
 * jusqu'à la nouvelle lecture — l'état `loading` n'est montré qu'au premier chargement ou après une
 * erreur ou un Catalogue vide : position, déploiement et snackbar sont conservés.
 */
export type SessionCatalogueState =
  | { status: "loading" }
  | { status: "empty" }
  | { status: "ready"; sessions: readonly SessionCatalogueProjection[] }
  | { status: "error"; error: unknown };

export type UseSessionCatalogueResult = {
  state: SessionCatalogueState;
  /** Démarre un nouveau chargement ; référence stable (`useCallback`). */
  reload: () => void;
  /**
   * Invalide toute requête actuellement en vol, sans en démarrer de
   * nouvelle : sa résolution ultérieure (succès ou échec) sera ignorée.
   * Référence stable (`useCallback`).
   */
  cancelPending: () => void;
};

/**
 * Recette du 14/12/2026 (Hermann, KO `d697-format` : « Ouvrir une routine existante : une page blanche s'ouvre avant d'afficher le
 * contenu ») : dernier Catalogue lu, par service — chaque lecture réussie le met à jour. Un écran qui le demande
 * (`fromLastRead`, la planification) démarre sur lui au lieu de « loading », puis le relit comme d'habitude.
 */
const lastRead = new WeakMap<object, SessionCatalogueState>();

/**
 * Constat de Hermann du 27/12/2026 (« la performance n'est pas au rendez-vous, et il n'y a pas des milliers d'enregistrements... j'estime
 * à 0,8s la transition entre les écrans Routine, Historique, Agenda par exemple ») et règle permanente « Performance des listes » (règle 4 :
 * « Un retour au premier plan ne relit que si une écriture a eu lieu depuis la dernière lecture ») : dernier Catalogue lu, avec la version
 * des écritures à laquelle sa lecture a commencé. Un écran qui le demande (`untilWrite`, onglets du Calendrier) ne relit pas le Catalogue
 * tant qu'aucune écriture n'a eu lieu depuis : même contenu, aucune requête. Portée : un service de Séances ; capacité : une lecture. Sans
 * suivi des écritures : relu comme avant. [Relu à chaque ouverture d'onglet — remplacé ; choix technique.]
 */
const lastReadAt = new WeakMap<object, { readonly version: number; readonly state: SessionCatalogueState }>();

/**
 * Règle permanente « Affichage en un temps » (`.claude/rules/affichage-en-un-temps.md`, Hermann, 27/12/2026 : « Ne peux tu pas appliquer
 * des principes d'affichage et des tests automatiques sur ce sujet ? » ; « Tu peux lancer l'inventaire ») : Catalogue des Séances lu
 * avec ses références de carte (`forCatalogue` : zones, matériel, spécialités), gardé avec la version des écritures à laquelle la lecture
 * a commencé. Tant qu'aucune écriture n'a eu lieu, l'onglet Séances démarre sur lui dès le premier rendu (ni roue ni liste complétée),
 * puis relit comme avant (même relecture au premier plan, affichage gardé). Une écriture change la version : roue puis liste, comme
 * avant. Portée : un service de Séances ; capacité : une lecture. Sans suivi des écritures (tests avec des doubles) : rien n'est repris.
 * [`lastRead` reste celui de la planification (`fromLastRead`), sans références de carte.]
 */
const catalogueMemory = new WeakMap<object, { readonly version: number; readonly state: SessionCatalogueState }>();

function catalogueFromMemory(sessionService: object): SessionCatalogueState | undefined {
  const version = databaseWriteVersion();
  const kept = catalogueMemory.get(sessionService);
  return version !== null && kept !== undefined && kept.version === version ? kept.state : undefined;
}

/**
 * Zones et matériel de la carte du catalogue (24/12/2026, `forCatalogue`) : noms des Zones, matériel de chaque Mouvement — le sien, sinon
 * celui de sa fiche importée. Une lecture en échec laisse sa donnée vide, sans bloquer la liste.
 */
async function readCardReferences(referentials: ReferentialService, sessionService: SessionService): Promise<CatalogueCardReferences> {
  const safely = async <T,>(read: () => Promise<T>, fallback: T): Promise<T> => {
    try {
      return await read();
    } catch (error) {
      console.error("Les zones ou le matériel des séances n'ont pas pu être lus.", error);
      return fallback;
    }
  };
  const has = (name: keyof ReferentialService) => typeof referentials[name] === "function";
  // D-722 / D-723 (27/12/2026) : spécialités, familles et emplacements de matériel des Mouvements (mêmes lectures, groupées) et
  // spécialités figées des Séances.
  // Hermann, 27/12/2026 : spécialités saisies des mouvements personnels, même lecture groupée.
  const [zones, equipment, byMovement, imported, classifications, frozenSpecialties, movementSpecialties] = await Promise.all([
    has("listBodyZones") ? safely(() => referentials.listBodyZones(), []) : [],
    has("listEquipment") ? safely(() => referentials.listEquipment(), []) : [],
    has("listMovementEquipment") ? safely(() => referentials.listMovementEquipment(), new Map<string, readonly string[]>()) : new Map<string, readonly string[]>(),
    safely(() => importedMovementEquipment(), new Map<string, string>()),
    safely(async () => (await importedMovementClassifications()).byMovement, new Map<string, MovementClassification>() as ReadonlyMap<string, MovementClassification>),
    typeof sessionService.listFrozenSessionSpecialties === "function"
      ? safely(() => sessionService.listFrozenSessionSpecialties(), new Map<string, readonly string[]>() as ReadonlyMap<string, readonly string[]>)
      : new Map<string, readonly string[]>(),
    has("listMovementSpecialties") ? safely(() => referentials.listMovementSpecialties(), new Map<string, readonly string[]>()) : new Map<string, readonly string[]>(),
  ]);
  const names = new Map(equipment.map((item) => [item.id, item.name]));
  const equipmentNames = new Map<string, readonly string[]>([...imported].map(([movementId, text]) => [movementId, [text]]));
  for (const [movementId, ids] of byMovement) equipmentNames.set(movementId, ids.flatMap((id) => names.get(id) ?? []));
  const movementDimensions = buildMovementDimensionData({ classifications, equipmentNames: names, movementEquipment: byMovement, importedEquipment: imported, movementSpecialties });
  return { zoneNames: new Map(zones.map((zone) => [zone.id, zone.name])), equipmentNames, movementDimensions, frozenSpecialties };
}

export function useSessionCatalogue(options?: { readonly fromLastRead?: boolean; readonly forCatalogue?: boolean; readonly untilWrite?: boolean }): UseSessionCatalogueResult {
  const sessionService = useSessionService();
  const referentials = useContext(ReferentialServiceContext);
  const forCatalogue = options?.forCatalogue === true;
  const untilWrite = options?.untilWrite === true;
  const [state, setState] = useState<SessionCatalogueState>(
    () =>
      (forCatalogue ? catalogueFromMemory(sessionService) : undefined) ??
      (options?.fromLastRead === true ? lastRead.get(sessionService) : undefined) ?? { status: "loading" },
  );

  // Identifiant de la dernière requête déclenchée : toute résolution dont
  // l'identifiant capturé ne correspond plus à cette valeur au moment où
  // elle arrive est ignorée — qu'elle soit périmée par un rechargement plus
  // récent (concurrence) ou invalidée explicitement par `cancelPending`
  // (blur). C'est la même garde dans les deux cas.
  const requestIdRef = useRef(0);

  // Garde de démontage. Réinitialisé DANS le corps de l'effet (pas dans
  // l'initialiseur de `useRef`) afin de redevenir correctement `true` lors
  // du remontage synthétique de React Strict Mode.
  const isMountedRef = useRef(false);
  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const cancelPending = useCallback(() => {
    requestIdRef.current += 1;
  }, []);

  const reload = useCallback(() => {
    const requestId = ++requestIdRef.current;
    // Constat de Hermann du 27/12/2026 (`lastReadAt`) : rien d'écrit depuis la dernière lecture — Catalogue repris sans requête.
    const version = databaseWriteVersion();
    const kept = untilWrite && version !== null ? lastReadAt.get(sessionService) : undefined;
    if (kept !== undefined && kept.version === version) {
      setState(kept.state);
      return;
    }
    setState((current) => (current.status === "ready" ? current : { status: "loading" }));

    const categories: Promise<ReadonlyMap<string, CatalogueCategoryRef>> =
      referentials && typeof referentials.listCategories === "function"
        ? referentials.listCategories().then(
            (list) => new Map(list.map((category) => [category.id, { id: category.id, name: category.name, color: category.color }])),
            (error: unknown) => {
              console.error("Les catégories n'ont pas pu être chargées.", error);
              return new Map();
            },
          )
        : Promise.resolve(new Map());

    const references = forCatalogue && referentials ? readCardReferences(referentials, sessionService) : Promise.resolve(undefined);
    const readVersion = databaseWriteVersion();

    Promise.all([sessionService.listCatalogueSessions(), categories, references]).then(
      ([records, categoriesById, cardReferences]) => {
        if (requestIdRef.current !== requestId || !isMountedRef.current) {
          return;
        }
        const next: SessionCatalogueState =
          records.length === 0
            ? { status: "empty" }
            : { status: "ready", sessions: records.map((record) => projectSessionForCatalogue(record, categoriesById, cardReferences)) };
        lastRead.set(sessionService, next);
        if (readVersion !== null) lastReadAt.set(sessionService, { version: readVersion, state: next });
        if (forCatalogue && readVersion !== null) catalogueMemory.set(sessionService, { version: readVersion, state: next });
        setState(next);
      },
      (error: unknown) => {
        if (requestIdRef.current !== requestId || !isMountedRef.current) {
          return;
        }
        // L'erreur réelle est journalisée pour le diagnostic technique ;
        // aucun détail technique n'est jamais exposé à l'utilisateur (même
        // principe que RootErrorBoundary/RootErrorFallback, T01-S05).
        console.error("Impossible de charger les séances.", error);
        setState({ status: "error", error });
      },
    );
  }, [sessionService, referentials, forCatalogue, untilWrite]);

  return { state, reload, cancelPending };
}
