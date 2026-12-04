import Feather from '@expo/vector-icons/Feather';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useState, type ComponentProps, type ReactNode } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { brand, colors, fonts } from '@/theme';

/** Largeur de colonne des écrans d'accueil : un format téléphone, même sur grand écran. */
export const AUTH_MAX_WIDTH = 460;

// --- Mise en page --------------------------------------------------------------

/** Fond de la maquette : blanc bleuté en haut, voile vert pâle en bas à droite. */
export function AuthBackground({ children, plain = false }: { children: ReactNode; plain?: boolean }) {
  return (
    <LinearGradient
      colors={plain ? ['#FFFFFF', '#FFFFFF'] : [brand.bgTop, '#FFFFFF', brand.bgBottom]}
      locations={plain ? null : [0, 0.5, 1]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.fill}>
      <SafeAreaView style={styles.fill} edges={['top', 'bottom']}>
        {children}
      </SafeAreaView>
    </LinearGradient>
  );
}

/** Formulaire défilant, centré, qui remonte au-dessus du clavier. */
export function AuthScroll({ children }: { children: ReactNode }) {
  return (
    <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        style={styles.fill}
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}>
        <View style={styles.column}>{children}</View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

export function Wordmark({ size = 20 }: { size?: number }) {
  return (
    <Text style={[styles.wordmark, { fontSize: size }]} aria-label="BCA SEO">
      BCA <Text style={styles.wordmarkAccent}>SEO</Text>
    </Text>
  );
}

export function Footer() {
  return <Text style={styles.footer}>© {new Date().getFullYear()} BCA SEO · Cameroun</Text>;
}

// --- Boutons et liens ------------------------------------------------------------

type ButtonVariant = 'solid' | 'outline' | 'whatsapp';

export function BrandButton({
  label,
  onPress,
  variant = 'solid',
  size = 'md',
  loading = false,
  icon,
  style,
}: {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  size?: 'md' | 'lg';
  loading?: boolean;
  icon?: 'whatsapp';
  style?: StyleProp<ViewStyle>;
}) {
  const v = BUTTONS[variant];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: loading, busy: loading }}
      disabled={loading}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        size === 'lg' && styles.buttonLarge,
        { backgroundColor: pressed ? v.pressed : v.bg, borderColor: v.border },
        variant === 'solid' && size === 'lg' && styles.buttonGlow,
        loading && styles.busy,
        style,
      ]}>
      {loading ? (
        <ActivityIndicator color={v.fg} />
      ) : (
        <>
          {icon ? <FontAwesome name={icon} size={19} color={v.fg} /> : null}
          <Text style={[styles.buttonText, size === 'lg' && styles.buttonTextLarge, { color: v.fg }]}>{label}</Text>
        </>
      )}
    </Pressable>
  );
}

const BUTTONS: Record<ButtonVariant, { bg: string; pressed: string; fg: string; border: string }> = {
  solid: { bg: brand.accent, pressed: brand.accentPressed, fg: '#FFFFFF', border: brand.accent },
  outline: { bg: '#FFFFFF', pressed: brand.accentPale, fg: brand.accent, border: brand.accentSoft },
  whatsapp: { bg: brand.greenSoft, pressed: '#DDF3E5', fg: brand.green, border: brand.greenLine },
};

/** Bouton rond blanc de la maquette (flèche de retour). */
export function RoundButton({
  icon,
  label,
  onPress,
  disabled = false,
}: {
  icon: ComponentProps<typeof Feather>['name'];
  label: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.round, pressed && styles.roundPressed, disabled && styles.roundDisabled]}>
      <Feather name={icon} size={20} color={brand.ink} />
    </Pressable>
  );
}

/** Revient à la page d'accueil (ou y va directement si on arrive par un lien). */
export function backToWelcome() {
  if (router.canGoBack()) router.back();
  else router.replace('/welcome');
}

/** « < Retour à l'accueil » en haut des formulaires. */
export function BackLink({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="link" onPress={onPress} style={styles.back} hitSlop={8}>
      <Feather name="chevron-left" size={16} color={brand.text} />
      <Text style={styles.backText}>{label}</Text>
    </Pressable>
  );
}

/** Phrase avec un lien en fin : « Vous n'avez pas de compte ? S'inscrire ». */
export function SwitchLine({ text, link, onPress }: { text: string; link: string; onPress: () => void }) {
  return (
    <Text style={styles.switchLine}>
      {text}{' '}
      <Text accessibilityRole="link" style={styles.link} onPress={onPress}>
        {link}
      </Text>
    </Text>
  );
}

// --- Champs ------------------------------------------------------------------------

/** Champ de saisie de la maquette, utilisé par tous les formulaires de l'application. */
export function AuthField({
  label,
  required = false,
  error,
  hint,
  secure = false,
  style,
  ...input
}: TextInputProps & { label: string; required?: boolean; error?: string | null; hint?: string; secure?: boolean }) {
  const [focused, setFocused] = useState(false);
  const [visible, setVisible] = useState(false);
  return (
    <View style={styles.field}>
      <Text style={styles.label}>
        {label}
        {required ? <Text style={styles.required}> *</Text> : null}
      </Text>
      <View
        style={[
          styles.inputBox,
          input.multiline && styles.inputBoxMultiline,
          focused && styles.inputFocused,
          !!error && styles.inputError,
        ]}>
        <TextInput
          placeholderTextColor={brand.placeholder}
          secureTextEntry={secure && !visible}
          underlineColorAndroid="transparent"
          aria-invalid={!!error}
          {...input}
          onFocus={(e) => {
            setFocused(true);
            input.onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            input.onBlur?.(e);
          }}
          style={[
            styles.input,
            input.multiline && styles.inputMultiline,
            style,
            Platform.OS === 'web' && styles.webInput,
          ]}
        />
        {secure ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={visible ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
            onPress={() => setVisible((v) => !v)}
            hitSlop={8}
            style={styles.eye}>
            <Feather name={visible ? 'eye' : 'eye-off'} size={18} color={brand.muted} />
          </Pressable>
        ) : null}
      </View>
      {error ? (
        <Text style={styles.fieldError} role="alert">
          {error}
        </Text>
      ) : hint ? (
        <Text style={styles.hint}>{hint}</Text>
      ) : null}
    </View>
  );
}

export function Checkbox({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
}) {
  return (
    <Pressable
      role="checkbox"
      aria-checked={checked}
      onPress={() => onChange(!checked)}
      hitSlop={6}
      style={styles.checkRow}>
      <View style={[styles.checkBox, checked && styles.checkBoxOn]}>
        {checked ? <Feather name="check" size={13} color="#FFFFFF" /> : null}
      </View>
      <Text style={styles.checkLabel}>{label}</Text>
    </Pressable>
  );
}

/** Message d'erreur du formulaire (bandeau rose pâle de la maquette). */
export function FormError({ message }: { message: string }) {
  return (
    <View style={styles.formError} role="alert">
      <Text style={styles.formErrorText}>{message}</Text>
    </View>
  );
}

/** Styles de texte partagés par les écrans connexion / inscription. */
export const authText = StyleSheet.create({
  title: {
    fontFamily: fonts.semibold,
    fontSize: 31,
    lineHeight: 38,
    color: brand.ink,
    textAlign: 'center',
    letterSpacing: -0.4,
  },
  subtitle: {
    fontFamily: fonts.regular,
    fontSize: 15,
    lineHeight: 22,
    color: brand.text,
    textAlign: 'center',
  },
});

const styles = StyleSheet.create({
  fill: { flex: 1 },
  scroll: { flexGrow: 1 },
  column: {
    width: '100%',
    maxWidth: AUTH_MAX_WIDTH,
    alignSelf: 'center',
    paddingHorizontal: 22,
    paddingTop: 12,
    paddingBottom: 28,
    gap: 18,
  },

  wordmark: { fontFamily: fonts.extrabold, color: brand.accent, letterSpacing: 0.3 },
  wordmarkAccent: { color: brand.green },
  footer: {
    fontFamily: fonts.regular,
    fontSize: 13,
    color: brand.muted,
    textAlign: 'center',
  },

  button: {
    minHeight: 52,
    paddingHorizontal: 26,
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  buttonLarge: { minHeight: 60, borderRadius: 16 },
  buttonGlow: { boxShadow: '0px 12px 26px rgba(65, 68, 231, 0.32)' },
  buttonText: { fontFamily: fonts.semibold, fontSize: 16 },
  buttonTextLarge: { fontFamily: fonts.bold, fontSize: 17 },
  busy: { opacity: 0.7 },

  round: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0px 4px 14px rgba(16, 24, 40, 0.08)',
  },
  roundPressed: { backgroundColor: brand.accentPale },
  roundDisabled: { opacity: 0.45 },

  back: { flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start', paddingVertical: 4 },
  backText: { fontFamily: fonts.regular, fontSize: 14, color: brand.text },

  switchLine: {
    fontFamily: fonts.regular,
    fontSize: 14,
    color: brand.text,
    textAlign: 'center',
  },
  link: { fontFamily: fonts.semibold, color: brand.accent },

  field: { gap: 8 },
  label: { fontFamily: fonts.medium, fontSize: 14, color: brand.ink },
  required: { color: brand.error },
  inputBox: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: brand.line,
    borderRadius: 11,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 14,
  },
  inputBoxMultiline: { alignItems: 'stretch' },
  inputFocused: { borderColor: brand.accent, boxShadow: '0px 0px 0px 3px rgba(65, 68, 231, 0.12)' },
  inputError: { borderColor: brand.error },
  input: {
    flex: 1,
    minHeight: 50,
    fontFamily: fonts.regular,
    fontSize: 15,
    color: brand.ink,
    outlineWidth: 0,
  },
  // The rounded parent supplies the border and accessible focus indicator.
  // Suppress the browser's separate square border/outline on the inner input.
  webInput: {
    borderWidth: 0,
    borderRadius: 0,
    outlineStyle: 'solid',
    outlineWidth: 0,
    backgroundColor: 'transparent',
    boxShadow: 'none',
  },
  inputMultiline: { minHeight: 130, paddingVertical: 12, lineHeight: 22, textAlignVertical: 'top' },
  eye: { paddingLeft: 10, paddingVertical: 8 },
  fieldError: { fontFamily: fonts.regular, fontSize: 13, color: brand.error },
  hint: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 18, color: colors.muted },

  checkRow: { flexDirection: 'row', alignItems: 'center', gap: 10, alignSelf: 'flex-start' },
  checkBox: {
    width: 20,
    height: 20,
    borderRadius: 5,
    borderWidth: 1.5,
    borderColor: '#C5CBD6',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkBoxOn: { backgroundColor: brand.accent, borderColor: brand.accent },
  checkLabel: { fontFamily: fonts.regular, fontSize: 14, color: brand.text },

  formError: { backgroundColor: brand.errorSoft, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 12 },
  formErrorText: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, color: brand.error },
});
