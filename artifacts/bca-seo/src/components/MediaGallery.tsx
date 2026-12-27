import Feather from '@expo/vector-icons/Feather';
import { Image } from 'expo-image';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { mediaUrl } from '@/lib/media';
import type { Media } from '@/lib/types';
import { colors, fonts, radius, space } from '@/theme';

function VideoItem({ url, width }: { url: string; width: number }) {
  const player = useVideoPlayer(url);
  return (
    <VideoView
      player={player}
      style={[styles.item, { width }]}
      nativeControls
      contentFit="contain"
    />
  );
}

/** Une photo illisible (fichier absent, réseau coupé) est signalée, au lieu d'un cadre vide. */
function PhotoItem({ url, width }: { url: string; width: number }) {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <View style={[styles.item, styles.photo, styles.missing, { width }]}>
        <Feather name="image" size={30} color={colors.placeholder} />
        <Text style={styles.missingText}>Photo indisponible</Text>
      </View>
    );
  }
  return (
    <Image
      source={{ uri: url }}
      style={[styles.item, styles.photo, { width }]}
      contentFit="cover"
      transition={150}
      onError={() => setFailed(true)}
      accessibilityLabel="Photo de l'annonce"
    />
  );
}

/** Galerie défilante : photos et vidéos d'une annonce. */
export function MediaGallery({ media }: { media: Media[] }) {
  const [width, setWidth] = useState(0);
  const [index, setIndex] = useState(0);

  if (media.length === 0) return null;

  return (
    <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={styles.wrap}>
      {width > 0 ? (
        <ScrollView
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={(e) => setIndex(Math.round(e.nativeEvent.contentOffset.x / width))}
          onScroll={(e) => setIndex(Math.round(e.nativeEvent.contentOffset.x / width))}
          scrollEventThrottle={100}>
          {media.map((m) =>
            m.type === 'video' ? (
              <VideoItem key={m.id} url={mediaUrl(m.url)} width={width} />
            ) : (
              <PhotoItem key={m.id} url={mediaUrl(m.url)} width={width} />
            ),
          )}
        </ScrollView>
      ) : null}
      {media.length > 1 ? (
        <View style={styles.counter}>
          <Text style={styles.counterText}>
            {Math.min(index + 1, media.length)} / {media.length}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { borderRadius: radius.lg, overflow: 'hidden', backgroundColor: colors.surface },
  // Fond sombre pour les vidéos seulement ; les photos ont un fond clair pendant le chargement.
  item: { aspectRatio: 4 / 3, backgroundColor: colors.ink },
  photo: { backgroundColor: colors.surface },
  missing: { alignItems: 'center', justifyContent: 'center', gap: space.sm },
  missingText: { fontFamily: fonts.medium, fontSize: 14, color: colors.muted },
  counter: {
    position: 'absolute',
    right: space.md,
    bottom: space.md,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(16, 24, 40, 0.72)',
  },
  counterText: { fontFamily: fonts.semibold, color: colors.white, fontSize: 12 },
});
