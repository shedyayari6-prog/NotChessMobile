import { C, S, lip } from './theme'
import type { Session } from '@supabase/supabase-js'
import { useEffect, useState } from 'react'
import { Image, ImageBackground, Pressable, ScrollView, Text, TextInput, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { armiesToSetup, classicArmy } from './army/rules'
import type { Setup } from './engine/types'
import { supabase } from './lib/supabase'
import { Btn, tr, useLang } from './ui'
import Settings from './Settings'
import { ask, popup } from './popup'
import { deleteArmy, listArmies, type Army } from './services/armies'

const text = { color: 'white', fontSize: 16, fontWeight: '700' as const }
const TAB_ART = {
  Play: require('../assets/pieces/ivory/king.png'), Army: require('../assets/pieces/ivory/knight.png'),
  Rewards: require('../assets/ui/coins.png'), Profile: require('../assets/pieces/ivory/pawn.png'),
}

export type Start = { mode: 'local' | 'bot' | 'three' | 'four' | 'cards' | 'online' | 'army' | 'packs' | 'rank' | 'pass' | 'arcane' | 'missions' | 'puzzles' | 'skins'; armyId?: string; setup: Setup; army: string[] }
const MODES = [
  ['local', 'Two players', require('../assets/ui/casual-card.webp')],
  ['bot', 'Play the bot', require('../assets/ui/bot-card.webp')],
  ['three', 'Three players', require('../assets/ui/four-card.webp')],
  ['four', 'Four players', require('../assets/ui/four-bots-card.jpg')],
  ['online', 'Online', require('../assets/ui/ranked-card.webp')],
] as const
const TABS = ['Play', 'Army', 'Rewards', 'Profile'] as const

export default function Home({ play, active }: { play(s: Start): void; active: boolean }) {
  const [session, setSession] = useState<Session | null>(null)
  const [f, setF] = useState({ email: '', password: '', username: '' })
  const [note, setNote] = useState('')
  const [info, setInfo] = useState('')
  const [wallet, setWallet] = useState<Record<string, number>>()
  const [armies, setArmies] = useState<Army[]>([])
  const [pick, setPick] = useState<{ w?: Army; b?: Army }>({})
  const id = session?.user.id

  useEffect(() => {
    const sub = supabase?.auth.onAuthStateChange((_, s) => setSession(s))
    return () => sub?.data.subscription.unsubscribe()
  }, [])

  const load = async () => {
    if (!supabase || !id) return
    const [p, w, a] = await Promise.all([
      supabase.from('profiles').select('username,level,experience').eq('id', id).single(),
      supabase.rpc('my_wallet'),
      listArmies(),
    ])
    if (p.error || w.error) throw p.error ?? w.error
    setInfo(`${p.data.username}, level ${p.data.level}, ${p.data.experience} XP`)
    setWallet(w.data)
    setArmies(a as Army[])
  }
  const run = (job: () => Promise<unknown>) => { setNote(''); job().catch((e) => setNote(e.message)) }
  useEffect(() => { setInfo(''); setWallet(undefined); setArmies([]); setPick({}); run(load) }, [id])

  useEffect(() => { if (active) run(load) }, [active])

  const auth = (register: boolean) => run(async () => {
    if (!supabase) throw new Error('Add your Supabase values to .env, then restart.')
    const { email, password } = f, username = f.username.toLowerCase()
    if (register) {
      if (!/^[a-z0-9_]{3,20}$/.test(username)) throw new Error('Username: 3 to 20 letters, numbers or _.')
      const free = await supabase.rpc('username_available', { name: username })
      if (free.error) throw free.error
      if (!free.data) throw new Error('That username is taken.')
    }
    const { error } = register ? await supabase.auth.signUp({ email, password, options: { data: { username } } }) : await supabase.auth.signInWithPassword({ email, password })
    if (error) throw error
    if (register) setNote('Account created. Check your email if confirmation is required.')
  })

  const start = (mode: Start['mode']) => {
    const army = pick.w?.slots ?? classicArmy()
    play({ mode, army, armyId: pick.w?.id, setup: armiesToSetup(army, pick.b?.slots ?? classicArmy()) })
  }

  useEffect(() => { if (note) popup(note.startsWith('Account created') ? 'Welcome!' : 'Something went wrong', note, note.startsWith('Account created') ? 'win' : 'error') }, [note])
  useLang()
  const [tab, setTab] = useState<(typeof TABS)[number]>('Play')
  const link = (label: string, mode: Start['mode']) => <Btn label={label} onPress={() => start(mode)} />
  return (
    <ImageBackground source={require('../assets/ui/main_menu_background.png')} style={{ flex: 1, backgroundColor: C.bg }}>
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg + 'cc' }}>
      <ScrollView contentContainerStyle={{ padding: 20, gap: 16, width: '100%', maxWidth: 560, alignSelf: 'center' }} keyboardShouldPersistTaps="handled">
        <Image source={require('../assets/ui/logo.png')} style={{ width: '100%', height: 90 }} resizeMode="contain" />
        {wallet && <View style={{ flexDirection: 'row', gap: 10 }}>
          {([['gold', require('../assets/ui/coins.png')], ['gems', require('../assets/ui/gems.png')], ['fragments', require('../assets/ui/fragments.png')]] as const).map(([k, art]) => (
            <View key={k} style={{ flex: 1, height: 36, marginLeft: 8, justifyContent: 'center', borderRadius: 12, backgroundColor: '#0B0717EE', borderWidth: 2, borderColor: C.dark }}>
              <Image source={art} style={{ position: 'absolute', left: -12, width: 40, height: 40 }} resizeMode="contain" />
              <Text numberOfLines={1} style={[S.title, { fontSize: 15, paddingLeft: 24 }]}>{wallet[k]}</Text>
            </View>
          ))}
        </View>}
        {tab === 'Play' && <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 16 }}>
          {[...MODES].reverse().map(([mode, label, art]) => {
            const hero = mode === 'online'
            return (
              <Pressable key={mode} onPress={() => start(mode)} accessibilityRole="button" style={({ pressed }) => ({ width: hero ? '100%' : '48%', transform: [{ scale: pressed ? 0.96 : 1 }] })}>
                <View style={[S.goldRim, { borderRadius: 20, overflow: 'hidden', backgroundColor: C.panel }]}>
                  <Image source={art} style={{ width: '100%', height: undefined, aspectRatio: 16 / 9 }} resizeMode="cover" />
                  <View style={{ backgroundColor: hero ? '#8B5428' : C.deep, paddingVertical: hero ? 14 : 9, paddingHorizontal: 6, borderTopWidth: 2, borderColor: C.gold }}>
                    <Text style={[S.title, { fontSize: hero ? 24 : 15 }]}>{tr(label)}</Text>
                  </View>
                </View>
              </Pressable>
            )
          })}
        </View>}
        {tab === 'Army' && <>
          {link('Army builder', 'army')}
          {link('All pieces and abilities', 'cards')}
          {link('Skins', 'skins')}
          {armies.length > 0 && <View style={[S.panel, { gap: 10 }]}>
            <Text style={S.title}>Saved armies</Text>
            {armies.map((x) => (
              <View key={x.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <Text numberOfLines={1} style={[text, { flex: 1 }]}>{x.name}</Text>
                <Btn quiet label="Delete" onPress={() => ask('Delete this army?', `${x.name} will be removed for good, on the website too.`, () => run(async () => {
                  await deleteArmy(x.id)
                  setPick((old) => ({ w: old.w?.id === x.id ? undefined : old.w, b: old.b?.id === x.id ? undefined : old.b }))
                  await load()
                }))} />
              </View>
            ))}
          </View>}
          {(['w', 'b'] as const).map((c) => (
            <View key={c} style={[S.panel, { gap: 10 }]}>
              <Text style={[text, { fontWeight: '700' }]}>{c === 'w' ? 'Ivory' : 'Obsidian'}: {pick[c]?.name ?? 'Classic'}</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
                <Btn quiet={!!pick[c]} label="Classic" onPress={() => setPick({ ...pick, [c]: undefined })} />
                {armies.map((x) => <Btn key={x.id} quiet={pick[c]?.id !== x.id} label={x.name} onPress={() => setPick({ ...pick, [c]: x })} />)}
              </View>
            </View>
          ))}
        </>}
        {tab === 'Rewards' && <>
          {link('NotPawn Pass', 'pass')}
          {link('Packs', 'packs')}
          {link('Arcane Machine', 'arcane')}
          {link('Missions', 'missions')}
          {link('Puzzles', 'puzzles')}
        </>}
        {tab === 'Profile' && <>
          {session ? <>
            <Text style={[S.panel, S.title]}>{info}</Text>
            {link('Rank and leaderboard', 'rank')}
            <Btn label="Refresh" onPress={() => run(load)} />
            <Btn quiet label="Sign out" onPress={() => ask('Sign out?', 'You will need to log in again.', () => run(async () => supabase?.auth.signOut()))} />
          </> : <>
            {(['email', 'password', 'username'] as const).map((k) => <TextInput key={k} style={S.field} placeholderTextColor={C.muted} placeholder={k === 'username' ? 'username (new accounts only)' : k} autoCapitalize="none" secureTextEntry={k === 'password'} value={f[k]} onChangeText={(v) => setF({ ...f, [k]: v })} />)}
            <Btn label="Log in" onPress={() => auth(false)} />
            <Btn quiet label="Create account" onPress={() => auth(true)} />
          </>}
        </>}
        {tab === 'Profile' && <Settings signedIn={Boolean(session)} />}
      </ScrollView>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', backgroundColor: '#1A1030', borderTopWidth: 3, borderColor: '#4A2F80' }}>
        {TABS.map((t) => {
          const on = tab === t
          return (
            <Pressable key={t} onPress={() => setTab(t)} accessibilityRole="tab" accessibilityState={{ selected: on }} style={[{ flex: on ? 1.5 : 1, height: on ? 82 : 66, justifyContent: 'flex-end', alignItems: 'center', paddingBottom: 6 }, on && { backgroundColor: C.purple, borderTopLeftRadius: 18, borderTopRightRadius: 18, borderTopWidth: 3, borderColor: C.gold, ...lip('#3B1C74', 4) }]}>
              <Image source={TAB_ART[t]} style={{ width: on ? 46 : 34, height: on ? 46 : 34, opacity: on ? 1 : 0.6 }} resizeMode="contain" />
              <Text numberOfLines={1} style={[S.title, { fontSize: on ? 14 : 11, color: on ? '#fff' : C.muted }]}>{tr(t)}</Text>
            </Pressable>
          )
        })}
      </View>
    </SafeAreaView>
    </ImageBackground>
  )
}
