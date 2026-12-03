import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button, Chips, ErrorBanner, Field, Screen } from '@/components/ui';
import { ApiError, errorMessage } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { colors, space, type } from '@/theme';

type Mode = 'login' | 'register';

/** Seul écran accessible sans compte : connexion ou inscription. */
export default function LoginScreen() {
  const { login, register } = useAuth();
  const [mode, setMode] = useState<Mode>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  function validate(): boolean {
    const next: Record<string, string> = {};
    if (mode === 'register' && fullName.trim().length < 2) next.fullName = 'Indiquez votre nom.';
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) next.email = 'Adresse e-mail invalide.';
    if (password.length < (mode === 'register' ? 8 : 1)) {
      next.password = mode === 'register' ? '8 caractères minimum.' : 'Indiquez votre mot de passe.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function submit() {
    setError(null);
    if (!validate()) return;
    setBusy(true);
    try {
      if (mode === 'login') await login(email.trim(), password);
      else await register(fullName.trim(), email.trim(), password);
      // La navigation bascule automatiquement vers l'application une fois connecté.
    } catch (err) {
      if (err instanceof ApiError && err.field) setErrors({ [err.field]: err.message });
      else setError(errorMessage(err));
      setBusy(false);
    }
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <Screen>
        <View style={styles.brand}>
          <Text style={styles.wordmark} accessibilityRole="header">
            BCA <Text style={styles.wordmarkAccent}>SEO</Text>
          </Text>
          <Text style={[type.body, styles.muted]}>
            Professionnels, logements, hôtels, restaurants, écoles : trouvez et faites-vous trouver.
          </Text>
        </View>

        <Text style={type.display}>{mode === 'login' ? 'Connexion' : 'Créer un compte'}</Text>

        <Chips
          options={[
            { value: 'login' as const, label: "J'ai un compte" },
            { value: 'register' as const, label: 'Je suis nouveau' },
          ]}
          value={mode}
          onChange={(m) => {
            setMode(m);
            setErrors({});
            setError(null);
          }}
        />

        <View style={styles.form}>
          {mode === 'register' ? (
            <Field
              label="Nom complet"
              value={fullName}
              onChangeText={setFullName}
              autoComplete="name"
              error={errors.fullName}
            />
          ) : null}
          <Field
            label="E-mail"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            inputMode="email"
            error={errors.email}
          />
          <Field
            label="Mot de passe"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
            error={errors.password}
            hint={mode === 'register' ? '8 caractères minimum.' : undefined}
            onSubmitEditing={submit}
          />
          {error ? <ErrorBanner message={error} /> : null}
          <Button
            label={mode === 'login' ? 'Se connecter' : 'Créer mon compte'}
            onPress={submit}
            loading={busy}
          />
        </View>
      </Screen>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.white },
  brand: { gap: space.sm, paddingTop: space.lg },
  wordmark: { fontSize: 30, fontWeight: '800', color: colors.blue, letterSpacing: 0.5 },
  wordmarkAccent: { color: colors.green },
  muted: { color: colors.muted },
  form: { gap: space.lg },
});
