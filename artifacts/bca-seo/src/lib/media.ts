import { API_URL } from './api';

/**
 * Adresse d'un fichier envoyé (photo, vidéo ou CV).
 * L'API la construit avec son réglage PUBLIC_URL : s'il manque sur le serveur, elle désigne
 * « localhost » et le fichier est illisible pour tout le monde. On ne garde donc que le chemin,
 * et on passe par l'adresse de l'API, que l'application sait déjà joindre.
 */
export function mediaUrl(url: string): string {
  const at = url.indexOf('/uploads/');
  return at === -1 ? url : `${API_URL}${url.slice(at)}`;
}
