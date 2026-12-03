import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const KEY = 'bca-seo.token';
let cached: string | null | undefined;

function webStorage(kind: 'local' | 'session'): Storage | null {
  if (typeof window === 'undefined') return null;
  return kind === 'local' ? window.localStorage : window.sessionStorage;
}

/**
 * Jeton de connexion : stockage chiffré sur mobile, localStorage sur le web.
 * Sans « Rester connecté », il n'est gardé que le temps de la session
 * (onglet ouvert sur le web, application ouverte sur mobile).
 */
export async function getToken(): Promise<string | null> {
  if (cached !== undefined) return cached;
  if (Platform.OS === 'web') {
    cached = webStorage('local')?.getItem(KEY) ?? webStorage('session')?.getItem(KEY) ?? null;
  } else {
    cached = await SecureStore.getItemAsync(KEY);
  }
  return cached;
}

export async function setToken(token: string | null, remember = true): Promise<void> {
  cached = token;
  if (Platform.OS === 'web') {
    const local = webStorage('local');
    const session = webStorage('session');
    local?.removeItem(KEY);
    session?.removeItem(KEY);
    if (token) (remember ? local : session)?.setItem(KEY, token);
    return;
  }
  if (token && remember) await SecureStore.setItemAsync(KEY, token);
  else await SecureStore.deleteItemAsync(KEY);
}
