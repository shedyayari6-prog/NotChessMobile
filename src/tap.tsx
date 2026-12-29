import { createAudioPlayer, type AudioPlayer } from 'expo-audio'
import { Pressable as Base, type PressableProps } from 'react-native'

let player: AudioPlayer | undefined
export function clack() {
  try {
    if (!player) { player = createAudioPlayer(require('../assets/audio/click.wav')); player.volume = 1 }
    player.seekTo(0).catch(() => {})
    player.play()
  } catch {} // a sound must never block the button
}

/** Pressable that clicks. Pass `silent` for things that are not buttons, such as board squares. */
export function Pressable({ silent, onPress, ...props }: PressableProps & { silent?: boolean }) {
  return <Base {...props} onPress={onPress && ((e) => { if (!silent) clack(); onPress(e) })} />
}
