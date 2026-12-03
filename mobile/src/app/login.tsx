import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { AuthBackground, AuthScroll, authText, BackLink, backToWelcome } from '@/components/auth-ui';
import { LoginForm } from '@/components/LoginForm';
import { SlideVisual } from '@/components/welcome-slides';
import { useWelcomeImages } from '@/lib/welcome';

/** Écran de connexion seul (liens directs, retour après déconnexion…). */
export default function LoginScreen() {
  const images = useWelcomeImages();
  return (
    <AuthBackground plain>
      <AuthScroll>
        <BackLink label="Retour à l'accueil" onPress={backToWelcome} />
        <SlideVisual slideKey="connexion" images={images} style={styles.visual} />
        <View style={styles.heading}>
          <Text style={authText.title} accessibilityRole="header">
            Connexion
          </Text>
        </View>
        <LoginForm onRegister={() => router.replace('/register')} />
      </AuthScroll>
    </AuthBackground>
  );
}

const styles = StyleSheet.create({
  visual: { height: 190 },
  heading: { marginBottom: 2 },
});
