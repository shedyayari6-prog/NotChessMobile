import { C, S } from './theme'
import { Bar, Pop, Screen, rarity, useLoop } from './game'
import { Btn } from './ui'
import { ask, popup } from './popup'
import { useEffect, useRef, useState } from 'react'
import { Animated, Image, Modal, Pressable, Text, TextInput, View } from 'react-native'
import { ART } from './art'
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

const packArt = (p: PackType) => (p.tier === 'premium' ? require('../assets/ui/legendary.png') : require('../assets/ui/common.png'))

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
  const shake = useLoop(350)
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

  return (
    <Screen title={section === 'army' ? 'Army builder' : section === 'packs' ? 'Packs' : 'Rank and leaderboard'} exit={exit} loading={loading}>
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
          <Btn label="Save as new army" onPress={() => ask('Save this army?', title, save)} />
        </>}
        {section === 'packs' && packs.map((p) => (
          <View key={p.id} style={[S.panel, { alignItems: 'center', gap: 8 }, p.tier === 'premium' && S.goldRim]}>
            <Text style={[S.title, { fontSize: 22 }]}>{p.name}</Text>
            <Image source={packArt(p)} style={{ width: 170, height: 170 }} resizeMode="contain" />
            <Text style={white}>{p.cards} cards</Text>
            <Btn label={`Open ${p.name}: ${p.price ? `${p.price} ${p.price_currency}` : 'free'}`} onPress={() => ask(`Open ${p.name}?`, p.price ? `This costs ${p.price} ${p.price_currency}.` : 'This pack is free.', () => open(p))} />
          </View>
        ))}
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
      <Modal visible={!!opening} transparent animationType="fade" onRequestClose={() => opening?.rewards && setOpening(undefined)}>
        {opening && <Pressable onPress={() => opening.rewards && setShown(shown + 1)} style={{ flex: 1, backgroundColor: '#07030FF5', justifyContent: 'center', alignItems: 'center', gap: 20, padding: 20 }}>
          {!opening.rewards || shown === 0
            ? <><Animated.Image source={packArt(opening.pack)} resizeMode="contain" style={{ width: 240, height: 240, transform: [{ rotate: shake.interpolate({ inputRange: [0, 0.25, 0.75, 1], outputRange: ['0deg', '8deg', '-8deg', '0deg'] }) }] }} /><Text style={S.title}>{opening.rewards ? 'Tap to open' : 'Opening…'}</Text></>
            : shown <= opening.rewards.length
              ? (() => { const x = opening.rewards[shown - 1]; return <>
                  <Pop key={shown}><View style={{ width: 230, borderRadius: 24, borderWidth: 6, borderColor: rarity(x.rarity), backgroundColor: C.panel, alignItems: 'center', padding: 16, gap: 8 }}>
                    <Image source={art(x.piece)} style={{ width: 170, height: 210 }} resizeMode="contain" />
                    <Text style={[S.title, { fontSize: 22 }]}>{name(x.piece)}</Text>
                    <Text style={[S.title, { color: rarity(x.rarity) }]}>{x.rarity}</Text>
                    {x.duplicate && <Text style={white}>Duplicate: +{x.fragments} fragments</Text>}
                  </View></Pop>
                  <Text style={S.title}>{shown} / {opening.rewards.length}. Tap to continue</Text>
                </> })()
              : <><View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8 }}>{opening.rewards.map((x, i) => <Image key={i} source={art(x.piece)} style={{ width: 80, height: 110, borderWidth: 3, borderRadius: 12, borderColor: rarity(x.rarity) }} resizeMode="contain" />)}</View><Btn label="Collect" onPress={() => setOpening(undefined)} /></>}
        </Pressable>}
      </Modal>
    </Screen>
  )
}
