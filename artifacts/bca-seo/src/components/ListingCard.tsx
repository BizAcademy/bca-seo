import Feather from '@expo/vector-icons/Feather';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useAuth } from '@/lib/auth';
import { formatPlace, formatPrice, years } from '@/lib/format';
import { kindInfo } from '@/lib/kinds';
import { mediaUrl } from '@/lib/media';
import type { Listing } from '@/lib/types';
import { colors, fonts, radius, shadow, space, type } from '@/theme';

import { Avatar } from './Avatar';
import { StatusBadge } from './ui';

/** Un professionnel est présenté par sa photo de profil, un lieu par la première photo de l'annonce. */
function CardPhoto({ listing }: { listing: Listing }) {
  const { user } = useAuth();
  if (listing.kind === 'professionnel') {
    // Sa propre carte suit tout de suite un changement de photo, sans recharger la liste.
    const url = user?.id === listing.owner.id ? user.photoUrl : listing.owner.photoUrl;
    return <Avatar name={listing.owner.fullName} url={url} size={styles.cover.width} radius={styles.cover.borderRadius} />;
  }
  if (listing.coverUrl) {
    return (
      <Image source={{ uri: mediaUrl(listing.coverUrl) }} style={styles.cover} contentFit="cover" transition={150} />
    );
  }
  return (
    <View style={[styles.cover, styles.placeholder]}>
      <Feather name={kindInfo(listing.kind).icon} size={26} color={colors.blue} />
    </View>
  );
}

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
      <CardPhoto listing={listing} />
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
          <Text style={[type.small, styles.place]} numberOfLines={1}>
            {formatPlace(listing)}
          </Text>
        </View>
        {price ? <Text style={styles.price}>{price}</Text> : null}
        {showStatus && listing.status ? <StatusBadge status={listing.status} /> : null}
      </View>
      <Feather name="chevron-right" size={18} color={colors.placeholder} style={styles.chevron} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    gap: 14,
    padding: space.md,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.lg,
    backgroundColor: colors.white,
    boxShadow: shadow.card,
  },
  pressed: { borderColor: colors.blueLine, boxShadow: shadow.raised },
  cover: { width: 96, height: 96, borderRadius: 14, backgroundColor: colors.surface },
  placeholder: { alignItems: 'center', justifyContent: 'center', backgroundColor: colors.blueSoft },
  body: { flex: 1, gap: 4, minWidth: 0, justifyContent: 'center' },
  subtitle: { fontFamily: fonts.medium, fontSize: 14, lineHeight: 20, color: colors.blue },
  row: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  place: { flexShrink: 1 },
  price: { fontFamily: fonts.bold, fontSize: 15, lineHeight: 22, color: colors.greenDark },
  chevron: { alignSelf: 'center' },
});
