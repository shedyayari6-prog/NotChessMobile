import type { Session } from '@supabase/supabase-js'
import { useState } from 'react'
import { FlatList, Image, Modal, View } from 'react-native'
import { Text, TextInput } from './text'
import { Pressable } from './tap'
import { SafeAreaView } from 'react-native-safe-area-context'
import { COUNTRIES, flag } from './data/countries'
import { supabase } from './lib/supabase'
import Login from './Login'
import { ask, popup } from './popup'
import { rankName, type Competitive, type Position } from './services/competitive'
import Settings from './Settings'
import { C, S } from './theme'
import { Btn, tr, useLang } from './ui'

export interface Player { username: string; level: number; experience: number }

type Props = { session: Session | null; player?: Player; stats?: Competitive; position?: Position | null; play(): void; leaderboard(): void; refresh(): void }

export default function Profile({ session, player, stats, position, play, leaderboard, refresh }: Props) {
  useLang()
  const [picking, setPicking] = useState(false)
  const [search, setSearch] = useState('')
  const [settings, setSettings] = useState(false)
  const [login, setLogin] = useState(false)
  // kept on the account itself, so it follows the player to any device
  const country = COUNTRIES.find((c) => c.code === session?.user.user_metadata.country)

  const choose = async (code: string) => {
    setPicking(false); setSearch('')
    const res = await supabase?.auth.updateUser({ data: { country: code } })
    if (res?.error) popup('Something went wrong', res.error.message, 'error')
  }
  const tile = (label: string, value: string | number | undefined, onPress?: () => void) => (
    <Pressable onPress={onPress} disabled={!onPress} accessibilityRole={onPress ? 'button' : undefined} style={[S.panel, { flex: 1, alignItems: 'center', gap: 4 }, onPress && S.goldRim]}>
      <Text numberOfLines={1} adjustsFontSizeToFit style={[S.title, { fontSize: 24, color: C.gold }]}>{value ?? '–'}</Text>
      <Text style={{ color: C.muted, fontWeight: '700', textAlign: 'center' }}>{tr(label)}</Text>
    </Pressable>
  )

  return (
    <>
      <View style={[S.panel, S.goldRim, { alignItems: 'center', gap: 8, padding: 18 }]}>
        <Image source={require('../assets/pieces/ivory/king.png')} style={{ width: 96, height: 96 }} resizeMode="contain" />
        <Text numberOfLines={1} style={[S.title, { fontSize: 26 }]}>{session ? player?.username ?? '…' : tr('Guest')}</Text>
        {!!player && <Text style={{ color: C.light }}>{tr('Level')} {player.level}, {player.experience} XP</Text>}
        {session && <Pressable onPress={() => setPicking(true)} accessibilityRole="button" style={[S.field, { paddingVertical: 8 }]}>
          <Text style={{ color: C.text, fontSize: 16, fontWeight: '700' }}>{country ? `${flag(country.code)}  ${country.name}` : `🌍  ${tr('Choose your country')}`}</Text>
        </Pressable>}
      </View>

      {session && <>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          {tile('Score', stats?.rating)}
          {tile('Games', stats?.stats.total)}
          {tile('Leaderboard rank', position ? `#${position.pos}` : undefined, leaderboard)}
        </View>
        {!!stats && <Text style={[S.title, { fontSize: 15 }]}>{rankName(stats.rank)}: {stats.stats.wins} {tr('wins')}, {stats.stats.losses} {tr('losses')}, {stats.stats.draws} {tr('draws')}</Text>}
      </>}

      <Pressable onPress={play} accessibilityRole="button" style={({ pressed }) => [S.goldRim, { borderRadius: 22, backgroundColor: '#8B5428', paddingVertical: 20, transform: [{ scale: pressed ? 0.96 : 1 }] }]}>
        <Text style={[S.title, { fontSize: 32 }]}>{tr('Play')}</Text>
      </Pressable>

      {!session && (login ? <Login /> : <Btn quiet label="Log in" onPress={() => setLogin(true)} />)}
      <Btn quiet label="Settings" onPress={() => setSettings(!settings)} />
      {settings && <Settings signedIn={Boolean(session)} />}
      {session && <>
        <Btn quiet label="Refresh" onPress={refresh} />
        <Btn quiet label="Sign out" onPress={() => ask('Sign out?', 'You will need to log in again.', () => { supabase?.auth.signOut() })} />
      </>}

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
