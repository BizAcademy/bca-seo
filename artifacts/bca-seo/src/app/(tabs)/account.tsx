import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Button, ErrorBanner, Field, Notice, Screen, Section } from '@/components/ui';
import { api, ApiError, errorMessage } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import type { User } from '@/lib/types';
import { colors, radius, space, type } from '@/theme';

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
      <View style={styles.identity}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{initials(user.fullName)}</Text>
        </View>
        <View style={styles.identityText}>
          <Text style={type.title}>{user.fullName}</Text>
          <Text style={type.small}>{user.email}</Text>
          {user.role === 'admin' ? <Text style={styles.adminTag}>Administrateur</Text> : null}
        </View>
      </View>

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

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');
}

export default function AccountScreen() {
  const { user } = useAuth();
  // L'écran n'est accessible que connecté (voir app/_layout.tsx).
  return user ? <ProfileForm key={user.id} user={user} /> : null;
}

const styles = StyleSheet.create({
  identity: { flexDirection: 'row', alignItems: 'center', gap: space.lg },
  identityText: { flex: 1, gap: 2 },
  avatar: {
    width: 60,
    height: 60,
    borderRadius: radius.lg,
    backgroundColor: colors.blue,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: colors.white, fontSize: 22, fontWeight: '700' },
  adminTag: { ...type.label, color: colors.green, marginTop: 2 },
  help: { marginTop: -space.sm },
  row: { flexDirection: 'row', gap: space.md },
  col: { flex: 1 },
});
