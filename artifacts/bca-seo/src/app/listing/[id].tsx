import Feather from '@expo/vector-icons/Feather';
import { router, Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';
import type { ComponentProps } from 'react';
import { useCallback, useState } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';

import { MapFrame } from '@/components/MapFrame';
import { MediaGallery } from '@/components/MediaGallery';
import { Button, Card, ErrorBanner, Field, Loading, Notice, Screen, Section, StatusBadge } from '@/components/ui';
import { api, errorMessage } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { confirm, notify } from '@/lib/dialogs';
import { formatPhone, formatPlace, formatPrice, mapsLink, whatsappLink, years } from '@/lib/format';
import { kindInfo } from '@/lib/kinds';
import { mediaUrl } from '@/lib/media';
import type { Listing, Status } from '@/lib/types';
import { colors, fonts, space, type } from '@/theme';

interface Info {
  icon: ComponentProps<typeof Feather>['name'];
  label: string;
  value: string;
}

function InfoRow({ icon, label, value, last }: Info & { last: boolean }) {
  return (
    <View style={[styles.infoRow, last && styles.infoRowLast]}>
      <View style={styles.infoIcon}>
        <Feather name={icon} size={16} color={colors.blue} />
      </View>
      <View style={styles.infoText}>
        <Text style={type.small}>{label}</Text>
        <Text style={type.body}>{value}</Text>
      </View>
    </View>
  );
}

function LinkRow({ label, url }: { label: string; url: string }) {
  return (
    <Pressable
      accessibilityRole="link"
      onPress={() => void Linking.openURL(url)}
      style={({ pressed }) => [styles.linkRow, pressed && styles.pressed]}>
      <Feather name="external-link" size={16} color={colors.blue} />
      <Text style={styles.linkText}>{label}</Text>
    </Pressable>
  );
}

function AdminPanel({ listing, onChange }: { listing: Listing; onChange: (l: Listing) => void }) {
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState<Status | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function setStatus(status: Status) {
    setError(null);
    if (status === 'rejected' && !reason.trim()) {
      setError("Indiquez le motif du refus : il sera affiché à l'auteur de l'annonce.");
      return;
    }
    setBusy(status);
    try {
      const res = await api<{ item: Listing }>(`/admin/listings/${listing.id}/status`, {
        method: 'PATCH',
        body: { status, reason: reason.trim() || null },
      });
      onChange(res.item);
      setReason('');
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(null);
    }
  }

  return (
    <Card style={styles.adminBox}>
      <View style={styles.adminHead}>
        <Feather name="shield" size={16} color={colors.blue} />
        <Text style={type.heading}>Modération</Text>
      </View>
      <View style={styles.actions}>
        {listing.status !== 'approved' ? (
          <Button
            label="Approuver"
            variant="whatsapp"
            icon="check"
            loading={busy === 'approved'}
            onPress={() => setStatus('approved')}
          />
        ) : (
          <Button
            label="Remettre en attente"
            variant="secondary"
            loading={busy === 'pending'}
            onPress={() => setStatus('pending')}
          />
        )}
      </View>
      {listing.status !== 'rejected' ? (
        <>
          <Field
            label="Motif du refus"
            value={reason}
            onChangeText={setReason}
            placeholder="Ex. photos floues, numéro WhatsApp incorrect…"
            maxLength={300}
          />
          <Button
            label="Refuser l'annonce"
            variant="danger"
            icon="x"
            loading={busy === 'rejected'}
            onPress={() => setStatus('rejected')}
          />
        </>
      ) : null}
      {error ? <ErrorBanner message={error} /> : null}
    </Card>
  );
}

export default function ListingScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();
  const [listing, setListing] = useState<Listing | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await api<{ item: Listing }>(`/listings/${id}`);
      setListing(res.item);
      setError(null);
    } catch (err) {
      setError(errorMessage(err));
    }
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  if (error && !listing) {
    return (
      <Screen>
        <ErrorBanner message={error} onRetry={load} />
      </Screen>
    );
  }
  if (!listing) return <Loading />;

  const kind = kindInfo(listing.kind);
  const isOwner = user?.id === listing.owner.id;
  const isAdmin = user?.role === 'admin';
  const price = formatPrice(listing.price, listing.priceUnit);
  const place = formatPlace(listing);
  // Un professionnel a sa propre rubrique « Localisation », avec la carte de son quartier.
  const isPro = listing.kind === 'professionnel';
  const info: Info[] = [
    ...(isPro ? [] : [{ icon: 'map-pin', label: 'Localisation', value: place } as const]),
    ...(listing.experienceYears !== null
      ? [{ icon: 'award', label: 'Expérience', value: years(listing.experienceYears) } as const]
      : []),
    ...(listing.educationLevel
      ? [{ icon: 'book', label: "Niveau d'études", value: listing.educationLevel } as const]
      : []),
    { icon: 'phone', label: 'WhatsApp', value: formatPhone(listing.whatsapp) },
    { icon: 'user', label: 'Publié par', value: listing.owner.fullName },
  ];

  async function remove() {
    const ok = await confirm(
      'Supprimer cette annonce ?',
      'Les photos, vidéos et le CV seront aussi supprimés. Cette action est définitive.',
      'Supprimer',
      true,
    );
    if (!ok || !listing) return;
    setDeleting(true);
    try {
      await api(`/listings/${listing.id}`, { method: 'DELETE' });
      router.back();
    } catch (err) {
      notify('Suppression impossible', errorMessage(err));
      setDeleting(false);
    }
  }

  function contact() {
    if (!listing) return;
    const message = `Bonjour, je vous contacte depuis BCA SEO au sujet de « ${listing.title} ».`;
    Linking.openURL(whatsappLink(listing.whatsapp, message)).catch(() =>
      notify("WhatsApp n'a pas pu s'ouvrir", `Contactez directement le ${formatPhone(listing.whatsapp)}.`),
    );
  }

  function openMap() {
    Linking.openURL(mapsLink(place)).catch(() =>
      notify("Google Maps n'a pas pu s'ouvrir", `Cherchez « ${place} » dans Google Maps.`),
    );
  }

  return (
    <>
      <Stack.Screen options={{ title: kind.label }} />
      <Screen onRefresh={load}>
        {(isOwner || isAdmin) && listing.status ? (
          <Card style={styles.ownerBox}>
            <StatusBadge status={listing.status} />
            {listing.status === 'pending' ? (
              <Notice tone="warning">Cette annonce sera visible dans la recherche après validation.</Notice>
            ) : null}
            {listing.status === 'rejected' && listing.rejectReason ? (
              <Notice tone="warning">Motif du refus : {listing.rejectReason}</Notice>
            ) : null}
            <View style={styles.actions}>
              {/* L'éditeur est réservé aux annonceurs (voir la navigation racine). */}
              {isAdmin ? null : (
                <Button
                  label="Modifier"
                  variant="secondary"
                  icon="edit-2"
                  onPress={() => router.push({ pathname: '/listing/edit', params: { id: listing.id } })}
                />
              )}
              <Button label="Supprimer" variant="danger" icon="trash-2" loading={deleting} onPress={remove} />
            </View>
          </Card>
        ) : null}

        {isAdmin ? <AdminPanel listing={listing} onChange={setListing} /> : null}

        <MediaGallery media={listing.media} />

        <Card style={styles.titleBlock}>
          <View style={styles.titleText}>
            <Text style={styles.kind}>{kind.label}</Text>
            <Text style={type.display}>{listing.title}</Text>
            {listing.profession ? <Text style={styles.profession}>{listing.profession}</Text> : null}
            {price ? <Text style={styles.price}>{price}</Text> : null}
          </View>
          <Button label="Contacter sur WhatsApp" variant="whatsapp" icon="message-circle" onPress={contact} />
        </Card>

        <Section title="Informations">
          <View>
            {info.map((row, i) => (
              <InfoRow key={row.label} {...row} last={i === info.length - 1} />
            ))}
          </View>
          {listing.cvUrl ? <LinkRow label="Voir le CV (PDF)" url={mediaUrl(listing.cvUrl)} /> : null}
          {listing.portfolioUrl ? <LinkRow label="Voir le portfolio" url={listing.portfolioUrl} /> : null}
        </Section>

        {isPro ? (
          <Section title="Localisation">
            <View style={styles.place}>
              <Text style={type.body}>{place}</Text>
              <Text style={type.small}>
                {listing.district
                  ? "Quartier indiqué par le professionnel, pas son adresse exacte."
                  : "Ville indiquée par le professionnel, pas son adresse exacte."}
              </Text>
            </View>
            {listing.mapUrl ? <MapFrame url={listing.mapUrl} title={`Carte : ${place}`} /> : null}
            <Button label="Ouvrir dans Google Maps" variant="secondary" icon="map-pin" onPress={openMap} />
          </Section>
        ) : null}

        {listing.description ? (
          <Section title="Description">
            <Text style={type.body}>{listing.description}</Text>
          </Section>
        ) : null}
      </Screen>
    </>
  );
}

const styles = StyleSheet.create({
  ownerBox: { gap: space.md },
  adminBox: { gap: space.md, borderColor: colors.blueLine },
  adminHead: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  titleBlock: { gap: space.lg },
  titleText: { gap: 4 },
  kind: { fontFamily: fonts.semibold, fontSize: 12, color: colors.green, textTransform: 'uppercase', letterSpacing: 1 },
  profession: { fontFamily: fonts.medium, fontSize: 17, lineHeight: 24, color: colors.blue },
  price: { fontFamily: fonts.bold, fontSize: 20, lineHeight: 26, color: colors.greenDark, marginTop: space.xs },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingVertical: space.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  infoRowLast: { borderBottomWidth: 0, paddingBottom: 0 },
  infoIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.blueSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoText: { flex: 1, minWidth: 0 },
  place: { gap: 2 },
  linkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    alignSelf: 'flex-start',
    paddingVertical: space.sm,
  },
  linkText: { fontFamily: fonts.semibold, fontSize: 15, color: colors.blue, textDecorationLine: 'underline' },
  pressed: { opacity: 0.6 },
});
