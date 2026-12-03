import Feather from '@expo/vector-icons/Feather';
import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Button, Card, Chips, EmptyState, ErrorBanner, Loading, Notice, Screen, SearchBar } from '@/components/ui';
import { api, errorMessage, query } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { contactName, entryLabel, phoneKey } from '@/lib/contact-name';
import { loadSavedNumbers, saveContacts, SAVES_DIRECTLY, type ContactToSave } from '@/lib/contacts';
import { confirm, notify } from '@/lib/dialogs';
import { formatPhone, initials } from '@/lib/format';
import { KINDS } from '@/lib/kinds';
import type { Directory, DirectoryEntry, Kind } from '@/lib/types';
import { colors, fonts, radius, shadow, space, type } from '@/theme';

type KindFilter = Kind | 'all';
const ALL = '__all__';

interface Result {
  key: string;
  data: Directory | null;
  error: string | null;
}

function toSave(e: DirectoryEntry): ContactToSave {
  return { name: contactName(e), whatsapp: e.whatsapp };
}

function ContactRow({
  entry,
  saved,
  saving,
  onSave,
  last,
}: {
  entry: DirectoryEntry;
  saved: boolean;
  saving: boolean;
  onSave: () => void;
  last: boolean;
}) {
  const details = [entryLabel(entry), entry.district].filter(Boolean).join(' · ');
  return (
    <View style={[styles.row, last && styles.rowLast]}>
      <Pressable
        accessibilityRole="link"
        accessibilityLabel={`Voir l'annonce de ${entry.fullName}`}
        onPress={() => router.push({ pathname: '/listing/[id]', params: { id: entry.listingId } })}
        style={({ pressed }) => [styles.rowLink, pressed && styles.pressed]}>
        <View style={styles.avatar} aria-hidden>
          <Text style={styles.avatarText}>{initials(entry.fullName)}</Text>
        </View>
        <View style={styles.rowText}>
          <Text style={styles.name}>{contactName(entry)}</Text>
          <Text style={type.small} numberOfLines={1}>
            {details}
          </Text>
          <Text style={styles.phone}>{formatPhone(entry.whatsapp)}</Text>
        </View>
      </Pressable>
      <View style={styles.rowAction}>
        {saved ? (
          <View style={styles.savedTag} accessibilityLabel="Numéro déjà enregistré">
            <Feather name="check" size={15} color={colors.greenDark} />
            <Text style={styles.savedText}>{SAVES_DIRECTLY ? 'Enregistré' : 'Téléchargé'}</Text>
          </View>
        ) : (
          <Button
            label="Enregistrer"
            icon="user-plus"
            variant="secondary"
            onPress={onSave}
            loading={saving}
            style={styles.rowButton}
            accessibilityLabel={`Enregistrer ${contactName(entry)}`}
          />
        )}
      </View>
    </View>
  );
}

export default function ContactsScreen() {
  const { user } = useAuth();
  const [text, setText] = useState('');
  const [q, setQ] = useState('');
  const [kind, setKind] = useState<KindFilter>('all');
  const [country, setCountry] = useState<string>(ALL);
  const [city, setCity] = useState<string>(ALL);
  const [result, setResult] = useState<Result | null>(null);
  const [saved, setSaved] = useState<Set<string>>(new Set());
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const [bulk, setBulk] = useState<string | null>(null);

  const requestKey = `${user?.id}|${kind}|${country}|${city}|${q}`;
  const loading = result?.key !== requestKey;
  const data = result?.data ?? null;

  useEffect(() => {
    const t = setTimeout(() => setQ(text.trim()), 350);
    return () => clearTimeout(t);
  }, [text]);

  // Numéros déjà dans le téléphone (seulement si l'accès aux contacts a déjà été donné).
  useEffect(() => {
    loadSavedNumbers()
      .then((keys) => {
        if (keys) setSaved(keys);
      })
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    if (!user) return;
    const ctrl = new AbortController();
    const key = `${user.id}|${kind}|${country}|${city}|${q}`;
    api<Directory>(
      `/directory${query({
        q,
        kind: kind === 'all' ? undefined : kind,
        country: country === ALL ? undefined : country,
        city: city === ALL ? undefined : city,
      })}`,
      { signal: ctrl.signal },
    )
      .then((res) => setResult({ key, data: res, error: null }))
      .catch((err: unknown) => {
        if (!ctrl.signal.aborted) setResult((prev) => ({ key, data: prev?.data ?? null, error: errorMessage(err) }));
      });
    return () => ctrl.abort();
  }, [user, kind, country, city, q]);

  // Regroupement par pays puis par ville.
  const groups = useMemo(() => {
    const map = new Map<string, DirectoryEntry[]>();
    for (const e of data?.items ?? []) {
      const k = `${e.country} · ${e.city}`;
      map.set(k, [...(map.get(k) ?? []), e]);
    }
    return [...map.entries()];
  }, [data]);

  if (!user) {
    return (
      <Screen>
        <EmptyState
          icon="lock"
          title="Réservé aux membres"
          text="Connectez-vous pour accéder aux numéros WhatsApp des professionnels et établissements BCA SEO."
          action={<Button label="Se connecter ou s'inscrire" onPress={() => router.push('/account')} />}
        />
      </Screen>
    );
  }

  const items = data?.items ?? [];
  const toSaveAll = items.filter((e) => !saved.has(phoneKey(e.whatsapp)));
  const uniqueToSave = [...new Map(toSaveAll.map((e) => [phoneKey(e.whatsapp), e])).values()];

  const countryOptions = [
    { value: ALL, label: 'Tous les pays' },
    ...(data?.facets.countries ?? []).map((c) => ({ value: c.name, label: `${c.name} (${c.count})` })),
  ];
  const cityOptions = [
    { value: ALL, label: 'Toutes les villes' },
    ...(data?.facets.cities ?? [])
      .filter((c) => country === ALL || c.country.toLowerCase() === country.toLowerCase())
      .map((c) => ({ value: c.name, label: `${c.name} (${c.count})` })),
  ];

  async function saveOne(e: DirectoryEntry) {
    const key = phoneKey(e.whatsapp);
    setSavingKey(key);
    try {
      const res = await saveContacts([toSave(e)]);
      if (!res.allowed) {
        notify('Accès refusé', 'Autorisez BCA SEO à accéder à vos contacts dans les réglages du téléphone.');
        return;
      }
      setSaved((prev) => new Set(prev).add(key));
    } catch (err) {
      notify('Enregistrement impossible', err instanceof Error ? err.message : 'Réessayez.');
    } finally {
      setSavingKey(null);
    }
  }

  async function saveAll() {
    if (uniqueToSave.length === 0) return;
    const n = uniqueToSave.length;
    const ok = await confirm(
      `Enregistrer ${n} contact${n > 1 ? 's' : ''} ?`,
      SAVES_DIRECTLY
        ? 'Ils seront ajoutés au carnet d’adresses de votre téléphone. Les numéros déjà présents sont ignorés.'
        : 'Un fichier de contacts (.vcf) va être téléchargé. Ouvrez-le pour les ajouter à votre carnet d’adresses.',
      'Enregistrer',
    );
    if (!ok) return;
    setBulk('Préparation…');
    try {
      const res = await saveContacts(uniqueToSave.map(toSave), (done, total) =>
        setBulk(`Enregistrement ${done} sur ${total}…`),
      );
      if (!res.allowed) {
        notify('Accès refusé', 'Autorisez BCA SEO à accéder à vos contacts dans les réglages du téléphone.');
        return;
      }
      setSaved((prev) => {
        const next = new Set(prev);
        for (const e of uniqueToSave) next.add(phoneKey(e.whatsapp));
        return next;
      });
      notify(
        'Contacts enregistrés',
        SAVES_DIRECTLY
          ? `${res.saved} contact(s) ajouté(s)${res.skipped ? `, ${res.skipped} déjà présent(s)` : ''}.`
          : `${res.saved} contact(s) dans le fichier téléchargé.`,
      );
    } catch (err) {
      notify('Enregistrement interrompu', err instanceof Error ? err.message : 'Réessayez.');
    } finally {
      setBulk(null);
    }
  }

  return (
    <Screen>
      <View style={styles.intro}>
        <Text style={type.display}>Contacts des membres</Text>
        <Text style={styles.lead}>Chaque numéro est enregistré sous la forme NOM MÉTIER BCA SEO.</Text>
      </View>

      <SearchBar value={text} onChangeText={setText} placeholder="Nom, métier, quartier…" label="Rechercher un contact" />

      <Card style={styles.filters}>
        <Chips
          label="Catégorie"
          options={[
            { value: 'all' as KindFilter, label: 'Toutes' },
            ...KINDS.map((k) => ({ value: k.value as KindFilter, label: k.label })),
          ]}
          value={kind}
          onChange={setKind}
        />
        {countryOptions.length > 1 ? (
          <Chips
            label="Pays"
            options={countryOptions}
            value={country}
            onChange={(c) => {
              setCountry(c);
              setCity(ALL);
            }}
          />
        ) : null}
        {cityOptions.length > 1 ? <Chips label="Ville" options={cityOptions} value={city} onChange={setCity} /> : null}
      </Card>

      {result?.error && result.key === requestKey ? <ErrorBanner message={result.error} /> : null}

      {loading && !data ? (
        <Loading />
      ) : items.length === 0 ? (
        <EmptyState icon="users" title="Aucun contact" text="Aucun numéro ne correspond à ces filtres." />
      ) : (
        <>
          <View style={styles.summary}>
            <Text style={styles.count}>
              {items.length} numéro{items.length > 1 ? 's' : ''}
              {data?.truncated ? ' (liste limitée, affinez les filtres)' : ''}
            </Text>
            <Button
              label={uniqueToSave.length > 0 ? `Tout enregistrer (${uniqueToSave.length})` : 'Tout est enregistré'}
              icon="download"
              variant="whatsapp"
              onPress={saveAll}
              loading={!!bulk}
              disabled={uniqueToSave.length === 0 || !!savingKey}
            />
          </View>
          {!SAVES_DIRECTLY ? (
            <Notice tone="info">
              Sur la version web, les contacts sont téléchargés en fichier .vcf : ouvrez-le pour les ajouter à votre
              carnet d’adresses. Sur l’application mobile, ils sont enregistrés directement.
            </Notice>
          ) : null}
          {bulk ? <Notice tone="info">{bulk}</Notice> : null}

          {groups.map(([place, entries]) => (
            <View key={place} style={styles.group}>
              <View style={styles.groupHead}>
                <Feather name="map-pin" size={15} color={colors.blue} />
                <Text style={styles.groupTitle}>
                  {place} <Text style={styles.groupCount}>({entries.length})</Text>
                </Text>
              </View>
              <View style={styles.groupList}>
                {entries.map((e, i) => (
                  <ContactRow
                    key={e.listingId}
                    entry={e}
                    saved={saved.has(phoneKey(e.whatsapp))}
                    saving={savingKey === phoneKey(e.whatsapp)}
                    onSave={() => saveOne(e)}
                    last={i === entries.length - 1}
                  />
                ))}
              </View>
            </View>
          ))}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  intro: { gap: space.xs },
  lead: { ...type.body, color: colors.text },
  filters: { gap: space.lg },
  summary: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: space.md,
  },
  count: { ...type.label, color: colors.text },
  group: { gap: space.sm },
  groupHead: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingLeft: 2 },
  groupTitle: { ...type.heading, color: colors.ink },
  groupCount: { fontFamily: fonts.regular, color: colors.muted },
  groupList: {
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.lg,
    overflow: 'hidden',
    backgroundColor: colors.white,
    boxShadow: shadow.card,
  },
  // Sur un écran étroit, le bouton passe sous le nom au lieu de l'écraser.
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: space.md,
    padding: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  rowLast: { borderBottomWidth: 0 },
  rowLink: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 240,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    minWidth: 0,
  },
  rowAction: { marginLeft: 'auto' },
  rowText: { flex: 1, gap: 2, minWidth: 0 },
  pressed: { opacity: 0.6 },
  avatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.blueSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontFamily: fonts.bold, fontSize: 15, color: colors.blue },
  name: { fontFamily: fonts.semibold, fontSize: 15, lineHeight: 21, color: colors.ink, letterSpacing: 0.2 },
  phone: { ...type.body, color: colors.text, fontVariant: ['tabular-nums'] },
  rowButton: { minHeight: 40, paddingHorizontal: 14 },
  savedTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.greenSoft,
  },
  savedText: { fontFamily: fonts.semibold, fontSize: 13, color: colors.greenDark },
});
