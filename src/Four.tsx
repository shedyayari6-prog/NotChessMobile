import { BOARDS } from './lib/boards'
import { useSettings } from './lib/settings'
import { C } from './theme'
import { useEffect, useState } from 'react'
import { Image, Pressable, ScrollView, Text, View, useWindowDimensions } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { ART } from './art'
import { apply, botMove, inCheck, legalMoves, N, onBoard, start, type Move } from './bot/four'
import { SPECIAL } from './specialArt'

const NAMES = ['You', 'Blue bot', 'Yellow bot', 'Green bot']
const COLORS = ['#dc2626', '#2563eb', '#eab308', '#16a34a']
const LABEL = { swap: 'King Exchange', tele: 'Telekinesis', freeze: 'Freeze', wall: 'Stone Wall', castle: 'Castle', shadow: 'Shadow Escape' }

export default function Four({ army, exit }: { army: string[]; exit(): void }) {
  const [s, setS] = useState(() => start(army))
  const [from, setFrom] = useState<number>()
  const [choices, setChoices] = useState<Move[]>([])
  const [zoom, setZoom] = useState(false)
  const { width, height } = useWindowDimensions()
  const settings = useSettings()
  const board = BOARDS[settings.boardTheme]
  const cell = (Math.min(width, height - 180) / N) * (zoom ? 1.8 : 1)
  const over = s.winner !== undefined
  const moves = !over && s.turn === 0 ? legalMoves(s) : []
  useEffect(() => {
    if (over || s.turn === 0) return
    const t = setTimeout(() => setS(apply(s, botMove(s))), 500)
    return () => clearTimeout(t)
  }, [s])
  const play = (m: Move) => { setS(apply(s, m)); setFrom(undefined); setChoices([]) }
  const tap = (i: number) => {
    const found = moves.filter((m) => m.from === from && m.to === i)
    if (found.length === 1 && !found[0].kind) play(found[0])
    else if (found.length) setChoices(found)
    else { setChoices([]); setFrom(moves.some((m) => m.from === i) ? i : undefined) }
  }
  const status = over ? `${NAMES[s.winner!]} won` : !s.alive[0] ? 'You are out' : s.turn === 0 ? (inCheck(s, 0) ? 'Your turn, check' : 'Your turn') : `${NAMES[s.turn]} is thinking`
  const button = (label: string, onPress: () => void) => (
    <Pressable key={label} onPress={onPress} style={{ padding: 12, borderRadius: 10, backgroundColor: C.purple }}><Text style={{ color: 'white', fontWeight: '700' }}>{label}</Text></Pressable>
  )
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg, justifyContent: 'center', gap: 12 }}>
      <Text style={{ color: COLORS[s.turn], fontSize: 20, fontWeight: '700', textAlign: 'center' }}>{status}</Text>
      <ScrollView style={{ flexGrow: 0, maxHeight: height - 180 }} nestedScrollEnabled>
        <ScrollView horizontal nestedScrollEnabled contentContainerStyle={{ width: Math.max(width, cell * N), justifyContent: 'center' }}>
          <View style={{ width: cell * N, height: cell * N }}>
            {s.b.map((p, i) => {
              const x = i % N, y = Math.floor(i / N)
              if (!onBoard(x, y)) return null
              const target = moves.some((m) => m.from === from && m.to === i)
              return (
                <Pressable key={i} onPress={() => tap(i)} style={{ position: 'absolute', left: x * cell, top: y * cell, width: cell, height: cell, alignItems: 'center', justifyContent: 'center', backgroundColor: from === i ? C.select : target && settings.showLegalMoves ? (p ? C.capture : C.move) : (x + y) % 2 ? board.dark : board.light }}>
                  {p && <>
                    <View style={{ position: 'absolute', width: cell * 0.9, height: cell * 0.9, borderRadius: cell, borderWidth: 2, borderColor: COLORS[p.c] }} />
                    <Image source={(p.s && SPECIAL[p.s]) || ART.w[p.t]} fadeDuration={0} style={{ width: cell * 0.9, height: cell * 0.9 }} resizeMode="contain" />
                  </>}
                </Pressable>
              )
            })}
          </View>
        </ScrollView>
      </ScrollView>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center' }}>
        {choices.map((m) => button(m.kind ? LABEL[m.kind] : 'Move', () => play(m)))}
        {button(zoom ? 'Whole board' : 'Zoom in', () => setZoom(!zoom))}
        {button('Leave', exit)}
      </View>
    </SafeAreaView>
  )
}
