import { Asset } from 'expo-asset'
import { useEffect, useState } from 'react'
import { Image, View } from 'react-native'
import { Text } from './text'
import { Bar } from './game'
import { C, S } from './theme'

// every picture the game draws; add new art here
const ART = [
  require('../assets/boards/arcane_arena.jpg'),
  require('../assets/boards/celestial_palace.jpg'),
  require('../assets/boards/classic_board.jpg'),
  require('../assets/boards/crystal_realm.jpg'),
  require('../assets/boards/dragons_lair.jpg'),
  require('../assets/boards/nature_grove.jpg'),
  require('../assets/boards/shadow_realm.jpg'),
  require('../assets/boards/void_dimension.jpg'),
  require('../assets/pieces/ivory/bishop.png'),
  require('../assets/pieces/ivory/king.png'),
  require('../assets/pieces/ivory/knight.png'),
  require('../assets/pieces/ivory/pawn.png'),
  require('../assets/pieces/ivory/queen.png'),
  require('../assets/pieces/ivory/rook.png'),
  require('../assets/pieces/obsidian/bishop.png'),
  require('../assets/pieces/obsidian/king.png'),
  require('../assets/pieces/obsidian/knight.png'),
  require('../assets/pieces/obsidian/pawn.png'),
  require('../assets/pieces/obsidian/queen.png'),
  require('../assets/pieces/obsidian/rook.png'),
  require('../assets/pieces/special/bomber.png'),
  require('../assets/pieces/special/dragon.png'),
  require('../assets/pieces/special/guardian.png'),
  require('../assets/pieces/special/iceHorse.png'),
  require('../assets/pieces/special/iceMage.png'),
  require('../assets/pieces/special/phoenix.png'),
  require('../assets/pieces/special/sacreficer.png'),
  require('../assets/pieces/special/shadowHorse.png'),
  require('../assets/pieces/special/teleporter.png'),
  require('../assets/pieces/special/wizard.png'),
  require('../assets/ui/bot-card.webp'),
  require('../assets/ui/casual-card.webp'),
  require('../assets/ui/coins.png'),
  require('../assets/ui/golden-king-cut.png'),
  require('../assets/ui/common.png'),
  require('../assets/ui/four-bots-card.jpg'),
  require('../assets/ui/four-card.webp'),
  require('../assets/ui/fragments.png'),
  require('../assets/ui/gems.png'),
  require('../assets/ui/golden-king.jpg'),
  require('../assets/ui/legendary.png'),
  require('../assets/ui/logo.png'),
  require('../assets/ui/main_menu_background.png'),
  require('../assets/ui/pass.png'),
  require('../assets/ui/rank-bronze.png'),
  require('../assets/ui/rank-diamond.png'),
  require('../assets/ui/rank-gold.png'),
  require('../assets/ui/rank-master.png'),
  require('../assets/ui/rank-silver.png'),
  require('../assets/ui/ranked-card.webp'),
  require('../assets/ui/scroll-bottom.png'),
  require('../assets/ui/scroll-mid.png'),
  require('../assets/ui/scroll-top.png'),
  require('../assets/ui/wood-table.jpg'),
  require('../assets/ui/wood.png'),
]

export default function Preload({ done }: { done(): void }) {
  const [count, setCount] = useState(0)
  useEffect(() => {
    let live = true
    Promise.all(ART.map((art) => Asset.loadAsync(art).catch(() => {}).then(() => live && setCount((n) => n + 1))))
    // never trap the player on this screen if a file stalls
    const limit = setTimeout(done, 15000)
    return () => { live = false; clearTimeout(limit) }
  }, [])
  useEffect(() => {
    if (count < ART.length) return
    const t = setTimeout(done, 250)
    return () => clearTimeout(t)
  }, [count])
  return (
    <View style={{ flex: 1, backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center', gap: 18, padding: 32 }}>
      <Image source={require('../assets/ui/logo.png')} style={{ width: 220, height: 220 }} resizeMode="contain" />
      <View style={{ width: '100%', maxWidth: 360 }}><Bar value={count / ART.length} color={C.gold} /></View>
      <Text style={S.title}>{Math.round((count / ART.length) * 100)}%</Text>
    </View>
  )
}
