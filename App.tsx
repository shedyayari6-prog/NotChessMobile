import { useFonts } from 'expo-font'
import { fontFiles } from './src/text'
import { BOARDS } from './src/lib/boards'
import { useSettings } from './src/lib/settings'
import { C, S, lip } from './src/theme'
import { Btn, useLang } from './src/ui'
import { useEffect, useState } from 'react'
import { Image, ImageBackground, View, useWindowDimensions } from 'react-native'
import { Text } from './src/text'
import { Pressable } from './src/tap'
import * as Splash from 'expo-splash-screen'
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context'
import Account from './src/Account'
import Rewards from './src/Rewards'
import Three from './src/Three'
import Online from './src/Online'
import { useChessGame, type Online as OnlineGame } from './src/hooks/useChessGame'

Splash.preventAutoHideAsync()
Splash.setOptions({ fade: true, duration: 500 })
import { ART } from './src/art'
import Four from './src/Four'
import Puzzles from './src/Puzzles'
import Skins from './src/Skins'
import { skinImage, useMySkins } from './src/useSkins'
import { visualForPiece, type EquippedVisuals } from './src/skins/types'
import { Loading } from './src/game'
import Intro from './src/Intro'
import Preload from './src/Preload'
import { useGameSilence, useMenuMusic } from './src/music'
import { Banner, Dot, Slide, Flash, Marks, say, SpecialTint, useAbilityFx } from './src/effects'
import { useBuzz } from './src/useBuzz'
import { ask, popup, Popups } from './src/popup'
import Cards from './src/Cards'
import { chooseAction } from './src/bot/bot'
import type { Action } from './src/engine/types'
import Home, { type Start } from './src/Home'
import { SPECIAL } from './src/specialArt'
import type { Setup } from './src/engine/types'

const FILES = 'abcdefgh'

function Game({ setup, bot, exit, online, title, skins }: { skins?: Partial<Record<'w' | 'b', EquippedVisuals>>; setup: Setup; bot: boolean; exit(): void; online?: OnlineGame; title?: string }) {
  const [actions, setActions] = useState<Action[]>([])
  const game = useChessGame(setup, online ?? (bot ? { actions, color: 'w', send: (x) => setActions([...actions, x]) } : undefined))
  const again = () => { setActions([]); game.reset() }
  useEffect(() => {
    if (!bot || actions.length % 2 === 0 || game.result) return
    // short search so the JS thread is not blocked for long
    const t = setTimeout(() => { const x = chooseAction(actions, setup, 400, 2); if (x) setActions([...actions, x]) }, 450)
    return () => clearTimeout(t)
  }, [actions])
  const { width, height } = useWindowDimensions()
  const settings = useSettings()
  const board = BOARDS[settings.boardTheme]
  const cell = Math.floor(Math.min(width - 28, height - 310) / 8)
  const status = game.result ? `${game.result.winner ? (game.result.winner === 'w' ? 'Ivory' : 'Obsidian') + ' wins' : 'Draw'}: ${game.result.reason}`
    : `${game.turn === 'w' ? 'Ivory' : 'Obsidian'} to move${game.inCheck ? ', check' : ''}`
  const flip = online?.color === 'b'
  useGameSilence()
  const fx = useAbilityFx(game)
  const lang = useLang()
  const side = online?.color ?? (bot ? 'w' : game.turn)
  const mine = useMySkins()
  const visuals = skins ?? { w: mine }
  useBuzz(game.pieces.map((p) => p.color), game.turn, game.inCheck, online?.color ?? (bot ? 'w' : undefined), Boolean(game.result))
  useEffect(() => {
    if (!game.result) return
    const { winner, reason } = game.result
    const me = online?.color ?? (bot ? 'w' : undefined)
    if (!winner) popup('Draw', reason)
    else if (me && winner !== me) popup('Defeat', reason, 'error')
    else popup(me ? 'Victory!' : `${winner === 'w' ? 'Ivory' : 'Obsidian'} wins!`, reason, 'win')
  }, [game.result?.reason])
  const plate = (color: 'w' | 'b') => {
    const on = !game.result && game.turn === color
    return (
      <View style={[S.panel, { width: cell * 8 + 18, flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 6 }, on && S.goldRim]}>
        <Image source={ART[color].k} style={{ width: 42, height: 42 }} resizeMode="contain" />
        <Text style={[S.title, { flex: 1, textAlign: 'left' }]}>{color === 'w' ? 'Ivory' : 'Obsidian'}</Text>
        {on && <Text style={[S.title, { fontSize: 13, color: game.inCheck ? '#FF6B8B' : C.gold }]}>{say(game.inCheck ? 'Check!' : 'To move', lang)}</Text>}
      </View>
    )
  }
  return (
    <ImageBackground source={require('./assets/ui/wood-table.jpg')} style={{ flex: 1 }}>
    <SafeAreaView style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 }}>
      {!!title && <Text style={S.title}>{title}</Text>}
      {!!game.result && <Text style={[S.panel, S.title, { fontSize: 22, color: C.gold }]}>{status}</Text>}
      {plate(flip ? 'w' : 'b')}
      <View style={[S.goldRim, { padding: 4, borderRadius: 12, backgroundColor: '#4A2F80', ...lip('#8A5A17', 9) }]}>
      <View style={{ width: cell * 8, flexDirection: 'row', flexWrap: 'wrap', borderRadius: 4, overflow: 'hidden' }}>
        {Array.from({ length: 64 }, (_, i) => {
          const n = online?.color === 'b' ? 63 - i : i
          const square = FILES[n % 8] + (8 - Math.floor(n / 8))
          const piece = game.pieces.find((p) => p.square === square)
          const target = game.targets.some((t) => t.to === square)
          const last = game.lastMove?.from === square || game.lastMove?.to === square
          const moved = game.lastMove?.to === square
          const at = (sq: string) => { const x = FILES.indexOf(sq[0]), y = 8 - Number(sq[1]); return flip ? [7 - x, 7 - y] : [x, y] }
          const from = moved ? at(game.lastMove!.from) : at(square)
          return (
            <Pressable silent key={square} onPress={() => game.select(square)} accessibilityLabel={square}
              style={{ width: cell, height: cell, zIndex: moved ? 5 : 0, alignItems: 'center', justifyContent: 'center', backgroundColor: game.selected === square ? C.select : last ? C.last : (i + Math.floor(i / 8)) % 2 ? board.dark : board.light }}>
              {piece?.type === 'k' && piece.color === game.turn && game.inCheck && <View style={{ position: 'absolute', width: cell, height: cell, borderRadius: cell, backgroundColor: C.capture + 'aa' }} />}
              {piece?.special && !piece.hidden && <SpecialTint mine={piece.color === side} />}
              {piece && visualForPiece(visuals[piece.color], piece.type, piece.special)?.palette && <View style={{ position: 'absolute', width: cell * 0.85, height: cell * 0.85, borderRadius: cell, backgroundColor: visualForPiece(visuals[piece.color], piece.type, piece.special)!.palette![piece.color].fill + '99' }} />}
              {piece && <Slide key={moved ? game.history.length : 'still'} dx={(from[0] - at(square)[0]) * cell} dy={(from[1] - at(square)[1]) * cell}><Image source={skinImage(visualForPiece(visuals[piece.color], piece.type, piece.special)?.imageUrl) ?? ((piece.special && SPECIAL[piece.special]) || ART[piece.color][piece.type])} fadeDuration={0} style={{ width: cell * 0.95, height: cell * 0.95 }} resizeMode="contain" /></Slide>}
              <Marks effects={game.effects} id={piece?.id} square={square} size={cell} />
              {fx.squares.includes(square) && <Flash />}
              {game.aim.includes(square) && <View style={{ position: 'absolute', width: cell, height: cell, borderWidth: 4, borderColor: C.ability }} />}
              {target && <Dot size={cell} capture={!!piece} />}
            </Pressable>
          )
        })}
      </View>
      </View>
      {plate(flip ? 'b' : 'w')}
      <Banner text={fx.text} />
      <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap', justifyContent: 'center', padding: 8 }}>
        {game.pending
          ? ([['q', 'Queen'], ['r', 'Rook'], ['b', 'Bishop'], ['n', 'Knight']] as const).map(([k, label]) => <Btn key={k} label={label} onPress={() => game.promote(k)} />)
          : <>
              {(game.abilities.length > 0 || game.stoneWallAvailable) && <Btn label={game.picks ? 'Cancel ability' : 'Use ability'} onPress={game.activate} />}
              {!online && <Btn label="New game" onPress={() => ask('Start a new game?', 'This game will be lost.', again)} />}
              <Btn quiet label="Leave" onPress={() => ask('Leave the game?', '', exit)} />
            </>}
      </View>
    </SafeAreaView>
    </ImageBackground>
  )
}

export default function App() {
  const [at, setAt] = useState<Start>()
  const [intro, setIntro] = useState(true)
  const [loaded, setLoaded] = useState(false)
  useMenuMusic(loaded && !intro)
  const [veil, setVeil] = useState(false)
  // cover the swap so heavy screens never appear half-built
  const go = (to?: Start) => {
    setVeil(true)
    setTimeout(() => setAt(to), 150)
    setTimeout(() => setVeil(false), 450)
  }
  const exit = () => go(undefined)
  // keep the splash up until the fonts are ready, so text never swaps on screen
  const [fonts, fontError] = useFonts(fontFiles)
  const ready = fonts || !!fontError // a failed font falls back to the system one
  useEffect(() => { if (ready) Splash.hideAsync() }, [ready])
  if (!ready) return null
  return (
    <SafeAreaProvider>
      {!loaded ? <Preload done={() => setLoaded(true)} /> : <>
      {/* Home stays mounted so the chosen armies survive a match */}
      <View style={{ flex: 1, display: at ? 'none' : 'flex' }}><Home play={go} active={!at} /></View>
      {at?.mode === 'skins' ? <Skins exit={exit} /> : at?.mode === 'puzzles' ? <Puzzles exit={exit} /> : at?.mode === 'army' || at?.mode === 'packs' || at?.mode === 'rank' ? <Account section={at.mode} exit={exit} /> : at?.mode === 'pass' || at?.mode === 'arcane' || at?.mode === 'missions' ? <Rewards section={at.mode} exit={exit} /> : at?.mode === 'three' ? <Three exit={exit} /> : at?.mode === 'online' ? <Online armyId={at.armyId} Game={Game} exit={exit} /> : at?.mode === 'four' ? <Four army={at.army} exit={exit} /> : at?.mode === 'cards' ? <Cards exit={exit} /> : at && <Game setup={at.setup} bot={at.mode === 'bot'} exit={exit} />}
      </>}
      {veil && <View style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, backgroundColor: C.bg, justifyContent: 'center' }}><Loading /></View>}
      <Popups />
      {intro && <Intro done={() => setIntro(false)} />}
    </SafeAreaProvider>
  )
}
