import type { Session } from '@supabase/supabase-js'
import { useState } from 'react'
import { Animated, FlatList, Image, Modal, View } from 'react-native'
import { Text, TextInput } from './text'
import { Pressable } from './tap'
import { SafeAreaView } from 'react-native-safe-area-context'
import { RANK_ART } from './Account'
import { COUNTRIES, flag } from './data/countries'
import { supabase } from './lib/supabase'
import { KING_URL } from './Rewards'
import { popup } from './popup'
import { rankName, rankProgress, type BoardRow, type Competitive, type Position } from './services/competitive'
import { Bar, useLoop } from './game'
import { C, S } from './theme'
import { Btn, tr, useLang } from './ui'

export interface Player { username: string; level: number; experience: number }

type Props = { session: Session | null; player?: Player; stats?: Competitive; position?: Position | null; board: BoardRow[]; open(mode: 'rank' | 'pass' | 'packs'): void }

export default function MainPage({ session, player, stats, position, board, open }: Props) {
  useLang()
  const [picking, setPicking] = useState(false)
  const [search, setSearch] = useState('')
  const [kingFailed, setKingFailed] = useState(false)
  // 0.6s of shaking, then 1.4s still: one shake every 2 seconds
  const rotate = useLoop(600, 1400).interpolate({ inputRange: [0, 0.2, 0.4, 0.6, 0.8, 1], outputRange: ['0deg', '-10deg', '10deg', '-7deg', '7deg', '0deg'] })
  // kept on the account itself, so it follows the player to any device
  const country = COUNTRIES.find((c) => c.code === session?.user.user_metadata.country)

  const choose = async (code: string) => {
    setPicking(false); setSearch('')
    const res = await supabase?.auth.updateUser({ data: { country: code } })
    if (res?.error) popup('Something went wrong', res.error.message, 'error')
  }
  const small = { color: C.muted, fontSize: 12, fontWeight: '700' as const }

  return (
    <>
      <View style={[S.panel, { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8 }]}>
        <Image source={require('../assets/pieces/ivory/king.png')} style={{ width: 36, height: 36 }} resizeMode="contain" />
        <View style={{ flex: 1 }}>
          <Text numberOfLines={1} style={{ color: C.text, fontSize: 15, fontWeight: '800' }}>{session ? player?.username ?? '…' : tr('Guest')}</Text>
          {!!player && <Text style={small}>{tr('Level')} {player.level}, {player.experience} XP</Text>}
        </View>
        {session && <Pressable onPress={() => setPicking(true)} accessibilityRole="button" hitSlop={10} style={{ maxWidth: '40%' }}>
          <Text numberOfLines={1} style={small}>{country ? `${flag(country.code)} ${country.name}` : `🌍 ${tr('Choose your country')}`}</Text>
        </Pressable>}
      </View>

      <Pressable onPress={() => open('rank')} accessibilityRole="button" style={[S.panel, S.goldRim, { gap: 8 }]}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Image source={RANK_ART[stats?.rank.tier ?? ''] ?? RANK_ART.Bronze} style={{ width: 76, height: 76 }} resizeMode="contain" />
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={[S.title, { textAlign: 'left', fontSize: 22 }]}>{stats ? rankName(stats.rank) : tr('Rank')}</Text>
            {stats ? <>
              <Text style={{ color: C.light }}>{tr('Score')} {stats.rating}, {tr('Games')} {stats.stats.total}</Text>
              <Text style={{ color: C.gold, fontWeight: '800' }}>{tr('Leaderboard rank')} {position ? `#${position.pos}` : '–'}</Text>
            </> : <Text style={{ color: C.muted }}>{session ? '…' : tr('Log in to climb the leaderboard.')}</Text>}
          </View>
        </View>
        {!!stats && <Bar value={rankProgress(stats.rating, stats.rank)} color={C.gold} />}
      </Pressable>

      {/* bare artwork, no panel or label; tapping still opens the screen */}
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {([['pass', 'NotPawn Pass', kingFailed ? require('../assets/ui/golden-king-cut.png') : { uri: KING_URL }], ['packs', 'Packs', require('../assets/ui/legendary.png')]] as const).map(([mode, label, art]) => (
          <Pressable key={mode} onPress={() => open(mode)} accessibilityRole="button" accessibilityLabel={tr(label)} style={{ flex: 1 }}>
            <Animated.Image source={art} onError={mode === 'pass' ? () => setKingFailed(true) : undefined} style={{ width: '100%', height: 130, transform: [{ rotate }] }} resizeMode="contain" />
          </Pressable>
        ))}
      </View>

      <View style={[S.panel, { gap: 6 }]}>
        <Text style={S.title}>{tr('Leaderboard')}</Text>
        {board.map((r) => (
          <View key={r.player_id} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, padding: 6, borderRadius: 10, backgroundColor: r.player_id === session?.user.id ? C.purple : 'transparent' }}>
            <Text style={{ width: 28, color: C.muted, fontWeight: '800' }}>{r.pos}</Text>
            {!!RANK_ART[r.tier] && <Image source={RANK_ART[r.tier]} style={{ width: 28, height: 28 }} resizeMode="contain" />}
            <Text numberOfLines={1} style={{ flex: 1, color: C.text, fontSize: 15 }}>{r.display_name || r.username}</Text>
            <Text style={{ color: C.gold, fontWeight: '800' }}>{r.rating}</Text>
          </View>
        ))}
        <Btn quiet label={session ? 'Full leaderboard' : 'Log in'} onPress={() => open('rank')} />
      </View>

      <Modal visible={picking} animationType="slide" onRequestClose={() => setPicking(false)}>
        <SafeAreaView style={{ flex: 1, backgroundColor: C.bg, padding: 16, gap: 12 }}>
          <Text style={[S.title, { fontSize: 22 }]}>{tr('Choose your country')}</Text>
          <TextInput value={search} onChangeText={setSearch} autoCorrect={false} placeholder={tr('Search')} placeholderTextColor={C.muted} style={S.field} />
          <FlatList
            data={COUNTRIES.filter((c) => c.name.toLowerCase().includes(search.trim().toLowerCase()))}
            keyExtractor={(c) => c.code}
            keyboardShouldPersistTaps="handled"
            renderItem={({ item }) => (
              <Pressable onPress={() => choose(item.code)} accessibilityRole="button" style={{ paddingVertical: 14, borderBottomWidth: 1, borderColor: C.deep }}>
                <Text style={{ color: item.code === country?.code ? C.gold : C.text, fontSize: 17 }}>{flag(item.code)}  {item.name}</Text>
              </Pressable>
            )}
          />
          <Btn quiet label="Cancel" onPress={() => { setPicking(false); setSearch('') }} />
        </SafeAreaView>
      </Modal>
    </>
  )
}
