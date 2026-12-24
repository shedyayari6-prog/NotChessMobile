import { useEffect, useRef } from 'react'
import { Animated } from 'react-native'

export default function Intro({ done }: { done(): void }) {
  const v = useRef(new Animated.Value(0)).current
  useEffect(() => {
    const fade = (toValue: number) => Animated.timing(v, { toValue, duration: 500, useNativeDriver: true })
    Animated.sequence([fade(1), Animated.delay(1200), fade(0)]).start(done)
  }, [])
  return (
    <Animated.View style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' }}>
      <Animated.Image source={require('../assets/onlynotdev.png')} resizeMode="contain" style={{ width: '75%', height: 300, opacity: v }} />
    </Animated.View>
  )
}
