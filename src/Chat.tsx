import { useEffect, useRef, useState } from 'react'
import { KeyboardAvoidingView, Modal, ScrollView, View } from 'react-native'
import { Text, TextInput } from './text'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { supabase } from './lib/supabase'
import { Pressable } from './tap'

type Msg = { from: string; name: string; text: string; to?: string; toName?: string }
const config = { config: { private: true } }

/** Live room chat. Nothing is saved: messages exist only while this is mounted. */
export default function Chat({ room, name }: { room: string; name?: string }) {
  const [me, setMe] = useState<{ id: string; name: string }>()
  const [people, setPeople] = useState<{ id: string; name: string }[]>([])
  const [list, setList] = useState<Msg[]>([])
  const [to, setTo] = useState<string>()
  const [text, setText] = useState('')
  const [open, setOpen] = useState(false)
  const [seen, setSeen] = useState(0)
  const [ready, setReady] = useState(false)
  const all = useRef<ReturnType<NonNullable<typeof supabase>['channel']>>(undefined)
  const bottom = useSafeAreaInsets().bottom

  useEffect(() => {
    const sb = supabase
    if (!sb) return
    let gone = false
    const channels: NonNullable<typeof all.current>[] = []
    const add = (m: Msg) => setList((l) => [...l.slice(-99), m])
    sb.auth.getSession().then(async ({ data }) => {
      const user = data.session?.user
      if (!user || gone) return
      await sb.realtime.setAuth()
      const mine = { id: user.id, name: name ?? String(user.user_metadata?.username ?? user.user_metadata?.name ?? `Player ${user.id.slice(0, 4)}`) }
      setMe(mine)
      const inbox = sb.channel(`inbox:${user.id}:${room}`, config).on('broadcast', { event: 'msg' }, ({ payload }) => add(payload as Msg))
      const shared = sb.channel(`chat:${room}`, config)
      shared.on('broadcast', { event: 'msg' }, ({ payload }) => add(payload as Msg))
        .on('presence', { event: 'sync' }, () => setPeople(Object.values(shared.presenceState<typeof mine>()).map((p) => p[0]).filter((p) => p.id !== mine.id)))
        .subscribe((status) => { setReady(status === 'SUBSCRIBED'); if (status === 'SUBSCRIBED') shared.track(mine) })
      inbox.subscribe()
      all.current = shared
      channels.push(shared, inbox)
    })
    return () => { gone = true; channels.forEach((c) => sb.removeChannel(c)) }
  }, [room])

  const send = async () => {
    const body = text.trim()
    if (!body || !me || !supabase || !ready) return
    const target = people.find((p) => p.id === to)
    const msg: Msg = { from: me.id, name: me.name, text: body, to: target?.id, toName: target?.name }
    setText('')
    if (target) {
      const c = supabase.channel(`inbox:${target.id}:${room}`, config)
      await c.httpSend('msg', msg).catch(() => {})
      supabase.removeChannel(c)
    } else await all.current?.send({ type: 'broadcast', event: 'msg', payload: msg })
    setList((l) => [...l, msg])
  }
  const unread = open ? 0 : list.length - seen
  const close = () => { setSeen(list.length); setOpen(false) }
  const chip = (id: string | undefined, label: string) => (
    <Pressable key={label + id} onPress={() => setTo(id)} style={{ paddingHorizontal: 14, paddingVertical: 8, borderRadius: 16, backgroundColor: to === id ? '#8E24E8' : '#2C0D63' }}><Text style={{ color: '#fff', fontWeight: '800' }}>{label}</Text></Pressable>
  )
  return (
    <>
      <Pressable onPress={() => setOpen(true)} accessibilityLabel="Messages" style={{ position: 'absolute', right: 12, bottom: bottom + 64, width: 54, height: 54, borderRadius: 27, backgroundColor: '#6500E8', borderWidth: 2, borderColor: '#FFC52E', alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ fontSize: 24, color: '#fff' }}>💬</Text>
        {unread > 0 && <Text style={{ position: 'absolute', top: -6, right: -6, minWidth: 22, textAlign: 'center', borderRadius: 11, backgroundColor: '#E11D48', color: '#fff', fontWeight: '900' }}>{unread}</Text>}
      </Pressable>
      <Modal visible={open} transparent animationType="slide" onRequestClose={close}>
        <KeyboardAvoidingView behavior="padding" style={{ flex: 1, justifyContent: 'flex-end' }}>
          <Pressable silent onPress={close} style={{ flex: 1 }} />
          <View style={{ height: '55%', backgroundColor: '#160725F5', borderTopLeftRadius: 20, borderTopRightRadius: 20, borderWidth: 1, borderColor: '#8E24E8', padding: 12, paddingBottom: bottom + 12, gap: 8 }}>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{chip(undefined, 'Everyone')}{people.map((p) => chip(p.id, p.name))}</View>
            <ScrollView style={{ flex: 1 }}>
              {!ready && <Text style={{ color: '#C77DFF' }}>Connecting to chat…</Text>}
              {list.map((m, i) => <Text key={i} style={{ color: '#fff', fontSize: 15, paddingVertical: 3 }}><Text style={{ color: m.to ? '#FFC52E' : '#C77DFF', fontWeight: '900' }}>{m.name}{m.to ? ` → ${m.toName} (private)` : ''}: </Text>{m.text}</Text>)}
            </ScrollView>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <TextInput value={text} onChangeText={setText} onSubmitEditing={send} maxLength={200} placeholder="Message" placeholderTextColor="#998" style={{ flex: 1, color: '#fff', backgroundColor: '#2C0D63', borderRadius: 14, paddingHorizontal: 14 }} />
              <Pressable onPress={send} style={{ paddingHorizontal: 18, paddingVertical: 12, borderRadius: 14, backgroundColor: '#FFC52E' }}><Text style={{ fontWeight: '900' }}>Send</Text></Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </>
  )
}
