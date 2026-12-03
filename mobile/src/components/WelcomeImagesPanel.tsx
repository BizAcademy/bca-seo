import * as ImagePicker from 'expo-image-picker';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { errorMessage } from '@/lib/api';
import { confirm, notify } from '@/lib/dialogs';
import { pickedFromAsset } from '@/lib/pick';
import {
  fetchWelcomeImages,
  removeWelcomeImage,
  setWelcomeImage,
  type WelcomeImages,
  type WelcomeKey,
} from '@/lib/welcome';
import { colors, fonts, space, type } from '@/theme';

import { Button, Card, ErrorBanner, Loading, Notice } from './ui';
import { SlideVisual, WELCOME_SLIDES } from './welcome-slides';

/** Panneau d'administration : image de chaque page d'accueil. */
export function WelcomeImagesPanel() {
  const [images, setImages] = useState<WelcomeImages | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<WelcomeKey | null>(null);

  useEffect(() => {
    const ctrl = new AbortController();
    fetchWelcomeImages(ctrl.signal)
      .then(setImages)
      .catch((err: unknown) => {
        if (!ctrl.signal.aborted) setError(errorMessage(err));
      });
    return () => ctrl.abort();
  }, []);

  function retry() {
    setError(null);
    fetchWelcomeImages()
      .then(setImages)
      .catch((err: unknown) => setError(errorMessage(err)));
  }

  async function choose(key: WelcomeKey) {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      notify('Autorisation refusée', "Autorisez l'accès à vos photos dans les réglages du téléphone.");
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.85 });
    const asset = result.canceled ? undefined : result.assets[0];
    if (!asset) return;
    setBusy(key);
    try {
      setImages(await setWelcomeImage(key, pickedFromAsset(asset)));
    } catch (err) {
      notify('Envoi impossible', errorMessage(err));
    } finally {
      setBusy(null);
    }
  }

  async function reset(key: WelcomeKey) {
    const ok = await confirm('Retirer cette image ?', "La page reprendra l'illustration intégrée.", 'Retirer', true);
    if (!ok) return;
    setBusy(key);
    try {
      setImages(await removeWelcomeImage(key));
    } catch (err) {
      notify('Suppression impossible', errorMessage(err));
    } finally {
      setBusy(null);
    }
  }

  return (
    <View style={styles.panel}>
      <Notice tone="info">
        Ces images s’affichent sur les pages d’accueil, avant la connexion. JPG, PNG ou WebP, 10 Mo maximum. L’image
        est recadrée pour remplir le cadre : choisissez une image carrée ou presque, avec le sujet au centre.
      </Notice>
      {error ? <ErrorBanner message={error} onRetry={retry} /> : null}
      {images === null && !error ? <Loading /> : null}
      {images ? (
        <View style={styles.grid}>
          {WELCOME_SLIDES.map((slide, i) => {
            const custom = !!images[slide.key];
            return (
              <Card key={slide.key} style={styles.item}>
                <SlideVisual slideKey={slide.key} images={images} style={styles.preview} />
                <View style={styles.itemText}>
                  <Text style={styles.step}>Page {i + 1}</Text>
                  <Text style={type.heading}>{slide.title}</Text>
                  <Text style={type.small}>{custom ? 'Image personnalisée' : 'Illustration par défaut'}</Text>
                </View>
                <View style={styles.actions}>
                  <Button
                    label={custom ? 'Changer l’image' : 'Choisir une image'}
                    icon="image"
                    onPress={() => choose(slide.key)}
                    loading={busy === slide.key}
                    disabled={!!busy}
                    style={styles.action}
                  />
                  {custom ? (
                    <Button
                      label="Retirer"
                      variant="danger"
                      icon="trash-2"
                      onPress={() => reset(slide.key)}
                      disabled={!!busy}
                    />
                  ) : null}
                </View>
              </Card>
            );
          })}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { gap: space.md },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.md },
  item: { flexGrow: 1, flexBasis: 260, gap: space.md, padding: 14 },
  // Même proportion que le cadre de la page d'accueil sur un téléphone.
  preview: { width: '100%', aspectRatio: 1.15 },
  itemText: { gap: 2 },
  step: { fontFamily: fonts.semibold, fontSize: 12, color: colors.blue, textTransform: 'uppercase', letterSpacing: 0.8 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  action: { flexGrow: 1 },
});
