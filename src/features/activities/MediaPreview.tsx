import { Image } from "expo-image";
import { useContext, useEffect, useState, type ReactNode } from "react";
import { View, type ImageStyle, type StyleProp, type ViewStyle } from "react-native";

import type { MediaAsset, MediaView } from "@/domain/media/MediaAsset";
import { ActivityDefinitionServiceContext } from "@/features/activities/ActivityDefinitionServiceContext";
import { loadCatalogueVideoCover, peekCatalogueVideoCover, useCatalogueVideoCover } from "@/features/activities/catalogueVideoCover";
import { cropFrame } from "@/features/activities/mediaCrop";
import { isPhotoThumbnailKnown, loadPhotoThumbnail, usePhotoThumbnail } from "@/features/activities/photoThumbnails";

/**
 * Premier média à afficher en vignette (PRE-4 story 4.4, D-264 ; PRE-6 story 5.1b, D3 remplacé par
 * Hermann le 21/10/2026) : le PREMIER média dans l'ordre de la galerie, photo ou vidéo. `null` sans
 * média. L'URI est celle du stockage (relative), résolue à l'affichage par `useMediaUriResolver`.
 */
export type MediaPreviewSource = {
  readonly uri: string;
  readonly isVideo: boolean;
};

/**
 * Premier média d'une liste ordonnée (définition ou occurrence), `null` si la liste est vide ou
 * absente. Revue 5.1b : sans `kind` (ancien asset, métadonnées nullables PRE-3), le type MIME
 * décide (`video/*` = vidéo) ; sans l'un ni l'autre, photo.
 */
export function firstMediaPreviewSource(
  media: readonly { readonly asset: Pick<MediaAsset, "kind" | "uri" | "mimeType"> }[] | undefined,
): MediaPreviewSource | null {
  const first = media?.[0];
  if (!first) return null;
  const { kind, mimeType, uri } = first.asset;
  const isVideo = kind != null ? kind === "VIDEO" : typeof mimeType === "string" && mimeType.toLowerCase().startsWith("video/");
  return { uri, isVideo };
}

/**
 * Règle permanente « Affichage en un temps » (`.claude/rules/affichage-en-un-temps.md`, Hermann, 27/12/2026 : « Ne peux tu pas appliquer
 * des principes d'affichage et des tests automatiques sur ce sujet ? » ; « Tu peux lancer l'inventaire ») : les vignettes `sources` (URI
 * d'affichage déjà résolues) sont-elles prêtes — miniature de photo connue (`photoThumbnails`), affiche de vidéo générée ou tentée ? Les
 * manquantes sont chargées (même cache que `MediaPreview`, aucun chargement en double). Un écran qui compose des cartes à vignette attend
 * `true` avant son premier affichage, au lieu de montrer des places réservées grises puis les images ; déjà en mémoire : `true` dès le
 * premier rendu. Une vignette déjà tentée sans succès (affiche de vidéo impossible) compte comme prête : elle ne bloque pas l'écran. Le
 * résultat suit `sources` : à l'appelant de garder son contenu affiché une fois montré (une carte ajoutée ensuite charge sa vignette).
 */
export function useMediaPreviewsReady(sources: readonly MediaPreviewSource[]): boolean {
  const [settled, setSettled] = useState<ReadonlySet<string>>(() => new Set());
  const keyOf = (source: MediaPreviewSource) => `${source.isVideo ? "v" : "p"}:${source.uri}`;
  const known = (source: MediaPreviewSource) =>
    settled.has(keyOf(source)) || (source.isVideo ? peekCatalogueVideoCover(source.uri) !== undefined : isPhotoThumbnailKnown(source.uri));
  const missingKey = [...new Set(sources.filter((source) => !known(source)).map(keyOf))].join("\n");
  useEffect(() => {
    if (missingKey === "") return;
    let active = true;
    const keys = missingKey.split("\n");
    const pending = keys.map((key) => (key.startsWith("v:") ? loadCatalogueVideoCover(key.slice(2)) : loadPhotoThumbnail(key.slice(2))));
    void Promise.all(pending).then(() => {
      if (active) setSettled((current) => new Set([...current, ...keys]));
    });
    return () => {
      active = false;
    };
  }, [missingKey]);
  return missingKey === "";
}

/**
 * Résolution d'URI d'affichage d'un Média (URI interne relative → absolue) par
 * `ActivityDefinitionService.resolveMediaUri` (repris de `ActivityCard`, PRE-4 story 4.4) :
 * `useContext` brut, jamais le Hook qui lève — service absent ou partiel : URI inchangée, jamais
 * d'exception (tests du Catalogue et de la Composition sans service complet). Revue 5.1b : une
 * résolution qui lève rend aussi l'URI brute (la vignette tombe alors au pire en erreur de photo).
 */
export function useMediaUriResolver(): (uri: string) => string {
  const activityDefinitionService = useContext(ActivityDefinitionServiceContext);
  if (!activityDefinitionService || typeof activityDefinitionService.resolveMediaUri !== "function") {
    return (uri) => uri;
  }
  return (uri) => {
    try {
      return activityDefinitionService.resolveMediaUri(uri);
    } catch {
      return uri;
    }
  };
}

export type MediaPreviewProps = {
  /** URI d'AFFICHAGE (déjà résolue). */
  readonly uri: string;
  readonly isVideo: boolean;
  /**
   * Image : toujours hors de l'accessibilité (`accessible={false}`, aucun libellé) ; le texte
   * alternatif est le nom porté par la surface qui la contient (carte du Catalogue, carte
   * d'occurrence). Remplit la vignette, recadrée sans déformation (`contentFit="cover"`, centré). */
  readonly imageStyle: StyleProp<ImageStyle>;
  /**
   * Place réservée : pendant le chargement (affiche en génération) et, sans `unavailable`, aussi
   * quand le média est définitivement indisponible (photo illisible, vidéo sans affiche) — rendu du
   * Catalogue.
   */
  readonly fallbackStyle: StyleProp<ViewStyle>;
  /**
   * Revue 5.1b : rendu d'un média DÉFINITIVEMENT indisponible (photo en erreur, vidéo sans affiche),
   * à la place de la place réservée — la carte d'occurrence y met l'icône générique. Absent : place
   * réservée (Catalogue, inchangé).
   */
  readonly unavailable?: ReactNode;
  readonly imageTestID: string;
  readonly fallbackTestID: string;
  /**
   * Mosaïque de la carte de séance (D-600) : photo cadrée sur sa vue retenue (rectangle en pourcentage stocké avec l'asset,
   * absent : image entière) dans une case `box`, la vue couvrant la case autour de son centre (`cropFrame`). Les
   * dimensions viennent de la miniature, sinon du chargement. Absent : `contentFit="cover"` (rendu antérieur).
   */
  readonly crop?: { readonly box: { readonly width: number; readonly height: number }; readonly view: MediaView | null };
  /**
   * Recette iPhone du 26/11/2026 (mosaïque de la carte de séance) : appelé quand le média est DÉFINITIVEMENT indisponible
   * (photo en erreur, vidéo sans affiche), pour que l'appelant le traite comme une absence de photo. Absent : rien
   * (rendu inchangé pour les autres appelants).
   */
  readonly onUnavailable?: () => void;
};

/**
 * Contenu de la vignette d'un média (PRE-4 story 4.4, extrait de `ActivityCard` par PRE-6 story
 * 5.1b, rendu du Catalogue inchangé) :
 * - photo : `expo-image` sur l'URI ; erreur de lecture (`onError`) → place réservée, rattachée à
 *   l'URI (une autre photo en tête repart sans repli) ;
 * - vidéo : image d'affiche du générateur existant (`useCatalogueVideoCover` → `generateVideoPoster` :
 *   lecteur muet, jamais lancé, libéré aussitôt ; cache mémoire par URI, rien de persisté) ; place
 *   réservée pendant la génération et en cas d'échec.
 * Aucune lecture vidéo, aucun son, aucune cible tactile propre : le cadre appartient à l'appelant.
 */
export function MediaPreview({
  uri,
  isVideo,
  imageStyle,
  fallbackStyle,
  unavailable,
  imageTestID,
  fallbackTestID,
  crop,
  onUnavailable,
}: MediaPreviewProps) {
  const [loadedSize, setLoadedSize] = useState<{ readonly uri: string; readonly width: number; readonly height: number } | null>(null);
  // Échec rattaché à l'URI. Revue 5.1b : il est oublié dès que l'URI change (ajustement d'état au
  // rendu, sans effet) — revenir ensuite à la première URI la recharge au lieu de rester en échec.
  const [failedUri, setFailedUri] = useState<string | null>(null);
  if (failedUri !== null && failedUri !== uri) {
    setFailedUri(null);
  }
  const photoFailed = failedUri === uri;
  const cover = useCatalogueVideoCover(isVideo ? uri : null);
  const thumbnail = usePhotoThumbnail(isVideo || photoFailed ? null : uri);
  const definitelyUnavailable = isVideo ? cover.status === "failed" : photoFailed;
  useEffect(() => {
    if (definitelyUnavailable) onUnavailable?.();
  }, [definitelyUnavailable, onUnavailable]);
  const fallback =<View style={fallbackStyle} testID={fallbackTestID} />;
  const missing = unavailable !== undefined ? unavailable : fallback;
  if (isVideo) {
    if (cover.status === "ready") {
      return (
        <Image source={cover.image as never} style={imageStyle} contentFit="cover" accessible={false} testID={imageTestID} />
      );
    }
    return cover.status === "failed" ? missing : fallback;
  }
  if (photoFailed) return missing;
  // Recette iPhone du 19/11/2026 : miniature réduite gardée en mémoire (`photoThumbnails.ts`) ; place réservée
  // pendant son premier chargement ; photo d'origine si la miniature ne peut pas être produite (comportement antérieur).
  if (thumbnail === undefined) return fallback;
  if (crop) {
    const size =
      thumbnail && thumbnail.width > 0 && thumbnail.height > 0
        ? { width: thumbnail.width, height: thumbnail.height }
        : loadedSize?.uri === uri
          ? loadedSize
          : null;
    const frame = size ? cropFrame(crop.box, size, crop.view) : null;
    return (
      <View style={[{ width: crop.box.width, height: crop.box.height, overflow: "hidden" }, imageStyle as StyleProp<ViewStyle>]}>
        <Image
          source={thumbnail ?? { uri }}
          style={frame ? { position: "absolute", left: frame.left, top: frame.top, width: frame.width, height: frame.height } : { width: crop.box.width, height: crop.box.height, opacity: 0 }}
          contentFit="fill"
          accessible={false}
          onLoad={(event) => {
            const { width, height } = event.source;
            if (width > 0 && height > 0) setLoadedSize({ uri, width, height });
          }}
          onError={() => setFailedUri(uri)}
          testID={imageTestID}
        />
      </View>
    );
  }
  return (
    <Image
      source={thumbnail ?? { uri }}
      style={imageStyle}
      contentFit="cover"
      accessible={false}
      onError={() => setFailedUri(uri)}
      testID={imageTestID}
    />
  );
}
