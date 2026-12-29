import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Animated, Image, Modal, ScrollView, useWindowDimensions, View } from 'react-native'
import { Text } from './text'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Loading, rarity, useLoop } from './game'
import Settings from './Settings'
import type { ArcaneHistory, ArcaneOption, ArcanePrize } from './services/economy'
import { SPECIAL } from './specialArt'
import { clack, Pressable } from './tap'
import { S } from './theme'
import { tr, useLang } from './ui'

const GOLD = '#FFC52E', LIGHT = '#C77DFF', BG = '#160725'
const grad = (a: string, b: string) => ({ backgroundColor: b, experimental_backgroundImage: `linear-gradient(180deg, ${a}, ${b})` })
const wave = (v: Animated.Value, a: number, b: number) => v.interpolate({ inputRange: [0, 0.5, 1], outputRange: [a, b, a] })
const spinDeg = (v: Animated.Value) => v.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] })
const CROWN = require('../assets/ui/crown.png'), GIFT = require('../assets/ui/gift.png'), GEM = require('../assets/ui/gems.png')
const STAR = require('../assets/ui/star-gem.png'), CRYSTAL = require('../assets/ui/blue-crystal.png')

function Machine({ size, busy }: { size: number; busy: boolean }) {
  const float = useLoop(busy ? 700 : 3600), turn = useLoop(busy ? 800 : 24000), shake = useLoop(120)
  const orb = size * 0.72
  const round = (d: number) => ({ position: 'absolute', width: d, height: d, borderRadius: d / 2, top: (size - d) / 2, left: (size - d) / 2 } as const)
  return (
    <View style={{ alignSelf: 'center', width: size, height: size * 1.16 }}>
      {['knight', 'rook'].map((p, i) => <Image key={p} source={p === 'knight' ? require('../assets/pieces/obsidian/knight.png') : require('../assets/pieces/obsidian/rook.png')} tintColor={LIGHT} resizeMode="contain" style={{ position: 'absolute', [i ? 'right' : 'left']: -size * 0.14, bottom: 0, width: size * 0.34, height: size * 0.55, opacity: 0.16 }} />)}
      <View style={{ position: 'absolute', bottom: 0, left: size * 0.18, right: size * 0.18, height: size * 0.17, borderRadius: 18, borderWidth: 3, borderColor: GOLD, ...grad('#8E24E8', '#2B0A55') }} />
      <Animated.View style={{ width: size, height: size, transform: [{ translateY: wave(float, 0, -8) }, { translateX: busy ? wave(shake, -3, 3) : 0 }] }}>
        <Animated.View style={[round(orb), { boxShadow: `0 0 ${busy ? 80 : 45}px ${busy ? 30 : 12}px #8E24E8`, opacity: wave(float, 0.6, 1) }]} />
        <Animated.View style={[round(size * 0.9), { transform: [{ rotate: spinDeg(turn) }] }]}>
          {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => <View key={a} style={{ position: 'absolute', left: size * 0.45 - 11, top: 0, width: 22, height: size * 0.9, justifyContent: 'space-between', transform: [{ rotate: `${a}deg` }] }}>
            <View style={{ height: 18, borderRadius: 7, backgroundColor: a % 90 ? '#8E24E8' : GOLD, borderWidth: 2, borderColor: '#FFF0A3' }} />
          </View>)}
        </Animated.View>
        <View style={[round(orb), { borderWidth: 8, borderColor: GOLD, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', ...grad(busy ? '#F0C8FF' : LIGHT, busy ? '#8E24E8' : '#3B0778') }]}>
          <Animated.View style={{ position: 'absolute', top: orb * 0.07, left: orb * 0.16, width: orb * 0.32, height: orb * 0.16, borderRadius: orb, backgroundColor: '#fff', opacity: wave(float, 0.2, 0.5), transform: [{ rotate: '-30deg' }, { translateX: wave(float, 0, 14) }] }} />
          <Animated.Image source={CROWN} style={{ width: orb * 0.52, height: orb * 0.52, transform: [{ scale: wave(float, 1, 1.08) }] }} />
        </View>
        {[0.06, 0.9, 0.14, 0.82, 0.5, 0.72].map((x, i) => <Animated.View key={i} style={{ position: 'absolute', left: size * x, top: size * [0.3, 0.42, 0.78, 0.12, 0, 0.88][i], width: 6, height: 6, borderRadius: 3, backgroundColor: i % 2 ? GOLD : '#fff', opacity: wave(float, 0.2, 1), transform: [{ translateY: wave(float, 0, i % 2 ? -18 : 14) }] }} />)}
      </Animated.View>
    </View>
  )
}

function Row({ icon, title, sub, gold, off, onPress }: { icon: number; title: string; sub?: string; gold?: boolean; off?: boolean; onPress(): void }) {
  const loop = useLoop(2800), ink = gold ? '#3A1800' : '#fff'
  return (
    <Pressable disabled={off} onPress={onPress} accessibilityRole="button" style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 72, paddingHorizontal: 14, borderRadius: 18, borderWidth: 2, overflow: 'hidden', borderColor: gold ? '#FFF0A3' : '#8E24E8', opacity: off ? 0.6 : 1, transform: [{ scale: pressed ? 0.96 : 1 }], boxShadow: gold ? `0 0 ${pressed ? 24 : 14}px ${GOLD}` : pressed ? `0 0 18px ${LIGHT}` : '0 4px 8px #0008', ...grad(gold ? '#FFD75A' : '#4A1189', gold ? '#F08A00' : '#2A0852') })}>
      {({ pressed }) => <>
        {gold && <Animated.View pointerEvents="none" style={{ position: 'absolute', top: -20, bottom: -20, width: 30, backgroundColor: '#fff', opacity: 0.3, transform: [{ translateX: loop.interpolate({ inputRange: [0, 1], outputRange: [-60, 420] }) }, { rotate: '20deg' }] }} />}
        <Animated.Image source={icon} resizeMode="contain" style={{ width: 48, height: 48, transform: [{ translateY: wave(loop, 0, -4) }] }} />
        <View style={{ flex: 1 }}>
          <Text style={{ color: ink, fontSize: 18, fontWeight: '900' }}>{title}</Text>
          {!!sub && <Text style={gold ? { alignSelf: 'flex-start', color: ink, fontWeight: '900', backgroundColor: '#FFF27A', borderRadius: 10, paddingHorizontal: 10 } : { color: LIGHT, fontWeight: '800' }}>{sub}</Text>}
        </View>
        <Text style={{ color: ink, fontSize: 30, fontWeight: '900', transform: [{ translateX: pressed ? 5 : 0 }] }}>›</Text>
      </>}
    </Pressable>
  )
}

function Fade({ delay = 0, children }: { delay?: number; children: ReactNode }) {
  const v = useRef(new Animated.Value(0)).current
  useEffect(() => { const a = Animated.timing(v, { toValue: 1, duration: 350, delay, useNativeDriver: true }); a.start(); return () => a.stop() }, [])
  return <Animated.View style={{ opacity: v }}>{children}</Animated.View>
}

type Props = {
  loading: boolean; drawing: boolean; options: ArcaneOption[]; prizes: ArcanePrize[]; spins: ArcaneHistory[]; uses: Record<string, number>
  spin(o: ArcaneOption): void; claim(s: ArcaneHistory): void; exit(): void
}

export default function Arcane({ loading, drawing, options, prizes, spins, uses, spin, claim, exit }: Props) {
  useLang()
  const { width } = useWindowDimensions()
  const [settings, setSettings] = useState(false)
  const cog = useRef(new Animated.Value(0)).current
  const total = prizes.reduce((n, p) => n + Number(p.weight), 0)
  // ratchet of clacks that slows down as the machine settles
  useEffect(() => {
    if (!drawing) return
    let t: ReturnType<typeof setTimeout>, gap = 90
    const tick = () => { clack(); gap *= 1.12; t = setTimeout(tick, gap) }
    tick()
    return () => clearTimeout(t)
  }, [drawing])
  const openSettings = () => { cog.setValue(0); Animated.timing(cog, { toValue: 1, duration: 300, useNativeDriver: true }).start(() => setSettings(true)) }
  const round = { width: 48, height: 48, borderRadius: 15, borderWidth: 2, borderColor: LIGHT, alignItems: 'center', justifyContent: 'center', ...grad('#8E24E8', '#4A0A93') } as const
  return (
    <View style={{ flex: 1, backgroundColor: BG }}>
      <SafeAreaView style={{ flex: 1 }}>
        <Fade><View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 8 }}>
          <Pressable onPress={exit} accessibilityLabel="Back" style={({ pressed }) => [round, { transform: [{ scale: pressed ? 0.9 : 1 }] }]}><Text style={[S.title, { fontSize: 28 }]}>‹</Text></Pressable>
          <View style={{ flex: 1, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 6 }}>
            <Image source={CROWN} style={{ width: 26, height: 26 }} />
            <Text numberOfLines={1} style={[S.title, { fontSize: 22, flexShrink: 1 }]}>{tr('Arcane Machine')}</Text>
          </View>
          <Pressable onPress={openSettings} accessibilityLabel={tr('Settings')} style={round}><Animated.Text style={{ fontSize: 26, color: '#fff', transform: [{ rotate: spinDeg(cog) }] }}>⚙</Animated.Text></Pressable>
        </View></Fade>
        <ScrollView contentContainerStyle={{ paddingHorizontal: 18, paddingTop: 10, paddingBottom: 32, gap: 12, width: '100%', maxWidth: 520, alignSelf: 'center' }}>
          {loading ? <Loading /> : <>
            <Machine size={Math.min(width * 0.74, 320)} busy={drawing} />
            {spins.filter((x) => !x.claimed_at).map((x) => <Row key={x.id} icon={/phoenix/i.test(x.reward.name) ? SPECIAL.phoenix : CROWN} title={`Claim ${x.reward.name}`} onPress={() => claim(x)} />)}
            {options.map((o) => {
              const daily = !o.price_currency, used = o.daily_limit != null && (uses[o.id] ?? 0) >= o.daily_limit
              const icon = daily ? GIFT : /special/i.test(o.name) ? STAR : o.price_currency === 'gems' ? GEM : CRYSTAL
              const sub = used ? 'Used today. Come back tomorrow.' : daily ? 'Free' : `${o.price} ${o.price_currency === 'gems' ? 'Gems' : 'Fragments'}`
              return <Row key={o.id} icon={icon} title={o.name} sub={sub} gold={daily && !used} off={used || drawing} onPress={() => spin(o)} />
            })}
            <View style={{ borderRadius: 20, borderWidth: 1.5, borderColor: GOLD, backgroundColor: '#24103F', padding: 14 }}>
              <Text style={[S.title, { fontSize: 20, marginBottom: 6 }]}>⚖︎ Drop Chances</Text>
              {prizes.map((p, i) => <Fade key={p.id} delay={i * 60}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 9, borderTopWidth: i ? 1 : 0, borderColor: '#8E24E844' }}>
                <View style={{ width: 13, height: 13, backgroundColor: rarity(p.rarity), borderWidth: 1.5, borderColor: '#fff8', transform: [{ rotate: '45deg' }] }} />
                <View style={{ flex: 1 }}><Text style={{ color: '#fff', fontWeight: '800', fontSize: 15 }}>{p.name}</Text><Text style={{ color: rarity(p.rarity), fontSize: 12, fontWeight: '700' }}>{p.rarity}</Text></View>
                <Text style={{ color: '#fff', fontWeight: '900' }}>{((Number(p.weight) / total) * 100).toFixed(2)}%</Text>
              </View></Fade>)}
            </View>
          </>}
        </ScrollView>
      </SafeAreaView>
      <Modal visible={settings} transparent animationType="slide" onRequestClose={() => setSettings(false)}>
        <SafeAreaView style={{ flex: 1, backgroundColor: '#07030FEE' }}>
          <ScrollView contentContainerStyle={{ padding: 14, gap: 12 }}>
            <Settings signedIn />
            <Row icon={CROWN} title="Close" onPress={() => setSettings(false)} />
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </View>
  )
}
