import Feather from '@expo/vector-icons/Feather';
import type { ComponentProps, ReactNode } from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { brand, fonts } from '@/theme';

/*
 * Illustrations des écrans d'accueil, dessinées en vues natives
 * (aucune image externe) : des fragments d'interface BCA SEO mis en scène.
 * Chaque scène tient dans un plateau fixe de 260 × 210.
 */

type IconName = ComponentProps<typeof Feather>['name'];

const C = {
  accent: brand.accent,
  accentMid: '#8E90F2',
  accentSoft: '#DFE0FC',
  accentPale: '#F0F1FE',
  ink: '#1D2433',
  gray: '#E8EBF0',
  grayMid: '#CBD1DB',
  grayDark: '#9AA2B1',
  green: '#16A35A',
  greenSoft: '#DCF4E5',
  white: '#FFFFFF',
};

const W = 260;
const H = 210;

function Stage({ children, scale = 1 }: { children: ReactNode; scale?: number }) {
  return (
    <View
      style={{ width: W * scale, height: H * scale, alignItems: 'center', justifyContent: 'center' }}
      aria-hidden
      importantForAccessibility="no-hide-descendants">
      <View style={[styles.stage, scale !== 1 && { transform: [{ scale }] }]}>{children}</View>
    </View>
  );
}

function at(left: number, top: number, extra?: StyleProp<ViewStyle>): StyleProp<ViewStyle> {
  return [{ position: 'absolute', left, top }, extra];
}

function Bar({ w, h = 6, color = C.gray, style }: { w: number; h?: number; color?: string; style?: StyleProp<ViewStyle> }) {
  return <View style={[{ width: w, height: h, borderRadius: h / 2, backgroundColor: color }, style]} />;
}

function Icon({ name, size, color }: { name: IconName; size: number; color: string }) {
  return <Feather name={name} size={size} color={color} />;
}

/** Petits éclats décoratifs (confettis). */
function Spark({ x, y, color, w = 8, h = 3, rotate = 0 }: { x: number; y: number; color: string; w?: number; h?: number; rotate?: number }) {
  return (
    <View
      style={[
        at(x, y),
        { width: w, height: h, borderRadius: h / 2, backgroundColor: color, transform: [{ rotate: `${rotate}deg` }] },
      ]}
    />
  );
}

function Avatar({ initials, size = 26, color = C.accent }: { initials: string; size?: number; color?: string }) {
  return (
    <View style={[styles.avatar, { width: size, height: size, borderRadius: size / 2, backgroundColor: color }]}>
      <Text style={[styles.avatarText, { fontSize: size * 0.38 }]}>{initials}</Text>
    </View>
  );
}

function Stars({ size = 9 }: { size?: number }) {
  return (
    <View style={styles.row2}>
      {[0, 1, 2, 3, 4].map((i) => (
        <Icon key={i} name="star" size={size} color={i < 4 ? C.accent : C.grayMid} />
      ))}
    </View>
  );
}

// --- 1. Bienvenue ------------------------------------------------------------------

export function WelcomeArt({ scale }: { scale?: number }) {
  return (
    <Stage scale={scale}>
      <Spark x={20} y={64} color={C.accent} rotate={-30} />
      <Spark x={236} y={60} color={C.green} rotate={40} />
      <Spark x={30} y={178} color={C.accentMid} rotate={20} w={6} />
      <Spark x={226} y={188} color={C.accent} rotate={-50} w={6} />
      <Spark x={8} y={124} color={C.grayMid} rotate={70} w={6} />
      <View style={at(244, 118, styles.dot)} />
      <View style={at(56, 196, [styles.dot, { backgroundColor: C.green }])} />

      {/* Banderole */}
      <View style={at(0, 22, styles.bannerString)} />
      <View style={at(38, 6, styles.banner)}>
        <Text style={styles.bannerText}>BIENVENUE !</Text>
      </View>

      {/* Téléphone avec une recherche */}
      <View style={at(93, 64, styles.phone)}>
        <View style={styles.phoneScreen}>
          <View style={styles.search}>
            <Icon name="search" size={8} color={C.grayDark} />
            <Bar w={34} h={4} color={C.grayMid} />
          </View>
          {[C.accentSoft, C.greenSoft, C.accentSoft].map((bg, i) => (
            <View key={i} style={styles.listRow}>
              <View style={[styles.thumb, { backgroundColor: bg }]} />
              <View style={styles.lines}>
                <Bar w={30} h={4} color={C.ink} />
                <Bar w={22} h={3} />
              </View>
            </View>
          ))}
        </View>
      </View>

      {/* Carte profil */}
      <View style={at(10, 96, [styles.card, styles.miniProfile])}>
        <Avatar initials="AM" size={24} />
        <View style={styles.lines}>
          <Bar w={34} h={4} color={C.ink} />
          <Bar w={26} h={3} />
          <Stars size={6} />
        </View>
      </View>

      {/* Repère de lieu */}
      <View style={at(184, 88, [styles.card, styles.pinBubble])}>
        <Icon name="map-pin" size={18} color={C.green} />
      </View>
      <View style={at(176, 146, [styles.card, styles.chip])}>
        <Icon name="check-circle" size={10} color={C.green} />
        <Text style={styles.chipText}>Vérifié</Text>
      </View>
    </Stage>
  );
}

// --- 2. Profils professionnels -----------------------------------------------------

export function ProfilesArt({ scale }: { scale?: number }) {
  return (
    <Stage scale={scale}>
      <View style={at(64, 6, styles.backCard)} />
      <View style={at(44, 16, [styles.card, styles.profileCard])}>
        <View style={styles.profileHead}>
          <Avatar initials="JK" size={40} />
          <View style={styles.profileName}>
            <Text style={styles.cardTitle}>Jean K.</Text>
            <Text style={styles.cardSub}>Électricien · 8 ans</Text>
          </View>
        </View>
        <Stars size={10} />
        <View style={styles.row6}>
          <View style={[styles.tag, { backgroundColor: C.accentPale }]}>
            <Text style={[styles.tagText, { color: C.accent }]}>BTS</Text>
          </View>
          <View style={[styles.tag, { backgroundColor: C.accentPale }]}>
            <Text style={[styles.tagText, { color: C.accent }]}>Douala</Text>
          </View>
        </View>
        <View style={styles.waBar}>
          <Icon name="message-circle" size={11} color={C.white} />
          <Text style={styles.waText}>WhatsApp</Text>
        </View>
      </View>

      <View style={at(4, 132, [styles.card, styles.docCard])}>
        <View style={styles.docIcon}>
          <Icon name="file-text" size={15} color={C.accent} />
        </View>
        <Text style={styles.docText}>CV.pdf</Text>
      </View>

      <View style={at(198, 146, [styles.card, styles.photoCard])}>
        <View style={styles.photo}>
          <Icon name="image" size={16} color={C.accent} />
        </View>
        <Bar w={34} h={3} />
      </View>

      <View style={at(206, 18, styles.checkBadge)}>
        <Icon name="check" size={16} color={C.white} />
      </View>
      <Spark x={24} y={40} color={C.accent} rotate={-30} />
      <Spark x={236} y={96} color={C.green} rotate={40} w={6} />
    </Stage>
  );
}

// --- 3. Établissements ---------------------------------------------------------------

const PLACES: { icon: IconName; label: string; bg: string; fg: string }[] = [
  { icon: 'home', label: 'Appartement', bg: C.accentSoft, fg: C.accent },
  { icon: 'key', label: 'Hôtel', bg: C.greenSoft, fg: C.green },
  { icon: 'coffee', label: 'Restaurant', bg: C.greenSoft, fg: C.green },
  { icon: 'book-open', label: 'École', bg: C.accentSoft, fg: C.accent },
];

export function PlacesArt({ scale }: { scale?: number }) {
  const spots = [
    { left: 16, top: 4 },
    { left: 138, top: 0 },
    { left: 8, top: 118 },
    { left: 132, top: 122 },
  ];
  return (
    <Stage scale={scale}>
      {PLACES.map((p, i) => (
        <View key={p.label} style={at(spots[i]!.left, spots[i]!.top, [styles.card, styles.placeTile])}>
          <View style={[styles.placePhoto, { backgroundColor: p.bg }]}>
            <Icon name={p.icon} size={22} color={p.fg} />
          </View>
          <Text style={styles.placeLabel}>{p.label}</Text>
          <Bar w={46} h={3} />
        </View>
      ))}
      <View style={at(104, 80, styles.bigPin)}>
        <Icon name="map-pin" size={22} color={C.white} />
      </View>
      <View style={at(158, 93, [styles.card, styles.chip])}>
        <Text style={styles.chipText}>Douala · Akwa</Text>
      </View>
    </Stage>
  );
}

// --- 4. Contacts ----------------------------------------------------------------------

const CONTACT_ROWS = [
  { initials: 'JK', name: 'JEAN K. ÉLECTRICIEN', color: C.accent, saved: true },
  { initials: 'HB', name: 'HÔTEL BELLEVUE', color: C.green, saved: true },
  { initials: 'MN', name: 'MARIE N. COIFFEUSE', color: C.accentMid, saved: false },
];

export function ContactsArt({ scale }: { scale?: number }) {
  return (
    <Stage scale={scale}>
      <View style={at(26, 4, [styles.card, styles.contactPanel])}>
        <View style={styles.contactHead}>
          <Text style={styles.cardTitle}>Contacts</Text>
          <View style={[styles.tag, { backgroundColor: C.accentPale }]}>
            <Text style={[styles.tagText, { color: C.accent }]}>Douala</Text>
          </View>
        </View>
        {CONTACT_ROWS.map((r) => (
          <View key={r.initials} style={styles.contactRow}>
            <Avatar initials={r.initials} size={24} color={r.color} />
            <View style={styles.contactText}>
              <Text style={styles.contactName} numberOfLines={1}>
                {r.name}
              </Text>
              <Text style={styles.contactSuffix}>BCA SEO</Text>
            </View>
            {r.saved ? (
              <View style={styles.savedPill}>
                <Icon name="check" size={10} color={C.green} />
              </View>
            ) : (
              <View style={styles.savePill}>
                <Icon name="download" size={10} color={C.white} />
              </View>
            )}
          </View>
        ))}
        <View style={styles.saveAll}>
          <Text style={styles.saveAllText}>Tout enregistrer</Text>
        </View>
      </View>
      <View style={at(208, 26, styles.plusBadge)}>
        <Icon name="user-plus" size={18} color={C.white} />
      </View>
      <Spark x={10} y={60} color={C.green} rotate={-30} />
      <Spark x={236} y={170} color={C.accent} rotate={40} w={6} />
    </Stage>
  );
}

// --- 5. Annonces vérifiées ------------------------------------------------------------

export function TrustArt({ scale }: { scale?: number }) {
  return (
    <Stage scale={scale}>
      <View style={at(28, 18, [styles.card, styles.listingCard])}>
        <View style={styles.listingPhoto}>
          <Icon name="image" size={24} color={C.accent} />
        </View>
        <View style={styles.listingBody}>
          <Text style={styles.cardTitle} numberOfLines={1}>
            Studio meublé
          </Text>
          <View style={styles.row4}>
            <Icon name="map-pin" size={9} color={C.grayDark} />
            <Text style={styles.cardSub}>Yaoundé · Bastos</Text>
          </View>
          <View style={styles.approved}>
            <Text style={styles.approvedText}>Validée</Text>
          </View>
        </View>
      </View>
      <View style={at(170, 6, styles.shieldRing)}>
        <View style={styles.shield}>
          <Icon name="shield" size={26} color={C.white} />
        </View>
      </View>
      <View style={at(124, 160, [styles.card, styles.chip])}>
        <Avatar initials="A" size={16} color={C.ink} />
        <Text style={styles.chipText} numberOfLines={1}>
          Équipe BCA SEO
        </Text>
      </View>
      <Spark x={14} y={190} color={C.accent} rotate={-30} />
      <Spark x={240} y={110} color={C.green} rotate={40} w={6} />
    </Stage>
  );
}

// --- 6. Connexion / inscription -------------------------------------------------------

export function LoginArt({ scale, variant = 'login' }: { scale?: number; variant?: 'login' | 'register' }) {
  const register = variant === 'register';
  return (
    <Stage scale={scale}>
      <View style={at(36, 198, styles.floor)} />
      <View style={at(78, 4, styles.panel)}>
        <View style={styles.panelAvatar}>
          <Icon name="user" size={22} color={C.accent} />
        </View>
        {register ? <View style={styles.panelInput} /> : null}
        <View style={styles.panelInput}>
          <Text style={styles.panelDots}>{register ? '' : '••••'}</Text>
        </View>
        <View style={styles.panelInput}>
          <Text style={styles.panelDots}>••••••</Text>
        </View>
        <View style={styles.panelButton} />
      </View>
      <View style={at(42, 116, [styles.card, styles.lockBadge])}>
        <Icon name={register ? 'user-plus' : 'lock'} size={20} color={C.accent} />
      </View>
      <View style={at(186, 40, styles.checkBadge)}>
        <Icon name="check" size={16} color={C.white} />
      </View>
      <Spark x={30} y={40} color={C.accent} rotate={-30} />
      <Spark x={214} y={150} color={C.green} rotate={40} w={6} />
      <View style={at(206, 112, styles.dot)} />
    </Stage>
  );
}

const shadow = '0px 8px 20px rgba(29, 36, 51, 0.10)';

const styles = StyleSheet.create({
  stage: { width: W, height: H },
  row2: { flexDirection: 'row', gap: 2 },
  row4: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  row6: { flexDirection: 'row', gap: 6 },
  lines: { gap: 4 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: C.accentMid },
  card: { backgroundColor: C.white, borderRadius: 14, boxShadow: shadow },

  avatar: { alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: C.white, fontFamily: fonts.bold },

  cardTitle: { fontFamily: fonts.bold, fontSize: 13, color: C.ink },
  cardSub: { fontFamily: fonts.regular, fontSize: 10, color: C.grayDark },
  tag: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  tagText: { fontFamily: fonts.semibold, fontSize: 9 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
  },
  chipText: { fontFamily: fonts.semibold, fontSize: 10, color: C.ink },

  // Bienvenue
  bannerString: { width: W, height: 1.5, backgroundColor: C.grayMid, transform: [{ rotate: '-3deg' }] },
  banner: {
    width: 184,
    height: 40,
    borderRadius: 10,
    backgroundColor: C.accent,
    alignItems: 'center',
    justifyContent: 'center',
    transform: [{ rotate: '-3deg' }],
    boxShadow: '0px 8px 18px rgba(65, 68, 231, 0.30)',
  },
  bannerText: { fontFamily: fonts.extrabold, fontSize: 21, color: C.white, letterSpacing: 1.5 },
  phone: { width: 76, height: 136, borderRadius: 16, backgroundColor: C.ink, padding: 4, boxShadow: shadow },
  phoneScreen: { flex: 1, borderRadius: 12, backgroundColor: C.white, padding: 6, gap: 7 },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    height: 14,
    borderRadius: 7,
    backgroundColor: C.gray,
    paddingHorizontal: 5,
  },
  listRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  thumb: { width: 18, height: 18, borderRadius: 5 },
  miniProfile: { flexDirection: 'row', alignItems: 'center', gap: 7, padding: 9 },
  pinBubble: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center' },

  // Profils
  backCard: {
    width: 170,
    height: 160,
    borderRadius: 18,
    backgroundColor: C.accentSoft,
    transform: [{ rotate: '7deg' }],
  },
  profileCard: { width: 172, padding: 14, gap: 9, borderRadius: 18 },
  profileHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  profileName: { gap: 1 },
  waBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    height: 24,
    borderRadius: 8,
    backgroundColor: C.green,
  },
  waText: { fontFamily: fonts.semibold, fontSize: 10, color: C.white },
  docCard: { flexDirection: 'row', alignItems: 'center', gap: 6, padding: 8, borderRadius: 12 },
  docIcon: {
    width: 26,
    height: 26,
    borderRadius: 7,
    backgroundColor: C.accentPale,
    alignItems: 'center',
    justifyContent: 'center',
  },
  docText: { fontFamily: fonts.semibold, fontSize: 10, color: C.ink },
  photoCard: { padding: 6, gap: 5, borderRadius: 12 },
  photo: {
    width: 46,
    height: 36,
    borderRadius: 8,
    backgroundColor: C.accentPale,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkBadge: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: C.green,
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0px 6px 14px rgba(22, 163, 90, 0.35)',
  },

  // Établissements
  placeTile: { width: 108, padding: 7, gap: 5, borderRadius: 14 },
  placePhoto: { height: 46, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  placeLabel: { fontFamily: fonts.semibold, fontSize: 10.5, color: C.ink },
  bigPin: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: C.accent,
    borderWidth: 4,
    borderColor: C.white,
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0px 10px 20px rgba(65, 68, 231, 0.35)',
  },

  // Contacts
  contactPanel: { width: 190, padding: 12, gap: 9, borderRadius: 18 },
  contactHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  contactRow: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  contactText: { flex: 1 },
  contactName: { fontFamily: fonts.bold, fontSize: 8.5, color: C.ink },
  contactSuffix: { fontFamily: fonts.semibold, fontSize: 7.5, color: C.accent },
  savedPill: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: C.greenSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  savePill: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: C.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveAll: { height: 24, borderRadius: 8, backgroundColor: C.accent, alignItems: 'center', justifyContent: 'center' },
  saveAllText: { fontFamily: fonts.semibold, fontSize: 10, color: C.white },
  plusBadge: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: C.green,
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0px 6px 14px rgba(22, 163, 90, 0.35)',
  },

  // Annonces vérifiées
  listingCard: { width: 168, borderRadius: 18, overflow: 'hidden' },
  listingPhoto: { height: 78, backgroundColor: C.accentPale, alignItems: 'center', justifyContent: 'center' },
  listingBody: { padding: 11, gap: 5 },
  approved: {
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    backgroundColor: C.greenSoft,
  },
  approvedText: { fontFamily: fonts.semibold, fontSize: 9.5, color: C.green },
  shieldRing: {
    width: 78,
    height: 78,
    borderRadius: 39,
    backgroundColor: C.greenSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shield: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: C.green,
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0px 8px 18px rgba(22, 163, 90, 0.35)',
  },

  // Connexion
  floor: { width: 188, height: 10, borderRadius: 5, backgroundColor: C.gray },
  panel: {
    width: 104,
    height: 190,
    borderRadius: 18,
    backgroundColor: C.accent,
    padding: 12,
    gap: 9,
    alignItems: 'center',
    boxShadow: '0px 12px 26px rgba(65, 68, 231, 0.30)',
  },
  panelAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: C.white,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  panelInput: {
    alignSelf: 'stretch',
    height: 20,
    borderRadius: 6,
    backgroundColor: C.white,
    justifyContent: 'center',
    paddingHorizontal: 7,
  },
  panelDots: { fontFamily: fonts.bold, fontSize: 9, color: C.ink, letterSpacing: 1 },
  panelButton: { alignSelf: 'stretch', height: 20, borderRadius: 6, backgroundColor: '#2D30B8', marginTop: 'auto' },
  lockBadge: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
});
