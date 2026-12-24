import { BOARDS } from './lib/boards'
import { BigBoard } from './game'
import { ask } from './popup'
import { useBuzz } from './useBuzz'
import { useSettings } from './lib/settings'
import { C } from './theme'
import { useEffect, useState } from 'react'
import { Image, ImageBackground, Pressable, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { ART } from './art'
import { apply, botMove, inCheck, legalMoves, N, onBoard, start, type Move } from './bot/four'
import { SPECIAL } from './specialArt'
import { Btn } from './ui'

const NAMES = ['You', 'Blue bot', 'Yellow bot', 'Green bot']
const COLORS = ['#dc2626', '#2563eb', '#eab308', '#16a34a']
const LABEL = { swap: 'King Exchange', tele: 'Telekinesis', freeze: 'Freeze', wall: 'Stone Wall', castle: 'Castle', shadow: 'Shadow Escape' }

export default function Four({ army, exit }: { army: string[]; exit(): void }) {
  const [s, setS] = useState(() => start(army))
  const [from, setFrom] = useState<number>()
  const [choices, setChoices] = useState<Move[]>([])
  const [whole, setWhole] = useState(true)
  const settings = useSettings()
  const board = BOARDS[settings.boardTheme]
  const over = s.winner !== undefined
  const moves = !over && s.turn === 0 ? legalMoves(s) : []
  useBuzz(s.b.flatMap((p) => (p ? [p.c] : [])), s.turn, s.alive[0] && inCheck(s, 0), 0, over || !s.alive[0])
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
  const button = (label: string, onPress: () => void) => <Btn key={label} label={label} onPress={onPress} />
  return (
    <ImageBackground source={require('../assets/ui/wood-table.jpg')} style={{ flex: 1, backgroundColor: C.bg }}>
    <SafeAreaView style={{ flex: 1, gap: 8 }}>
      <Text style={{ color: COLORS[s.turn], fontSize: 20, fontWeight: '900', textAlign: 'center', backgroundColor: '#100B20DD', alignSelf: 'center', paddingHorizontal: 20, paddingVertical: 6, borderRadius: 14, overflow: 'hidden' }}>{status}</Text>
      <BigBoard size={N} whole={whole}>{(cw, ch) => <>
            {s.b.map((p, i) => {
              const x = i % N, y = Math.floor(i / N)
              if (!onBoard(x, y)) return null
              const target = moves.some((m) => m.from === from && m.to === i)
              return (
                <Pressable key={i} onPress={() => tap(i)} style={{ position: 'absolute', left: x * cw, top: y * ch, width: cw, height: ch, alignItems: 'center', justifyContent: 'center', backgroundColor: from === i ? C.select : target && settings.showLegalMoves ? (p ? C.capture : C.move) : (x + y) % 2 ? board.dark : board.light }}>
                  {p && <>
                    <View style={{ position: 'absolute', width: cw * 0.95, height: cw * 0.95, bottom: (ch - cw) / 4, borderRadius: cw, borderWidth: 3, backgroundColor: '#00000055', borderColor: COLORS[p.c] }} />
                    <Image source={(p.s && SPECIAL[p.s]) || ART.w[p.t]} fadeDuration={0} style={{ width: cw * 1.25, height: Math.min(ch, cw * 1.6) }} resizeMode="contain" />
                  </>}
                </Pressable>
              )
            })}
      </>}</BigBoard>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center' }}>
        {choices.map((m) => button(m.kind ? LABEL[m.kind] : 'Move', () => play(m)))}
        {button(whole ? 'Zoom in' : 'Whole board', () => setWhole(!whole))}
        {button('Leave', () => ask('Leave the game?', 'This game will be lost.', exit))}
      </View>
    </SafeAreaView>
    </ImageBackground>
  )
}
