import { C } from './theme'
import { Btn } from './ui'
import { useEffect, useRef, useState } from 'react'
import { Alert, Image, Pressable, ScrollView, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { claimArcaneReward, claimMission, loadArcaneHistory, loadArcaneMachine, loadMissions, spinArcaneMachine, type ArcaneHistory, type ArcaneOption, type ArcanePrize, type Mission } from './services/economy'
import { buyNotPawnElite, claimAllNotPawnRewards, claimNotPawnReward, loadNotPawnPass, type PassData } from './services/notpawnPass'

export type RewardSection = 'pass' | 'arcane' | 'missions'
const white = { color: 'white', fontSize: 16 }
const card = { backgroundColor: C.panel, borderRadius: 12, padding: 12, gap: 6 }
const confirm = (title: string, yes: () => void) => Alert.alert(title, undefined, [{ text: 'Cancel', style: 'cancel' }, { text: 'Confirm', onPress: yes }])

export default function Rewards({ section, exit }: { section: RewardSection; exit(): void }) {
  const [note, setNote] = useState('')
  const [pass, setPass] = useState<PassData>()
  const [missions, setMissions] = useState<Mission[]>([])
  const [options, setOptions] = useState<ArcaneOption[]>([])
  const [prizes, setPrizes] = useState<ArcanePrize[]>([])
  const [spins, setSpins] = useState<ArcaneHistory[]>([])
  const busy = useRef(false)
  const keys = useRef<Record<string, string>>({})
  const load = async () => {
    if (section === 'pass') setPass(await loadNotPawnPass())
    else if (section === 'missions') setMissions(await loadMissions())
    else {
      const m = await loadArcaneMachine()
      setOptions(m.options); setPrizes(m.prizes); setSpins(await loadArcaneHistory())
    }
  }
  const run = async (job?: () => Promise<unknown>) => {
    if (busy.current) return
    busy.current = true; setNote('')
    try { await job?.(); await load() } catch (e) { setNote((e as Error).message) }
    busy.current = false
  }
  useEffect(() => { run() }, [section])
  // one key per intent: a retry after a network error never charges twice
  const spin = (o: ArcaneOption) => run(async () => {
    const key = (keys.current[o.id] ??= 'xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replace(/x/g, () => Math.floor(Math.random() * 16).toString(16)))
    const r = await spinArcaneMachine(o.id, key)
    delete keys.current[o.id]
    setNote(`You drew ${r.reward.name} (${r.reward.rarity}). Claim it below.`)
  })
  const now = pass?.current
  const total = prizes.reduce((n, p) => n + Number(p.weight), 0)
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
        <Btn label="Back" onPress={exit} />
        {!!note && <Text style={[white, { color: '#ffd88a' }]}>{note}</Text>}
        {section === 'pass' && <>
          <Image source={require('../assets/ui/pass.png')} style={{ width: '100%', height: 220 }} resizeMode="contain" />
          {pass && !now && <Text style={white}>No active season.</Text>}
          {now && <>
            <Text style={[white, { fontSize: 20 }]}>{now.season.passTitle}: level {now.level} of {now.season.levelCount}{'\n'}{now.xpIntoLevel} / {now.xpForNext} XP</Text>
            {!now.eliteUnlocked && <Btn label={`Buy Elite: ${now.season.elitePrice} gems`} onPress={() => confirm(`Spend ${now.season.elitePrice} gems on the Elite pass?`, () => run(() => buyNotPawnElite(now.season.id)))} />}
            <Btn label="Claim all" onPress={() => run(() => claimAllNotPawnRewards(now.season.id))} />
            {now.rewards.flatMap((l) => [l.free, l.elite]).map((r) => r && (
              <View key={r.id} style={card}>
                <Text style={white}>Level {r.level}, {r.track}: {r.name}{r.claimed ? ' (claimed)' : ''}</Text>
                {r.available && !r.claimed && <Btn label="Claim" onPress={() => run(() => claimNotPawnReward(now.season.id, r.level, r.track))} />}
              </View>
            ))}
          </>}
        </>}
        {section === 'missions' && missions.map((m) => (
          <View key={m.id} style={card}>
            <Text style={white}>{m.title} ({m.kind}){'\n'}{Math.min(m.progress, m.target)} / {m.target}. Reward: {m.gold} gold, {m.gems} gems, {m.fragments} fragments</Text>
            {m.claimed ? <Text style={white}>Claimed</Text> : m.progress >= m.target && <Btn label="Claim" onPress={() => run(() => claimMission(m.id))} />}
          </View>
        ))}
        {section === 'arcane' && <>
          {spins.filter((s) => !s.claimed_at).map((s) => <Btn key={s.id} label={`Claim ${s.reward.name}`} onPress={() => run(() => claimArcaneReward(s.id))} />)}
          {options.map((o) => <Btn key={o.id} label={`${o.name}: ${o.price_currency ? `${o.price} ${o.price_currency}` : 'free'}`} onPress={() => confirm(`Spin ${o.name}?`, () => spin(o))} />)}
          <Text style={[white, { fontWeight: '700' }]}>Drop chances</Text>
          {prizes.map((p) => <Text key={p.id} style={white}>{p.name} ({p.rarity}): {((Number(p.weight) / total) * 100).toFixed(2)}%</Text>)}
        </>}
      </ScrollView>
    </SafeAreaView>
  )
}
