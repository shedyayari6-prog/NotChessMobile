import { C, S } from './theme'
import Chat from './Chat'
import { Screen, useLoop } from './game'
import { ask, popup } from './popup'
import Three from './Three'
import Login from './Login'
import { Btn } from './ui'
import { useCallback, useEffect, useRef, useState, type ComponentType } from 'react'
import { Animated, Image, Share, View } from 'react-native'
import { Text, TextInput } from './text'
import { Pressable } from './tap'
import { SafeAreaView } from 'react-native-safe-area-context'
import type { Online as OnlineGame } from './hooks/useChessGame'
import { MULTIPLAYER_URL, useOnline } from './hooks/useOnline'
import { supabase } from './lib/supabase'
import type { Setup } from './engine/types'

type Board = ComponentType<{ setup: Setup; bot: boolean; exit(): void; online?: OnlineGame; title?: string; skins?: any }>

export default function Online(props: { armyId?: string; Game: Board; exit(): void }) {
  const token = useRef<string | undefined>(undefined)
  const [ready, setReady] = useState<boolean>()
  useEffect(() => {
    const sub = supabase?.auth.onAuthStateChange((_, s) => { token.current = s?.access_token; setReady(Boolean(s)) })
    return () => sub?.data.subscription.unsubscribe()
  }, [])
  if (ready) return <Lobby {...props} getToken={token} />
  return <Screen title="Online battle" exit={props.exit} loading={ready === undefined && Boolean(supabase)}><Login reason="Log in to battle players online." /></Screen>
}

function Lobby({ armyId, Game, exit, getToken }: { armyId?: string; Game: Board; exit(): void; getToken: { current?: string } }) {
  const get = useCallback(() => getToken.current, [getToken])
  const { status, match, room, queued, error, send, leave, multi, closed, clearClosed } = useOnline(get)
  const [mpCode, setMpCode] = useState('')
  const [code, setCode] = useState('')
  const [, tick] = useState(0)
  const received = useRef(0)
  useEffect(() => { received.current = Date.now() }, [match])
  useEffect(() => { const t = setInterval(() => tick((n) => n + 1), 500); return () => clearInterval(t) }, [])
  const army = { classic: !armyId, armyId, tc: '10+5' as const }

  useEffect(() => { if (error) popup('Something went wrong', error, 'error') }, [error])

  useEffect(() => { if (closed) { popup('Room closed', closed.replace('_', ' ')); clearClosed() } }, [closed])
  const quitRoom = () => ask('Leave the room?', multi?.seats.find((x) => x.you)?.host && multi.phase === 'lobby' ? 'You are the host, so the room will close.' : '', () => send({ t: 'mp.leave' }))

  if (multi && multi.phase !== 'lobby') {
    return <View style={{ flex: 1 }}><Three exit={() => send({ t: 'mp.leave' })} remote={{ actions: multi.actions, setup: multi.setup, you: multi.you, names: multi.seats.map((x) => (x.you ? 'You' : x.name)).join('  •  '),
      send: (action) => send({ t: 'mp.move', ply: multi.actions.length, action }), resign: () => send({ t: 'mp.resign' }) }} /><Chat key={multi.code} room={multi.code} name={multi.seats.find((x) => x.you)?.name ?? 'Player'} /></View>
  }
  if (multi) {
    return (
      <Screen title={`${multi.size} player room`} exit={quitRoom}>
        <View style={[S.panel, S.goldRim, { alignItems: 'center', gap: 12 }]}>
          <Text selectable style={[S.title, { fontSize: 36, letterSpacing: 6 }]}>{multi.code}</Text>
          <Btn label="Share code" onPress={() => Share.share({ message: `Join my ${multi.size} player NotChess room: ${multi.code}` })} />
        </View>
        {Array.from({ length: multi.size }, (_, i) => <Text key={i} style={[S.panel, S.title]}>{multi.seats[i] ? `${multi.seats[i].host ? '👑 ' : ''}${multi.seats[i].name}${multi.seats[i].you ? ' (you)' : ''}` : 'Waiting for a player…'}</Text>)}
        <Btn quiet label="Leave" onPress={quitRoom} />
      </Screen>
    )
  }

  if (match) {
    const clock = (c: 'w' | 'b') => {
      const ms = Math.max(0, match.clock[c] - (match.clock.running === c ? Date.now() - received.current : 0))
      return `${match.players.find((p) => p.color === c)?.name} ${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}`
    }
    return (
      <View style={{ flex: 1, backgroundColor: C.bg }}>
        <Game key={match.id} skins={Object.fromEntries(match.players.map((p) => [p.color, p.visuals]))} setup={match.setup} bot={false} exit={leave} title={`${clock('w')}   ${clock('b')}`}
          online={{ actions: match.actions, color: match.you, result: match.result, send: (action, ply) => send({ t: 'move', ply, action }) }} />
        {!match.result && <SafeAreaView edges={['bottom']} style={{ flexDirection: 'row', justifyContent: 'center', gap: 10, flexWrap: 'wrap', padding: 8 }}>
          <Btn label="Resign" onPress={() => ask('Resign?', 'You will lose this match.', () => send({ t: 'resign' }))} />
          {match.drawOffer && match.drawOffer !== match.you
            ? <><Btn label="Accept draw" onPress={() => ask('Accept the draw?', '', () => send({ t: 'draw.accept' }))} /><Btn label="Decline" onPress={() => ask('Decline the draw?', '', () => send({ t: 'draw.decline' }))} /></>
            : <Btn label="Offer draw" onPress={() => ask('Offer a draw?', '', () => send({ t: 'draw.offer' }))} />}
        </SafeAreaView>}
      </View>
    )
  }
  const back = () => ask('Leave online play?', '', () => { if (queued || room) send({ t: 'cancel' }); exit() })
  const mode = (label: string, hint: string, source: number, go: () => void) => (
    <Pressable onPress={go} accessibilityRole="button" style={({ pressed }) => [S.goldRim, { borderRadius: 20, overflow: 'hidden', backgroundColor: C.deep, transform: [{ scale: pressed ? 0.97 : 1 }] }]}>
      <Image source={source} style={{ width: '100%', height: undefined, aspectRatio: 16 / 9 }} resizeMode="cover" />
      <View style={{ padding: 10 }}><Text style={[S.title, { fontSize: 22 }]}>{label}</Text><Text style={[S.title, { fontSize: 13, color: C.muted }]}>{hint}</Text></View>
    </Pressable>
  )
  return (
    <Screen title="Online battle" exit={back}>
      <Text style={[S.title, { fontSize: 14, color: status === 'open' ? '#6BE58A' : '#FF9AA9' }]}>{MULTIPLAYER_URL ? `● Server ${status}` : 'Add EXPO_PUBLIC_MULTIPLAYER_URL to .env'}</Text>
      {queued ? <Search cancel={() => ask('Stop searching?', '', () => send({ t: 'cancel' }))} />
        : room ? <View style={[S.panel, S.goldRim, { gap: 16, alignItems: 'center' }]}>
          <Text style={[S.title, { fontSize: 22 }]}>Your room is ready</Text>
          <View style={{ flexDirection: 'row', gap: 6 }}>{[...room].map((ch, i) => <View key={i} style={{ minWidth: 40, paddingVertical: 10, borderRadius: 10, backgroundColor: '#0B0717', borderWidth: 2, borderColor: C.gold }}><Text selectable style={[S.title, { fontSize: 28 }]}>{ch}</Text></View>)}</View>
          <Text style={[S.title, { fontSize: 14, color: C.muted }]}>Waiting for your friend to join…</Text>
          <Btn label="Share code" onPress={() => Share.share({ message: `Play me on NotChess. Room code: ${room}` })} />
          <Btn quiet label="Cancel" onPress={() => ask('Close the room?', '', () => send({ t: 'cancel' }))} />
        </View>
        : <>
          {mode('Ranked', '10+5, your rating is on the line', require('../assets/ui/ranked-card.webp'), () => send({ t: 'queue', mode: 'ranked', ...army }))}
          {mode('Casual', '10+5, just for fun', require('../assets/ui/casual-card.webp'), () => send({ t: 'queue', mode: 'casual', ...army }))}
          <View style={[S.panel, { gap: 10 }]}>
            <Text style={S.title}>Play with a friend</Text>
            <Btn label="Create friend room" onPress={() => send({ t: 'room.create', ...army })} />
            <TextInput value={code} onChangeText={setCode} placeholder="Room code" placeholderTextColor={C.muted} autoCapitalize="characters" style={[S.field, { textAlign: 'center', fontSize: 22, fontWeight: '900' }]} />
            <Btn quiet label="Join room" onPress={() => send({ t: 'room.join', code: code.trim().toUpperCase(), armyId })} />
          </View>
          <View style={[S.panel, { gap: 10 }]}>
            <Text style={S.title}>3 and 4 player rooms</Text>
            <Btn label="Create 3 player room" onPress={() => send({ t: 'mp.create', size: 3, classic: !armyId, armyId })} />
            <Btn label="Create 4 player room" onPress={() => send({ t: 'mp.create', size: 4, classic: !armyId, armyId })} />
            <TextInput value={mpCode} onChangeText={setMpCode} placeholder="3 or 4 player code" placeholderTextColor={C.muted} autoCapitalize="characters" style={[S.field, { textAlign: 'center' }]} />
            <Btn quiet label="Join room" onPress={() => send({ t: 'mp.join', code: mpCode.trim().toUpperCase(), armyId })} />
          </View>
        </>}
    </Screen>
  )
}

function Ring({ delay }: { delay: number }) {
  const v = useLoop(1800, delay)
  return <Animated.View style={{ position: 'absolute', width: 120, height: 120, borderRadius: 60, borderWidth: 4, borderColor: C.glow, opacity: v.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }), transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [1, 2.2] }) }] }} />
}

function Search({ cancel }: { cancel(): void }) {
  const [secs, setSecs] = useState(0)
  useEffect(() => { const t = setInterval(() => setSecs((n) => n + 1), 1000); return () => clearInterval(t) }, [])
  return (
    <View style={{ alignItems: 'center', gap: 20, paddingTop: 20 }}>
      <View style={{ width: 280, height: 280, alignItems: 'center', justifyContent: 'center' }}>
        <Ring delay={0} /><Ring delay={600} />
        <Image source={require('../assets/pieces/ivory/king.png')} style={{ width: 100, height: 100 }} resizeMode="contain" />
      </View>
      <Text style={[S.title, { fontSize: 24 }]}>Searching for an opponent</Text>
      <Text style={[S.title, { fontSize: 32, color: C.gold }]}>{Math.floor(secs / 60)}:{String(secs % 60).padStart(2, '0')}</Text>
      <Btn quiet label="Cancel" onPress={cancel} />
    </View>
  )
}
