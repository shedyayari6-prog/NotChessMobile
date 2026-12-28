import { C, S } from './theme'
import { Bar, Pop, Screen, rarity, useLoop } from './game'
import { Btn } from './ui'
import { ask, popup } from './popup'
import { useEffect, useRef, useState } from 'react'
import { Animated, Image, Modal, Text, View } from 'react-native'
import { claimArcaneReward, claimMission, loadArcaneHistory, loadArcaneMachine, loadMissions, spinArcaneMachine, type ArcaneHistory, type ArcaneOption, type ArcanePrize, type Mission } from './services/economy'
import { buyNotPawnElite, claimAllNotPawnRewards, claimNotPawnReward, loadNotPawnPass, type PassData } from './services/notpawnPass'

export type RewardSection = 'pass' | 'arcane' | 'missions'
const white = { color: 'white', fontSize: 16 }
const card = { backgroundColor: C.panel, borderRadius: 12, padding: 12, gap: 6 }
const confirm = (title: string, yes: () => void) => ask(title, '', yes)

const ink = { color: '#4A2C12', fontSize: 14, fontWeight: '700' as const, textAlign: 'center' as const }
const CURRENCY = { gold: require('../assets/ui/coins.png'), gems: require('../assets/ui/gems.png'), fragments: require('../assets/ui/fragments.png') }

export const KING_URL = 'https://jyxgzubxblnzvhzfbtil.supabase.co/storage/v1/object/public/skins/goldenking.png'
// Falls back to the bundled pass art when offline
function GoldenKing() {
  const [failed, setFailed] = useState(false)
  return (
    <View style={[S.goldRim, { borderRadius: 18, overflow: 'hidden', backgroundColor: '#2A1A52', alignItems: 'center' }]}>
      <Image source={failed ? require('../assets/ui/golden-king.jpg') : { uri: KING_URL }} onError={() => setFailed(true)} style={{ width: '100%', height: 220 }} resizeMode="contain" />
      <Text style={[S.title, { padding: 8, color: C.gold }]}>Golden King, the level 30 Elite reward</Text>
    </View>
  )
}

export default function Rewards({ section, exit }: { section: RewardSection; exit(): void }) {
  const [pass, setPass] = useState<PassData>()
  const [missions, setMissions] = useState<Mission[]>([])
  const [options, setOptions] = useState<ArcaneOption[]>([])
  const [prizes, setPrizes] = useState<ArcanePrize[]>([])
  const [spins, setSpins] = useState<ArcaneHistory[]>([])
  const [drawing, setDrawing] = useState(false)
  const [drawn, setDrawn] = useState<{ name: string; rarity: string }>()
  const turn = useLoop(drawing ? 500 : 7000)
  const [loading, setLoading] = useState(true)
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
    busy.current = true; 
    try { await job?.(); await load() } catch (e) { popup('Something went wrong', (e as Error).message, 'error') }
    busy.current = false
  }
  useEffect(() => { run().finally(() => setLoading(false)) }, [section])
  // one key per intent: a retry after a network error never charges twice
  const spin = (o: ArcaneOption) => run(async () => {
    const key = (keys.current[o.id] ??= 'xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replace(/x/g, () => Math.floor(Math.random() * 16).toString(16)))
    setDrawing(true)
    const [r] = await Promise.all([spinArcaneMachine(o.id, key), new Promise((done) => setTimeout(done, 2200))]).finally(() => setDrawing(false))
    delete keys.current[o.id]
    setDrawn(r.reward)
  })
  const now = pass?.current
  const total = prizes.reduce((n, p) => n + Number(p.weight), 0)
  const theme = now?.season.theme
  return (
    <Screen title={section === 'pass' ? now?.season.passTitle ?? 'NotPawn Pass' : section === 'arcane' ? 'Arcane Machine' : 'Missions'} exit={exit} loading={loading}>
      {section === 'pass' && <>
        <GoldenKing />
        {pass && !now && <Text style={S.title}>No active season.</Text>}
        {now && theme && <>
          <View style={[S.panel, { gap: 8 }]}>
            <Text style={S.title}>Level {now.level} / {now.season.levelCount}</Text>
            <Bar value={now.xpIntoLevel / (now.xpIntoLevel + now.xpForNext)} color={theme.accent} />
            <Text style={[white, { textAlign: 'center', fontSize: 13 }]}>{now.xpForNext} XP to next level. Ends {new Date(now.season.endsAt).toLocaleDateString()}</Text>
          </View>
          {!now.eliteUnlocked && <Btn label={`Buy Elite: ${now.season.elitePrice} gems`} onPress={() => confirm(`Spend ${now.season.elitePrice} gems on the Elite pass?`, () => run(async () => { await buyNotPawnElite(now.season.id); popup('Elite unlocked!', 'The golden track is yours.', 'win') }))} />}
          <Btn label={theme.claimAllLabel} onPress={() => run(async () => { const got = (await claimAllNotPawnRewards(now.season.id)).rewards ?? []; popup(got.length ? 'Rewards claimed!' : 'Nothing to claim yet', got.map((x) => x.name).join(', '), got.length ? 'win' : 'info') })} />
          <View style={{ flexDirection: 'row' }}><Text style={[S.title, { flex: 1 }]}>{theme.freeLabel}</Text><View style={{ width: 52 }} /><Text style={[S.title, { flex: 1, color: theme.accent }]}>{theme.eliteLabel}</Text></View>
          <View>
            {now.rewards.map((l) => {
              const reached = l.level <= now.level
              const tile = (r: typeof l.free) => {
                if (!r) return <View style={{ flex: 1 }} />
                const ready = r.available && !r.claimed
                const elite = r.track === 'elite'
                return (
                  <View style={[S.panel, { flex: 1, alignItems: 'center', gap: 6, padding: 8, marginVertical: 6, opacity: ready || r.claimed ? 1 : 0.55 }, elite && { backgroundColor: '#4A3212' }, ready && S.goldRim]}>
                    {r.type === 'gold' || r.type === 'gems' || r.type === 'fragments'
                      ? <Image source={CURRENCY[r.type]} style={{ width: 46, height: 46 }} resizeMode="contain" />
                      : <Text style={{ fontSize: 36 }}>{theme.emblem}</Text>}
                    <Text style={[white, { textAlign: 'center', fontSize: 13, fontWeight: '800' }]}>{r.name}</Text>
                    {ready ? <Btn label={theme.claimLabel} onPress={() => run(async () => { await claimNotPawnReward(now.season.id, r.level, r.track); popup('Reward claimed!', r.name, 'win') })} />
                      : <Text style={{ color: r.claimed ? '#6BE58A' : C.muted, fontWeight: '800', fontSize: 12 }}>{r.claimed ? `✓ ${theme.claimedLabel}` : `🔒 ${theme.lockedLabel}`}</Text>}
                  </View>
                )
              }
              return (
                <View key={l.level} style={{ flexDirection: 'row', alignItems: 'stretch' }}>
                  {tile(l.free)}
                  <View style={{ width: 52, alignItems: 'center', justifyContent: 'center' }}>
                    <View style={{ position: 'absolute', top: 0, bottom: 0, width: 10, backgroundColor: reached ? theme.accent : '#0B0717' }} />
                    <View style={{ width: 38, height: 38, borderRadius: 19, borderWidth: 3, borderColor: reached ? '#FFE29A' : C.dark, backgroundColor: reached ? C.purple : C.panel, justifyContent: 'center' }}><Text style={[S.title, { fontSize: 15 }]}>{l.level}</Text></View>
                  </View>
                  {tile(l.elite)}
                </View>
              )
            })}
          </View>
        </>}
      </>}
      {section === 'missions' && !loading && <View>
        <Image source={require('../assets/ui/scroll-top.png')} style={{ width: '100%', height: undefined, aspectRatio: 692 / 131 }} />
        <View>
          <Image source={require('../assets/ui/scroll-mid.png')} resizeMode="stretch" style={{ position: 'absolute', width: '100%', height: '100%' }} />
          <View style={{ paddingHorizontal: '20%', paddingVertical: 8, minHeight: 320 }}>
            {!missions.length && <Text style={ink}>No missions right now.</Text>}
            {missions.map((m) => (
              <View key={m.id} style={{ gap: 5, paddingVertical: 12, borderBottomWidth: 1, borderColor: '#8A643055' }}>
                <View style={{ gap: 5, opacity: m.claimed ? 0.55 : 1 }}>
                  <Text style={[ink, { fontSize: 17, fontWeight: '900' }]}>{m.title}</Text>
                  <Text style={[ink, { fontSize: 12 }]}>{Math.min(m.progress, m.target)} / {m.target} ({m.kind})</Text>
                  <Bar value={m.progress / m.target} color="#5E8C31" />
                  <Text style={[ink, { fontSize: 12 }]}>{m.gold} gold, {m.gems} gems, {m.fragments} fragments</Text>
                </View>
                {m.claimed && <View accessibilityLabel="Claimed" style={{ position: 'absolute', left: -6, right: -6, top: '50%', height: 5, borderRadius: 3, backgroundColor: '#C8102E', transform: [{ rotate: '-6deg' }] }} />}
                {!m.claimed && m.progress >= m.target && <Btn label="Claim" onPress={() => run(async () => { await claimMission(m.id); popup('Mission complete!', `${m.gold} gold, ${m.gems} gems, ${m.fragments} fragments`, 'win') })} />}
              </View>
            ))}
          </View>
        </View>
        <Image source={require('../assets/ui/scroll-bottom.png')} style={{ width: '100%', height: undefined, aspectRatio: 692 / 117 }} />
      </View>}
      {section === 'arcane' && <>
        <View style={{ alignItems: 'center', paddingVertical: 10 }}>
          <Animated.View style={{ width: 200, height: 200, borderRadius: 100, borderWidth: 10, borderStyle: 'dashed', borderColor: C.gold, transform: [{ rotate: turn.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) }] }} />
          <View style={{ position: 'absolute', top: 35, width: 150, height: 150, borderRadius: 75, backgroundColor: drawing ? C.violet : C.purple, borderWidth: 6, borderColor: C.glow, justifyContent: 'center' }}><Text style={[S.title, { fontSize: 64 }]}>{drawing ? '✦' : '?'}</Text></View>
        </View>
        {spins.filter((x) => !x.claimed_at).map((x) => <Btn key={x.id} label={`Claim ${x.reward.name}`} onPress={() => run(async () => { await claimArcaneReward(x.id); popup('Reward claimed!', x.reward.name, 'win') })} />)}
        {options.map((o) => <Btn key={o.id} label={`${o.name}: ${o.price_currency ? `${o.price} ${o.price_currency}` : 'free'}`} onPress={() => confirm(`Spin ${o.name}?`, () => spin(o))} />)}
        <View style={[S.panel, { gap: 6 }]}>
          <Text style={S.title}>Drop chances</Text>
          {prizes.map((p) => <View key={p.id} style={{ flexDirection: 'row', gap: 8 }}><Text style={[white, { flex: 1, color: rarity(p.rarity) }]}>{p.name} ({p.rarity})</Text><Text style={white}>{((Number(p.weight) / total) * 100).toFixed(2)}%</Text></View>)}
        </View>
      </>}
      <Modal visible={!!drawn} transparent animationType="fade" onRequestClose={() => setDrawn(undefined)}>
        {drawn && <View style={{ flex: 1, backgroundColor: '#07030FF2', justifyContent: 'center', alignItems: 'center', gap: 24, padding: 24 }}>
          <Pop><View style={{ width: 220, minHeight: 260, borderRadius: 24, borderWidth: 6, borderColor: rarity(drawn.rarity), backgroundColor: C.panel, justifyContent: 'center', gap: 14, padding: 16 }}>
            <Text style={[S.title, { fontSize: 56 }]}>✦</Text><Text style={[S.title, { fontSize: 24 }]}>{drawn.name}</Text><Text style={[S.title, { color: rarity(drawn.rarity) }]}>{drawn.rarity}</Text>
          </View></Pop>
          <Btn label="Continue" onPress={() => setDrawn(undefined)} />
        </View>}
      </Modal>
    </Screen>
  )
}
