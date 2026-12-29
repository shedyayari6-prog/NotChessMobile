import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Animated, Easing, View } from 'react-native'
import { Text } from './text'
import { useLoop } from './game'
import { S } from './theme'
import { useLang } from './ui'

const fill = { position: 'absolute', top: 0, bottom: 0, left: 0, right: 0 } as const

/** Blue under your special pieces, red under the opponent's */
export const SpecialTint = ({ mine }: { mine: boolean }) => (
  <View pointerEvents="none" style={[fill, { backgroundColor: mine ? '#1E90FF88' : '#FF1F3D88', borderWidth: 2, borderColor: mine ? '#0A63C9' : '#C40020' }]} />
)

type AnyEffect = { type: string; pieceId?: string; squares?: string[] }

/** Lasting marks: frozen, stone wall, ice trail and ability recharging */
export function Marks({ effects, id, square, size }: { effects: AnyEffect[]; id?: string; square: string; size: number }) {
  const on = (type: string) => effects.some((e) => e.type === type && (e.squares ? e.squares.includes(square) : e.pieceId === id))
  const frozen = !!id && on('frozen'), wall = on('stoneWall'), ice = on('iceTrail'), wait = !!id && on('cooldown')
  return (
    <View pointerEvents="none" style={fill}>
      {(frozen || ice) && <View style={[fill, { backgroundColor: frozen ? '#9FE8FFAA' : '#9FE8FF66', borderWidth: frozen ? 3 : 1, borderColor: '#E8FBFF' }]} />}
      {wall && <View style={[fill, { backgroundColor: '#5B534B66', borderWidth: 3, borderColor: '#2E2822' }]} />}
      <Text style={{ position: 'absolute', top: 0, right: 0, fontSize: size * 0.34 }}>{frozen ? '❄️' : wall ? '🧱' : wait ? '⏳' : ''}</Text>
    </View>
  )
}

export function Flash() {
  const v = useLoop(450)
  return <Animated.View pointerEvents="none" style={[fill, { backgroundColor: '#FFE45C', borderWidth: 3, borderColor: '#fff', opacity: v.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.2, 0.85, 0.2] }) }]} />
}

export function Banner({ text }: { text?: string }) {
  const lang = useLang()
  if (!text) return null
  return (
    <View pointerEvents="none" style={{ position: 'absolute', top: '42%', left: 16, right: 16, zIndex: 20, elevation: 20 }}>
      <View style={[S.panel, S.goldRim, { backgroundColor: '#3B1C74F2' }]}><Text accessibilityLiveRegion="assertive" style={[S.title, { fontSize: 19 }]}>✨ {say(text, lang)}</Text></View>
    </View>
  )
}

export function useFx() {
  const [fx, setFx] = useState<{ text?: string; squares: (string | number)[] }>({ squares: [] })
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])
  const show = (text: string, squares: (string | number)[]) => {
    clearTimeout(timer.current)
    setFx({ text, squares })
    timer.current = setTimeout(() => setFx({ squares: [] }), 2500)
  }
  return { ...fx, show }
}

/** Announces whatever the latest action of an 8x8 or 3/4 player engine game did */
export function useAbilityFx(game: { history: unknown[]; events: string[]; affected: string[]; effects: AnyEffect[]; lastMove?: { to: string } }) {
  const fx = useFx()
  const seen = useRef(game.history.length)
  useEffect(() => {
    const forward = game.history.length > seen.current
    seen.current = game.history.length
    if (!forward) return
    const froze = game.effects.some((e) => e.type === 'frozen')
    const text = game.events.join('\n') || (game.affected.length === 3 ? 'Telekinesis!' : game.affected.length === 2 ? (froze ? 'Frozen!' : 'King swap!') : '')
    if (text) fx.show(text, game.affected.length ? game.affected : game.lastMove ? [game.lastMove.to] : [])
  }, [game.history.length])
  return fx
}

/** Where the selected piece can go: drawn above tints and pieces so it never hides */
export const Dot = ({ size, capture }: { size: number; capture: boolean }) => (
  <View pointerEvents="none" style={[fill, { alignItems: 'center', justifyContent: 'center' }]}>
    <View style={capture
      ? { width: size * 0.96, height: size * 0.96, borderRadius: size, borderWidth: Math.max(3, size * 0.1), borderColor: '#FFD000' }
      : { width: size * 0.42, height: size * 0.42, borderRadius: size, borderWidth: 2, borderColor: '#1A0B33', backgroundColor: '#FFFFFF' }} />
  </View>
)

/** Glides a piece in from where it was. Change its key to replay. */
export function Slide({ dx, dy, children }: { dx: number; dy: number; children: ReactNode }) {
  const v = useRef(new Animated.Value(dx || dy ? 0 : 1)).current
  useEffect(() => { Animated.timing(v, { toValue: 1, duration: 220, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start() }, [])
  return (
    <Animated.View pointerEvents="none" style={[fill, { alignItems: 'center', justifyContent: 'center', transform: [
      { translateX: v.interpolate({ inputRange: [0, 1], outputRange: [dx, 0] }) }, { translateY: v.interpolate({ inputRange: [0, 1], outputRange: [dy, 0] }) }] }]}>
      {children}
    </Animated.View>
  )
}

// [English pattern, French, Arabic]; $1 and $2 are squares
const TEXT: [RegExp, string, string][] = [
  [/^Shadow Horse was eliminated.*/, 'Le Cheval de l’ombre est éliminé : il n’a pas fui.', 'تم القضاء على حصان الظل لأنه لم يهرب.'],
  [/^Guardian on (\w+) sacrificed itself to save (\w+)\./, 'Le Gardien en $1 se sacrifie pour sauver $2.', 'الحارس في $1 ضحى بنفسه لإنقاذ $2.'],
  [/^Shadow Horse escaped.*/, 'Le Cheval de l’ombre s’échappe. Jouez-le au prochain tour.', 'هرب حصان الظل. حرّكه في دورك القادم.'],
  [/^The Bomber.*/, 'Le Bombardier détruit les deux pièces !', 'المفجّر دمّر القطعتين!'],
  [/^Phoenix captured.*on (\w+)\./, 'Phénix capturé. Il peut renaître en $1.', 'تم أسر العنقاء. قد تعود في $1.'],
  [/^The Dark Rook.*/, 'La Tour noire dresse un mur de pierre !', 'القلعة المظلمة رفعت جداراً حجرياً!'],
  [/^Phoenix rose again on (\w+)\./, 'Le Phénix renaît en $1 !', 'عادت العنقاء في $1!'],
  [/^Phoenix is lost.*/, 'Le Phénix est perdu.', 'ضاعت العنقاء.'],
  [/^Frozen!/, 'Gelé !', 'تجمّد!'],
  [/^Telekinesis!/, 'Télékinésie !', 'تحريك ذهني!'],
  [/^King swap!/, 'Échange avec le roi !', 'تبديل مع الملك!'],
  [/^Stone wall!/, 'Mur de pierre !', 'جدار حجري!'],
  [/^Castle!/, 'Roque !', 'تبييت!'],
  [/^Shadow strike!/, 'Frappe de l’ombre !', 'ضربة الظل!'],
  [/^Guardian down!/, 'Le Gardien tombe !', 'سقط الحارس!'],
  [/^Shadow Escape!/, 'Fuite dans l’ombre !', 'هروب الظل!'],
  [/^The Phoenix will rise again!/, 'Le Phénix renaîtra !', 'ستعود العنقاء!'],
  [/^Bomber! Both pieces destroyed/, 'Bombardier ! Deux pièces détruites', 'المفجّر! دُمّرت القطعتان'],
  [/^Ice trail!/, 'Traînée de glace !', 'أثر جليدي!'],
  [/^Special ability used!/, 'Pouvoir spécial utilisé !', 'استُخدمت القدرة الخاصة!'],
  [/^Check!/, 'Échec !', 'كش!'],
  [/^To move/, 'À vous', 'دورك'],
]
export function say(text: string, lang: string) {
  if (lang === 'en') return text
  return text.split('\n').map((line) => {
    const row = TEXT.find((r) => r[0].test(line))
    return row ? line.replace(row[0], row[lang === 'fr' ? 1 : 2]) : line
  }).join('\n')
}
