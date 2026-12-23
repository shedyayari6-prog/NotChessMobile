import { C } from './theme'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { useSyncExternalStore } from 'react'
import { Pressable, Text } from 'react-native'

export type Lang = 'en' | 'fr' | 'ar'
const rows: [string, string, string][] = [
  ['Settings', 'Paramètres', 'الإعدادات'], ['Language', 'Langue', 'اللغة'], ['Board theme', 'Thème du plateau', 'مظهر الرقعة'], ['Show legal moves', 'Afficher les coups', 'إظهار النقلات'], ['Always promote to queen', 'Promotion en dame', 'ترقية إلى وزير دائمًا'], ['Change password', 'Changer le mot de passe', 'تغيير كلمة المرور'], ['New password', 'Nouveau mot de passe', 'كلمة مرور جديدة'],
  ['Play', 'Jouer', 'العب'], ['Army', 'Armée', 'الجيش'], ['Rewards', 'Récompenses', 'المكافآت'], ['Profile', 'Profil', 'الملف'],
  ['Two players', 'Deux joueurs', 'لاعبان'], ['Play the bot', 'Contre le bot', 'ضد الروبوت'], ['Three players', 'Trois joueurs', 'ثلاثة لاعبين'], ['Four players', 'Quatre joueurs', 'أربعة لاعبين'], ['Online', 'En ligne', 'عبر الإنترنت'],
  ['Log in', 'Se connecter', 'تسجيل الدخول'], ['Create account', 'Créer un compte', 'إنشاء حساب'], ['Sign out', 'Se déconnecter', 'تسجيل الخروج'], ['Refresh', 'Actualiser', 'تحديث'],
  ['Army builder', 'Créer une armée', 'بناء الجيش'], ['All pieces and abilities', 'Pièces et pouvoirs', 'القطع والقدرات'], ['Packs', 'Coffres', 'الحزم'], ['NotPawn Pass', 'Passe NotPawn', 'تذكرة NotPawn'], ['Arcane Machine', 'Machine arcanique', 'الآلة السحرية'], ['Missions', 'Missions', 'المهام'], ['Rank and leaderboard', 'Rang et classement', 'الترتيب'],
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
  return (
    <Pressable onPress={onPress} style={({ pressed }) => ({ minHeight: 50, paddingHorizontal: 20, justifyContent: 'center', alignItems: 'center', borderRadius: 14, backgroundColor: quiet ? C.deep : C.purple, opacity: pressed ? 0.7 : 1, borderWidth: 1, borderColor: quiet ? C.dark : C.gold, transform: [{ scale: pressed ? 0.97 : 1 }] })}>
      <Text style={{ color: 'white', fontSize: 16, fontWeight: '700' }}>{tr(label)}</Text>
    </Pressable>
  )
}
