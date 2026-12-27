import Feather from '@expo/vector-icons/Feather';
import { router, useSegments } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import type { ComponentProps } from 'react';
import type { ColorValue } from 'react-native';
import { useEffect } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Wordmark } from '@/components/auth-ui';
import { useAuth } from '@/lib/auth';
import { colors, fonts } from '@/theme';

type IconName = ComponentProps<typeof Feather>['name'];

function tabIcon(name: IconName) {
  return function TabIcon({ color, size }: { color: ColorValue; size: number }) {
    return <Feather name={name} size={size - 2} color={typeof color === 'string' ? color : colors.muted} />;
  };
}

export default function TabsLayout() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const segments = useSegments();
  const activeScreen = segments[segments.length - 1];
  const insets = useSafeAreaInsets();

  // Hide direct/deep links into the consumer workspace for administrators.
  // Les onglets restent montés sous une page ouverte par-dessus (ex. une annonce à modérer) :
  // la redirection ne concerne que les onglets eux-mêmes.
  const inTabs = segments[0] === '(tabs)';
  const blockedForAdmin = inTabs && isAdmin && activeScreen !== 'admin';
  const blockedForUser = inTabs && !isAdmin && activeScreen === 'admin';
  useEffect(() => {
    if (blockedForAdmin) router.replace('/admin');
    else if (blockedForUser) router.replace('/');
  }, [blockedForAdmin, blockedForUser]);
  if (blockedForAdmin || blockedForUser) return null;

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colors.blue,
        tabBarInactiveTintColor: colors.muted,
        // Barre un peu plus haute que celle par défaut : le libellé en Outfit n'est plus rogné.
        tabBarStyle: {
          borderTopColor: colors.line,
          backgroundColor: colors.white,
          height: 62 + insets.bottom,
          paddingTop: 4,
          paddingBottom: insets.bottom + 4,
        },
        tabBarLabelStyle: { fontFamily: fonts.medium, fontSize: 12, lineHeight: 16 },
        headerStyle: { backgroundColor: colors.white, borderBottomWidth: 1, borderBottomColor: colors.line },
        headerShadowVisible: false,
        headerTitleStyle: { fontFamily: fonts.semibold, fontSize: 18, color: colors.ink },
        sceneStyle: { backgroundColor: colors.page },
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: 'Rechercher',
          headerTitle: () => <Wordmark />,
          href: isAdmin ? null : undefined,
          tabBarIcon: tabIcon('search'),
        }}
      />
      <Tabs.Screen
        name="contacts"
        options={{
          title: 'Contacts',
          href: isAdmin ? null : undefined,
          tabBarIcon: tabIcon('users'),
        }}
      />
      <Tabs.Screen
        name="mine"
        options={{
          title: 'Mes annonces',
          tabBarLabel: 'Annonces',
          href: isAdmin ? null : undefined,
          tabBarIcon: tabIcon('layers'),
        }}
      />
      <Tabs.Screen
        name="account"
        options={{
          title: 'Compte',
          href: isAdmin ? null : undefined,
          tabBarIcon: tabIcon('user'),
        }}
      />
      <Tabs.Screen
        name="admin"
        options={{
          title: 'Administration',
          tabBarLabel: 'Admin',
          href: isAdmin ? undefined : null,
          tabBarIcon: tabIcon('shield'),
        }}
      />
    </Tabs>
  );
}
