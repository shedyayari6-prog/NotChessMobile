import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Animated, Easing, ImageBackground, ScrollView, View, type ScrollViewInstance } from 'react-native'
import { Text } from './text'
import { Pressable } from './tap'
import { SafeAreaView } from 'react-native-safe-area-context'
import { C, S, lip } from './theme'

export const RARITY: Record<string, string> = { common: '#8FA3BF', rare: '#2F8CFF', epic: '#B14BFF', legendary: '#FFB52E' }
export const rarity = (r: string) => RARITY[r.toLowerCase()] ?? C.violet

export function Screen({ title, exit, loading, background, children }: { title: string; background?: number; exit(): void; loading?: boolean; children: ReactNode }) {
  return (
    <ImageBackground source={background ?? require('../assets/ui/army-bg.jpg')} resizeMode="cover" style={{ flex: 1, backgroundColor: C.bg }}>
    <SafeAreaView style={{ flex: 1, backgroundColor: '#170D2D99' }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', margin: 8, padding: 8, borderRadius: 18, borderWidth: 2, borderColor: C.gold, backgroundColor: C.panel, ...lip('#A96A25', 6) }}>
        <Pressable onPress={exit} accessibilityLabel="Back" style={{ width: 44, height: 44, borderRadius: 14, borderWidth: 2, borderColor: C.gold, backgroundColor: C.purple, alignItems: 'center', justifyContent: 'center', ...lip('#170D2D') }}><Text style={[S.title, { fontSize: 24 }]}>‹</Text></Pressable>
        <Text style={[S.title, { flex: 1, fontSize: 22, marginRight: 44 }]}>{title}</Text>
      </View>
      <ScrollView contentContainerStyle={{ padding: 14, gap: 12, width: '100%', maxWidth: 560, alignSelf: 'center' }} keyboardShouldPersistTaps="handled">{loading ? <Loading /> : children}</ScrollView>
    </SafeAreaView>
    </ImageBackground>
  )
}

export const Bar = ({ value, color = '#43D9FF' }: { value: number; color?: string }) => (
  <View style={{ height: 16, borderRadius: 8, backgroundColor: '#0B0717', borderWidth: 2, borderColor: C.dark, overflow: 'hidden' }}>
    <View style={{ width: `${Math.max(0, Math.min(1, value || 0)) * 100}%`, height: '100%', backgroundColor: color }} />
  </View>
)

/** Looping 0 to 1 driver for spins, pulses and shakes */
export function useLoop(ms: number, delay = 0) {
  const v = useRef(new Animated.Value(0)).current
  useEffect(() => {
    const a = Animated.loop(Animated.sequence([Animated.delay(delay), Animated.timing(v, { toValue: 1, duration: ms, easing: Easing.linear, useNativeDriver: true })]))
    a.start()
    return () => a.stop()
  }, [ms, delay])
  return v
}

export function Pop({ children }: { children: ReactNode }) {
  const v = useRef(new Animated.Value(0)).current
  useEffect(() => { Animated.spring(v, { toValue: 1, friction: 5, useNativeDriver: true }).start() }, [])
  return <Animated.View style={{ alignItems: 'center', transform: [{ scale: v }] }}>{children}</Animated.View>
}

/** 14x14 boards use the full width and stretch down the free height. Zoom makes squares wider and pans sideways. */
export function BigBoard({ size, whole, children }: { size: number; whole: boolean; children(w: number, h: number): ReactNode }) {
  const [box, setBox] = useState({ w: 0, h: 0 })
  const scroll = useRef<ScrollViewInstance>(null)
  const h = Math.min(box.h, box.w * 1.85) / size
  const w = whole ? box.w / size : Math.max(box.w / size, h)
  const centre = () => scroll.current?.scrollTo({ x: Math.max(0, (w * size - box.w) / 2), animated: false })
  useEffect(() => { centre() }, [w])
  return (
    <View style={{ flex: 1, justifyContent: 'center' }} onLayout={(e) => setBox({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
      {w > 0 && <ScrollView ref={scroll} horizontal onContentSizeChange={centre} contentContainerStyle={{ minWidth: box.w, justifyContent: 'center', alignItems: 'center' }}>
        <View style={{ width: w * size, height: h * size }}>{children(w, h)}</View>
      </ScrollView>}
    </View>
  )
}

export function Loading({ label = 'Loading…' }: { label?: string }) {
  const turn = useLoop(900)
  return (
    <View style={{ alignItems: 'center', justifyContent: 'center', gap: 16, padding: 40 }}>
      <Animated.View style={{ width: 72, height: 72, borderRadius: 36, borderWidth: 8, borderColor: C.deep, borderTopColor: C.gold, transform: [{ rotate: turn.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) }] }} />
      <Text style={S.title}>{label}</Text>
    </View>
  )
}
