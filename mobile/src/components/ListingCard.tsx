import Feather from '@expo/vector-icons/Feather';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { formatPlace, formatPrice, years } from '@/lib/format';
import { kindInfo } from '@/lib/kinds';
import type { Listing } from '@/lib/types';
import { colors, radius, space, type } from '@/theme';

import { StatusBadge } from './ui';

export function ListingCard({ listing, showStatus = false }: { listing: Listing; showStatus?: boolean }) {
  const kind = kindInfo(listing.kind);
  const price = formatPrice(listing.price, listing.priceUnit);
  const subtitle =
    listing.kind === 'professionnel'
      ? [listing.profession, listing.experienceYears !== null ? years(listing.experienceYears) : null]
          .filter(Boolean)
          .join(' · ')
      : kind.label;

  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={listing.title}
      onPress={() => router.push({ pathname: '/listing/[id]', params: { id: listing.id } })}
      style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [
        styles.card,
        (pressed || hovered) && styles.pressed,
      ]}>
        {listing.coverUrl ? (
          <Image source={{ uri: listing.coverUrl }} style={styles.cover} contentFit="cover" transition={150} />
        ) : (
          <View style={[styles.cover, styles.placeholder]}>
            <Feather name={kind.icon} size={26} color={colors.blue} />
          </View>
        )}
        <View style={styles.body}>
          <Text style={type.heading} numberOfLines={2}>
            {listing.title}
          </Text>
          {subtitle ? (
            <Text style={styles.subtitle} numberOfLines={1}>
              {subtitle}
            </Text>
          ) : null}
          <View style={styles.row}>
            <Feather name="map-pin" size={13} color={colors.muted} />
            <Text style={type.small} numberOfLines={1}>
              {formatPlace(listing)}
            </Text>
          </View>
          {price ? <Text style={styles.price}>{price}</Text> : null}
          {showStatus && listing.status ? <StatusBadge status={listing.status} /> : null}
        </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    gap: space.md,
    padding: space.md,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.lg,
    backgroundColor: colors.white,
  },
  pressed: { backgroundColor: colors.surface },
  cover: { width: 92, height: 92, borderRadius: radius.md, backgroundColor: colors.surface },
  placeholder: { alignItems: 'center', justifyContent: 'center', backgroundColor: colors.blueSoft },
  body: { flex: 1, gap: 4, minWidth: 0 },
  subtitle: { ...type.body, color: colors.blue, fontWeight: '600' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  price: { ...type.body, fontWeight: '700', color: colors.greenDark },
});
