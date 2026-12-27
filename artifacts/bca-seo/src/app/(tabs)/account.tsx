import Feather from '@expo/vector-icons/Feather';
import * as ImagePicker from 'expo-image-picker';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Avatar } from '@/components/Avatar';
import { Button, Card, ErrorBanner, Field, Notice, Screen, Section } from '@/components/ui';
import { api, ApiError, errorMessage, fileForm } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { confirm, notify } from '@/lib/dialogs';
import { pickedFromAsset } from '@/lib/pick';
import type { User } from '@/lib/types';
import { colors, fonts, radius, space, type } from '@/theme';

/** Nom, e-mail et photo de profil. */
function Identity({ user }: { user: User }) {
  const { setUser } = useAuth();
  const [busy, setBusy] = useState(false);

  async function choose() {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      notify('Autorisation refusée', "Autorisez l'accès à vos photos dans les réglages du téléphone.");
      return;
    }
    // Sur téléphone, l'utilisateur recadre sa photo en carré. Sur le web, elle est centrée automatiquement.
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
    });
    const asset = result.canceled ? undefined : result.assets[0];
    if (!asset) return;
    setBusy(true);
    try {
      const res = await api<{ user: User }>('/me/photo', { method: 'PUT', form: fileForm(pickedFromAsset(asset)) });
      setUser(res.user);
    } catch (err) {
      notify('Envoi impossible', errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    const ok = await confirm('Retirer votre photo ?', 'Vos initiales la remplaceront sur vos annonces.', 'Retirer', true);
    if (!ok) return;
    setBusy(true);
    try {
      const res = await api<{ user: User }>('/me/photo', { method: 'DELETE' });
      setUser(res.user);
    } catch (err) {
      notify('Suppression impossible', errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card style={styles.identity}>
      <View style={styles.identityRow}>
        <Avatar name={user.fullName} url={user.photoUrl} size={84} />
        <View style={styles.identityText}>
          <Text style={type.title}>{user.fullName}</Text>
          <Text style={type.small}>{user.email}</Text>
          {user.role === 'admin' ? (
            <View style={styles.adminTag}>
              <Feather name="shield" size={12} color={colors.greenDark} />
              <Text style={styles.adminTagText}>Administrateur</Text>
            </View>
          ) : null}
        </View>
      </View>
      <Text style={type.small}>
        Votre photo de profil s’affiche sur la carte de vos annonces professionnelles. JPG, PNG ou WebP, 10 Mo maximum.
      </Text>
      <View style={styles.photoActions}>
        <Button
          label={user.photoUrl ? 'Changer la photo' : 'Ajouter ma photo'}
          variant="secondary"
          icon="camera"
          onPress={choose}
          loading={busy}
          style={styles.photoButton}
        />
        {user.photoUrl ? (
          <Button label="Retirer" variant="danger" icon="trash-2" onPress={remove} disabled={busy} />
        ) : null}
      </View>
    </Card>
  );
}

function ProfileForm({ user }: { user: User }) {
  const { setUser, logout } = useAuth();
  const [fullName, setFullName] = useState(user.fullName);
  const [whatsapp, setWhatsapp] = useState(user.whatsapp ?? '');
  const [country, setCountry] = useState(user.country ?? '');
  const [city, setCity] = useState(user.city ?? '');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

  async function save() {
    setBusy(true);
    setError(null);
    setErrors({});
    setSaved(false);
    try {
      const res = await api<{ user: User }>('/me', {
        method: 'PATCH',
        body: {
          fullName,
          whatsapp: whatsapp.trim() || null,
          country: country.trim() || null,
          city: city.trim() || null,
        },
      });
      setUser(res.user);
      setSaved(true);
    } catch (err) {
      if (err instanceof ApiError && err.field) setErrors({ [err.field]: err.message });
      else setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <Identity user={user} />

      <Section title="Mes informations">
        <Text style={[type.small, styles.help]}>
          Ces informations pré-remplissent vos nouvelles annonces.
        </Text>
        <Field label="Nom complet" value={fullName} onChangeText={setFullName} error={errors.fullName} />
        <Field
          label="Numéro WhatsApp"
          value={whatsapp}
          onChangeText={setWhatsapp}
          keyboardType="phone-pad"
          inputMode="tel"
          placeholder="+237 690 00 00 00"
          hint="Format international, avec l'indicatif du pays."
          error={errors.whatsapp}
        />
        <View style={styles.row}>
          <View style={styles.col}>
            <Field label="Pays" value={country} onChangeText={setCountry} error={errors.country} />
          </View>
          <View style={styles.col}>
            <Field label="Ville" value={city} onChangeText={setCity} error={errors.city} />
          </View>
        </View>
        {error ? <ErrorBanner message={error} /> : null}
        {saved ? <Notice tone="success">Informations enregistrées.</Notice> : null}
        <Button label="Enregistrer" onPress={save} loading={busy} />
      </Section>

      <Button label="Se déconnecter" variant="danger" icon="log-out" onPress={logout} />
    </Screen>
  );
}

export default function AccountScreen() {
  const { user } = useAuth();
  // L'écran n'est accessible que connecté (voir app/_layout.tsx).
  return user ? <ProfileForm key={user.id} user={user} /> : null;
}

const styles = StyleSheet.create({
  identity: { gap: space.md },
  identityRow: { flexDirection: 'row', alignItems: 'center', gap: space.lg },
  identityText: { flex: 1, gap: 2, minWidth: 0 },
  photoActions: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  photoButton: { flexGrow: 1 },
  adminTag: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 5,
    marginTop: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
    backgroundColor: colors.greenSoft,
  },
  adminTagText: { fontFamily: fonts.semibold, fontSize: 12, color: colors.greenDark },
  help: { marginTop: -space.sm },
  row: { flexDirection: 'row', gap: space.md },
  col: { flex: 1 },
});
