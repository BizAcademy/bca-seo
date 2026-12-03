import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const KEY = 'bca-seo.token';
let cached: string | null | undefined;

/** Jeton de connexion : stockage chiffré sur mobile, localStorage sur le web. */
export async function getToken(): Promise<string | null> {
  if (cached !== undefined) return cached;
  if (Platform.OS === 'web') {
    cached = typeof localStorage === 'undefined' ? null : localStorage.getItem(KEY);
  } else {
    cached = await SecureStore.getItemAsync(KEY);
  }
  return cached;
}

export async function setToken(token: string | null): Promise<void> {
  cached = token;
  if (Platform.OS === 'web') {
    if (typeof localStorage === 'undefined') return;
    if (token) localStorage.setItem(KEY, token);
    else localStorage.removeItem(KEY);
    return;
  }
  if (token) await SecureStore.setItemAsync(KEY, token);
  else await SecureStore.deleteItemAsync(KEY);
}
