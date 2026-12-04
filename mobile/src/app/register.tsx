import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import {
  AuthBackground,
  AuthField,
  AuthScroll,
  authText,
  BackLink,
  backToWelcome,
  BrandButton,
  FormError,
  SwitchLine,
} from '@/components/auth-ui';
import { LoginArt } from '@/components/illustrations';
import { ApiError, errorMessage } from '@/lib/api';
import { useAuth } from '@/lib/auth';

export default function RegisterScreen() {
  const { register } = useAuth();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  function validate(): boolean {
    const next: Record<string, string> = {};
    if (fullName.trim().length < 2) next.fullName = 'Indiquez votre nom complet.';
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) next.email = 'Adresse e-mail invalide.';
    if (password.length < 8) next.password = '8 caractères minimum.';
    else if (confirm !== password) next.confirm = 'Les deux mots de passe ne sont pas identiques.';
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function submit() {
    setError(null);
    if (!validate()) return;
    setBusy(true);
    try {
      await register(fullName.trim(), email.trim(), password);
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
          <LoginArt scale={0.66} variant="register" />
        </View>

        <View style={styles.heading}>
          <Text style={authText.title} accessibilityRole="header">
            Inscription
          </Text>
          <Text style={authText.subtitle}>Créez votre compte BCA SEO en une minute.</Text>
        </View>

        <View style={styles.form}>
          <AuthField
            label="Nom complet"
            required
            value={fullName}
            onChangeText={setFullName}
            placeholder="Prénom et nom"
            autoComplete="name"
            error={errors.fullName}
          />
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
            placeholder="8 caractères minimum"
            autoComplete="new-password"
            error={errors.password}
          />
          <AuthField
            label="Confirmer le mot de passe"
            required
            secure
            value={confirm}
            onChangeText={setConfirm}
            placeholder="Saisissez-le une seconde fois"
            autoComplete="new-password"
            error={errors.confirm}
            onSubmitEditing={submit}
          />
          {error ? <FormError message={error} /> : null}
          <BrandButton label="Créer mon compte" onPress={submit} loading={busy} />
          <SwitchLine
            text="Vous avez déjà un compte ?"
            link="Se connecter"
            onPress={() => router.replace('/login')}
          />
        </View>
      </AuthScroll>
    </AuthBackground>
  );
}

const styles = StyleSheet.create({
  art: { alignItems: 'center' },
  heading: { gap: 6, marginBottom: 6 },
  form: { gap: 18 },
});
