import type { MapFrameProps } from './MapFrame';

import { colors } from '@/theme';

export function MapFrame({ url, title }: MapFrameProps) {
  return (
    <iframe
      src={url}
      title={title}
      loading="lazy"
      allowFullScreen
      // Le site envoie « no-referrer » par défaut ; Google a besoin du domaine pour accepter la clé.
      referrerPolicy="strict-origin-when-cross-origin"
      style={{
        display: 'block',
        width: '100%',
        height: 280,
        border: 0,
        borderRadius: 12,
        backgroundColor: colors.blueSoft,
      }}
    />
  );
}
