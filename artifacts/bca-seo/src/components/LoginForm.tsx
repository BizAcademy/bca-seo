import { useState } from 'react';
import { router } from 'expo-router';
import { Linking, StyleSheet, View } from 'react-native';

import { ApiError, errorMessage } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { COMMUNITY_URL } from '@/lib/links';

import { AuthField, BrandButton, Checkbox, FormError, SwitchLine } from './auth-ui';

/** Formulaire de connexion : page d'accueil (dernière étape) et écran /login. */
export function LoginForm({ onRegister }: { onRegister: () => void }) {
  const { login } = useAuth();
  const community = COMMUNITY_URL;
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(true);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  function validate(): boolean {
    const next: Record<string, string> = {};
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) next.email = 'Adresse e-mail invalide.';
    if (!password) next.password = 'Indiquez votre mot de passe.';
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function submit() {
    setError(null);
    if (!validate()) return;
    setBusy(true);
    try {
      const user = await login(email.trim(), password, remember);
      if (user.role === 'admin') router.replace('/admin');
      // Les utilisateurs ordinaires conservent le parcours d'accueil existant.
    } catch (err) {
      if (err instanceof ApiError && err.field) setErrors({ [err.field]: err.message });
      else setError(errorMessage(err));
      setBusy(false);
    }
  }

  return (
    <View style={styles.form}>
      <AuthField
        label="Email"
        required
        value={email}
        onChangeText={setEmail}
        placeholder="nom@exemple.com"
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
        inputMode="email"
        error={errors.email}
      />
      <AuthField
        label="Mot de passe"
        required
        secure
        value={password}
        onChangeText={setPassword}
        placeholder="Entrez votre mot de passe"
        autoComplete="current-password"
        error={errors.password}
        onSubmitEditing={submit}
      />
      <Checkbox checked={remember} onChange={setRemember} label="Rester connecté" />
      {error ? <FormError message={error} /> : null}
      <BrandButton label="Se connecter" onPress={submit} loading={busy} />
      <SwitchLine text="Vous n'avez pas de compte ?" link="S'inscrire" onPress={onRegister} />
      {community ? (
        <BrandButton
          variant="whatsapp"
          icon="whatsapp"
          label="Rejoindre la communauté"
          onPress={() => void Linking.openURL(community)}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  form: { gap: 16 },
});
