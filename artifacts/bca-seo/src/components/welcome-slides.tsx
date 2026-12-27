import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useState, type ComponentType } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { mediaUrl } from '@/lib/media';
import type { WelcomeImages, WelcomeKey } from '@/lib/welcome';
import { brand } from '@/theme';

import { ContactsArt, LoginArt, PlacesArt, ProfilesArt, WelcomeArt } from './illustrations';

export interface WelcomeSlide {
  key: WelcomeKey;
  title: string;
  /** Absent sur la page de connexion : le formulaire suffit. */
  text?: string;
  /** Illustration affichée tant qu'aucune image n'a été choisie dans le panneau d'administration. */
  Art: ComponentType<{ scale?: number }>;
}

export const WELCOME_SLIDES: WelcomeSlide[] = [
  {
    key: 'bienvenue',
    title: 'Bienvenue sur BCA SEO',
    text:
      'La plateforme qui rapproche les clients des professionnels et des établissements de confiance. ' +
      'Cherche, compare et contacte en quelques secondes : chaque annonce est vérifiée par notre équipe.',
    Art: WelcomeArt,
  },
  {
    key: 'professionnels',
    title: 'Trouve ton professionnel',
    text:
      'Électricien, comptable, couturière, photographe… Découvre son expérience, son CV et ses ' +
      'réalisations en photos, puis échange avec lui directement sur WhatsApp.',
    Art: ProfilesArt,
  },
  {
    key: 'lieux',
    title: 'Logements, hôtels, restaurants…',
    text:
      'Appartement à louer, chambre d’hôtel, restaurant, piscine ou école : visite chaque lieu en photos ' +
      'et en vidéos, avec son prix et son adresse exacte, avant même de te déplacer.',
    Art: PlacesArt,
  },
  {
    key: 'whatsapp',
    title: 'Visibilité ciblée sur WhatsApp',
    text:
      'Fais-toi connaître auprès des bons clients : ton annonce apparaît dans ta catégorie, ton pays et ' +
      'ta ville, et ton numéro s’ajoute à leurs contacts en un geste, prêt pour WhatsApp.',
    Art: ContactsArt,
  },
  { key: 'connexion', title: 'Connexion', Art: LoginArt },
];

export function welcomeSlide(key: WelcomeKey): WelcomeSlide {
  return WELCOME_SLIDES.find((s) => s.key === key) ?? WELCOME_SLIDES[0]!;
}

/** L'illustration (260 × 210) remplit le cadre sans le déborder. */
function artScale(width: number, height: number): number {
  return Math.max(0.5, Math.min(1.6, (width - 40) / 260, (height - 32) / 210));
}

/**
 * Cadre visuel d'une page d'accueil : l'image choisie par l'administrateur (recadrée pour
 * remplir le cadre), sinon l'illustration intégrée. Rien pendant le chargement, pour éviter
 * de voir l'illustration remplacée par l'image une seconde plus tard.
 */
export function SlideVisual({
  slideKey,
  images,
  style,
}: {
  slideKey: WelcomeKey;
  images: WelcomeImages | null;
  style?: StyleProp<ViewStyle>;
}) {
  const { Art } = welcomeSlide(slideKey);
  const [box, setBox] = useState<{ width: number; height: number } | null>(null);
  const uri = images?.[slideKey] ?? null;

  return (
    <View
      style={[styles.visual, style]}
      onLayout={(e) => setBox(e.nativeEvent.layout)}
      aria-hidden
      importantForAccessibility="no-hide-descendants">
      <LinearGradient
        colors={[brand.accentPale, '#FFFFFF', brand.greenSoft]}
        locations={[0, 0.55, 1]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      {uri ? (
        <Image source={{ uri: mediaUrl(uri) }} style={StyleSheet.absoluteFill} contentFit="cover" transition={250} />
      ) : images && box ? (
        <Art scale={artScale(box.width, box.height)} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  visual: {
    borderRadius: 26,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: brand.line,
  },
});
