import { Image } from 'expo-image';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { initials } from '@/lib/format';
import { mediaUrl } from '@/lib/media';
import { colors, fonts } from '@/theme';

/** Photo de profil d'une personne ; ses initiales si elle n'en a pas, ou si la photo est illisible. */
export function Avatar({
  name,
  url,
  size,
  radius = size / 2,
}: {
  name: string;
  url?: string | null;
  size: number;
  radius?: number;
}) {
  const [failedUri, setFailedUri] = useState<string | null>(null);
  const uri = url ? mediaUrl(url) : null;
  const frame = { width: size, height: size, borderRadius: radius };

  if (uri && uri !== failedUri) {
    return (
      <Image
        source={{ uri }}
        style={[styles.photo, frame]}
        contentFit="cover"
        transition={150}
        onError={() => setFailedUri(uri)}
        accessibilityLabel={`Photo de ${name}`}
      />
    );
  }
  return (
    <View style={[styles.initials, frame]} aria-hidden>
      <Text style={[styles.text, { fontSize: Math.round(size * 0.34) }]}>{initials(name)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  photo: { backgroundColor: colors.surface },
  initials: { alignItems: 'center', justifyContent: 'center', backgroundColor: colors.blueSoft },
  text: { fontFamily: fonts.bold, color: colors.blue },
});
