import { C } from './theme'
import { FlatList, Image, View } from 'react-native'
import { Text } from './text'
import { Pressable } from './tap'
import { SafeAreaView } from 'react-native-safe-area-context'
import { ART } from './art'
import { CATALOG } from './data/catalog'
import { SPECIAL } from './specialArt'

const names = { king: 'k', queen: 'q', rook: 'r', bishop: 'b', knight: 'n', pawn: 'p' } as const
export default function Cards({ exit }: { exit(): void }) {
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
      <Pressable onPress={exit} style={{ padding: 16 }}><Text style={{ color: C.glow, fontSize: 18 }}>Back</Text></Pressable>
      <FlatList data={CATALOG} keyExtractor={(p) => p.id} contentContainerStyle={{ padding: 16, gap: 12 }} renderItem={({ item: p }) => (
        <View style={{ flexDirection: 'row', gap: 12, padding: 12, borderRadius: 14, backgroundColor: C.panel }}>
          <Image source={SPECIAL[p.id] ?? ART.w[names[p.id as keyof typeof names]]} style={{ width: 90, height: 120 }} resizeMode="contain" />
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={{ color: 'white', fontSize: 18, fontWeight: '700' }}>{p.name} ({p.rarity})</Text>
            <Text style={{ color: '#ddd' }}>{p.movement}</Text>
            {!!p.ability && <Text style={{ color: C.glow }}>{p.ability}: {p.abilityText}</Text>}
          </View>
        </View>
      )} />
    </SafeAreaView>
  )
}
