import { useSyncExternalStore } from 'react'
import { Modal, View } from 'react-native'
import { Text } from './text'
import { Pop } from './game'
import { C, S } from './theme'
import { Btn } from './ui'

type Tone = 'win' | 'error' | 'info'
type Item = { title: string; message: string; tone: Tone; yes?(): void }
let queue: Item[] = []
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((f) => f())
export function popup(title: string, message = '', tone: Tone = 'info') { queue = [...queue, { title, message, tone }]; emit() }
export function ask(title: string, message: string, yes: () => void) { queue = [...queue, { title, message, tone: 'info', yes }]; emit() }
const close = () => { queue = queue.slice(1); emit() }
const LOOK = { win: ['🏆', '#FFD15C'], error: ['⚠️', '#D9455F'], info: ['♟', '#A56BFF'] }

export function Popups() {
  const item = useSyncExternalStore((f) => { listeners.add(f); return () => { listeners.delete(f) } }, () => queue[0])
  if (!item) return null
  const [icon, color] = LOOK[item.tone]
  return (
    <Modal visible transparent animationType="fade" onRequestClose={close}>
      <View style={{ flex: 1, backgroundColor: '#07030FDD', justifyContent: 'center', alignItems: 'center', padding: 24 }}>
        <Pop key={item.title + item.message}>
          <View style={[S.panel, { width: 300, backgroundColor: C.panel, borderColor: color, borderWidth: 4, alignItems: 'center', gap: 12, padding: 20 }]}>
            <Text style={{ fontSize: 56 }}>{icon}</Text>
            <Text style={[S.title, { fontSize: 24, color }]}>{item.title}</Text>
            {!!item.message && <Text style={[S.title, { fontSize: 15, fontWeight: '600' }]}>{item.message}</Text>}
            {item.yes
              ? <View style={{ flexDirection: 'row', gap: 10 }}><Btn quiet label="No" onPress={close} /><Btn label="Yes" onPress={() => { close(); item.yes!() }} /></View>
              : <Btn label={item.tone === 'win' ? 'Collect' : 'OK'} onPress={close} />}
          </View>
        </Pop>
      </View>
    </Modal>
  )
}
