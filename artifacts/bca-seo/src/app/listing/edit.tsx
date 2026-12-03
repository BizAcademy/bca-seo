import Feather from '@expo/vector-icons/Feather';
import * as DocumentPicker from 'expo-document-picker';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';

import { Button, Chips, EmptyState, ErrorBanner, Field, Loading, Notice, Screen, Section } from '@/components/ui';
import { api, ApiError, errorMessage, fileForm, type PickedFile } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { confirm, notify } from '@/lib/dialogs';
import { parseNumber } from '@/lib/format';
import { EDUCATION_LEVELS, KINDS } from '@/lib/kinds';
import type { Kind, Listing } from '@/lib/types';
import { colors, fonts, radius, space, type } from '@/theme';

const MAX_MEDIA = 15;

interface Form {
  kind: Kind;
  title: string;
  description: string;
  profession: string;
  experienceYears: string;
  educationLevel: string;
  portfolioUrl: string;
  country: string;
  city: string;
  district: string;
  whatsapp: string;
  price: string;
  priceUnit: string;
}

function emptyForm(defaults: { whatsapp: string; country: string; city: string }): Form {
  return {
    kind: 'professionnel',
    title: '',
    description: '',
    profession: '',
    experienceYears: '',
    educationLevel: '',
    portfolioUrl: '',
    price: '',
    priceUnit: '',
    district: '',
    ...defaults,
  };
}

function formFrom(l: Listing): Form {
  return {
    kind: l.kind,
    title: l.title,
    description: l.description,
    profession: l.profession ?? '',
    experienceYears: l.experienceYears !== null ? String(l.experienceYears) : '',
    educationLevel: l.educationLevel ?? '',
    portfolioUrl: l.portfolioUrl ?? '',
    country: l.country,
    city: l.city,
    district: l.district ?? '',
    whatsapp: l.whatsapp,
    price: l.price !== null ? String(l.price) : '',
    priceUnit: l.priceUnit ?? '',
  };
}

const PRICE_UNITS: Partial<Record<Kind, string>> = {
  logement: 'FCFA / mois',
  hotel: 'FCFA / nuit',
  piscine: 'FCFA / entrée',
  ecole: 'FCFA / an',
};

function guessMime(asset: ImagePicker.ImagePickerAsset): string {
  if (asset.mimeType) return asset.mimeType;
  const ext = (asset.fileName ?? asset.uri).split('.').pop()?.toLowerCase();
  if (asset.type === 'video') return ext === 'mov' ? 'video/quicktime' : ext === 'webm' ? 'video/webm' : 'video/mp4';
  return ext === 'png' ? 'image/png' : ext === 'webp' ? 'image/webp' : 'image/jpeg';
}

export default function EditListingScreen() {
  const params = useLocalSearchParams<{ id?: string }>();
  const { user } = useAuth();
  const [listingId, setListingId] = useState<string | null>(params.id ?? null);
  const [listing, setListing] = useState<Listing | null>(null);
  const [form, setForm] = useState<Form>(() =>
    emptyForm({ whatsapp: user?.whatsapp ?? '', country: user?.country ?? '', city: user?.city ?? '' }),
  );
  const [loading, setLoading] = useState(!!params.id);
  const [errors, setErrors] = useState<Partial<Record<keyof Form, string>>>({});
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [upload, setUpload] = useState<string | null>(null);

  useEffect(() => {
    if (!params.id) return;
    api<{ item: Listing }>(`/listings/${params.id}`)
      .then((res) => {
        setListing(res.item);
        setForm(formFrom(res.item));
      })
      .catch((err: unknown) => setError(errorMessage(err)))
      .finally(() => setLoading(false));
  }, [params.id]);

  if (!user) {
    return (
      <Screen>
        <EmptyState
          title="Connexion requise"
          text="Connectez-vous pour publier une annonce."
          action={<Button label="Se connecter" onPress={() => router.replace('/account')} />}
        />
      </Screen>
    );
  }
  if (loading) return <Loading />;

  const isPro = form.kind === 'professionnel';
  const set = <K extends keyof Form>(key: K) => (value: Form[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined }));
    setSaved(false);
  };

  function validate(): Record<string, unknown> | null {
    const next: Partial<Record<keyof Form, string>> = {};
    if (form.title.trim().length < 3) next.title = 'Titre : 3 caractères minimum.';
    if (isPro && !form.profession.trim()) next.profession = 'Indiquez votre métier.';
    if (form.country.trim().length < 2) next.country = 'Indiquez le pays.';
    if (form.city.trim().length < 2) next.city = 'Indiquez la ville.';
    if (!/^\+[1-9]\d{6,14}$/.test(form.whatsapp.replace(/[\s.-]/g, ''))) {
      next.whatsapp = 'Format international, ex. +237 690 00 00 00.';
    }
    const exp = parseNumber(form.experienceYears);
    if (isPro && (Number.isNaN(exp) || (exp !== null && (!Number.isInteger(exp) || exp > 70)))) {
      next.experienceYears = 'Nombre entier entre 0 et 70.';
    }
    const price = parseNumber(form.price);
    if (!isPro && Number.isNaN(price)) next.price = 'Montant invalide.';
    if (form.portfolioUrl.trim() && !/^https?:\/\/\S+\.\S+$/i.test(form.portfolioUrl.trim())) {
      next.portfolioUrl = 'Le lien doit commencer par https://';
    }
    setErrors(next);
    if (Object.keys(next).length > 0) return null;

    return {
      kind: form.kind,
      title: form.title,
      description: form.description,
      profession: isPro ? form.profession : null,
      experienceYears: isPro ? exp : null,
      educationLevel: isPro ? form.educationLevel : null,
      portfolioUrl: form.portfolioUrl,
      country: form.country,
      city: form.city,
      district: form.district,
      whatsapp: form.whatsapp,
      price: isPro ? null : price,
      priceUnit: isPro || price === null ? null : form.priceUnit || PRICE_UNITS[form.kind] || null,
    };
  }

  async function save() {
    setError(null);
    const payload = validate();
    if (!payload) {
      setError('Corrigez les champs indiqués en rouge.');
      return;
    }
    setSaving(true);
    try {
      const res = listingId
        ? await api<{ item: Listing }>(`/listings/${listingId}`, { method: 'PUT', body: payload })
        : await api<{ item: Listing }>('/listings', { method: 'POST', body: payload });
      setListing(res.item);
      setListingId(res.item.id);
      setForm(formFrom(res.item));
      setSaved(true);
    } catch (err) {
      if (err instanceof ApiError && err.field) {
        setErrors({ [err.field]: err.message });
        setError('Corrigez les champs indiqués en rouge.');
      } else {
        setError(errorMessage(err));
      }
    } finally {
      setSaving(false);
    }
  }

  async function addMedia() {
    if (!listingId || !listing) return;
    const remaining = MAX_MEDIA - listing.media.length;
    if (remaining <= 0) {
      notify('Limite atteinte', `${MAX_MEDIA} photos et vidéos maximum par annonce.`);
      return;
    }
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      notify('Autorisation refusée', "Autorisez l'accès à vos photos dans les réglages du téléphone.");
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images', 'videos'],
      allowsMultipleSelection: true,
      selectionLimit: remaining,
      quality: 0.8,
    });
    if (result.canceled) return;

    let current = listing;
    const assets = result.assets.slice(0, remaining);
    try {
      for (const [i, asset] of assets.entries()) {
        setUpload(`Envoi ${i + 1} sur ${assets.length}…`);
        const mimeType = guessMime(asset);
        const file: PickedFile = {
          uri: asset.uri,
          name: asset.fileName ?? `media-${Date.now()}.${mimeType.split('/')[1] ?? 'jpg'}`,
          mimeType,
          file: asset.file,
        };
        const res = await api<{ item: Listing }>(`/listings/${listingId}/media`, {
          method: 'POST',
          form: fileForm(file),
        });
        current = res.item;
        setListing(current);
      }
    } catch (err) {
      notify('Envoi interrompu', errorMessage(err));
    } finally {
      setUpload(null);
    }
  }

  async function removeMedia(mediaId: string) {
    if (!listingId) return;
    const ok = await confirm('Retirer ce fichier ?', "Il sera supprimé de l'annonce.", 'Retirer', true);
    if (!ok) return;
    try {
      const res = await api<{ item: Listing }>(`/listings/${listingId}/media/${mediaId}`, {
        method: 'DELETE',
      });
      setListing(res.item);
    } catch (err) {
      notify('Suppression impossible', errorMessage(err));
    }
  }

  async function addCv() {
    if (!listingId) return;
    const result = await DocumentPicker.getDocumentAsync({
      type: 'application/pdf',
      copyToCacheDirectory: true,
    });
    if (result.canceled) return;
    const doc = result.assets[0];
    if (!doc) return;
    setUpload('Envoi du CV…');
    try {
      const res = await api<{ item: Listing }>(`/listings/${listingId}/cv`, {
        method: 'POST',
        form: fileForm({ uri: doc.uri, name: doc.name, mimeType: doc.mimeType ?? 'application/pdf', file: doc.file }),
      });
      setListing(res.item);
    } catch (err) {
      notify('Envoi impossible', errorMessage(err));
    } finally {
      setUpload(null);
    }
  }

  return (
    <>
      <Stack.Screen options={{ title: listingId ? 'Modifier l’annonce' : 'Nouvelle annonce' }} />
      <Screen>
        <Notice tone="info">
          Chaque annonce est vérifiée par l’équipe BCA SEO avant d’apparaître dans la recherche.
        </Notice>

        <Section title="Type d’annonce">
          <Chips
            options={KINDS.map((k) => ({ value: k.value, label: k.label }))}
            value={form.kind}
            onChange={set('kind')}
          />
        </Section>

        <Section title={isPro ? 'Votre profil' : 'Présentation'}>
          <Field
            label={isPro ? 'Titre du profil' : 'Nom de l’établissement ou du bien'}
            value={form.title}
            onChangeText={set('title')}
            placeholder={isPro ? 'Ex. Électricien bâtiment et dépannage' : 'Ex. Appartement 2 chambres meublé'}
            maxLength={100}
            error={errors.title}
          />
          {isPro ? (
            <>
              <Field
                label="Métier"
                value={form.profession}
                onChangeText={set('profession')}
                placeholder="Ex. Électricien, Comptable, Photographe"
                maxLength={80}
                error={errors.profession}
              />
              <Field
                label="Années d’expérience"
                value={form.experienceYears}
                onChangeText={set('experienceYears')}
                keyboardType="number-pad"
                inputMode="numeric"
                maxLength={2}
                error={errors.experienceYears}
              />
              <Chips
                label="Niveau d’études"
                options={EDUCATION_LEVELS.map((e) => ({ value: e, label: e }))}
                value={form.educationLevel || null}
                onChange={set('educationLevel')}
              />
            </>
          ) : null}
          <Field
            label="Description"
            value={form.description}
            onChangeText={set('description')}
            multiline
            maxLength={3000}
            placeholder={
              isPro
                ? 'Vos services, vos réalisations, vos disponibilités…'
                : 'Équipements, capacité, horaires, conditions…'
            }
            error={errors.description}
          />
          <Field
            label={isPro ? 'Lien du portfolio (facultatif)' : 'Site web (facultatif)'}
            value={form.portfolioUrl}
            onChangeText={set('portfolioUrl')}
            autoCapitalize="none"
            keyboardType="url"
            inputMode="url"
            placeholder="https://"
            error={errors.portfolioUrl}
          />
        </Section>

        {!isPro ? (
          <Section title="Prix indicatif (facultatif)">
            <View style={styles.row}>
              <View style={styles.col}>
                <Field
                  label="Montant"
                  value={form.price}
                  onChangeText={set('price')}
                  keyboardType="decimal-pad"
                  inputMode="decimal"
                  error={errors.price}
                />
              </View>
              <View style={styles.col}>
                <Field
                  label="Unité"
                  value={form.priceUnit}
                  onChangeText={set('priceUnit')}
                  placeholder={PRICE_UNITS[form.kind] ?? 'FCFA'}
                  maxLength={30}
                />
              </View>
            </View>
          </Section>
        ) : null}

        <Section title="Localisation et contact">
          <View style={styles.row}>
            <View style={styles.col}>
              <Field label="Pays" value={form.country} onChangeText={set('country')} error={errors.country} />
            </View>
            <View style={styles.col}>
              <Field label="Ville" value={form.city} onChangeText={set('city')} error={errors.city} />
            </View>
          </View>
          <Field
            label="Quartier"
            value={form.district}
            onChangeText={set('district')}
            maxLength={80}
            error={errors.district}
          />
          <Field
            label="Numéro WhatsApp"
            value={form.whatsapp}
            onChangeText={set('whatsapp')}
            keyboardType="phone-pad"
            inputMode="tel"
            placeholder="+237 690 00 00 00"
            hint="Les visiteurs vous contacteront sur ce numéro."
            error={errors.whatsapp}
          />
        </Section>

        {error ? <ErrorBanner message={error} /> : null}
        {saved ? (
          <Notice tone="success">
            Annonce enregistrée et envoyée en vérification.
            {listing && listing.media.length === 0 ? ' Ajoutez maintenant vos photos et vidéos ci-dessous.' : ''}
          </Notice>
        ) : null}
        <Button label={listingId ? 'Enregistrer les modifications' : 'Enregistrer l’annonce'} onPress={save} loading={saving} />

        {listing ? (
          <>
            <Section
              title={`Photos et vidéos (${listing.media.length}/${MAX_MEDIA})`}
              action={
                <Button
                  label="Ajouter"
                  variant="secondary"
                  icon="upload"
                  onPress={addMedia}
                  disabled={!!upload}
                />
              }>
              <Text style={type.small}>Photos JPG, PNG ou WebP (10 Mo max). Vidéos MP4 ou MOV (50 Mo max).</Text>
              {upload ? <Notice tone="info">{upload}</Notice> : null}
              {listing.media.length > 0 ? (
                <View style={styles.grid}>
                  {listing.media.map((m) => (
                    <View key={m.id} style={styles.thumbWrap}>
                      {m.type === 'image' ? (
                        <Image source={{ uri: m.url }} style={styles.thumb} contentFit="cover" />
                      ) : (
                        <View style={[styles.thumb, styles.videoThumb]}>
                          <Feather name="film" size={24} color={colors.white} />
                          <Text style={styles.videoLabel}>Vidéo</Text>
                        </View>
                      )}
                      <Pressable
                        onPress={() => removeMedia(m.id)}
                        accessibilityLabel="Retirer ce fichier"
                        style={({ pressed }) => [styles.remove, pressed && styles.pressed]}>
                        <Feather name="x" size={16} color={colors.white} />
                      </Pressable>
                    </View>
                  ))}
                </View>
              ) : null}
            </Section>

            {isPro ? (
              <Section
                title="CV"
                action={
                  <Button
                    label={listing.cvUrl ? 'Remplacer' : 'Ajouter un PDF'}
                    variant="secondary"
                    icon="file-text"
                    onPress={addCv}
                    disabled={!!upload}
                  />
                }>
                {listing.cvUrl ? (
                  <Pressable onPress={() => void Linking.openURL(listing.cvUrl!)} accessibilityRole="link">
                    <Text style={styles.link}>Voir le CV actuel</Text>
                  </Pressable>
                ) : (
                  <Text style={type.small}>Aucun CV. Format PDF, 50 Mo maximum.</Text>
                )}
              </Section>
            ) : null}

            <Button
              label="Voir l’annonce"
              variant="ghost"
              onPress={() => router.replace({ pathname: '/listing/[id]', params: { id: listing.id } })}
            />
          </>
        ) : (
          <Text style={type.small}>Vous pourrez ajouter photos, vidéos et CV après le premier enregistrement.</Text>
        )}
      </Screen>
    </>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: space.md },
  col: { flex: 1 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  thumbWrap: { position: 'relative' },
  thumb: { width: 104, height: 104, borderRadius: radius.md, backgroundColor: colors.surface },
  videoThumb: { backgroundColor: colors.ink, alignItems: 'center', justifyContent: 'center', gap: 4 },
  videoLabel: { fontFamily: fonts.semibold, color: colors.white, fontSize: 12 },
  remove: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(16, 24, 40, 0.75)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { opacity: 0.7 },
  link: { fontFamily: fonts.semibold, fontSize: 15, color: colors.blue, textDecorationLine: 'underline' },
});
