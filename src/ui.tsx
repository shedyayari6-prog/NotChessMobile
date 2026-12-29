import { C, S, lip } from './theme'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { useSyncExternalStore } from 'react'
import { Image, View } from 'react-native'
import { Text } from './text'
import { Pressable } from './tap'

export type Lang = 'en' | 'fr' | 'ar'
const rows: [string, string, string][] = [
  ['Settings', 'Paramètres', 'الإعدادات'], ['Language', 'Langue', 'اللغة'], ['Board theme', 'Thème du plateau', 'مظهر الرقعة'], ['Show legal moves', 'Afficher les coups', 'إظهار النقلات'], ['Always promote to queen', 'Promotion en dame', 'ترقية إلى وزير دائمًا'], ['Change password', 'Changer le mot de passe', 'تغيير كلمة المرور'], ['New password', 'Nouveau mot de passe', 'كلمة مرور جديدة'],
  ['Play', 'Jouer', 'العب'], ['Army', 'Armée', 'الجيش'], ['Rewards', 'Récompenses', 'المكافآت'], ['Profile', 'Profil', 'الملف'],
  ['Two players', 'Deux joueurs', 'لاعبان'], ['Play the bot', 'Contre le bot', 'ضد الروبوت'], ['Three players', 'Trois joueurs', 'ثلاثة لاعبين'], ['Four players', 'Quatre joueurs', 'أربعة لاعبين'], ['Online', 'En ligne', 'عبر الإنترنت'],
  ['Log in', 'Se connecter', 'تسجيل الدخول'], ['Create account', 'Créer un compte', 'إنشاء حساب'], ['Sign out', 'Se déconnecter', 'تسجيل الخروج'], ['Refresh', 'Actualiser', 'تحديث'],
  ['Army builder', 'Créer une armée', 'بناء الجيش'], ['All pieces and abilities', 'Pièces et pouvoirs', 'القطع والقدرات'], ['Packs', 'Coffres', 'الحزم'], ['NotPawn Pass', 'Passe NotPawn', 'تذكرة NotPawn'], ['Arcane Machine', 'Machine arcanique', 'الآلة السحرية'], ['Missions', 'Missions', 'المهام'], ['Rank and leaderboard', 'Rang et classement', 'الترتيب'],
  ['Home', 'Accueil', 'الرئيسية'], ['Rank', 'Rang', 'الرتبة'], ['Leaderboard', 'Classement', 'المتصدرون'], ['Full leaderboard', 'Tout le classement', 'كل المتصدرين'], ['Log in to climb the leaderboard.', 'Connectez-vous pour grimper au classement.', 'سجّل الدخول لتتصدر الترتيب.'], ['Guest', 'Invité', 'ضيف'], ['Level', 'Niveau', 'المستوى'], ['Score', 'Score', 'النقاط'], ['Games', 'Parties', 'المباريات'], ['Leaderboard rank', 'Classement', 'المركز'], ['wins', 'victoires', 'فوز'], ['losses', 'défaites', 'خسارة'], ['draws', 'nulles', 'تعادل'], ['Choose your country', 'Choisissez votre pays', 'اختر بلدك'], ['Search', 'Rechercher', 'بحث'],
  ['Back', 'Retour', 'رجوع'], ['Leave', 'Quitter', 'مغادرة'], ['New game', 'Nouvelle partie', 'لعبة جديدة'], ['Use ability', 'Utiliser le pouvoir', 'استخدم القدرة'], ['Cancel ability', 'Annuler le pouvoir', 'إلغاء القدرة'], ['Cancel', 'Annuler', 'إلغاء'], ['Resign', 'Abandonner', 'استسلام'], ['Offer draw', 'Proposer nulle', 'عرض التعادل'], ['Zoom in', 'Zoomer', 'تكبير'], ['Whole board', 'Plateau entier', 'كل الرقعة'],
]
let lang: Lang = 'en'
const listeners = new Set<() => void>()
export function setLang(next: Lang) { lang = next; AsyncStorage.setItem('lang', next).catch(() => {}); listeners.forEach((f) => f()) }
AsyncStorage.getItem('lang').then((v) => { if (v === 'fr' || v === 'ar') setLang(v) }).catch(() => {})
export const useLang = () => useSyncExternalStore((f) => { listeners.add(f); return () => { listeners.delete(f) } }, () => lang)
export const tr = (s: string) => (lang === 'en' ? s : rows.find((r) => r[0] === s)?.[lang === 'fr' ? 1 : 2] ?? s)

export function Btn({ label, onPress, quiet }: { label: string; onPress(): void; quiet?: boolean }) {
  useLang()
  // [face, shine, rim, lip]
  const [face, shine, rim, edge] = quiet ? ['#3A2766', '#4C358A', '#6A4BAE', '#170E2E'] : ['#8B5428', 'transparent', '#C48A4E', '#3F2109']
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => ({ minHeight: 54, minWidth: 110, paddingHorizontal: 20, justifyContent: 'center', alignItems: 'center', borderRadius: 16, overflow: 'hidden', backgroundColor: face, borderWidth: 2, borderColor: rim, ...lip(edge, pressed ? 2 : 6), transform: [{ translateY: pressed ? 4 : 0 }] })}>
      {!quiet && <Image source={require('../assets/ui/wood.png')} resizeMode="stretch" style={{ position: 'absolute', width: '100%', height: '100%' }} />}
      {!quiet && [{ left: 6 }, { right: 6 }].map((side, i) => <View key={i} style={[{ position: 'absolute', top: 6, width: 7, height: 7, borderRadius: 4, backgroundColor: '#D9C7A8', borderWidth: 1, borderColor: '#3F2109' }, side]} />)}
      <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '45%', backgroundColor: shine }} />
      <Text style={[S.title, { fontSize: 17, color: C.text }]}>{tr(label)}</Text>
    </Pressable>
  )
}
