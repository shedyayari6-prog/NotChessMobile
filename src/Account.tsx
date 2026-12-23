import { C } from './theme'
import { Btn } from './ui'
import { useEffect, useRef, useState } from 'react'
import { Image, Pressable, ScrollView, Text, TextInput, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { ART } from './art'
import { classicArmy, SLOT_CLASSES, validateArmy } from './army/rules'
import { CATALOG } from './data/catalog'
import { supabase } from './lib/supabase'
import { saveArmy } from './services/armies'
import { loadBoard, loadCompetitive, loadHistory, type HistoryRow, rankName, type BoardRow, type Competitive } from './services/competitive'
import { loadPacks, openPack, type PackType } from './services/economy'
import { SPECIAL } from './specialArt'

export type Section = 'army' | 'packs' | 'rank'
const white = { color: 'white', fontSize: 16 }
const art = (id: string) => { const p = CATALOG.find((c) => c.id === id); return SPECIAL[id] ?? ART.w[p?.class ?? 'p'] }
const name = (id: string) => CATALOG.find((c) => c.id === id)?.name ?? id

export default function Account({ section, exit }: { section: Section; exit(): void }) {
  const [note, setNote] = useState('')
  const [slots, setSlots] = useState<string[]>(classicArmy())
  const [slot, setSlot] = useState<number>()
  const [title, setTitle] = useState('My army')
  const [owned, setOwned] = useState(new Set<string>())
  const [packs, setPacks] = useState<PackType[]>([])
  const [won, setWon] = useState<string[]>([])
  const [me, setMe] = useState<Competitive>()
  const [rows, setRows] = useState<BoardRow[]>([])
  const [history, setHistory] = useState<HistoryRow[]>([])
  const busy = useRef(false)
  const keys = useRef<Record<string, string>>({})
  const run = async (job: () => Promise<unknown>) => {
    if (busy.current) return
    busy.current = true; setNote('')
    try { await job() } catch (e) { setNote((e as Error).message) }
    busy.current = false
  }
  useEffect(() => {
    run(async () => {
      const user = (await supabase?.auth.getSession())?.data.session?.user
      if (!user) throw new Error('Sign in first.')
      if (section === 'army') {
        const { data, error } = await supabase!.from('player_pieces').select('piece_id').eq('player_id', user.id)
        if (error) throw error
        setOwned(new Set(data.map((r) => r.piece_id)))
      } else if (section === 'packs') setPacks(await loadPacks())
      else { setMe(await loadCompetitive()); setRows(await loadBoard('global', 0)); setHistory(await loadHistory(0)) }
    })
  }, [section])

  // the same key is reused until an opening succeeds, so a retry never charges twice
  const open = (p: PackType) => run(async () => {
    const key = (keys.current[p.id] ??= 'xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replace(/x/g, () => Math.floor(Math.random() * 16).toString(16)))
    const r = await openPack(p.id, key)
    delete keys.current[p.id]
    setWon(r.rewards.map((x) => x.piece))
    setNote(r.rewards.map((x) => `${name(x.piece)} (${x.rarity})${x.duplicate ? `, duplicate: +${x.fragments} fragments` : ''}`).join('\n'))
  })
  const choices = slot === undefined ? [] : CATALOG.filter((p) => p.class === SLOT_CLASSES[slot] && (!p.isSpecial || owned.has(p.id)))
  const save = () => run(async () => {
    const errors = validateArmy(slots, owned)
    if (errors.length) throw new Error(errors.join('\n'))
    await saveArmy(undefined, title, slots)
    setNote('Army saved. It is now available on the website too.')
  })

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }} keyboardShouldPersistTaps="handled">
        <Btn label="Back" onPress={exit} />
        {!!note && <Text style={[white, { color: '#ffd88a' }]}>{note}</Text>}
        {section === 'army' && <>
          <TextInput value={title} onChangeText={setTitle} style={{ backgroundColor: 'white', borderRadius: 10, padding: 12 }} />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
            {slots.map((id, i) => (
              <Pressable key={i} onPress={() => setSlot(i)} accessibilityLabel={name(id)} style={{ width: '12.5%', aspectRatio: 0.7, backgroundColor: slot === i ? C.select : i % 2 ? C.dark : C.last }}>
                <Image source={art(id)} style={{ width: '100%', height: '100%' }} resizeMode="contain" />
              </Pressable>
            ))}
          </View>
          <Text style={white}>Tap a slot, then a piece.</Text>
          {choices.map((p) => (
            <Pressable key={p.id} onPress={() => setSlots(slots.map((s, i) => (i === slot ? p.id : s)))} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flexWrap: 'wrap', justifyContent: 'center', padding: 8 }}>
              <Image source={art(p.id)} style={{ width: 56, height: 72 }} resizeMode="contain" /><Text style={white}>{p.name}</Text>
            </Pressable>
          ))}
          <Btn label="Save as new army" onPress={save} />
        </>}
        {section === 'packs' && <>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center' }}>
            {won.map((id, i) => <Image key={i} source={art(id)} style={{ width: 80, height: 110 }} resizeMode="contain" />)}
          </View>
          {packs.map((p) => (
            <View key={p.id} style={{ alignItems: 'center', gap: 8 }}>
              <Image source={p.tier === 'premium' ? require('../assets/ui/legendary.png') : require('../assets/ui/common.png')} style={{ width: 180, height: 180 }} resizeMode="contain" />
              <Btn label={`Open ${p.name}: ${p.price ? `${p.price} ${p.price_currency}` : 'free'}`} onPress={() => open(p)} />
            </View>
          ))}
        </>}
        {section === 'rank' && <>
          {me && <Text style={[white, { fontSize: 20 }]}>{rankName(me.rank)}, rating {me.rating}{'\n'}{me.stats.wins} wins, {me.stats.losses} losses, {me.stats.draws} draws</Text>}
          {history.map((h) => <Text key={h.matchId} style={white}>{h.result} vs {h.opponent} ({h.tc}): {h.delta > 0 ? '+' : ''}{h.delta}</Text>)}
          <Text style={[white, { fontWeight: '700' }]}>Leaderboard</Text>
          {rows.map((r) => <Text key={r.player_id} style={white}>{r.pos}. {r.display_name || r.username}: {r.rating}</Text>)}
        </>}
      </ScrollView>
    </SafeAreaView>
  )
}
