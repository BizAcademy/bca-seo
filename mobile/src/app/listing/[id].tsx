import Feather from '@expo/vector-icons/Feather';
import { router, Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';
import type { ComponentProps } from 'react';
import { useCallback, useState } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';

import { MediaGallery } from '@/components/MediaGallery';
import { Button, ErrorBanner, Field, Loading, Notice, Screen, Section, StatusBadge } from '@/components/ui';
import { api, errorMessage } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { confirm, notify } from '@/lib/dialogs';
import { formatPhone, formatPlace, formatPrice, whatsappLink, years } from '@/lib/format';
import { kindInfo } from '@/lib/kinds';
import type { Listing, Status } from '@/lib/types';
import { colors, radius, space, type } from '@/theme';

function InfoRow({ icon, label, value }: { icon: ComponentProps<typeof Feather>['name']; label: string; value: string }) {
  return (
    <View style={styles.infoRow}>
      <Feather name={icon} size={16} color={colors.blue} style={styles.infoIcon} />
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
    <View style={styles.adminBox}>
      <Text style={type.heading}>Modération</Text>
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
    </View>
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

  return (
    <>
      <Stack.Screen options={{ title: kind.label }} />
      <Screen onRefresh={load}>
        {(isOwner || isAdmin) && listing.status ? (
          <View style={styles.ownerBox}>
            <StatusBadge status={listing.status} />
            {listing.status === 'pending' ? (
              <Notice tone="warning">Cette annonce sera visible dans la recherche après validation.</Notice>
            ) : null}
            {listing.status === 'rejected' && listing.rejectReason ? (
              <Notice tone="warning">Motif du refus : {listing.rejectReason}</Notice>
            ) : null}
            <View style={styles.actions}>
              <Button
                label="Modifier"
                variant="secondary"
                icon="edit-2"
                onPress={() => router.push({ pathname: '/listing/edit', params: { id: listing.id } })}
              />
              <Button label="Supprimer" variant="danger" icon="trash-2" loading={deleting} onPress={remove} />
            </View>
          </View>
        ) : null}

        {isAdmin ? <AdminPanel listing={listing} onChange={setListing} /> : null}

        <MediaGallery media={listing.media} />

        <View style={styles.titleBlock}>
          <Text style={styles.kind}>{kind.label}</Text>
          <Text style={type.display}>{listing.title}</Text>
          {listing.profession ? <Text style={styles.profession}>{listing.profession}</Text> : null}
          {price ? <Text style={styles.price}>{price}</Text> : null}
        </View>

        <Button label="Contacter sur WhatsApp" variant="whatsapp" icon="message-circle" onPress={contact} />

        <Section title="Informations">
          <View style={styles.infoList}>
            <InfoRow icon="map-pin" label="Localisation" value={formatPlace(listing)} />
            {listing.experienceYears !== null ? (
              <InfoRow icon="award" label="Expérience" value={years(listing.experienceYears)} />
            ) : null}
            {listing.educationLevel ? (
              <InfoRow icon="book" label="Niveau d'études" value={listing.educationLevel} />
            ) : null}
            <InfoRow icon="phone" label="WhatsApp" value={formatPhone(listing.whatsapp)} />
            <InfoRow icon="user" label="Publié par" value={listing.owner.fullName} />
          </View>
          {listing.cvUrl ? <LinkRow label="Voir le CV (PDF)" url={listing.cvUrl} /> : null}
          {listing.portfolioUrl ? <LinkRow label="Voir le portfolio" url={listing.portfolioUrl} /> : null}
        </Section>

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
  ownerBox: { gap: space.md, padding: space.lg, borderRadius: radius.lg, backgroundColor: colors.surface },
  adminBox: {
    gap: space.md,
    padding: space.lg,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.blue,
  },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  titleBlock: { gap: 4 },
  kind: { ...type.label, color: colors.green, textTransform: 'uppercase', letterSpacing: 0.8 },
  profession: { ...type.heading, color: colors.blue },
  price: { ...type.title, color: colors.greenDark, marginTop: space.xs },
  infoList: { borderWidth: 1, borderColor: colors.line, borderRadius: radius.lg },
  infoRow: {
    flexDirection: 'row',
    gap: space.md,
    padding: space.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  infoIcon: { marginTop: 3 },
  infoText: { flex: 1 },
  linkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    paddingVertical: space.sm,
  },
  linkText: { ...type.body, color: colors.blue, fontWeight: '600', textDecorationLine: 'underline' },
  pressed: { opacity: 0.6 },
});
