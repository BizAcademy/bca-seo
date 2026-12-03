import type Feather from '@expo/vector-icons/Feather';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useState, type ComponentProps, type ComponentType } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import type { WelcomeImages, WelcomeKey } from '@/lib/welcome';
import { brand } from '@/theme';

import { ContactsArt, LoginArt, PlacesArt, ProfilesArt, WelcomeArt } from './illustrations';

type IconName = ComponentProps<typeof Feather>['name'];

export interface WelcomeSlide {
  key: WelcomeKey;
  title: string;
  /** Absent sur la page de connexion : le formulaire suffit. */
  text?: string;
  points?: { icon: IconName; text: string }[];
  /** Illustration affichée tant qu'aucune image n'a été choisie dans le panneau d'administration. */
  Art: ComponentType<{ scale?: number }>;
}

export const WELCOME_SLIDES: WelcomeSlide[] = [
  {
    key: 'bienvenue',
    title: 'Bienvenue sur BCA SEO',
    text: 'La plateforme qui réunit les professionnels, les établissements et leurs clients.',
    points: [
      { icon: 'search', text: 'Recherche par mot-clé, ville et quartier' },
      { icon: 'shield', text: 'Annonces vérifiées avant publication' },
      { icon: 'message-circle', text: 'Contact direct sur WhatsApp' },
    ],
    Art: WelcomeArt,
  },
  {
    key: 'professionnels',
    title: 'Trouve ton professionnel',
    text: 'Électricien, comptable, photographe, couturière… Compare les profils avant de contacter.',
    points: [
      { icon: 'award', text: 'Métier et années d’expérience' },
      { icon: 'file-text', text: 'CV, portfolio et photos de réalisations' },
      { icon: 'book-open', text: 'Niveau d’études, ville et quartier' },
    ],
    Art: ProfilesArt,
  },
  {
    key: 'lieux',
    title: 'Logements, hôtels, restaurants…',
    text: 'Appartements, hôtels, restaurants, piscines et écoles, près de chez toi.',
    points: [
      { icon: 'image', text: 'Photos et vidéos de chaque lieu' },
      { icon: 'tag', text: 'Prix indicatif affiché' },
      { icon: 'map-pin', text: 'Adresse précise : pays, ville, quartier' },
    ],
    Art: PlacesArt,
  },
  {
    key: 'whatsapp',
    title: 'Visibilité ciblée sur WhatsApp',
    text: 'Publie ton profil ou ton établissement : les membres enregistrent ton numéro en un geste.',
    points: [
      { icon: 'user-plus', text: 'Ton numéro enregistré sous « NOM MÉTIER BCA SEO »' },
      { icon: 'target', text: 'Trouvé par catégorie, pays et ville' },
      { icon: 'eye', text: 'Tes statuts WhatsApp vus par plus de monde' },
    ],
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
        <Image source={{ uri }} style={StyleSheet.absoluteFill} contentFit="cover" transition={250} />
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
