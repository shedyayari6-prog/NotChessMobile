import { C } from './theme'
import type { Session } from '@supabase/supabase-js'
import { useEffect, useState } from 'react'
import { Image, ImageBackground, Pressable, ScrollView, Text, TextInput, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { armiesToSetup, classicArmy } from './army/rules'
import type { Setup } from './engine/types'
import { supabase } from './lib/supabase'
import { Btn, tr, useLang } from './ui'
import Settings from './Settings'
import { listArmies, type Army } from './services/armies'

const text = { color: 'white', fontSize: 16 }
const field = { backgroundColor: 'white', borderRadius: 10, padding: 14 }

export type Start = { mode: 'local' | 'bot' | 'three' | 'four' | 'cards' | 'online' | 'army' | 'packs' | 'rank' | 'pass' | 'arcane' | 'missions'; armyId?: string; setup: Setup; army: string[] }
const MODES = [
  ['local', 'Two players', require('../assets/ui/casual-card.webp')],
  ['bot', 'Play the bot', require('../assets/ui/bot-card.webp')],
  ['three', 'Three players', require('../assets/ui/four-card.webp')],
  ['four', 'Four players', require('../assets/ui/four-card.webp')],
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

  useLang()
  const [tab, setTab] = useState<(typeof TABS)[number]>('Play')
  const link = (label: string, mode: Start['mode']) => <Btn label={label} onPress={() => start(mode)} />
  return (
    <ImageBackground source={require('../assets/ui/main_menu_background.png')} style={{ flex: 1, backgroundColor: C.bg }}>
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg + 'cc' }}>
      <ScrollView contentContainerStyle={{ padding: 20, gap: 16, width: '100%', maxWidth: 560, alignSelf: 'center' }} keyboardShouldPersistTaps="handled">
        <Image source={require('../assets/ui/logo.png')} style={{ width: '100%', height: 90 }} resizeMode="contain" />
        {wallet && <View style={{ flexDirection: 'row', justifyContent: 'space-around', backgroundColor: C.panel, borderRadius: 16, padding: 10 }}>
          {([['gold', require('../assets/ui/coins.png')], ['gems', require('../assets/ui/gems.png')], ['fragments', require('../assets/ui/fragments.png')]] as const).map(([k, art]) => (
            <View key={k} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><Image source={art} style={{ width: 30, height: 30 }} resizeMode="contain" /><Text style={text}>{wallet[k]}</Text></View>
          ))}
        </View>}
        {!!note && <Text style={[text, { color: '#ffb4a8' }]}>{note}</Text>}
        {tab === 'Play' && <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 16 }}>
          {MODES.map(([mode, label, art]) => (
            <Pressable key={mode} onPress={() => start(mode)} style={{ width: '48%', backgroundColor: C.panel, borderRadius: 18, overflow: 'hidden' }}>
              <Image source={art} style={{ width: '100%', height: 120 }} resizeMode="cover" />
              <Text style={[text, { fontWeight: '700', padding: 10, textAlign: 'center' }]}>{tr(label)}</Text>
            </Pressable>
          ))}
        </View>}
        {tab === 'Army' && <>
          {link('Army builder', 'army')}
          {link('All pieces and abilities', 'cards')}
          {(['w', 'b'] as const).map((c) => (
            <View key={c} style={{ gap: 10 }}>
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
        </>}
        {tab === 'Profile' && <>
          {session ? <>
            <Text style={text}>{info}</Text>
            {link('Rank and leaderboard', 'rank')}
            <Btn label="Refresh" onPress={() => run(load)} />
            <Btn quiet label="Sign out" onPress={() => run(async () => supabase?.auth.signOut())} />
          </> : <>
            {(['email', 'password', 'username'] as const).map((k) => <TextInput key={k} style={field} placeholder={k === 'username' ? 'username (new accounts only)' : k} autoCapitalize="none" secureTextEntry={k === 'password'} value={f[k]} onChangeText={(v) => setF({ ...f, [k]: v })} />)}
            <Btn label="Log in" onPress={() => auth(false)} />
            <Btn quiet label="Create account" onPress={() => auth(true)} />
          </>}
        </>}
        {tab === 'Profile' && <Settings signedIn={Boolean(session)} />}
      </ScrollView>
      <View style={{ flexDirection: 'row', backgroundColor: C.panel }}>
        {TABS.map((t) => (
          <Pressable key={t} onPress={() => setTab(t)} style={{ flex: 1, minHeight: 56, justifyContent: 'center', alignItems: 'center', borderTopWidth: 3, borderColor: tab === t ? C.gold : 'transparent' }}>
            <Text style={{ color: tab === t ? 'white' : C.muted, fontWeight: '700' }}>{tr(t)}</Text>
          </Pressable>
        ))}
      </View>
    </SafeAreaView>
    </ImageBackground>
  )
}
