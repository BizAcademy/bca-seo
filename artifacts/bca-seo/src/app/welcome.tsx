import { router } from 'expo-router';
import { useRef, useState, type ComponentType } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type ScrollViewInstance,
} from 'react-native';

import { AUTH_MAX_WIDTH, AuthBackground, BrandButton, Footer, RoundButton, Wordmark } from '@/components/auth-ui';
import {
  ContactsArt,
  LoginArt,
  PlacesArt,
  ProfilesArt,
  TrustArt,
  WelcomeArt,
} from '@/components/illustrations';
import { brand, fonts } from '@/theme';

interface Slide {
  key: string;
  Art: ComponentType<{ scale?: number }>;
  title: string;
  text: string;
}

const SLIDES: Slide[] = [
  {
    key: 'bienvenue',
    Art: WelcomeArt,
    title: 'Bienvenue sur BCA SEO !',
    text: 'La plateforme pour trouver les bons professionnels et les meilleurs établissements près de chez toi.',
  },
  {
    key: 'profils',
    Art: ProfilesArt,
    title: 'Des profils professionnels',
    text: 'Métier, années d’expérience, niveau d’études, CV et photos de réalisations : choisis la bonne personne en confiance.',
  },
  {
    key: 'lieux',
    Art: PlacesArt,
    title: 'Logements, hôtels, restaurants…',
    text: 'Appartements, hôtels, restaurants, piscines, écoles : photos, vidéos et adresse précise (pays, ville, quartier).',
  },
  {
    key: 'contacts',
    Art: ContactsArt,
    title: 'Tous les contacts, en un geste',
    text: 'Enregistre les numéros WhatsApp dans ton téléphone, classés par catégorie, pays et ville.',
  },
  {
    key: 'confiance',
    Art: TrustArt,
    title: 'Des annonces vérifiées',
    text: 'Chaque profil et chaque établissement est validé par l’équipe BCA SEO avant d’être publié.',
  },
  {
    key: 'connexion',
    Art: LoginArt,
    title: 'Connexion',
    text: 'Crée ton compte gratuitement ou connecte-toi pour accéder à toute la plateforme et publier tes annonces.',
  },
];

const LAST = SLIDES.length - 1;

/** Les illustrations (260 px de large) remplissent la carte, sans dépasser 120 %. */
function artScale(width: number): number {
  return Math.max(0.8, Math.min(1.2, (width - 84) / 260));
}

/** Page d'accueil des visiteurs : présentation en plusieurs étapes, puis connexion. */
export default function WelcomeScreen() {
  const pager = useRef<ScrollViewInstance>(null);
  // Étape visée : sert de base aux clics rapides, avant même le rendu suivant.
  const target = useRef(0);
  const [width, setWidth] = useState(0);
  const [index, setIndex] = useState(0);

  function goTo(i: number) {
    const next = Math.max(0, Math.min(LAST, i));
    target.current = next;
    setIndex(next);
    pager.current?.scrollTo({ x: next * width, animated: true });
  }

  function onScroll(e: NativeSyntheticEvent<NativeScrollEvent>) {
    if (!width) return;
    const x = e.nativeEvent.contentOffset.x;
    const i = Math.round(x / width);
    if (i < 0 || i > LAST) return;
    // Page posée exactement (fin d'un glissement au doigt) : elle devient l'étape visée.
    if (Math.abs(x - i * width) < 1) target.current = i;
    setIndex(i);
  }

  return (
    <AuthBackground>
      <View style={styles.column}>
        <View style={styles.header}>
          <RoundButton
            icon="chevron-left"
            label="Étape précédente"
            onPress={() => goTo(target.current - 1)}
            disabled={index === 0}
          />
          <Wordmark />
          <Pressable accessibilityRole="link" onPress={() => router.push('/login')} hitSlop={8}>
            <Text style={styles.headerLink}>Connexion</Text>
          </Pressable>
        </View>

        <View style={styles.progress} accessibilityLabel={`Étape ${index + 1} sur ${SLIDES.length}`}>
          {SLIDES.map((s, i) => (
            <View key={s.key} style={[styles.segment, i <= index && styles.segmentOn]} />
          ))}
        </View>

        <ScrollView
          ref={pager}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
          onScroll={onScroll}
          scrollEventThrottle={32}
          style={styles.pager}>
          {width
            ? SLIDES.map(({ key, Art, title, text }) => (
                <ScrollView
                  key={key}
                  style={{ width }}
                  contentContainerStyle={styles.slide}
                  showsVerticalScrollIndicator={false}>
                  <View style={styles.artCard}>
                    <Art scale={artScale(width)} />
                  </View>
                  <Text style={styles.title} accessibilityRole="header">
                    {title}
                  </Text>
                  <Text style={styles.text}>{text}</Text>
                </ScrollView>
              ))
            : null}
        </ScrollView>

        <View style={styles.bottom}>
          {index < LAST ? (
            <View style={styles.controls}>
              <Pressable accessibilityRole="button" onPress={() => goTo(LAST)} hitSlop={10}>
                <Text style={styles.skip}>Ignorer</Text>
              </Pressable>
              <BrandButton label="Suivant" onPress={() => goTo(target.current + 1)} />
            </View>
          ) : (
            <View style={styles.finalActions}>
              <BrandButton size="lg" label="Se connecter" onPress={() => router.push('/login')} />
              <BrandButton variant="outline" label="Créer un compte" onPress={() => router.push('/register')} />
            </View>
          )}
          <Footer />
        </View>
      </View>
    </AuthBackground>
  );
}

const styles = StyleSheet.create({
  column: { flex: 1, width: '100%', maxWidth: AUTH_MAX_WIDTH, alignSelf: 'center' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 22,
    paddingTop: 10,
  },
  headerLink: { fontFamily: fonts.bold, fontSize: 15, color: brand.accent },
  progress: { flexDirection: 'row', gap: 8, paddingHorizontal: 22, paddingTop: 20, paddingBottom: 6 },
  segment: { flex: 1, height: 5, borderRadius: 3, backgroundColor: brand.track },
  segmentOn: { backgroundColor: brand.accent },

  pager: { flex: 1 },
  slide: { paddingHorizontal: 22, paddingTop: 16, paddingBottom: 8, gap: 14, alignItems: 'center' },
  artCard: {
    alignSelf: 'stretch',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 22,
    borderRadius: 28,
    backgroundColor: '#FFFFFF',
    boxShadow: '0px 18px 40px rgba(65, 68, 231, 0.09)',
    marginBottom: 10,
  },
  title: {
    fontFamily: fonts.extrabold,
    fontSize: 22,
    lineHeight: 28,
    color: brand.ink,
    textAlign: 'center',
  },
  text: {
    fontFamily: fonts.regular,
    fontSize: 15,
    lineHeight: 27,
    color: brand.text,
    textAlign: 'center',
    maxWidth: 380,
  },

  bottom: { paddingHorizontal: 22, paddingTop: 10, paddingBottom: 14, gap: 18 },
  controls: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  skip: { fontFamily: fonts.regular, fontSize: 16, color: brand.text },
  finalActions: { gap: 12 },
});
