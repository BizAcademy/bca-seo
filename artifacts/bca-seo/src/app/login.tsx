import { router } from 'expo-router';
import { useState } from 'react';
import { Linking, StyleSheet, Text, View } from 'react-native';

import {
  AuthBackground,
  AuthField,
  AuthScroll,
  authText,
  BackLink,
  backToWelcome,
  BrandButton,
  Checkbox,
  FormError,
  SwitchLine,
} from '@/components/auth-ui';
import { LoginArt } from '@/components/illustrations';
import { ApiError, errorMessage } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { COMMUNITY_URL } from '@/lib/links';

export default function LoginScreen() {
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
      await login(email.trim(), password, remember);
      // Une fois connecté, la navigation bascule d'elle-même vers l'application.
    } catch (err) {
      if (err instanceof ApiError && err.field) setErrors({ [err.field]: err.message });
      else setError(errorMessage(err));
      setBusy(false);
    }
  }

  return (
    <AuthBackground plain>
      <AuthScroll>
        <BackLink label="Retour à l'accueil" onPress={backToWelcome} />

        <View style={styles.art}>
          <LoginArt scale={0.78} />
        </View>

        <View style={styles.heading}>
          <Text style={authText.title} accessibilityRole="header">
            Connexion
          </Text>
          <Text style={authText.subtitle}>Entrez vos identifiants BCA SEO pour continuer.</Text>
        </View>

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
          <SwitchLine
            text="Vous n'avez pas de compte ?"
            link="S'inscrire"
            onPress={() => router.replace('/register')}
          />
          {community ? (
            <BrandButton
              variant="whatsapp"
              icon="whatsapp"
              label="Rejoindre la communauté"
              onPress={() => void Linking.openURL(community)}
            />
          ) : null}
        </View>
      </AuthScroll>
    </AuthBackground>
  );
}

const styles = StyleSheet.create({
  art: { alignItems: 'center', marginTop: 4 },
  heading: { gap: 6, marginBottom: 6 },
  form: { gap: 18 },
});
