import { C, S } from './theme'
import { Bar, Screen } from './game'
import Army from './Army'
import { ask, popup } from './popup'
import { useEffect, useRef, useState } from 'react'
import { Image, View } from 'react-native'
import { Text } from './text'
import { ART } from './art'
import Packs from './Packs'
import { classicArmy, SLOT_CLASSES, validateArmy } from './army/rules'
import { CATALOG } from './data/catalog'
import { supabase } from './lib/supabase'
import { saveArmy } from './services/armies'
import { loadBoard, loadCompetitive, loadHistory, type HistoryRow, rankName, rankProgress, type BoardRow, type Competitive } from './services/competitive'
import { loadPacks, openPack, type PackReward, type PackType } from './services/economy'
import { SPECIAL } from './specialArt'

export type Section = 'army' | 'packs' | 'rank'
const white = { color: 'white', fontSize: 16 }
const art = (id: string) => { const p = CATALOG.find((c) => c.id === id); return SPECIAL[id] ?? ART.w[p?.class ?? 'p'] }
const name = (id: string) => CATALOG.find((c) => c.id === id)?.name ?? id

// Platinum shares the purple crest, as on the website
export const RANK_ART: Record<string, number> = {
  Bronze: require('../assets/ui/rank-bronze.png'), Silver: require('../assets/ui/rank-silver.png'), Gold: require('../assets/ui/rank-gold.png'),
  Platinum: require('../assets/ui/rank-diamond.png'), Diamond: require('../assets/ui/rank-diamond.png'), Master: require('../assets/ui/rank-master.png'),
}

export default function Account({ section, exit }: { section: Section; exit(): void }) {
  const [slots, setSlots] = useState<string[]>(classicArmy())
  const [slot, setSlot] = useState<number>()
  const [title, setTitle] = useState('My army')
  const [owned, setOwned] = useState(new Set<string>())
  const [packs, setPacks] = useState<PackType[]>([])
  const [opening, setOpening] = useState<{ pack: PackType; rewards?: PackReward[] }>()
  const [shown, setShown] = useState(0)
  const [me, setMe] = useState<Competitive>()
  const [rows, setRows] = useState<BoardRow[]>([])
  const [history, setHistory] = useState<HistoryRow[]>([])
  const [loading, setLoading] = useState(true)
  const busy = useRef(false)
  const keys = useRef<Record<string, string>>({})
  const run = async (job: () => Promise<unknown>) => {
    if (busy.current) return
    busy.current = true; 
    try { await job() } catch (e) { popup('Something went wrong', (e as Error).message, 'error') }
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
    }).finally(() => setLoading(false))
  }, [section])

  // the same key is reused until an opening succeeds, so a retry never charges twice
  const open = (p: PackType) => run(async () => {
    const key = (keys.current[p.id] ??= 'xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replace(/x/g, () => Math.floor(Math.random() * 16).toString(16)))
    setShown(0); setOpening({ pack: p })
    try {
      const [r] = await Promise.all([openPack(p.id, key), new Promise((done) => setTimeout(done, 1500))])
      delete keys.current[p.id]
      setOpening({ pack: p, rewards: r.rewards })
    } catch (e) { setOpening(undefined); throw e }
  })
  const choices = slot === undefined ? [] : CATALOG.filter((p) => p.class === SLOT_CLASSES[slot] && (!p.isSpecial || owned.has(p.id)))
  const save = () => run(async () => {
    const errors = validateArmy(slots, owned)
    if (errors.length) throw new Error(errors.join('\n'))
    await saveArmy(undefined, title, slots)
    popup('Army saved!', 'It is now available on the website too.', 'win')
  })

  if (section === 'packs') return <Packs packs={packs} loading={loading} exit={exit} opening={opening} shown={shown} setShown={setShown} open={open} close={() => setOpening(undefined)} art={art} name={name} />

  // removing a special puts the classic piece back in its square
  const remove = (id: string) => setSlots((now) => now.map((x, i) => (x === id ? classicArmy()[i] : x)))
  if (section === 'army') return <Army loading={loading} exit={exit} title={title} setTitle={setTitle} slots={slots} slot={slot} setSlot={setSlot} choices={choices}
    place={(id) => setSlots(slots.map((x, i) => (i === slot ? id : x)))} remove={remove} save={() => ask('Save this army?', title, save)} art={art} name={name} />

  return (
    <Screen title={'Rank and leaderboard'} exit={exit} loading={loading}>
        {section === 'rank' && <>
          {me && <View style={[S.panel, S.goldRim, { gap: 8 }]}>
            <Image source={RANK_ART[me.rank.tier] ?? RANK_ART.Bronze} style={{ width: 160, height: 160, alignSelf: 'center' }} resizeMode="contain" />
            <Text style={[S.title, { fontSize: 26 }]}>{rankName(me.rank)}</Text>
            <Bar value={rankProgress(me.rating, me.rank)} color={C.gold} />
            <Text style={S.title}>{me.rating}{me.rank.next != null ? ` / ${me.rank.next}` : ''}</Text>
            <Text style={[white, { textAlign: 'center' }]}>{me.stats.wins} wins, {me.stats.losses} losses, {me.stats.draws} draws</Text>
          </View>}
          <Text style={[S.title, { fontSize: 22 }]}>Leaderboard</Text>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 6 }}>
            {[rows[1], rows[0], rows[2]].map((r, i) => r ? (
              <View key={r.player_id} style={[S.panel, { flex: 1, height: [130, 165, 112][i], alignItems: 'center', justifyContent: 'center', borderColor: ['#C9D4E3', '#FFD15C', '#D08A55'][i] }]}>
                <Text style={{ fontSize: 30 }}>{['🥈', '🥇', '🥉'][i]}</Text>
                {RANK_ART[r.tier] && <Image source={RANK_ART[r.tier]} style={{ width: 44, height: 44 }} />}
                <Text numberOfLines={1} style={[S.title, { fontSize: 13 }]}>{r.display_name || r.username}</Text>
                <Text style={[S.title, { color: C.gold }]}>{r.rating}</Text>
              </View>
            ) : <View key={i} style={{ flex: 1 }} />)}
          </View>
          {rows.slice(3).map((r) => (
            <View key={r.player_id} style={[S.panel, { flexDirection: 'row', gap: 10, paddingVertical: 8 }]}>
              <Text style={[S.title, { width: 34 }]}>{r.pos}</Text>
              {RANK_ART[r.tier] && <Image source={RANK_ART[r.tier]} style={{ width: 30, height: 30 }} />}
              <Text numberOfLines={1} style={[white, { flex: 1 }]}>{r.display_name || r.username}</Text>
              <Text style={[S.title, { color: C.gold }]}>{r.rating}</Text>
            </View>
          ))}
          {history.length > 0 && <Text style={S.title}>Recent matches</Text>}
          {history.map((h) => <Text key={h.matchId} style={[S.panel, white, { borderColor: h.result === 'win' ? '#35B86B' : h.result === 'loss' ? '#D9455F' : C.dark }]}>{h.result} vs {h.opponent} ({h.tc}): {h.delta > 0 ? '+' : ''}{h.delta}</Text>)}
        </>}
    </Screen>
  )
}
