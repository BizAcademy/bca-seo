import type { ImagePickerAsset } from 'expo-image-picker';

import type { PickedFile } from './api';

function guessMime(asset: ImagePickerAsset): string {
  if (asset.mimeType) return asset.mimeType;
  const ext = (asset.fileName ?? asset.uri).split('.').pop()?.toLowerCase();
  if (asset.type === 'video') return ext === 'mov' ? 'video/quicktime' : ext === 'webm' ? 'video/webm' : 'video/mp4';
  return ext === 'png' ? 'image/png' : ext === 'webp' ? 'image/webp' : 'image/jpeg';
}

/** Fichier prêt à envoyer à l'API, depuis une photo ou vidéo choisie dans la galerie. */
export function pickedFromAsset(asset: ImagePickerAsset): PickedFile {
  const mimeType = guessMime(asset);
  return {
    uri: asset.uri,
    name: asset.fileName ?? `media-${Date.now()}.${mimeType.split('/')[1] ?? 'jpg'}`,
    mimeType,
    file: asset.file,
  };
}
