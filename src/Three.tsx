import { BOARDS } from './lib/boards'
import { BigBoard } from './game'
import { ask } from './popup'
import { Banner, Dot, Slide, Flash, Marks, SpecialTint, useAbilityFx } from './effects'
import { useGameSilence } from './music'
import { useBuzz } from './useBuzz'
import { useSettings } from './lib/settings'
import { C } from './theme'
import { useMemo, useState } from 'react'
import { Image, ImageBackground, View } from 'react-native'
import { Text } from './text'
import { Pressable } from './tap'
import { SafeAreaView } from 'react-native-safe-area-context'
import { ART } from './art'
import { onBoard, toSq, fromSq } from './engine3/geometry'
import { legalAbilities, legalMoves, legalStoneWallCastle, snapshot } from './engine3/notchess3'
import type { Action, Player, Setup as Setup3, Square } from './engine3/types'
import { SPECIAL } from './specialArt'
import { Btn } from './ui'

const COLORS = { r: '#dc2626', b: '#2563eb', y: '#eab308', g: '#16a34a' }
const NAMES = { r: 'Red', b: 'Blue', y: 'Yellow', g: 'Green' }

export interface Remote { actions: Action[]; setup: Setup3; you?: Player; names: string; send(a: Action): void; resign(): void }

export default function Three({ exit, remote }: { exit(): void; remote?: Remote }) {
  const [local, setActions] = useState<Action[]>([])
  const actions = remote?.actions ?? local
  const setup = remote?.setup
  const [from, setFrom] = useState<Square>()
  const [picks, setPicks] = useState<Square[]>()
  const [whole, setWhole] = useState(true)
  const settings = useSettings()
  const board = BOARDS[settings.boardTheme]
  const s = useMemo(() => snapshot(actions, setup), [actions, setup])
  useBuzz(s.pieces.map((p) => p.color), s.turn, s.inCheck, remote?.you, Boolean(s.result))
  const fx = useAbilityFx(s)
  useGameSilence()
  const targets = useMemo(() => (from && !picks ? legalMoves(actions, from, setup) : []), [actions, from, picks, setup])
  const abilities = useMemo(() => (from ? legalAbilities(actions, from, setup) : []), [actions, from, setup])
  const wall = from ? legalStoneWallCastle(actions, from, setup) : undefined
  const aim = picks ? abilities.filter((a) => picks.every((p, i) => a.picks[i] === p)).map((a) => a.picks[picks.length]) : []
  const commit = (a: Action) => { if (remote) remote.send(a); else setActions([...actions, a]); setFrom(undefined); setPicks(undefined) }
  const tap = (sq: Square) => {
    if (s.result || (remote && remote.you !== s.turn)) return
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
    <ImageBackground source={require('../assets/ui/wood-table.jpg')} style={{ flex: 1, backgroundColor: C.bg }}>
    <SafeAreaView style={{ flex: 1, gap: 8 }}>
      <Text style={{ color: COLORS[s.turn], fontSize: 20, fontWeight: '900', textAlign: 'center', backgroundColor: '#100B20DD', alignSelf: 'center', paddingHorizontal: 20, paddingVertical: 6, borderRadius: 14, overflow: 'hidden' }}>{s.result ? (s.result.winner ? `${NAMES[s.result.winner]} wins` : 'Draw') : `${NAMES[s.turn]} to move`}</Text>
      {!!remote && <Text style={{ color: 'white', textAlign: 'center', fontWeight: '700' }}>{remote.names}</Text>}
      <Banner text={fx.text} />
      <BigBoard size={14} whole={whole}>{(cw, ch) => <>
            {Array.from({ length: 196 }, (_, i) => {
              const x = i % 14, y = 13 - Math.floor(i / 14)
              if (!onBoard(x, y)) return null
              const sq = toSq(x, y), p = s.pieces.find((q) => q.square === sq)
              const hot = targets.some((t) => t.to === sq) || aim.includes(sq)
              const moved = s.lastMove?.to === sq
              const [fx0, fy0] = moved ? fromSq(s.lastMove!.from) : [x, y]
              return (
                <Pressable silent key={sq} onPress={() => tap(sq)} style={{ position: 'absolute', left: x * cw, top: (13 - y) * ch, width: cw, height: ch, zIndex: moved ? 5 : 0, alignItems: 'center', justifyContent: 'center', backgroundColor: from === sq ? C.select : hot ? (p ? C.capture : C.move) : (x + y) % 2 ? board.light : board.dark }}>
                  {p?.special && !p.hidden && <SpecialTint mine={p.color === (remote?.you ?? s.turn)} />}
                  <Marks effects={s.effects} id={p?.id} square={sq} size={cw} />
                  {fx.squares.includes(sq) && <Flash />}
                  {p && <Slide key={moved ? s.history.length : 'still'} dx={(fx0 - x) * cw} dy={(y - fy0) * ch}>
                    <View style={{ position: 'absolute', width: cw * 0.95, height: cw * 0.95, bottom: (ch - cw) / 4, borderRadius: cw, borderWidth: 3, backgroundColor: '#00000055', borderColor: COLORS[p.color] }} />
                    <Image source={(p.special && SPECIAL[p.special]) || ART.w[p.type]} fadeDuration={0} style={{ width: cw * 1.25, height: Math.min(ch, cw * 1.6) }} resizeMode="contain" />
                  </Slide>}
                  {hot && <Dot size={cw} capture={!!p} />}
                </Pressable>
              )
            })}
      </>}</BigBoard>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, justifyContent: 'center', paddingHorizontal: 12 }}>
        {(abilities.length > 0 || wall) && <Btn label={picks ? 'Cancel ability' : 'Use ability'} onPress={() => (wall && !abilities.length ? commit(wall) : setPicks(picks ? undefined : []))} />}
        <Btn label={whole ? 'Zoom in' : 'Whole board'} onPress={() => setWhole(!whole)} />
        {remote && !s.result && <Btn label="Resign" onPress={() => ask('Resign?', 'You will be out of the game.', remote.resign)} />}
        <Btn quiet label="Leave" onPress={() => ask('Leave the game?', remote ? '' : 'This game will be lost.', exit)} />
      </View>
    </SafeAreaView>
    </ImageBackground>
  )
}
