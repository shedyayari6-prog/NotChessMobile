import { useEffect, useRef, useState } from 'react'
import { Animated, Text, View } from 'react-native'
import { useLoop } from './game'
import { S } from './theme'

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
  if (!text) return null
  return (
    <View pointerEvents="none" style={{ position: 'absolute', top: '42%', left: 16, right: 16, zIndex: 20, elevation: 20 }}>
      <View style={[S.panel, S.goldRim, { backgroundColor: '#3B1C74F2' }]}><Text accessibilityLiveRegion="assertive" style={[S.title, { fontSize: 19 }]}>✨ {text}</Text></View>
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
    const froze = game.affected.length > 0 && game.effects.some((e) => e.type === 'frozen')
    const text = game.events.join('\n') || (game.affected.length ? (froze ? 'Frozen!' : 'Special ability used!') : '')
    if (text) fx.show(text, game.affected.length ? game.affected : game.lastMove ? [game.lastMove.to] : [])
  }, [game.history.length])
  return fx
}
