import { BOARDS } from './lib/boards'
import { useSettings } from './lib/settings'
import { C } from './theme'
import { useMemo, useState } from 'react'
import { Image, Pressable, ScrollView, Text, View, useWindowDimensions } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { ART } from './art'
import { onBoard, toSq } from './engine3/geometry'
import { legalAbilities, legalMoves, legalStoneWallCastle, snapshot } from './engine3/notchess3'
import type { Action, Square } from './engine3/types'
import { SPECIAL } from './specialArt'
import { Btn } from './ui'

const COLORS = { r: '#dc2626', b: '#2563eb', y: '#eab308', g: '#16a34a' }
const NAMES = { r: 'Red', b: 'Blue', y: 'Yellow', g: 'Green' }

export default function Three({ exit }: { exit(): void }) {
  const [actions, setActions] = useState<Action[]>([])
  const [from, setFrom] = useState<Square>()
  const [picks, setPicks] = useState<Square[]>()
  const [zoom, setZoom] = useState(false)
  const { width, height } = useWindowDimensions()
  const settings = useSettings()
  const board = BOARDS[settings.boardTheme]
  const cell = (Math.min(width, height - 200) / 14) * (zoom ? 1.8 : 1)
  const s = useMemo(() => snapshot(actions), [actions])
  const targets = useMemo(() => (from && !picks ? legalMoves(actions, from) : []), [actions, from, picks])
  const abilities = useMemo(() => (from ? legalAbilities(actions, from) : []), [actions, from])
  const wall = from ? legalStoneWallCastle(actions, from) : undefined
  const aim = picks ? abilities.filter((a) => picks.every((p, i) => a.picks[i] === p)).map((a) => a.picks[picks.length]) : []
  const commit = (a: Action) => { setActions([...actions, a]); setFrom(undefined); setPicks(undefined) }
  const tap = (sq: Square) => {
    if (s.result) return
    if (picks) {
      if (!aim.includes(sq)) return setPicks(undefined)
      const next = [...picks, sq]
      const done = abilities.find((a) => a.picks.join() === next.join())
      return done ? commit(done) : setPicks(next)
    }
    const move = targets.find((t) => t.to === sq)
    if (from && move) return commit(move.promotion ? { from, to: sq, promotion: 'q' } : { from, to: sq })
    setFrom(s.pieces.some((p) => p.square === sq && p.color === s.turn) ? sq : undefined)
  }
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg, justifyContent: 'center', gap: 12 }}>
      <Text style={{ color: COLORS[s.turn], fontSize: 20, fontWeight: '700', textAlign: 'center' }}>{s.result ? (s.result.winner ? `${NAMES[s.result.winner]} wins` : 'Draw') : `${NAMES[s.turn]} to move`}</Text>
      <ScrollView style={{ flexGrow: 0, maxHeight: height - 200 }} nestedScrollEnabled>
        <ScrollView horizontal nestedScrollEnabled contentContainerStyle={{ width: Math.max(width, cell * 14), justifyContent: 'center' }}>
          <View style={{ width: cell * 14, height: cell * 14 }}>
            {Array.from({ length: 196 }, (_, i) => {
              const x = i % 14, y = 13 - Math.floor(i / 14)
              if (!onBoard(x, y)) return null
              const sq = toSq(x, y), p = s.pieces.find((q) => q.square === sq)
              const hot = targets.some((t) => t.to === sq) || aim.includes(sq)
              return (
                <Pressable key={sq} onPress={() => tap(sq)} style={{ position: 'absolute', left: x * cell, top: (13 - y) * cell, width: cell, height: cell, alignItems: 'center', justifyContent: 'center', backgroundColor: from === sq ? C.select : hot && settings.showLegalMoves ? (p ? C.capture : C.move) : (x + y) % 2 ? board.light : board.dark }}>
                  {p && <>
                    <View style={{ position: 'absolute', width: cell * 0.9, height: cell * 0.9, borderRadius: cell, borderWidth: 2, borderColor: COLORS[p.color] }} />
                    <Image source={(p.special && SPECIAL[p.special]) || ART.w[p.type]} fadeDuration={0} style={{ width: cell * 0.9, height: cell * 0.9 }} resizeMode="contain" />
                  </>}
                </Pressable>
              )
            })}
          </View>
        </ScrollView>
      </ScrollView>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, justifyContent: 'center', paddingHorizontal: 12 }}>
        {(abilities.length > 0 || wall) && <Btn label={picks ? 'Cancel ability' : 'Use ability'} onPress={() => (wall && !abilities.length ? commit(wall) : setPicks(picks ? undefined : []))} />}
        <Btn label={zoom ? 'Whole board' : 'Zoom in'} onPress={() => setZoom(!zoom)} />
        <Btn quiet label="Leave" onPress={exit} />
      </View>
    </SafeAreaView>
  )
}
