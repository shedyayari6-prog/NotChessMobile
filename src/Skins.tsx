import { useEffect, useState } from 'react'
import { Image, View } from 'react-native'
import { Text } from './text'
import { ART } from './art'
import { Screen, rarity } from './game'
import { ask, popup } from './popup'
import { buyCosmetic, equipCosmetic, loadCosmetics, loadEquippedSkins, loadOwnedCosmetics, type Cosmetic } from './services/economy'
import { skinImage } from './useSkins'
import { SPECIAL } from './specialArt'
import { S } from './theme'
import { Btn } from './ui'

export default function Skins({ exit }: { exit(): void }) {
  const [all, setAll] = useState<Cosmetic[]>([])
  const [owned, setOwned] = useState<string[]>([])
  const [on, setOn] = useState<Record<string, string>>({})
  const [loading, setLoading] = useState(true)
  const load = async () => {
    const [c, o, e] = await Promise.all([loadCosmetics(), loadOwnedCosmetics(), loadEquippedSkins()])
    setAll(c.filter((x) => x.active || o.includes(x.id))); setOwned(o); setOn(e as Record<string, string>)
  }
  const run = (job: () => Promise<unknown>) => job().catch((e) => popup('Something went wrong', e.message, 'error')).finally(() => setLoading(false))
  useEffect(() => { run(load) }, [])
  return (
    <Screen title="Skins" exit={exit} loading={loading}>
      {all.map((c: any) => {
        const have = owned.includes(c.id), target = c.target_piece ?? '*', used = on[target] === c.id
        const fallback = (SPECIAL as Record<string, number>)[target] ?? (ART.w as Record<string, number>)[target] ?? ART.w.k
        return (
          <View key={c.id} style={[S.panel, { alignItems: 'center', gap: 8, borderColor: rarity(c.rarity) }]}>
            <View style={{ padding: 8, borderRadius: 70, backgroundColor: c.palette?.w.fill ?? 'transparent' }}>
              <Image source={skinImage(c.image_url) ?? fallback} style={{ width: 110, height: 110 }} resizeMode="contain" />
            </View>
            <Text style={S.title}>{c.name}</Text>
            <Text style={[S.title, { fontSize: 13, color: rarity(c.rarity) }]}>{c.rarity}</Text>
            {have
              ? <Btn quiet={used} label={used ? 'Unequip' : 'Equip'} onPress={() => run(async () => { await equipCosmetic(used ? null : c.id, target); await load() })} />
              : c.unlock_method && c.unlock_method !== 'shop' && c.unlock_method !== 'purchase'
                ? <Text style={[S.title, { fontSize: 13 }]}>🔒 Unlock: {String(c.unlock_method).replace(/_/g, ' ')}</Text>
                : <Btn label={`Buy: ${c.price} ${c.price_currency}`} onPress={() => ask('Buy this skin?', `${c.name} for ${c.price} ${c.price_currency}`, () => run(async () => { await buyCosmetic(c.id); await load(); popup('New skin!', c.name, 'win') }))} />}
          </View>
        )
      })}
    </Screen>
  )
}
