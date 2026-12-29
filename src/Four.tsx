import { BOARDS } from './lib/boards'
import { BigBoard } from './game'
import { ask } from './popup'
import { Banner, Dot, Slide, Flash, Marks, SpecialTint, useFx } from './effects'
import { useGameSilence } from './music'
import { useBuzz } from './useBuzz'
import { useSettings } from './lib/settings'
import { C } from './theme'
import { useEffect, useState } from 'react'
import { Image, ImageBackground, View } from 'react-native'
import { Text } from './text'
import { Pressable } from './tap'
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
  const fx = useFx()
  useGameSilence()
  const [last, setLast] = useState<Move>()
  const act = (m: Move) => {
    const n = apply(s, m)
    const count = (x: typeof s) => x.b.filter(Boolean).length, guards = (x: typeof s) => x.b.filter((p) => p?.s === 'guardian').length
    const text = m.kind ? ({ tele: 'Telekinesis!', swap: 'King swap!', freeze: 'Frozen!', wall: 'Stone wall!', castle: 'Castle!', shadow: 'Shadow strike!' } as Record<string, string>)[m.kind] : guards(n) < guards(s) ? 'Guardian down!' : n.shadows.length > s.shadows.length ? 'Shadow Escape!'
      : n.ashes.length > s.ashes.length ? 'The Phoenix will rise again!' : count(s) - count(n) > 1 ? 'Bomber! Both pieces destroyed'
      : n.trails.length > s.trails.length ? 'Ice trail!' : ''
    if (text) fx.show(text, [m.from, m.to])
    setLast(m)
    setS(n)
  }
  const effects = [...s.walls.map((w) => ({ type: 'stoneWall', squares: w.sq.map(String) })), ...s.trails.map((t) => ({ type: 'iceTrail', squares: t.sq.map(String) })),
    ...s.b.flatMap((p) => (p ? [...(p.frozen ? [{ type: 'frozen', pieceId: String(p.id) }] : []), ...(p.cd ? [{ type: 'cooldown', pieceId: String(p.id) }] : [])] : []))]
  const moves = !over && s.turn === 0 ? legalMoves(s) : []
  useBuzz(s.b.flatMap((p) => (p ? [p.c] : [])), s.turn, s.alive[0] && inCheck(s, 0), 0, over || !s.alive[0])
  useEffect(() => {
    if (over || s.turn === 0) return
    const t = setTimeout(() => act(botMove(s)), 500)
    return () => clearTimeout(t)
  }, [s])
  const play = (m: Move) => { act(m); setFrom(undefined); setChoices([]) }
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
      <Banner text={fx.text} />
      <BigBoard size={N} whole={whole}>{(cw, ch) => <>
            {s.b.map((p, i) => {
              const x = i % N, y = Math.floor(i / N)
              if (!onBoard(x, y)) return null
              const target = moves.some((m) => m.from === from && m.to === i)
              const moved = last?.to === i
              const src = moved ? last!.from : i
              return (
                <Pressable silent key={i} onPress={() => tap(i)} style={{ position: 'absolute', left: x * cw, top: y * ch, width: cw, height: ch, zIndex: moved ? 5 : 0, alignItems: 'center', justifyContent: 'center', backgroundColor: from === i ? C.select : target ? (p ? C.capture : C.move) : (x + y) % 2 ? board.dark : board.light }}>
                  {p?.s && <SpecialTint mine={p.c === 0} />}
                  <Marks effects={effects} id={p ? String(p.id) : undefined} square={String(i)} size={cw} />
                  {fx.squares.includes(i) && <Flash />}
                  {p && <Slide key={moved ? `${last!.from}-${last!.to}` : 'still'} dx={(src % N - x) * cw} dy={(Math.floor(src / N) - y) * ch}>
                    <View style={{ position: 'absolute', width: cw * 0.95, height: cw * 0.95, bottom: (ch - cw) / 4, borderRadius: cw, borderWidth: 3, backgroundColor: '#00000055', borderColor: COLORS[p.c] }} />
                    <Image source={(p.s && SPECIAL[p.s]) || ART.w[p.t]} fadeDuration={0} style={{ width: cw * 1.25, height: Math.min(ch, cw * 1.6) }} resizeMode="contain" />
                  </Slide>}
                  {target && <Dot size={cw} capture={!!p} />}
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
