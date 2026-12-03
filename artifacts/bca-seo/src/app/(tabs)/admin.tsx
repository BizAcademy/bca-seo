import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import { ListingCard } from '@/components/ListingCard';
import { Button, Chips, EmptyState, ErrorBanner, Loading, Screen } from '@/components/ui';
import { api, errorMessage, query } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { confirm, notify } from '@/lib/dialogs';
import { formatPhone } from '@/lib/format';
import type { AdminStats, Listing, Page, Status, User } from '@/lib/types';
import { colors, radius, space, type } from '@/theme';

type Tab = 'listings' | 'users';
type StatusFilter = Status | 'all';

function Stat({ label, value, tone }: { label: string; value: number; tone?: 'warning' }) {
  return (
    <View style={styles.stat}>
      <Text style={[styles.statValue, tone === 'warning' && value > 0 && styles.statWarning]}>{value}</Text>
      <Text style={type.small}>{label}</Text>
    </View>
  );
}

function SearchInput({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  return (
    <TextInput
      value={value}
      onChangeText={onChange}
      placeholder={placeholder}
      placeholderTextColor="#8C97A5"
      style={styles.search}
      autoCapitalize="none"
      autoCorrect={false}
      accessibilityLabel={placeholder}
    />
  );
}

/** Charge une liste paginée avec recherche différée. */
function usePaged<T>(path: string, params: Record<string, string | undefined>, version: number) {
  const [items, setItems] = useState<T[] | null>(null);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const key = JSON.stringify(params);

  useEffect(() => {
    const ctrl = new AbortController();
    const t = setTimeout(() => {
      setError(null);
      api<Page<T>>(`${path}${query({ ...JSON.parse(key), page: 1 })}`, { signal: ctrl.signal })
        .then((res) => {
          setItems(res.items);
          setHasMore(res.hasMore);
          setPage(1);
        })
        .catch((err: unknown) => {
          if (!ctrl.signal.aborted) setError(errorMessage(err));
        });
    }, 300);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [path, key, version]);

  async function loadMore() {
    setLoadingMore(true);
    try {
      const res = await api<Page<T>>(`${path}${query({ ...JSON.parse(key), page: page + 1 })}`);
      setItems((prev) => [...(prev ?? []), ...res.items]);
      setHasMore(res.hasMore);
      setPage(page + 1);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoadingMore(false);
    }
  }

  return { items, setItems, hasMore, error, loadMore, loadingMore };
}

function ListingsPanel({ version }: { version: number }) {
  const [status, setStatus] = useState<StatusFilter>('pending');
  const [q, setQ] = useState('');
  const { items, hasMore, error, loadMore, loadingMore } = usePaged<Listing>(
    '/admin/listings',
    { q, status: status === 'all' ? undefined : status },
    version,
  );

  return (
    <View style={styles.panel}>
      <Chips
        options={[
          { value: 'pending' as const, label: 'En attente' },
          { value: 'approved' as const, label: 'Publiées' },
          { value: 'rejected' as const, label: 'Refusées' },
          { value: 'all' as const, label: 'Toutes' },
        ]}
        value={status}
        onChange={setStatus}
      />
      <SearchInput value={q} onChange={setQ} placeholder="Rechercher une annonce, une ville, un auteur…" />
      {error ? <ErrorBanner message={error} /> : null}
      {items === null && !error ? (
        <Loading />
      ) : items?.length === 0 ? (
        <EmptyState
          title="Rien à afficher"
          text={status === 'pending' ? 'Aucune annonce en attente de validation.' : 'Aucune annonce trouvée.'}
        />
      ) : (
        <View style={styles.list}>
          {items?.map((l) => (
            <View key={l.id} style={styles.listingItem}>
              <ListingCard listing={l} showStatus />
              <Text style={[type.small, styles.author]}>Par {l.owner.fullName}</Text>
            </View>
          ))}
          {hasMore ? (
            <Button label="Afficher plus" variant="secondary" onPress={loadMore} loading={loadingMore} />
          ) : null}
        </View>
      )}
    </View>
  );
}

function UserRow({ user, self, onChanged, onDeleted }: {
  user: User;
  self: boolean;
  onChanged: (u: User) => void;
  onDeleted: (id: string) => void;
}) {
  const [busy, setBusy] = useState<string | null>(null);

  async function patch(body: { role?: 'user' | 'admin'; isBanned?: boolean }, label: string) {
    setBusy(label);
    try {
      const res = await api<{ user: User }>(`/admin/users/${user.id}`, { method: 'PATCH', body });
      onChanged({ ...res.user, listings: user.listings });
    } catch (err) {
      notify('Action impossible', errorMessage(err));
    } finally {
      setBusy(null);
    }
  }

  async function toggleBan() {
    const ban = !user.isBanned;
    const ok = await confirm(
      ban ? 'Suspendre ce compte ?' : 'Réactiver ce compte ?',
      ban
        ? `${user.fullName} ne pourra plus se connecter et ses annonces seront masquées.`
        : `${user.fullName} pourra de nouveau se connecter et ses annonces publiées réapparaîtront.`,
      ban ? 'Suspendre' : 'Réactiver',
      ban,
    );
    if (ok) await patch({ isBanned: ban }, 'ban');
  }

  async function toggleAdmin() {
    const promote = user.role !== 'admin';
    const ok = await confirm(
      promote ? 'Nommer administrateur ?' : 'Retirer les droits administrateur ?',
      promote
        ? `${user.fullName} aura accès à tout le panneau d'administration.`
        : `${user.fullName} redeviendra un utilisateur normal.`,
    );
    if (ok) await patch({ role: promote ? 'admin' : 'user' }, 'role');
  }

  async function remove() {
    const ok = await confirm(
      'Supprimer ce compte ?',
      `Le compte de ${user.fullName}, ses ${user.listings ?? 0} annonce(s), photos, vidéos et CV seront définitivement supprimés.`,
      'Supprimer',
      true,
    );
    if (!ok) return;
    setBusy('delete');
    try {
      await api(`/admin/users/${user.id}`, { method: 'DELETE' });
      onDeleted(user.id);
    } catch (err) {
      notify('Suppression impossible', errorMessage(err));
      setBusy(null);
    }
  }

  return (
    <View style={styles.userRow}>
      <View style={styles.userHead}>
        <Text style={type.heading}>{user.fullName}</Text>
        {user.role === 'admin' ? <Text style={[styles.tag, styles.tagAdmin]}>Admin</Text> : null}
        {user.isBanned ? <Text style={[styles.tag, styles.tagBanned]}>Suspendu</Text> : null}
      </View>
      <Text style={type.small}>
        {user.email}
        {user.whatsapp ? ` · ${formatPhone(user.whatsapp)}` : ''}
        {user.city ? ` · ${user.city}` : ''}
      </Text>
      <Text style={type.small}>
        {user.listings ?? 0} annonce(s) · inscrit le {new Date(user.createdAt).toLocaleDateString('fr-FR')}
      </Text>
      {self ? (
        <Text style={type.small}>C’est votre compte.</Text>
      ) : (
        <View style={styles.actions}>
          <Button
            label={user.isBanned ? 'Réactiver' : 'Suspendre'}
            variant="secondary"
            onPress={toggleBan}
            loading={busy === 'ban'}
            disabled={!!busy}
          />
          <Button
            label={user.role === 'admin' ? 'Retirer admin' : 'Nommer admin'}
            variant="secondary"
            onPress={toggleAdmin}
            loading={busy === 'role'}
            disabled={!!busy}
          />
          <Button label="Supprimer" variant="danger" onPress={remove} loading={busy === 'delete'} disabled={!!busy} />
        </View>
      )}
    </View>
  );
}

function UsersPanel({ version, selfId }: { version: number; selfId: string }) {
  const [q, setQ] = useState('');
  const { items, setItems, hasMore, error, loadMore, loadingMore } = usePaged<User>('/admin/users', { q }, version);

  return (
    <View style={styles.panel}>
      <SearchInput value={q} onChange={setQ} placeholder="Nom, e-mail, ville ou numéro…" />
      {error ? <ErrorBanner message={error} /> : null}
      {items === null && !error ? (
        <Loading />
      ) : items?.length === 0 ? (
        <EmptyState title="Aucun utilisateur" text="Aucun compte ne correspond à cette recherche." />
      ) : (
        <View style={styles.list}>
          {items?.map((u) => (
            <UserRow
              key={u.id}
              user={u}
              self={u.id === selfId}
              onChanged={(next) => setItems((prev) => prev?.map((p) => (p.id === next.id ? next : p)) ?? null)}
              onDeleted={(id) => setItems((prev) => prev?.filter((p) => p.id !== id) ?? null)}
            />
          ))}
          {hasMore ? (
            <Button label="Afficher plus" variant="secondary" onPress={loadMore} loading={loadingMore} />
          ) : null}
        </View>
      )}
    </View>
  );
}

export default function AdminScreen() {
  const { user } = useAuth();
  const [tab, setTab] = useState<Tab>('listings');
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [version, setVersion] = useState(0);

  const isAdmin = user?.role === 'admin';

  useFocusEffect(
    useCallback(() => {
      if (!isAdmin) return;
      setVersion((v) => v + 1);
      api<{ stats: AdminStats }>('/admin/stats')
        .then((res) => {
          setStats(res.stats);
          setError(null);
        })
        .catch((err: unknown) => setError(errorMessage(err)));
    }, [isAdmin]),
  );

  if (!user || !isAdmin) {
    return (
      <Screen>
        <EmptyState title="Accès réservé" text="Cette page est réservée aux administrateurs de BCA SEO." />
      </Screen>
    );
  }

  return (
    <Screen>
      <Text style={type.title}>Tableau de bord</Text>
      {error ? <ErrorBanner message={error} /> : null}
      {stats ? (
        <View style={styles.stats}>
          <Stat label="Utilisateurs" value={stats.users} />
          <Stat label="En attente" value={stats.pending} tone="warning" />
          <Stat label="Publiées" value={stats.approved} />
          <Stat label="Refusées" value={stats.rejected} />
          <Stat label="Suspendus" value={stats.banned} />
        </View>
      ) : null}

      <Chips
        options={[
          { value: 'listings' as const, label: 'Annonces' },
          { value: 'users' as const, label: 'Utilisateurs' },
        ]}
        value={tab}
        onChange={setTab}
      />

      {tab === 'listings' ? <ListingsPanel version={version} /> : <UsersPanel version={version} selfId={user.id} />}
    </Screen>
  );
}

const styles = StyleSheet.create({
  stats: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  stat: {
    flexGrow: 1,
    flexBasis: 120,
    padding: space.md,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.lg,
    gap: 2,
  },
  statValue: { fontSize: 24, fontWeight: '700', color: colors.blue },
  statWarning: { color: colors.warning },
  panel: { gap: space.md },
  list: { gap: space.md },
  listingItem: { gap: 4 },
  author: { paddingLeft: space.xs },
  search: {
    ...type.body,
    minHeight: 44,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.md,
    paddingHorizontal: space.md,
  },
  userRow: {
    gap: 4,
    padding: space.md,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.lg,
  },
  userHead: { flexDirection: 'row', alignItems: 'center', gap: space.sm, flexWrap: 'wrap' },
  tag: {
    fontSize: 12,
    fontWeight: '600',
    paddingHorizontal: space.sm,
    paddingVertical: 2,
    borderRadius: radius.sm,
    overflow: 'hidden',
  },
  tagAdmin: { backgroundColor: colors.blueSoft, color: colors.blueDark },
  tagBanned: { backgroundColor: colors.dangerSoft, color: colors.danger },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, marginTop: space.sm },
});
