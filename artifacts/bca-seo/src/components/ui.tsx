import Feather from '@expo/vector-icons/Feather';
import { useState, type ComponentProps, type ReactNode } from 'react';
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
  type ViewStyle,
} from 'react-native';

import { STATUS_LABELS } from '@/lib/kinds';
import type { Status } from '@/lib/types';
import { colors, fonts, MAX_WIDTH, radius, shadow, space, type } from '@/theme';

// Le champ de saisie est celui des écrans de connexion : même rendu partout.
export { AuthField as Field } from './auth-ui';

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

/** Panneau blanc arrondi posé sur le fond de page. */
export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function Section({ title, children, action }: { title: string; children: ReactNode; action?: ReactNode }) {
  return (
    <Card style={styles.section}>
      <View style={styles.sectionHead}>
        <Text style={[type.heading, styles.sectionTitle]}>{title}</Text>
        {action}
      </View>
      {children}
    </Card>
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
  secondary: { bg: colors.white, pressed: colors.blueSoft, fg: colors.blue, border: colors.blueLine },
  whatsapp: { bg: colors.green, pressed: colors.greenDark, fg: colors.white, border: colors.green },
  danger: { bg: colors.white, pressed: colors.dangerSoft, fg: colors.danger, border: colors.dangerLine },
  ghost: { bg: 'transparent', pressed: colors.blueSoft, fg: colors.blue, border: 'transparent' },
};

// --- Recherche et filtres --------------------------------------------------------

/** Barre de recherche : loupe, champ, croix pour effacer. */
export function SearchBar({
  value,
  onChangeText,
  placeholder,
  onSubmit,
  label,
}: {
  value: string;
  onChangeText: (text: string) => void;
  placeholder: string;
  onSubmit?: () => void;
  label: string;
}) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={[styles.searchBox, focused && styles.searchFocused]}>
      <Feather name="search" size={18} color={focused ? colors.blue : colors.muted} />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.placeholder}
        style={styles.searchInput}
        returnKeyType="search"
        onSubmitEditing={onSubmit}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        autoCapitalize="none"
        autoCorrect={false}
        accessibilityLabel={label}
      />
      {value ? (
        <Pressable
          onPress={() => onChangeText('')}
          accessibilityRole="button"
          accessibilityLabel="Effacer la recherche"
          hitSlop={10}
          style={styles.clear}>
          <Feather name="x" size={14} color={colors.text} />
        </Pressable>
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
    <View style={styles.chipsField}>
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
      <Feather name="alert-circle" size={18} color={colors.danger} style={styles.bannerIcon} />
      <Text style={[type.body, styles.bannerText, { color: colors.danger }]}>{message}</Text>
      {onRetry ? <Button label="Réessayer" variant="ghost" onPress={onRetry} style={styles.retry} /> : null}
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
      <Feather name={t.icon} size={17} color={t.fg} style={styles.bannerIcon} />
      <Text style={[type.body, styles.bannerText, { color: t.fg }]}>{children}</Text>
    </View>
  );
}

export function EmptyState({
  title,
  text,
  action,
  icon = 'inbox',
}: {
  title: string;
  text: string;
  action?: ReactNode;
  icon?: IconName;
}) {
  return (
    <Card style={styles.empty}>
      <View style={styles.emptyIcon}>
        <Feather name={icon} size={22} color={colors.blue} />
      </View>
      <Text style={[type.heading, styles.center]}>{title}</Text>
      <Text style={[type.body, styles.emptyText]}>{text}</Text>
      {action}
    </Card>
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
      <View style={[styles.badgeDot, { backgroundColor: t.fg }]} />
      <Text style={[styles.badgeText, { color: t.fg }]}>{STATUS_LABELS[status]}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.page },
  scroll: { flexGrow: 1 },
  inner: {
    width: '100%',
    maxWidth: MAX_WIDTH,
    alignSelf: 'center',
    padding: space.lg,
    paddingBottom: space.xxl,
    gap: space.lg,
  },
  card: {
    padding: 18,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.white,
    boxShadow: shadow.card,
  },
  section: { gap: space.lg },
  sectionHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.md },
  sectionTitle: { flexShrink: 1 },

  button: {
    minHeight: 50,
    paddingHorizontal: 20,
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
  },
  buttonText: { fontFamily: fonts.semibold, fontSize: 15 },
  disabled: { opacity: 0.55 },

  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 54,
    paddingHorizontal: space.lg,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 16,
    backgroundColor: colors.white,
    boxShadow: shadow.card,
  },
  searchFocused: { borderColor: colors.blue, boxShadow: '0px 0px 0px 3px rgba(65, 68, 231, 0.12)' },
  searchInput: { ...type.body, flex: 1, minHeight: 50, outlineWidth: 0 },
  clear: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },

  chipsField: { gap: space.sm },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  chip: {
    minHeight: 38,
    paddingHorizontal: 15,
    justifyContent: 'center',
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.white,
  },
  chipSelected: { backgroundColor: colors.blue, borderColor: colors.blue },
  chipPressed: { backgroundColor: colors.blueSoft, borderColor: colors.blueLine },
  chipText: { fontFamily: fonts.medium, fontSize: 14, color: colors.text },
  chipTextSelected: { fontFamily: fonts.semibold, color: colors.white },

  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    paddingHorizontal: 14,
    paddingVertical: space.md,
    borderRadius: radius.md,
    backgroundColor: colors.dangerSoft,
  },
  bannerIcon: { alignSelf: 'flex-start', marginTop: 2 },
  bannerText: { flex: 1 },
  retry: { minHeight: 36, paddingHorizontal: space.md },
  notice: { flexDirection: 'row', gap: 10, paddingHorizontal: 14, paddingVertical: space.md, borderRadius: radius.md },

  empty: { paddingVertical: space.xxl, paddingHorizontal: space.xl, gap: space.sm, alignItems: 'center' },
  emptyIcon: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.blueSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: space.xs,
  },
  center: { textAlign: 'center' },
  emptyText: { color: colors.text, textAlign: 'center', maxWidth: 420, marginBottom: space.sm },
  loading: { paddingVertical: space.xxl, alignItems: 'center' },

  badge: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  badgeDot: { width: 6, height: 6, borderRadius: 3 },
  badgeText: { fontFamily: fonts.semibold, fontSize: 12 },
});
