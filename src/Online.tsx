import { C } from './theme'
import { Btn } from './ui'
import { useCallback, useEffect, useRef, useState, type ComponentType } from 'react'
import { Pressable, Text, TextInput, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import type { Online as OnlineGame } from './hooks/useChessGame'
import { MULTIPLAYER_URL, useOnline } from './hooks/useOnline'
import { supabase } from './lib/supabase'
import type { Setup } from './engine/types'

type Board = ComponentType<{ setup: Setup; bot: boolean; exit(): void; online?: OnlineGame; title?: string }>

export default function Online(props: { armyId?: string; Game: Board; exit(): void }) {
  const token = useRef<string | undefined>(undefined)
  const [ready, setReady] = useState(false)
  useEffect(() => {
    const sub = supabase?.auth.onAuthStateChange((_, s) => { token.current = s?.access_token; setReady(Boolean(s)) })
    return () => sub?.data.subscription.unsubscribe()
  }, [])
  return ready ? <Lobby {...props} getToken={token} /> : <SafeAreaView><Btn label="Sign in first. Back" onPress={props.exit} /></SafeAreaView>
}

function Lobby({ armyId, Game, exit, getToken }: { armyId?: string; Game: Board; exit(): void; getToken: { current?: string } }) {
  const get = useCallback(() => getToken.current, [getToken])
  const { status, match, room, queued, error, send, leave } = useOnline(get)
  const [code, setCode] = useState('')
  const [, tick] = useState(0)
  const received = useRef(0)
  useEffect(() => { received.current = Date.now() }, [match])
  useEffect(() => { const t = setInterval(() => tick((n) => n + 1), 500); return () => clearInterval(t) }, [])
  const army = { classic: !armyId, armyId, tc: '10+5' as const }

  if (match) {
    const clock = (c: 'w' | 'b') => {
      const ms = Math.max(0, match.clock[c] - (match.clock.running === c ? Date.now() - received.current : 0))
      return `${match.players.find((p) => p.color === c)?.name} ${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}`
    }
    return (
      <View style={{ flex: 1, backgroundColor: C.bg }}>
        <Game key={match.id} setup={match.setup} bot={false} exit={leave} title={`${clock('w')}   ${clock('b')}`}
          online={{ actions: match.actions, color: match.you, result: match.result, send: (action, ply) => send({ t: 'move', ply, action }) }} />
        {!match.result && <SafeAreaView edges={['bottom']} style={{ flexDirection: 'row', justifyContent: 'center', gap: 10, flexWrap: 'wrap', padding: 8 }}>
          <Btn label="Resign" onPress={() => send({ t: 'resign' })} />
          {match.drawOffer && match.drawOffer !== match.you
            ? <><Btn label="Accept draw" onPress={() => send({ t: 'draw.accept' })} /><Btn label="Decline" onPress={() => send({ t: 'draw.decline' })} /></>
            : <Btn label="Offer draw" onPress={() => send({ t: 'draw.offer' })} />}
        </SafeAreaView>}
        {!!error && <Text style={{ color: '#ffb4a8', textAlign: 'center' }}>{error}</Text>}
      </View>
    )
  }
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg, padding: 20, gap: 12 }}>
      <Text style={{ color: 'white', fontSize: 18 }}>{MULTIPLAYER_URL ? `Server: ${status}` : 'Add EXPO_PUBLIC_MULTIPLAYER_URL to .env'}{queued ? '. Searching for an opponent' : ''}{room ? `. Room code: ${room}` : ''}</Text>
      {queued || room ? <Btn label="Cancel" onPress={() => send({ t: 'cancel' })} /> : <>
        <Btn label="Ranked 10+5" onPress={() => send({ t: 'queue', mode: 'ranked', ...army })} />
        <Btn label="Casual 10+5" onPress={() => send({ t: 'queue', mode: 'casual', ...army })} />
        <Btn label="Create friend room" onPress={() => send({ t: 'room.create', ...army })} />
        <TextInput value={code} onChangeText={setCode} placeholder="Room code" autoCapitalize="characters" style={{ backgroundColor: 'white', borderRadius: 10, padding: 12 }} />
        <Btn label="Join room" onPress={() => send({ t: 'room.join', code: code.trim().toUpperCase(), armyId })} />
      </>}
      <Btn label="Back" onPress={() => { if (queued || room) send({ t: 'cancel' }); exit() }} />
      {!!error && <Text style={{ color: '#ffb4a8' }}>{error}</Text>}
    </SafeAreaView>
  )
}
