import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, Text, View } from 'react-native';

import { ListingCard } from '@/components/ListingCard';
import { Chips, EmptyState, ErrorBanner, Loading, SearchBar } from '@/components/ui';
import { api, errorMessage, query } from '@/lib/api';
import { KINDS } from '@/lib/kinds';
import type { Kind, Listing, Page } from '@/lib/types';
import { colors, MAX_WIDTH, space, type } from '@/theme';

type KindFilter = Kind | 'all';
const KIND_OPTIONS: { value: KindFilter; label: string }[] = [
  { value: 'all', label: 'Tout' },
  ...KINDS.map((k) => ({ value: k.value, label: k.label })),
];

interface Result {
  key: string;
  items: Listing[];
  hasMore: boolean;
  page: number;
  error: string | null;
}

export default function SearchScreen() {
  const [text, setText] = useState('');
  const [q, setQ] = useState('');
  const [kind, setKind] = useState<KindFilter>('all');
  // Résultat associé à la recherche qui l'a produit : tant que la clé diffère, on charge.
  const [result, setResult] = useState<Result | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const requestKey = `${kind}|${q}`;
  const loading = result?.key !== requestKey;
  const items = loading ? [] : (result?.items ?? []);
  const hasMore = !loading && !!result?.hasMore;
  const error = loading ? null : (result?.error ?? null);

  // Lance la recherche 350 ms après la dernière frappe.
  useEffect(() => {
    const t = setTimeout(() => setQ(text.trim()), 350);
    return () => clearTimeout(t);
  }, [text]);

  const fetchPage = useCallback(
    (p: number, signal?: AbortSignal) =>
      api<Page<Listing>>(`/listings${query({ q, kind: kind === 'all' ? undefined : kind, page: p })}`, {
        signal,
      }),
    [q, kind],
  );

  useEffect(() => {
    const ctrl = new AbortController();
    const key = `${kind}|${q}`;
    fetchPage(1, ctrl.signal)
      .then((res) => setResult({ key, items: res.items, hasMore: res.hasMore, page: 1, error: null }))
      .catch((err: unknown) => {
        if (!ctrl.signal.aborted) {
          setResult({ key, items: [], hasMore: false, page: 1, error: errorMessage(err) });
        }
      });
    return () => ctrl.abort();
  }, [fetchPage, kind, q]);

  async function refresh() {
    setRefreshing(true);
    try {
      const res = await fetchPage(1);
      setResult({ key: requestKey, items: res.items, hasMore: res.hasMore, page: 1, error: null });
    } catch (err) {
      setResult({ key: requestKey, items: [], hasMore: false, page: 1, error: errorMessage(err) });
    } finally {
      setRefreshing(false);
    }
  }

  async function loadMore() {
    if (!result || loading || !hasMore || loadingMore) return;
    setLoadingMore(true);
    const next = result.page + 1;
    try {
      const res = await fetchPage(next);
      setResult((prev) =>
        prev && prev.key === requestKey
          ? {
              ...prev,
              items: [...prev.items, ...res.items.filter((i) => !prev.items.some((p) => p.id === i.id))],
              hasMore: res.hasMore,
              page: next,
            }
          : prev,
      );
    } catch (err) {
      setResult((prev) => (prev ? { ...prev, error: errorMessage(err) } : prev));
    } finally {
      setLoadingMore(false);
    }
  }

  const header = (
    <View style={styles.header}>
      <View style={styles.intro}>
        <Text style={type.display}>Que cherchez-vous ?</Text>
        <Text style={styles.lead}>Professionnels, logements, hôtels, restaurants, écoles…</Text>
      </View>
      <SearchBar
        value={text}
        onChangeText={setText}
        placeholder="Électricien, appartement Bastos, hôtel Douala…"
        onSubmit={() => setQ(text.trim())}
        label="Rechercher"
      />
      <Chips options={KIND_OPTIONS} value={kind} onChange={setKind} />
      {!loading && !error && items.length > 0 ? (
        <Text style={styles.count}>
          {items.length}
          {hasMore ? '+' : ''} résultat{items.length > 1 ? 's' : ''}
        </Text>
      ) : null}
    </View>
  );

  return (
    <FlatList
      style={styles.list}
      contentContainerStyle={styles.content}
      data={loading ? [] : items}
      keyExtractor={(item) => item.id}
      renderItem={({ item }) => <ListingCard listing={item} />}
      ItemSeparatorComponent={() => <View style={styles.separator} />}
      ListHeaderComponent={header}
      ListEmptyComponent={
        loading ? (
          <Loading />
        ) : error ? (
          <ErrorBanner message={error} onRetry={refresh} />
        ) : (
          <EmptyState
            icon="search"
            title="Aucun résultat"
            text={
              q
                ? `Rien ne correspond à « ${q} ». Essayez un autre mot ou une autre catégorie.`
                : kind !== 'all'
                  ? 'Aucune annonce dans cette catégorie pour le moment.'
                  : 'Aucune annonce publiée pour le moment.'
            }
          />
        )
      }
      ListFooterComponent={
        loadingMore ? <ActivityIndicator color={colors.blue} style={styles.footer} /> : undefined
      }
      onEndReached={loadMore}
      onEndReachedThreshold={0.4}
      refreshing={refreshing}
      onRefresh={refresh}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
    />
  );
}

const styles = StyleSheet.create({
  list: { flex: 1, backgroundColor: colors.page },
  content: {
    width: '100%',
    maxWidth: MAX_WIDTH,
    alignSelf: 'center',
    padding: space.lg,
    paddingTop: space.xl,
    paddingBottom: space.xxl,
  },
  header: { gap: space.lg, marginBottom: space.lg },
  intro: { gap: space.xs },
  lead: { ...type.body, color: colors.text },
  count: { ...type.label, color: colors.text },
  separator: { height: space.md },
  footer: { marginTop: space.lg },
});
