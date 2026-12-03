import Feather from '@expo/vector-icons/Feather';
import { Tabs } from 'expo-router/js-tabs';
import type { ComponentProps } from 'react';
import { StyleSheet, Text, type ColorValue } from 'react-native';

import { useAuth } from '@/lib/auth';
import { colors } from '@/theme';

function Wordmark() {
  return (
    <Text style={styles.wordmark} accessibilityRole="header">
      BCA <Text style={styles.wordmarkAccent}>SEO</Text>
    </Text>
  );
}

type IconName = ComponentProps<typeof Feather>['name'];

function tabIcon(name: IconName) {
  return function TabIcon({ color, size }: { color: ColorValue; size: number }) {
    return <Feather name={name} size={size} color={typeof color === 'string' ? color : colors.muted} />;
  };
}

export default function TabsLayout() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colors.blue,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: { borderTopColor: colors.line, backgroundColor: colors.white },
        tabBarLabelStyle: { fontSize: 12, fontWeight: '600' },
        headerStyle: { backgroundColor: colors.white, borderBottomWidth: 1, borderBottomColor: colors.line },
        headerShadowVisible: false,
        headerTitleStyle: { color: colors.ink, fontWeight: '700' },
        sceneStyle: { backgroundColor: colors.white },
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: 'Rechercher',
          headerTitle: () => <Wordmark />,
          tabBarIcon: tabIcon('search'),
        }}
      />
      <Tabs.Screen
        name="contacts"
        options={{
          title: 'Contacts',
          tabBarIcon: tabIcon('users'),
        }}
      />
      <Tabs.Screen
        name="mine"
        options={{
          title: 'Mes annonces',
          tabBarIcon: tabIcon('layers'),
        }}
      />
      <Tabs.Screen
        name="account"
        options={{
          title: 'Compte',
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

const styles = StyleSheet.create({
  wordmark: { fontSize: 20, fontWeight: '800', color: colors.blue, letterSpacing: 0.5 },
  wordmarkAccent: { color: colors.green },
});
