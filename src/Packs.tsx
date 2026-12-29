import { useEffect, useRef, useState } from 'react'
import { Animated, Image, Modal, ScrollView, useWindowDimensions, Vibration, View } from 'react-native'
import { Text } from './text'
import { Pressable } from './tap'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Loading, rarity, useLoop } from './game'
import { ask } from './popup'
import Settings from './Settings'
import type { PackReward, PackType } from './services/economy'
import { S } from './theme'
import { tr, useLang } from './ui'

const GOLD = '#FFD700', AMBER = '#F5B82E', BG = '#16082D'
const COMMON = require('../assets/ui/common.png'), LEGENDARY = require('../assets/ui/legendary.png')
const KNIGHT = require('../assets/pieces/obsidian/knight.png'), ROOK = require('../assets/pieces/obsidian/rook.png')
export const packArt = (p: PackType) => (p.tier === 'premium' ? LEGENDARY : COMMON)

const look = (p: PackType) =>
  p.tier === 'premium' ? { rim: GOLD, face: '#4A2A0A', glow: '#FFB52E', icon: '♛' }
  : /rare/i.test(p.name) ? { rim: '#4DA3FF', face: '#0E2660', glow: '#2F8CFF', icon: '★' }
  : { rim: p.tier === 'free' ? AMBER : '#A020F0', face: '#2C0D63', glow: '#A020F0', icon: p.tier === 'free' ? '🎁' : '★' }

const wave = (v: Animated.Value, a: number | string, b: number | string) =>
  v.interpolate({ inputRange: [0, 0.5, 1], outputRange: [a, b, a] as number[] })

/** Rays, motes and the floating pack. All motion runs on the native driver. */
export function Art({ source, glow, size, gold, plain }: { source: number; glow: string; size: number; gold?: boolean; plain?: boolean }) {
  const float = useLoop(3200), spin = useLoop(18000)
  const h = size * 1.3, w = plain ? size * 0.9 : h * 0.52
  return (
    <View style={{ width: size, height: h + 16, alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View style={{ position: 'absolute', width: size, height: size, alignItems: 'center', justifyContent: 'center', transform: [{ rotate: spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) }] }}>
        {[0, 30, 60, 90, 120, 150].map((a) => <View key={a} style={{ position: 'absolute', width: size, height: 9, borderRadius: 5, backgroundColor: glow, opacity: 0.22, transform: [{ rotate: `${a}deg` }] }} />)}
        <View style={{ width: size * 0.78, height: size * 0.78, borderRadius: size, borderWidth: 2, borderColor: glow, boxShadow: `0 0 34px 8px ${glow}` }} />
      </Animated.View>
      <Animated.View style={{ width: w, height: h, transform: [{ translateY: wave(float, 0, -8) }] }}>
        <Image source={source} resizeMode="contain" style={{ width: w, height: h }} />
        {gold && <View pointerEvents="none" style={{ position: 'absolute', top: '6%', bottom: '6%', left: 0, right: 0, overflow: 'hidden' }}>
          <Animated.View style={{ width: 18, height: '130%', top: '-15%', backgroundColor: '#FFF3B0', opacity: 0.35, transform: [{ translateX: float.interpolate({ inputRange: [0, 0.5, 1], outputRange: [-40, w + 30, w + 30] }) }, { rotate: '18deg' }] }} />
        </View>}
      </Animated.View>
      {[0.08, 0.82, 0.2, 0.74, 0.5].map((x, i) => <Animated.View key={i} pointerEvents="none" style={{ position: 'absolute', left: size * x, top: h * [0.3, 0.2, 0.8, 0.7, 0.02][i], width: 5, height: 5, borderRadius: 3, backgroundColor: GOLD, opacity: wave(float, i % 2 ? 1 : 0.2, i % 2 ? 0.2 : 1), transform: [{ translateY: wave(float, 0, i % 2 ? -14 : 12) }] }} />)}
    </View>
  )
}

export function Gold({ label, sub, onPress }: { label: string; sub?: string; onPress(): void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => ({ alignSelf: 'stretch', minHeight: 56, paddingHorizontal: 10, paddingVertical: 8, borderRadius: 16, backgroundColor: AMBER, borderWidth: 2, borderColor: '#FFF0A3', borderBottomWidth: pressed ? 2 : 6, borderBottomColor: '#8A5A00', alignItems: 'center', justifyContent: 'center', transform: [{ scale: pressed ? 0.96 : 1 }] })}>
      <Text style={{ color: '#2A1200', fontWeight: '900', fontSize: 16, textAlign: 'center' }}>{label}</Text>
      {!!sub && <Text style={{ color: '#2A1200', fontWeight: '900', fontSize: 13 }}>{sub}</Text>}
    </Pressable>
  )
}

function Panel({ pack, stacked, onOpen }: { pack: PackType; stacked: boolean; onOpen(): void }) {
  const { rim, face, glow, icon } = look(pack), free = !pack.price, pulse = useLoop(2600)
  const cards = `🂠 ${pack.cards} ${pack.cards === 1 ? 'Card' : 'Cards'}`
  const price = free ? 'FREE' : `${pack.price} ${pack.price_currency === 'gems' ? 'Gems' : 'Gold'}`
  return (
    <View style={{ borderRadius: 24, backgroundColor: face, paddingTop: 46, paddingBottom: 14, paddingHorizontal: 14, overflow: 'hidden' }}>
      <Image source={KNIGHT} tintColor="#fff" style={{ position: 'absolute', right: -20, top: 0, width: 150, height: 180, opacity: 0.07 }} resizeMode="contain" />
      <Image source={ROOK} tintColor="#fff" style={{ position: 'absolute', left: -30, bottom: -10, width: 120, height: 140, opacity: 0.07 }} resizeMode="contain" />
      <View style={{ flexDirection: stacked ? 'column' : 'row', alignItems: 'center', gap: 10 }}>
        <Art source={packArt(pack)} glow={glow} size={stacked ? 190 : 156} gold={pack.tier === 'premium'} />
        <View style={stacked ? { alignSelf: 'stretch', gap: 8, alignItems: 'center' } : { flex: 1, gap: 8, alignItems: 'center' }}>
          <Text style={[S.title, { fontSize: 24 }]}>{cards}</Text>
          {free ? <Text style={[S.title, { fontSize: 30, color: GOLD }]}>FREE</Text> : (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Image source={pack.price_currency === 'gems' ? require('../assets/ui/gems.png') : require('../assets/ui/coins.png')} style={{ width: 32, height: 32 }} />
              <Text style={[S.title, { fontSize: 20, color: GOLD }]}>{price}</Text>
            </View>)}
          <Gold label={`${free ? '🎁 ' : ''}Open ${pack.name}`} sub={free ? undefined : price} onPress={onOpen} />
        </View>
      </View>
      <View style={{ position: 'absolute', top: 0, left: 0, maxWidth: '88%', flexDirection: 'row', gap: 6, paddingVertical: 7, paddingHorizontal: 16, borderBottomRightRadius: 18, backgroundColor: pack.tier === 'standard' ? '#6500E8' : AMBER }}>
        <Text style={{ color: pack.tier === 'standard' ? GOLD : '#2A1200', fontSize: 17 }}>{icon}</Text>
        <Text numberOfLines={1} style={{ color: pack.tier === 'standard' ? '#fff' : '#2A1200', fontSize: 17, fontWeight: '900' }}>{pack.name}</Text>
      </View>
      <Animated.View pointerEvents="none" style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, borderRadius: 24, borderWidth: 3, borderColor: rim, opacity: wave(pulse, 0.45, 1) }} />
    </View>
  )
}

function Flip({ reward, art, name }: { reward: PackReward; art: number; name: string }) {
  const v = useRef(new Animated.Value(0)).current
  useEffect(() => { Animated.timing(v, { toValue: 1, duration: 700, useNativeDriver: true }).start() }, [])
  useEffect(() => {
    if (!/legendary/i.test(reward.rarity)) return
    // timed to the moment the card face turns into view
    const t = setTimeout(() => Vibration.vibrate([0, 120, 80, 120, 80, 350]), 350)
    return () => clearTimeout(t)
  }, [])
  const color = rarity(reward.rarity), special = /epic|legendary/i.test(reward.rarity)
  const turn = (from: string, to: string, range: number[]) => ({ transform: [{ perspective: 900 }, { rotateY: v.interpolate({ inputRange: range, outputRange: [from, to], extrapolate: 'clamp' }) }] })
  const card = { width: 240, height: 340, borderRadius: 24, borderWidth: 6, alignItems: 'center', justifyContent: 'center', gap: 8 } as const
  return (
    <View style={{ width: 240, height: 340 }}>
      <Animated.View style={[card, { borderColor: color, backgroundColor: '#24104A', boxShadow: `0 0 ${special ? 60 : 24}px ${special ? 16 : 4}px ${color}`, opacity: v.interpolate({ inputRange: [0, 0.5, 0.51, 1], outputRange: [0, 0, 1, 1] }) }, turn('-90deg', '0deg', [0.5, 1])]}>
        <Image source={art} style={{ width: 170, height: 200 }} resizeMode="contain" />
        <Text style={[S.title, { fontSize: 22 }]}>{name}</Text>
        <Text style={[S.title, { color }]}>{reward.rarity}</Text>
        {reward.duplicate && <Text style={{ color: '#fff' }}>Duplicate: +{reward.fragments} fragments</Text>}
      </Animated.View>
      <Animated.View style={[card, { position: 'absolute', borderColor: GOLD, backgroundColor: '#6500E8', opacity: v.interpolate({ inputRange: [0, 0.5, 0.51, 1], outputRange: [1, 1, 0, 0] }) }, turn('0deg', '90deg', [0, 0.5])]}>
        <Image source={KNIGHT} tintColor={GOLD} style={{ width: 120, height: 160 }} resizeMode="contain" />
      </Animated.View>
    </View>
  )
}

type Props = {
  packs: PackType[]; loading: boolean; exit(): void
  opening?: { pack: PackType; rewards?: PackReward[] }; shown: number; setShown(n: number): void
  open(p: PackType): void; close(): void; art(id: string): number; name(id: string): string
}

export default function Packs({ packs, loading, exit, opening, shown, setShown, open, close, art, name }: Props) {
  useLang()
  const { width } = useWindowDimensions()
  const [settings, setSettings] = useState(false)
  const shake = useLoop(350), tear = useRef(new Animated.Value(0)).current, tearing = useRef(false)
  useEffect(() => { if (!opening) { tear.setValue(0); tearing.current = false } }, [opening])
  const rewards = opening?.rewards
  const next = () => {
    if (!rewards) return
    if (shown > 0) return setShown(shown + 1)
    if (tearing.current) return
    tearing.current = true
    Animated.timing(tear, { toValue: 1, duration: 450, useNativeDriver: true }).start(() => setShown(1))
  }
  const round = { width: 48, height: 48, borderRadius: 16, backgroundColor: '#2C0D63', borderWidth: 2, borderColor: AMBER, alignItems: 'center', justifyContent: 'center' } as const
  return (
    <View style={{ flex: 1, backgroundColor: BG }}>
      <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, flexDirection: 'row', flexWrap: 'wrap', overflow: 'hidden' }}>
        {Array.from({ length: 112 }, (_, i) => <View key={i} style={{ width: '12.5%', aspectRatio: 1, backgroundColor: (i + Math.floor(i / 8)) % 2 ? '#ffffff05' : 'transparent' }} />)}
      </View>
      <SafeAreaView style={{ flex: 1 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', padding: 10, backgroundColor: '#4B00AD', borderBottomWidth: 3, borderBottomColor: AMBER, borderBottomLeftRadius: 20, borderBottomRightRadius: 20 }}>
          <Pressable onPress={exit} accessibilityLabel="Back" style={round}><Text style={[S.title, { fontSize: 28, color: GOLD }]}>‹</Text></Pressable>
          <View style={{ flex: 1, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8 }}>
            <Image source={require('../assets/ui/crown.png')} style={{ width: 28, height: 28 }} />
            <Text style={[S.title, { fontSize: 26 }]}>{tr('Packs')}</Text>
          </View>
          <Pressable onPress={() => setSettings(true)} accessibilityLabel={tr('Settings')} style={round}><Text style={{ fontSize: 24, color: GOLD }}>⚙</Text></Pressable>
        </View>
        <ScrollView contentContainerStyle={{ padding: 14, paddingBottom: 32, gap: 16, width: '100%', maxWidth: 560, alignSelf: 'center' }}>
          {loading ? <Loading /> : [...packs].sort((a, b) => Number(b.tier === 'free') - Number(a.tier === 'free')).map((p) => (
            <Panel key={p.id} pack={p} stacked={width < 360} onOpen={() => ask(`Open ${p.name}?`, p.price ? `This costs ${p.price} ${p.price_currency}.` : 'This pack is free.', () => open(p))} />
          ))}
        </ScrollView>
      </SafeAreaView>
      <Modal visible={settings} transparent animationType="slide" onRequestClose={() => setSettings(false)}>
        <SafeAreaView style={{ flex: 1, backgroundColor: '#07030FEE' }}>
          <ScrollView contentContainerStyle={{ padding: 14, gap: 12 }}>
            <Settings signedIn />
            <Gold label="Close" onPress={() => setSettings(false)} />
          </ScrollView>
        </SafeAreaView>
      </Modal>
      <Modal visible={!!opening} transparent animationType="fade" onRequestClose={() => rewards && close()}>
        {opening && <SafeAreaView style={{ flex: 1, backgroundColor: '#0C0320F7' }}>
          <Pressable onPress={next} style={{ flex: 1, justifyContent: 'center', alignItems: 'center', gap: 20, padding: 20 }}>
            {!rewards || shown === 0 ? <>
              <Animated.View style={{ opacity: tear.interpolate({ inputRange: [0, 0.6, 1], outputRange: [1, 1, 0] }), transform: [{ scale: tear.interpolate({ inputRange: [0, 1], outputRange: [1, 1.7] }) }, { rotate: wave(shake, '-5deg', '5deg') as unknown as string }] }}>
                <Art source={packArt(opening.pack)} glow={look(opening.pack).glow} size={240} gold={opening.pack.tier === 'premium'} />
              </Animated.View>
              <Text style={S.title}>{rewards ? 'Tap to open' : 'Opening…'}</Text>
            </> : shown <= rewards.length ? <>
              <Flip key={shown} reward={rewards[shown - 1]} art={art(rewards[shown - 1].piece)} name={name(rewards[shown - 1].piece)} />
              <Text style={S.title}>{shown} / {rewards.length}. Tap to continue</Text>
            </> : <>
              <Text style={[S.title, { fontSize: 26, color: GOLD }]}>Your rewards</Text>
              <ScrollView style={{ flexGrow: 0, alignSelf: 'stretch' }} contentContainerStyle={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 10 }}>
                {rewards.map((x, i) => <View key={i} style={{ width: 100, padding: 6, borderRadius: 14, borderWidth: 3, borderColor: rarity(x.rarity), backgroundColor: '#24104A', alignItems: 'center' }}>
                  <Image source={art(x.piece)} style={{ width: 70, height: 90 }} resizeMode="contain" />
                  <Text numberOfLines={1} style={[S.title, { fontSize: 13 }]}>{name(x.piece)}</Text>
                  {x.duplicate && <Text style={{ color: GOLD, fontSize: 12 }}>+{x.fragments} fragments</Text>}
                </View>)}
              </ScrollView>
              <Gold label="Continue" onPress={close} />
            </>}
          </Pressable>
        </SafeAreaView>}
      </Modal>
    </View>
  )
}
