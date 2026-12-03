import Feather from '@expo/vector-icons/Feather';
import type { ComponentProps, ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';

import { STATUS_LABELS } from '@/lib/kinds';
import type { Status } from '@/lib/types';
import { colors, MAX_WIDTH, radius, space, type } from '@/theme';

type IconName = ComponentProps<typeof Feather>['name'];

// --- Mise en page --------------------------------------------------------------

export function Screen({
  children,
  refreshing,
  onRefresh,
}: {
  children: ReactNode;
  refreshing?: boolean;
  onRefresh?: () => void;
}) {
  return (
    <ScrollView
      style={styles.fill}
      contentContainerStyle={styles.scroll}
      keyboardShouldPersistTaps="handled"
      refreshControl={
        onRefresh ? (
          <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} tintColor={colors.blue} />
        ) : undefined
      }>
      <View style={styles.inner}>{children}</View>
    </ScrollView>
  );
}

export function Section({ title, children, action }: { title: string; children: ReactNode; action?: ReactNode }) {
  return (
    <View style={styles.section}>
      <View style={styles.sectionHead}>
        <Text style={type.heading}>{title}</Text>
        {action}
      </View>
      {children}
    </View>
  );
}

// --- Boutons -------------------------------------------------------------------

type Variant = 'primary' | 'secondary' | 'whatsapp' | 'danger' | 'ghost';

export function Button({
  label,
  onPress,
  variant = 'primary',
  icon,
  loading = false,
  disabled = false,
  style,
  accessibilityLabel,
}: {
  label: string;
  onPress: () => void;
  variant?: Variant;
  icon?: IconName;
  loading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}) {
  const v = VARIANTS[variant];
  const inactive = disabled || loading;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: inactive, busy: loading }}
      disabled={inactive}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: pressed ? v.pressed : v.bg, borderColor: v.border },
        inactive && styles.disabled,
        style,
      ]}>
      {loading ? (
        <ActivityIndicator color={v.fg} />
      ) : (
        <>
          {icon ? <Feather name={icon} size={17} color={v.fg} /> : null}
          <Text style={[styles.buttonText, { color: v.fg }]}>{label}</Text>
        </>
      )}
    </Pressable>
  );
}

const VARIANTS: Record<Variant, { bg: string; pressed: string; fg: string; border: string }> = {
  primary: { bg: colors.blue, pressed: colors.blueDark, fg: colors.white, border: colors.blue },
  secondary: { bg: colors.white, pressed: colors.surface, fg: colors.blue, border: colors.line },
  whatsapp: { bg: colors.green, pressed: colors.greenDark, fg: colors.white, border: colors.green },
  danger: { bg: colors.white, pressed: colors.dangerSoft, fg: colors.danger, border: colors.line },
  ghost: { bg: 'transparent', pressed: colors.surface, fg: colors.blue, border: 'transparent' },
};

// --- Champs de formulaire ------------------------------------------------------

export function Field({
  label,
  error,
  hint,
  style,
  ...input
}: TextInputProps & { label: string; error?: string | null; hint?: string }) {
  return (
    <View style={styles.field}>
      <Text style={type.label}>{label}</Text>
      <TextInput
        placeholderTextColor="#8C97A5"
        style={[styles.input, input.multiline && styles.multiline, !!error && styles.inputError, style]}
        aria-invalid={!!error}
        {...input}
      />
      {error ? (
        <Text style={styles.error} role="alert">
          {error}
        </Text>
      ) : hint ? (
        <Text style={type.small}>{hint}</Text>
      ) : null}
    </View>
  );
}

export function Chips<T extends string>({
  options,
  value,
  onChange,
  label,
}: {
  options: { value: T; label: string }[];
  value: T | null;
  onChange: (value: T) => void;
  label?: string;
}) {
  return (
    <View style={styles.field}>
      {label ? <Text style={type.label}>{label}</Text> : null}
      <View style={styles.chips} role="radiogroup">
        {options.map((o) => {
          const selected = o.value === value;
          return (
            <Pressable
              key={o.value}
              role="radio"
              aria-checked={selected}
              onPress={() => onChange(o.value)}
              style={({ pressed }) => [
                styles.chip,
                selected && styles.chipSelected,
                pressed && !selected && styles.chipPressed,
              ]}>
              <Text style={[styles.chipText, selected && styles.chipTextSelected]}>{o.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

// --- États ---------------------------------------------------------------------

export function ErrorBanner({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <View style={styles.banner} role="alert">
      <Feather name="alert-circle" size={18} color={colors.danger} />
      <Text style={[type.body, styles.bannerText]}>{message}</Text>
      {onRetry ? <Button label="Réessayer" variant="ghost" onPress={onRetry} /> : null}
    </View>
  );
}

export function Notice({ tone, children }: { tone: 'info' | 'warning' | 'success'; children: ReactNode }) {
  const t = {
    info: { bg: colors.blueSoft, fg: colors.blueDark, icon: 'info' as const },
    warning: { bg: colors.warningSoft, fg: colors.warning, icon: 'clock' as const },
    success: { bg: colors.greenSoft, fg: colors.greenDark, icon: 'check-circle' as const },
  }[tone];
  return (
    <View style={[styles.notice, { backgroundColor: t.bg }]}>
      <Feather name={t.icon} size={17} color={t.fg} style={styles.noticeIcon} />
      <Text style={[type.body, styles.bannerText, { color: t.fg }]}>{children}</Text>
    </View>
  );
}

export function EmptyState({ title, text, action }: { title: string; text: string; action?: ReactNode }) {
  return (
    <View style={styles.empty}>
      <Text style={type.heading}>{title}</Text>
      <Text style={[type.body, styles.emptyText]}>{text}</Text>
      {action}
    </View>
  );
}

export function Loading() {
  return (
    <View style={styles.loading}>
      <ActivityIndicator size="large" color={colors.blue} />
    </View>
  );
}

export function StatusBadge({ status }: { status: Status }) {
  const t = {
    pending: { bg: colors.warningSoft, fg: colors.warning },
    approved: { bg: colors.greenSoft, fg: colors.greenDark },
    rejected: { bg: colors.dangerSoft, fg: colors.danger },
  }[status];
  return (
    <View style={[styles.badge, { backgroundColor: t.bg }]}>
      <Text style={[styles.badgeText, { color: t.fg }]}>{STATUS_LABELS[status]}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.white },
  scroll: { flexGrow: 1 },
  inner: {
    width: '100%',
    maxWidth: MAX_WIDTH,
    alignSelf: 'center',
    padding: space.lg,
    paddingBottom: space.xxl,
    gap: space.xl,
  },
  section: { gap: space.md },
  sectionHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.md },

  button: {
    minHeight: 46,
    paddingHorizontal: space.lg,
    borderRadius: radius.md,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
  },
  buttonText: { fontSize: 15, fontWeight: '600' },
  disabled: { opacity: 0.55 },

  field: { gap: 6 },
  input: {
    ...type.body,
    minHeight: 46,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.md,
    paddingHorizontal: space.md,
    paddingVertical: 10,
    backgroundColor: colors.white,
  },
  multiline: { minHeight: 120, textAlignVertical: 'top' },
  inputError: { borderColor: colors.danger },
  error: { ...type.small, color: colors.danger },

  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  chip: {
    minHeight: 36,
    paddingHorizontal: space.md,
    justifyContent: 'center',
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.white,
  },
  chipSelected: { backgroundColor: colors.blue, borderColor: colors.blue },
  chipPressed: { backgroundColor: colors.surface },
  chipText: { fontSize: 14, color: colors.ink },
  chipTextSelected: { color: colors.white, fontWeight: '600' },

  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    padding: space.md,
    borderRadius: radius.md,
    backgroundColor: colors.dangerSoft,
  },
  bannerText: { flex: 1 },
  notice: { flexDirection: 'row', gap: space.sm, padding: space.md, borderRadius: radius.md },
  noticeIcon: { marginTop: 2 },

  empty: {
    paddingVertical: space.xxl,
    paddingHorizontal: space.lg,
    gap: space.sm,
    borderWidth: 1,
    borderColor: colors.line,
    borderStyle: 'dashed',
    borderRadius: radius.lg,
    alignItems: 'flex-start',
  },
  emptyText: { color: colors.muted, marginBottom: space.sm },
  loading: { paddingVertical: space.xxl, alignItems: 'center' },

  badge: { alignSelf: 'flex-start', paddingHorizontal: space.sm, paddingVertical: 3, borderRadius: radius.sm },
  badgeText: { fontSize: 12, fontWeight: '600' },
});
