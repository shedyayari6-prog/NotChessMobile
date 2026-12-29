import AsyncStorage from '@react-native-async-storage/async-storage'
import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio'
import { useEffect, useState, useSyncExternalStore } from 'react'
import { AppState, Modal, View } from 'react-native'
import { Text } from './text'
import { Pressable } from './tap'
import { S } from './theme'
import { Btn } from './ui'

const KEY = 'notchess.music'
let state = { on: true, volume: 0.6, games: 0, ready: false, active: true }
let player: AudioPlayer | undefined
const listeners = new Set<() => void>()

function update(next: Partial<typeof state>) {
  state = { ...state, ...next }
  if (player) {
    player.volume = state.volume
    if (state.ready && state.active && state.on && !state.games) player.play()
    else player.pause()
  }
  listeners.forEach((f) => f())
}
const save = (next: { on?: boolean; volume?: number }) => {
  update(next)
  AsyncStorage.setItem(KEY, JSON.stringify({ on: state.on, volume: state.volume })).catch(() => {})
}

/** Call once at the app root; `ready` is true when loading has finished */
export function useMenuMusic(ready: boolean) {
  useEffect(() => {
    setAudioModeAsync({ playsInSilentMode: false, shouldPlayInBackground: false }).catch(() => {})
    player = createAudioPlayer(require('../assets/audio/menu.mp3'))
    player.loop = true
    AsyncStorage.getItem(KEY).then((v) => update(v ? JSON.parse(v) : {})).catch(() => update({}))
    const sub = AppState.addEventListener('change', (s) => update({ active: s === 'active' }))
    return () => { sub.remove(); player?.remove(); player = undefined }
  }, [])
  useEffect(() => { update({ ready }) }, [ready])
}

/** Any screen with a board calls this: music stops while it is open */
export function useGameSilence() {
  useEffect(() => {
    update({ games: state.games + 1 })
    return () => update({ games: state.games - 1 })
  }, [])
}

export function MusicButton() {
  const { on, volume, games } = useSyncExternalStore((f) => { listeners.add(f); return () => { listeners.delete(f) } }, () => state)
  const [open, setOpen] = useState(false)
  if (games) return null
  const step = (d: number) => save({ on: true, volume: Math.round(Math.max(0.1, Math.min(1, volume + d)) * 10) / 10 })
  return (
    <>
      {/* a modal, so the panel is never clipped by the row the button sits in */}
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable onPress={() => setOpen(false)} accessibilityLabel="Close music settings" style={{ flex: 1, backgroundColor: '#07030FAA', alignItems: 'center', justifyContent: 'center' }}>
          <Pressable style={[S.panel, S.goldRim, { width: 250, gap: 10 }]}>
            <Text style={S.title}>Music {on ? `${Math.round(volume * 100)}%` : 'off'}</Text>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Btn quiet label="−" onPress={() => step(-0.1)} />
              <Btn quiet label="+" onPress={() => step(0.1)} />
            </View>
            <Btn label={on ? 'Stop music' : 'Play music'} onPress={() => save({ on: !on })} />
          </Pressable>
        </Pressable>
      </Modal>
      <Pressable onPress={() => setOpen(true)} accessibilityRole="button" accessibilityLabel="Music settings" style={[S.goldRim, { width: 48, height: 48, borderRadius: 24, backgroundColor: '#3B1C74', alignItems: 'center', justifyContent: 'center' }]}>
        <Text style={{ fontSize: 22 }}>{on ? '🎵' : '🔇'}</Text>
      </Pressable>
    </>
  )
}
