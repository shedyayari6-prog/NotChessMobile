import { useEffect, useRef } from 'react'
import { Animated, Image, ImageBackground, ScrollView, useWindowDimensions, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { MAX_SPECIALS, SLOT_CLASSES } from './army/rules'
import { CATALOG, type CatalogPiece } from './data/catalog'
import { Loading, useLoop } from './game'
import { popup } from './popup'
import { Pressable } from './tap'
import { Text, TextInput } from './text'
import { tr, useLang } from './ui'

const GOLD = '#FFC52E', PANEL = '#1E0A3CE6'
const banner = { backgroundColor: '#5A14B8', borderWidth: 2, borderColor: GOLD, borderRadius: 16 } as const

/** Pops in from small each time it is mounted, so a key change animates a new piece. */
function Pop({ source, big }: { source: number; big?: boolean }) {
  const v = useRef(new Animated.Value(0.4)).current
  useEffect(() => { Animated.spring(v, { toValue: 1, friction: 4, useNativeDriver: true }).start() }, [])
  return <Animated.Image source={source} resizeMode="contain" style={{ width: '100%', height: '100%', transform: [{ scale: big ? Animated.multiply(v, 1.08) : v }] }} />
}

type Props = {
  loading: boolean; exit(): void; title: string; setTitle(v: string): void
  slots: string[]; slot?: number; setSlot(i: number): void; choices: CatalogPiece[]
  place(id: string): void; remove(id: string): void; save(): void
  art(id: string): number; name(id: string): string
}

export default function Army({ loading, exit, title, setTitle, slots, slot, setSlot, choices, place, remove, save, art, name }: Props) {
  useLang()
  const { width } = useWindowDimensions()
  const loop = useLoop(3200)
  const cell = (Math.min(width, 560) - 24 - 8) / 8
  const round = { ...banner, width: 46, height: 46, alignItems: 'center', justifyContent: 'center' } as const
  const info = () => popup('Army rules', `Tap a square, then a piece. Each square takes one kind of piece. An army has 16 pieces, one King and at most ${MAX_SPECIALS} special pieces, with no special used twice.`)
  return (
    <ImageBackground source={require('../assets/ui/army-bg.jpg')} resizeMode="cover" style={{ flex: 1, backgroundColor: '#16082D' }}>
      <View pointerEvents="none" style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, backgroundColor: '#16052E40' }} />
      {[0.08, 0.25, 0.46, 0.63, 0.8, 0.92].map((x, i) => (
        <Animated.View key={i} pointerEvents="none" style={{ position: 'absolute', left: width * x, top: `${18 + ((i * 29) % 70)}%`, width: 5, height: 5, borderRadius: 3, backgroundColor: i % 2 ? GOLD : '#E0AAFF', opacity: 0.7, transform: [{ translateY: loop.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, i % 2 ? -22 : 18, 0] }) }] }} />
      ))}
      <SafeAreaView style={{ flex: 1, width: '100%', maxWidth: 560, alignSelf: 'center', paddingHorizontal: 12, gap: 8 }}>
        <View style={{ ...banner, flexDirection: 'row', alignItems: 'center', gap: 8, padding: 6, marginTop: 6 }}>
          <Pressable onPress={exit} accessibilityLabel="Back" style={round}><Text style={{ color: '#fff', fontSize: 28, fontWeight: '900' }}>‹</Text></Pressable>
          <Text numberOfLines={1} adjustsFontSizeToFit style={{ flex: 1, textAlign: 'center', color: '#fff', fontSize: 28, fontWeight: '900', textShadowColor: '#1A0033', textShadowOffset: { width: 0, height: 3 }, textShadowRadius: 1 }}>{tr('Army builder').toUpperCase()}</Text>
          <Pressable onPress={info} accessibilityLabel="Army rules" style={round}><Text style={{ color: GOLD, fontSize: 24, fontWeight: '900' }}>i</Text></Pressable>
        </View>
        {loading ? <Loading /> : <>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 14, borderRadius: 16, borderWidth: 2, borderColor: '#B98A3E', backgroundColor: PANEL, boxShadow: '0 0 12px #8E24E8' }}>
            <TextInput value={title} onChangeText={setTitle} accessibilityLabel="Army name" style={{ flex: 1, color: '#fff', fontSize: 17, paddingVertical: 9 }} />
            <Text style={{ color: GOLD, fontSize: 20 }}>✎</Text>
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', padding: 2, borderWidth: 2, borderColor: GOLD, borderRadius: 10, backgroundColor: PANEL }}>
            {slots.map((id, i) => (
              <Pressable key={i} onPress={() => setSlot(i)} accessibilityLabel={name(id)} accessibilityState={{ selected: slot === i }} style={{ width: cell, height: cell * 1.55, padding: 1, borderWidth: 2, borderRadius: 6, borderColor: slot === i ? GOLD : 'transparent', backgroundColor: slot === i ? '#C98A16' : (i + Math.floor(i / 8)) % 2 ? '#4B1C8C' : '#8B4FD0', boxShadow: slot === i ? `0 0 14px 3px ${GOLD}` : undefined, zIndex: slot === i ? 1 : 0 }}>
                <Pop key={`${id}${slot === i}`} source={art(id)} big={slot === i} />
              </Pressable>
            ))}
          </View>
          <Text style={{ color: '#fff', textAlign: 'center', fontSize: 14 }}>{slot === undefined ? 'Tap a square to choose its piece.' : 'Choose a piece'}</Text>
          <ScrollView style={{ flex: 1 }} contentContainerStyle={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingBottom: 8 }}>
            {choices.map((p) => {
              const here = slot !== undefined && slots[slot] === p.id, used = p.isSpecial && slots.includes(p.id)
              return (
                <View key={p.id} style={{ width: '100%' }}>
                  <Pressable onPress={() => place(p.id)} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 8, borderRadius: 16, borderWidth: 1.5, borderColor: here ? GOLD : '#8E24E8', backgroundColor: PANEL, transform: [{ scale: pressed ? 0.96 : 1 }] })}>
                    <Image source={art(p.id)} style={{ width: 54, height: 70 }} resizeMode="contain" />
                    <View style={{ flex: 1, paddingRight: used ? 34 : 0 }}>
                      <Text style={{ color: '#fff', fontSize: 19, fontWeight: '900' }}>{p.name}</Text>
                      <Text numberOfLines={2} style={{ color: '#D9C2FF', fontSize: 13 }}>{p.abilityText || p.description}</Text>
                    </View>
                  </Pressable>
                  {used && <Pressable onPress={() => remove(p.id)} accessibilityLabel={`Remove ${p.name}`} hitSlop={10} style={{ position: 'absolute', right: 10, top: 10, width: 30, height: 30, borderRadius: 15, backgroundColor: '#B3264A', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#fff', fontSize: 18, fontWeight: '900' }}>×</Text></Pressable>}
                </View>
              )
            })}
          </ScrollView>
          <Pressable onPress={save} accessibilityRole="button" style={({ pressed }) => ({ marginBottom: 8, minHeight: 58, borderRadius: 18, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', backgroundColor: '#F5B12E', borderWidth: 2, borderColor: '#FFF0A3', borderBottomWidth: pressed ? 2 : 7, borderBottomColor: '#8A5200', transform: [{ scale: pressed ? 0.95 : 1 }] })}>
            <Animated.View pointerEvents="none" style={{ position: 'absolute', left: 0, top: -12, bottom: -12, width: 34, backgroundColor: '#fff', opacity: 0.35, transform: [{ translateX: loop.interpolate({ inputRange: [0, 0.6, 1], outputRange: [-60, width, width] }) }, { rotate: '20deg' }] }} />
            <Text numberOfLines={1} adjustsFontSizeToFit style={{ color: '#3A1C00', fontSize: 21, fontWeight: '900', paddingHorizontal: 12 }}>SAVE AS NEW ARMY</Text>
          </Pressable>
        </>}
      </SafeAreaView>
    </ImageBackground>
  )
}
