import { useRef, useState } from 'react'
import { Modal, ScrollView, View } from 'react-native'
import { Text } from './text'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Art, Gold } from './Packs'
import { supabase } from './lib/supabase'
import { Pressable } from './tap'
import { S } from './theme'

// id and amount must match the shop_bundles table; the server decides what is granted
const BUNDLES = [
  ['gold_510', 510, 'gold', require('../assets/ui/shop-gold-510.png')],
  ['gold_1020', 1020, 'gold', require('../assets/ui/shop-gold-1020.png')],
  ['gold_2060', 2060, 'gold', require('../assets/ui/shop-gold-2060.png')],
  ['gems_160', 160, 'gems', require('../assets/ui/shop-gems-160.png')],
  ['gems_500', 500, 'gems', require('../assets/ui/shop-gems-500.png')],
  ['gems_1020', 1020, 'gems', require('../assets/ui/shop-gems-1020.png')],
] as const

export default function Shop({ open, close, onBought }: { open?: 'gold' | 'gems'; close(): void; onBought(w: Record<string, number>): void }) {
  const [note, setNote] = useState('')
  const busy = useRef(false)
  const keys = useRef<Record<string, string>>({})
  const claim = async (id: string, label: string) => {
    if (busy.current || !supabase) return
    busy.current = true
    setNote('Please wait…')
    const key = (keys.current[id] ??= 'xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replace(/x/g, () => Math.floor(Math.random() * 16).toString(16)))
    const { data, error } = await supabase.rpc('claim_shop_bundle', { p_id: id, p_key: key })
    if (error) setNote(`Could not add: ${error.message}`)
    else { delete keys.current[id]; onBought(data); setNote(`${label} added!`) }
    busy.current = false
  }
  return (
    <Modal visible={!!open} animationType="slide" onRequestClose={close}>
    <SafeAreaView style={{ flex: 1, backgroundColor: '#16082D' }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', padding: 12, backgroundColor: '#4B00AD' }}>
        <Pressable onPress={close} accessibilityLabel="Back" hitSlop={12}><Text style={[S.title, { fontSize: 30, width: 40 }]}>‹</Text></Pressable>
        <Text style={[S.title, { flex: 1, fontSize: 24, marginRight: 40 }]}>Shop</Text>
      </View>
      {!!note && <Text accessibilityLiveRegion="polite" style={[S.title, { fontSize: 15, padding: 8, color: '#FFD700' }]}>{note}</Text>}
      <ScrollView contentContainerStyle={{ padding: 14, gap: 16, paddingBottom: 32 }}>
        {[...BUNDLES].sort((a, b) => Number(b[2] === open) - Number(a[2] === open)).map(([id, amount, kind, art]) => {
          const gold = kind === 'gold', label = `${amount} ${gold ? 'Gold' : 'Diamonds'}`
          return (
            <View key={id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14, borderRadius: 24, borderWidth: 3, borderColor: gold ? '#F5B82E' : '#A020F0', backgroundColor: '#2C0D63', overflow: 'hidden' }}>
              <Art source={art} glow={gold ? '#FFB52E' : '#A020F0'} size={140} plain />
              <View style={{ flex: 1, gap: 8, alignItems: 'center' }}>
                <Text style={[S.title, { fontSize: 22 }]}>{label}</Text>
                <Text style={[S.title, { fontSize: 24, color: '#FFD700' }]}>FREE</Text>
                <Gold label="Get" onPress={() => claim(id, label)} />
              </View>
            </View>
          )
        })}
      </ScrollView>
    </SafeAreaView>
    </Modal>
  )
}
