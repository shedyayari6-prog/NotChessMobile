import AsyncStorage from '@react-native-async-storage/async-storage'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Image, View, useWindowDimensions } from 'react-native'
import { Text } from './text'
import { Pressable } from './tap'
import { ART } from './art'
import { CATALOG } from './data/catalog'
import { Screen } from './game'
import { useChessGame } from './hooks/useChessGame'
import { BOARDS } from './lib/boards'
import { useSettings } from './lib/settings'
import { popup } from './popup'
import { attempt } from './puzzles/attempt'
import { PUZZLE_KINDS, puzzlesFor } from './puzzles/data'
import { puzzleText } from './puzzles/texts'
import type { Puzzle } from './puzzles/types'
import type { Action } from './engine/types'
import { SPECIAL } from './specialArt'
import { C, S } from './theme'
import { Btn, useLang } from './ui'
import { Banner, Dot, Flash, Marks, SpecialTint, useAbilityFx } from './effects'
import { useGameSilence } from './music'
import { useBuzz } from './useBuzz'

const KEY = 'notchess.puzzles.v1'
const label = (k: string) => CATALOG.find((c) => c.id === k)?.name ?? k

export default function Puzzles({ exit }: { exit(): void }) {
  const [open, setOpen] = useState<Puzzle>()
  const [solved, setSolved] = useState<string[]>([])
  useEffect(() => { AsyncStorage.getItem(KEY).then((v) => v && setSolved(JSON.parse(v))).catch(() => {}) }, [])
  const win = (id: string) => setSolved((old) => {
    const next = [...new Set([...old, id])]
    AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() => {})
    return next
  })
  if (open) {
    const list = puzzlesFor(open.piece)
    return <Play key={open.id} puzzle={open} win={win} back={() => setOpen(undefined)} next={list[list.indexOf(open) + 1]} go={setOpen} />
  }
  return (
    <Screen title="Puzzles" exit={exit}>
      {PUZZLE_KINDS.map((k) => (
        <View key={k} style={[S.panel, { gap: 10 }]}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Image source={SPECIAL[k]} style={{ width: 52, height: 52 }} resizeMode="contain" />
            <Text style={[S.title, { flex: 1, textAlign: 'left' }]}>{label(k)}</Text>
            <Text style={[S.title, { color: C.gold }]}>{puzzlesFor(k).filter((p) => solved.includes(p.id)).length} / {puzzlesFor(k).length}</Text>
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            {puzzlesFor(k).map((p, i) => (
              <Pressable key={p.id} onPress={() => setOpen(p)} style={[S.goldRim, { width: 52, height: 52, borderRadius: 14, justifyContent: 'center', backgroundColor: solved.includes(p.id) ? '#2E9E5B' : C.deep }]}>
                <Text style={[S.title, { fontSize: 20 }]}>{solved.includes(p.id) ? '★' : i + 1}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      ))}
    </Screen>
  )
}

function Play({ puzzle, win, back, next, go }: { puzzle: Puzzle; win(id: string): void; back(): void; next?: Puzzle; go(p: Puzzle): void }) {
  const setup = useMemo(() => ({ fen: puzzle.fen, specials: puzzle.specials }), [puzzle])
  const [actions, setActions] = useState<Action[]>([])
  const [step, setStep] = useState(0)
  const [state, setState] = useState<'play' | 'wait' | 'wrong' | 'done'>('play')
  const [hint, setHint] = useState(false)
  const before = useRef<Action[]>([])
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])
  const judge = (action: Action) => {
    if (state !== 'play') return
    const r = attempt(puzzle, step, actions, action)
    before.current = actions
    setActions([...actions, action]); setState('wait')
    timer.current = setTimeout(() => {
      setActions(r.actions)
      if (!r.ok) { setState('wrong'); popup('Not quite', 'That move does not solve it. Try again.', 'error') }
      else if (r.done) { setState('done'); win(puzzle.id); popup('Puzzle solved!', label(puzzle.piece), 'win') }
      else { setStep(step + 1); setState('play') }
    }, 500)
  }
  const game = useChessGame(setup, { actions, color: 'w', send: judge })
  useBuzz(game.pieces.map((p) => p.color), game.turn, game.inCheck, 'w', state === 'done' || state === 'wrong')
  const fx = useAbilityFx(game)
  useGameSilence()
  const { width } = useWindowDimensions()
  const theme = BOARDS[useSettings().boardTheme]
  const cell = Math.floor((Math.min(width, 560) - 36) / 8)
  const text = puzzleText(puzzle.id, useLang())
  return (
    <Screen title={label(puzzle.piece)} exit={back} background={require('../assets/ui/wood-table.jpg')}>
      <Text style={[S.panel, S.title, { fontSize: 16 }]}>{text?.goal}</Text>
      <View style={[S.goldRim, { alignSelf: 'center', padding: 3, borderRadius: 10 }]}>
        <View style={{ width: cell * 8, flexDirection: 'row', flexWrap: 'wrap' }}>
          {Array.from({ length: 64 }, (_, i) => {
            const sq = 'abcdefgh'[i % 8] + (8 - Math.floor(i / 8))
            const p = game.pieces.find((q) => q.square === sq && !q.hidden)
            const hot = game.targets.some((t) => t.to === sq) || game.aim.includes(sq)
            return (
              <Pressable silent key={sq} onPress={() => state === 'play' && game.select(sq)} accessibilityLabel={sq} style={{ width: cell, height: cell, alignItems: 'center', justifyContent: 'center', backgroundColor: game.selected === sq ? C.select : hot ? (p ? C.capture : C.move) : (i + Math.floor(i / 8)) % 2 ? theme.dark : theme.light }}>
                {p?.special && <SpecialTint mine={p.color === 'w'} />}
                <Marks effects={game.effects} id={p?.id} square={sq} size={cell} />
                {fx.squares.includes(sq) && <Flash />}
                {p && <Image source={(p.special && SPECIAL[p.special]) || ART[p.color][p.type]} fadeDuration={0} style={{ width: cell, height: cell }} resizeMode="contain" />}
                {hot && <Dot size={cell} capture={!!p} />}
              </Pressable>
            )
          })}
        </View>
      </View>
      <Banner text={fx.text} />
      {hint && <Text style={[S.panel, S.title, { fontSize: 14, color: C.gold }]}>{text?.hint}</Text>}
      {game.pending && (['q', 'r', 'b', 'n'] as const).map((k) => <Btn key={k} label={{ q: 'Queen', r: 'Rook', b: 'Bishop', n: 'Knight' }[k]} onPress={() => game.promote(k)} />)}
      {state === 'play' && (game.abilities.length > 0 || game.stoneWallAvailable) && <Btn label={game.picks ? 'Cancel ability' : 'Use ability'} onPress={game.activate} />}
      {state === 'wrong' && <Btn label="Try again" onPress={() => { setActions(before.current); setState('play') }} />}
      {state === 'done' && next && <Btn label="Next puzzle" onPress={() => go(next)} />}
      <Btn quiet label="Hint" onPress={() => setHint(!hint)} />
    </Screen>
  )
}
