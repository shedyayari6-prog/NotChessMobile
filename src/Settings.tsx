import { useState } from 'react'
import { Image, Switch, View } from 'react-native'
import { Text, TextInput } from './text'
import { Pressable } from './tap'
import { BOARDS } from './lib/boards'
import { updateSettings, useSettings, type Settings as Prefs } from './lib/settings'
import { supabase } from './lib/supabase'
import { C } from './theme'
import { Btn, setLang, tr, useLang } from './ui'

export default function Settings({ signedIn }: { signedIn: boolean }) {
  const s = useSettings()
  const lang = useLang()
  const [password, setPassword] = useState('')
  const [note, setNote] = useState('')
  const title = (t: string) => <Text style={{ color: C.gold, fontSize: 17, fontWeight: '700' }}>{tr(t)}</Text>
  const change = async () => {
    if (password.length < 8) return setNote('Use at least 8 characters.')
    const { error } = await supabase!.auth.updateUser({ password })
    setNote(error ? error.message : 'Password changed.')
    if (!error) setPassword('')
  }
  return (
    <View style={{ gap: 14, backgroundColor: C.panel, borderRadius: 18, padding: 16 }}>
      {title('Settings')}
      {title('Language')}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        {([['en', 'English'], ['fr', 'Français'], ['ar', 'العربية']] as const).map(([k, label]) => <Btn key={k} quiet={lang !== k} label={label} onPress={() => setLang(k)} />)}
      </View>
      {([['autoQueen', 'Always promote to queen']] as const).map(([key, label]) => (
        <View key={key} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <Text style={{ color: C.text, flex: 1 }}>{tr(label)}</Text>
          <Switch value={s[key]} onValueChange={(v) => updateSettings({ [key]: v })} trackColor={{ true: C.purple, false: C.deep }} thumbColor={C.glow} />
        </View>
      ))}
      {title('Board theme')}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 12 }}>
        {(Object.keys(BOARDS) as Prefs['boardTheme'][]).map((id) => (
          <Pressable key={id} onPress={() => updateSettings({ boardTheme: id })} style={{ width: '47%', borderRadius: 12, overflow: 'hidden', borderWidth: 3, borderColor: s.boardTheme === id ? C.gold : C.deep }}>
            <Image source={BOARDS[id].art} style={{ width: '100%', height: 90 }} resizeMode="cover" />
            <Text style={{ color: C.text, textAlign: 'center', padding: 6 }}>{BOARDS[id].name}</Text>
          </Pressable>
        ))}
      </View>
      {signedIn && <>
        {title('Change password')}
        <TextInput value={password} onChangeText={setPassword} secureTextEntry placeholder={tr('New password')} style={{ backgroundColor: 'white', borderRadius: 12, padding: 14 }} />
        <Btn label="Change password" onPress={change} />
        {!!note && <Text style={{ color: C.text }}>{note}</Text>}
      </>}
    </View>
  )
}
