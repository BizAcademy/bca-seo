import Feather from '@expo/vector-icons/Feather';
import { router } from 'expo-router';
import { useRef, useState } from 'react';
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
import { LoginForm } from '@/components/LoginForm';
import { SlideVisual, WELCOME_SLIDES, type WelcomeSlide } from '@/components/welcome-slides';
import { useWelcomeImages, type WelcomeImages } from '@/lib/welcome';
import { brand, fonts } from '@/theme';

const LAST = WELCOME_SLIDES.length - 1;

/** Page de présentation : image, titre, texte et trois points clés. */
function InfoPage({ slide, images }: { slide: WelcomeSlide; images: WelcomeImages | null }) {
  return (
    <>
      <SlideVisual slideKey={slide.key} images={images} style={styles.visual} />
      <View style={styles.copy}>
        <Text style={styles.title} accessibilityRole="header">
          {slide.title}
        </Text>
        {slide.text ? <Text style={styles.text}>{slide.text}</Text> : null}
      </View>
      {slide.points ? (
        <View style={styles.points}>
          {slide.points.map((p, i) => (
            <View key={p.text} style={[styles.point, i > 0 && styles.pointDivider]}>
              <View style={styles.pointIcon}>
                <Feather name={p.icon} size={16} color={brand.accent} />
              </View>
              <Text style={styles.pointText}>{p.text}</Text>
            </View>
          ))}
        </View>
      ) : null}
    </>
  );
}

/** Dernière page : le formulaire de connexion directement, sans texte de présentation. */
function LoginPage({ slide, images }: { slide: WelcomeSlide; images: WelcomeImages | null }) {
  return (
    <>
      <SlideVisual slideKey={slide.key} images={images} style={[styles.visual, styles.visualLogin]} />
      <Text style={styles.title} accessibilityRole="header">
        {slide.title}
      </Text>
      <LoginForm onRegister={() => router.push('/register')} />
    </>
  );
}

/** Accueil des visiteurs : présentation en plusieurs pages, puis connexion. */
export default function WelcomeScreen() {
  const images = useWelcomeImages();
  const pager = useRef<ScrollViewInstance>(null);
  // Page visée : sert de base aux clics rapides, avant même le rendu suivant.
  const target = useRef(0);
  const [width, setWidth] = useState(0);
  const [index, setIndex] = useState(0);
  const onLogin = index === LAST;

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
    // Page posée exactement (fin d'un glissement au doigt) : elle devient la page visée.
    if (Math.abs(x - i * width) < 1) target.current = i;
    setIndex(i);
  }

  return (
    <AuthBackground>
      <View style={styles.column}>
        <View style={styles.header}>
          <View style={styles.side}>
            <RoundButton
              icon="chevron-left"
              label="Page précédente"
              onPress={() => goTo(target.current - 1)}
              disabled={index === 0}
            />
          </View>
          <Wordmark />
          <View style={[styles.side, styles.sideRight]}>
            {onLogin ? null : (
              <Pressable accessibilityRole="link" onPress={() => goTo(LAST)} hitSlop={8}>
                <Text style={styles.headerLink}>Connexion</Text>
              </Pressable>
            )}
          </View>
        </View>

        <View style={styles.progress} accessibilityLabel={`Page ${index + 1} sur ${WELCOME_SLIDES.length}`}>
          {WELCOME_SLIDES.map((s, i) => (
            <View key={s.key} style={[styles.segment, i <= index && styles.segmentOn]} />
          ))}
        </View>

        <ScrollView
          ref={pager}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
          onScroll={onScroll}
          scrollEventThrottle={32}
          style={styles.pager}>
          {width
            ? WELCOME_SLIDES.map((slide, i) => (
                <ScrollView
                  key={slide.key}
                  style={{ width }}
                  contentContainerStyle={styles.page}
                  keyboardShouldPersistTaps="handled"
                  automaticallyAdjustKeyboardInsets
                  showsVerticalScrollIndicator={false}>
                  {i === LAST ? (
                    <LoginPage slide={slide} images={images} />
                  ) : (
                    <InfoPage slide={slide} images={images} />
                  )}
                </ScrollView>
              ))
            : null}
        </ScrollView>

        <View style={styles.bottom}>
          {onLogin ? null : (
            <View style={styles.controls}>
              <Pressable accessibilityRole="button" onPress={() => goTo(LAST)} hitSlop={10}>
                <Text style={styles.skip}>Ignorer</Text>
              </Pressable>
              <BrandButton label="Suivant" onPress={() => goTo(target.current + 1)} />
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
  side: { width: 92, alignItems: 'flex-start' },
  sideRight: { alignItems: 'flex-end' },
  headerLink: { fontFamily: fonts.bold, fontSize: 15, color: brand.accent },
  progress: { flexDirection: 'row', gap: 8, paddingHorizontal: 22, paddingTop: 18, paddingBottom: 4 },
  segment: { flex: 1, height: 5, borderRadius: 3, backgroundColor: brand.track },
  segmentOn: { backgroundColor: brand.accent },

  pager: { flex: 1 },
  // flexGrow : le cadre visuel prend toute la hauteur libre, sans zone vide en bas de page.
  page: { flexGrow: 1, paddingHorizontal: 22, paddingTop: 14, paddingBottom: 10, gap: 16 },
  visual: { flexGrow: 1, flexShrink: 0, minHeight: 170, maxHeight: 400 },
  visualLogin: { minHeight: 120, maxHeight: 340 },
  copy: { gap: 6 },
  title: {
    fontFamily: fonts.extrabold,
    fontSize: 26,
    lineHeight: 32,
    color: brand.ink,
    letterSpacing: -0.3,
  },
  text: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 23, color: brand.text },
  points: {
    borderRadius: 18,
    borderWidth: 1,
    borderColor: brand.line,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 14,
    boxShadow: '0px 6px 20px rgba(16, 24, 40, 0.05)',
  },
  point: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 11 },
  pointDivider: { borderTopWidth: 1, borderTopColor: brand.line },
  pointIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: brand.accentPale,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pointText: { flex: 1, fontFamily: fonts.medium, fontSize: 14, lineHeight: 20, color: brand.ink },

  bottom: { paddingHorizontal: 22, paddingTop: 10, paddingBottom: 14, gap: 14 },
  controls: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  skip: { fontFamily: fonts.medium, fontSize: 16, color: brand.text },
});
