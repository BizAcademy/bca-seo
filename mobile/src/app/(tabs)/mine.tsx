import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { ListingCard } from '@/components/ListingCard';
import { Button, EmptyState, ErrorBanner, Loading, Notice, Screen } from '@/components/ui';
import { api, errorMessage } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import type { Listing } from '@/lib/types';
import { space, type } from '@/theme';

export default function MyListingsScreen() {
  const { user } = useAuth();
  const [items, setItems] = useState<Listing[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    if (!user) return;
    try {
      const res = await api<{ items: Listing[] }>('/me/listings');
      setItems(res.items);
      setError(null);
    } catch (err) {
      setError(errorMessage(err));
    }
  }, [user]);

  // Recharge à chaque retour sur l'onglet (après une création ou une modification).
  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  if (!user) {
    return (
      <Screen>
        <EmptyState
          title="Publiez votre profil ou votre établissement"
          text="Créez un compte gratuit pour présenter votre métier, vos logements, votre hôtel ou votre école."
          action={<Button label="Se connecter ou s'inscrire" onPress={() => router.push('/account')} />}
        />
      </Screen>
    );
  }

  const pending = items?.filter((i) => i.status === 'pending').length ?? 0;

  return (
    <Screen
      refreshing={refreshing}
      onRefresh={async () => {
        setRefreshing(true);
        await load();
        setRefreshing(false);
      }}>
      <View style={styles.head}>
        <Text style={type.display}>Mes annonces</Text>
        <Button label="Nouvelle annonce" icon="plus" onPress={() => router.push('/listing/edit')} />
      </View>

      {error ? <ErrorBanner message={error} onRetry={load} /> : null}

      {pending > 0 ? (
        <Notice tone="warning">
          {pending === 1
            ? '1 annonce est en cours de vérification. Elle sera visible dans la recherche après validation.'
            : `${pending} annonces sont en cours de vérification. Elles seront visibles dans la recherche après validation.`}
        </Notice>
      ) : null}

      {items === null && !error ? (
        <Loading />
      ) : items && items.length === 0 ? (
        <EmptyState
          icon="plus-circle"
          title="Aucune annonce"
          text="Présentez votre métier (CV, réalisations, expérience) ou un établissement : logement, hôtel, restaurant, piscine, école…"
          action={<Button label="Créer ma première annonce" onPress={() => router.push('/listing/edit')} />}
        />
      ) : (
        <View style={styles.list}>
          {items?.map((l) => (
            <ListingCard key={l.id} listing={l} showStatus />
          ))}
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: space.md,
  },
  list: { gap: space.md },
});
