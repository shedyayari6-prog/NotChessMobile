import { useEffect, useRef, type ReactNode } from 'react'
import { Animated, Image, ImageBackground, useWindowDimensions, View } from 'react-native'
import { useLoop } from './game'
import { Pressable } from './tap'
import { Text } from './text'

const GOLD = '#FFC52E'
const full = { position: 'absolute', top: 0, bottom: 0, left: 0, right: 0 } as const
const grad = (a: string, b: string) => ({ backgroundColor: b, experimental_backgroundImage: `linear-gradient(180deg, ${a}, ${b})` })
const outline = { color: '#FFF4D6', fontWeight: '900', textShadowColor: '#2A0E00', textShadowOffset: { width: 2, height: 3 }, textShadowRadius: 1 } as const

/** Energy rings over the castle and drifting motes. Mounted only while the menu is visible. */
function Magic() {
  const { width, height } = useWindowDimensions()
  const loop = useLoop(5200), turn = useLoop(9000)
  // the castle's position inside the 941x1672 artwork, mapped through resizeMode="cover"
  const k = Math.max(width / 941, height / 1672), cy = (height - 1672 * k) / 2 + 290 * k, rw = 600 * k
  const spin = turn.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] })
  return (
    <View pointerEvents="none" style={full}>
      {[1, 0.74].map((s, i) => (
        <View key={s} style={{ position: 'absolute', left: width / 2 - (rw * s) / 2, top: cy - (rw * s) / 2, width: rw * s, height: rw * s, transform: [{ rotate: i ? '8deg' : '-7deg' }, { scaleY: 0.26 }] }}>
          <Animated.View style={{ flex: 1, borderRadius: rw, borderWidth: 9, borderColor: 'transparent', borderTopColor: '#E58CFF', borderRightColor: '#B44BFF66', opacity: 0.85, transform: [{ rotate: spin }] }} />
        </View>
      ))}
      {[0.07, 0.2, 0.37, 0.58, 0.76, 0.91].map((x, i) => (
        <Animated.View key={x} style={{ position: 'absolute', left: width * x, top: height * (0.2 + ((i * 0.27) % 0.65)), width: 5, height: 5, borderRadius: 3, backgroundColor: i % 2 ? GOLD : '#E7B8FF', opacity: 0.8, transform: [{ translateY: loop.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, i % 2 ? -26 : 20, 0] }) }] }} />
      ))}
    </View>
  )
}

export function Backdrop({ active, children }: { active: boolean; children: ReactNode }) {
  return (
    <ImageBackground source={require('../assets/ui/army-bg.jpg')} resizeMode="cover" style={{ flex: 1, backgroundColor: '#16082D' }}>
      {active && <Magic />}
      {children}
    </ImageBackground>
  )
}

export function Logo() {
  const loop = useLoop(3600)
  return <Animated.Image source={require('../assets/ui/logo.png')} resizeMode="contain" style={{ width: '100%', height: 128, transform: [{ translateY: loop.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, -5, 0] }) }] }} />
}

export function Resource({ art, value, add, label }: { art: number; value: number; label: string; add?(): void }) {
  return (
    <View style={{ flex: 1, height: 40, marginLeft: 8, flexDirection: 'row', alignItems: 'center', borderRadius: 14, borderWidth: 2, borderBottomWidth: 4, borderColor: '#D99A28', boxShadow: '0 4px 8px #0009', ...grad('#4A1A86', '#17062F') }}>
      <Image source={art} style={{ width: 38, height: 38, marginLeft: -11 }} resizeMode="contain" />
      <Text numberOfLines={1} adjustsFontSizeToFit style={{ flex: 1, textAlign: 'center', color: '#fff', fontSize: 15, fontWeight: '900' }}>{value}</Text>
      {add && <Pressable onPress={add} accessibilityLabel={label} hitSlop={14} style={{ width: 20, height: 20, marginRight: 4, borderRadius: 7, borderWidth: 1, borderColor: '#FFF0A3', alignItems: 'center', justifyContent: 'center', ...grad('#FFD75A', '#B57610') }}><Text style={{ color: '#3A1C00', fontSize: 14, lineHeight: 16, fontWeight: '900' }}>+</Text></Pressable>}
    </View>
  )
}

export function WoodButton({ label, icon, pair, onPress }: { label: string; icon: number; pair?: boolean; onPress(): void }) {
  const loop = useLoop(4200)
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => ({ borderRadius: 20, padding: 4, borderBottomWidth: pressed ? 3 : 8, borderBottomColor: '#6B3D05', boxShadow: '0 6px 14px #000A, 0 0 12px #A020F0', transform: [{ scale: pressed ? 0.96 : 1 }], ...grad('#FFE58A', '#B87413') })}>
      <ImageBackground source={require('../assets/ui/wood.png')} resizeMode="cover" style={{ minHeight: 68, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 12, borderRadius: 15, overflow: 'hidden', borderWidth: 2, borderColor: '#4A2405' }}>
        <View pointerEvents="none" style={{ ...full, borderTopWidth: 3, borderTopColor: '#FFFFFF44', borderBottomWidth: 6, borderBottomColor: '#00000040' }} />
        <View style={{ width: 56, height: 58 }}>
          {pair && <Image source={icon} resizeMode="contain" style={{ position: 'absolute', width: 40, height: 56, left: 0, transform: [{ rotate: '-14deg' }] }} />}
          <Image source={icon} resizeMode="contain" style={pair ? { position: 'absolute', width: 40, height: 58, right: 0, transform: [{ rotate: '10deg' }] } : { width: 56, height: 58 }} />
        </View>
        <Text numberOfLines={1} adjustsFontSizeToFit style={{ flex: 1, fontSize: 24, ...outline }}>{label}</Text>
        <Text style={{ fontSize: 34, ...outline, color: GOLD }}>›</Text>
        <Animated.View pointerEvents="none" style={{ position: 'absolute', top: -20, bottom: -20, left: 0, width: 28, backgroundColor: '#FFF3B0', opacity: 0.28, transform: [{ translateX: loop.interpolate({ inputRange: [0, 0.3, 1], outputRange: [-70, 440, 440] }) }, { rotate: '20deg' }] }} />
      </ImageBackground>
    </Pressable>
  )
}

export function NavBar<T extends string>({ tabs, tab, art, label, onTab }: { tabs: readonly T[]; tab: T; art: Record<T, number>; label(t: T): string; onTab(t: T): void }) {
  const loop = useLoop(2200)
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', paddingHorizontal: 4, borderTopWidth: 3, borderColor: '#D99A28', ...grad('#3C1872', '#12042A') }}>
      {tabs.map((t) => {
        const on = tab === t
        return (
          <Pressable key={t} onPress={() => onTab(t)} accessibilityRole="tab" accessibilityState={{ selected: on }} style={[{ flex: on ? 1.4 : 1, height: on ? 86 : 66, alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 6 }, on && { marginTop: -20, borderRadius: 18, borderWidth: 3, borderBottomWidth: 6, borderColor: GOLD, boxShadow: `0 0 16px ${GOLD}`, ...grad('#B94CFF', '#5600C4') }]}>
            <Animated.Image source={art[t]} resizeMode="contain" style={{ width: on ? 52 : 34, height: on ? 52 : 34, opacity: on ? 1 : 0.75, transform: [{ translateY: on ? loop.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, -5, 0] }) : 0 }] }} />
            <Text numberOfLines={1} adjustsFontSizeToFit style={{ fontSize: on ? 14 : 11, ...outline }}>{label(t).toUpperCase()}</Text>
          </Pressable>
        )
      })}
    </View>
  )
}

/** Short fade and lift whenever it mounts; give it a key to replay on a tab change. */
export function Enter({ children }: { children: ReactNode }) {
  const v = useRef(new Animated.Value(0)).current
  useEffect(() => { Animated.timing(v, { toValue: 1, duration: 220, useNativeDriver: true }).start() }, [])
  return <Animated.View style={{ gap: 14, opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [14, 0] }) }] }}>{children}</Animated.View>
}
