import { useState } from 'react'
import { ActivityIndicator, Image, View } from 'react-native'
import { Text, TextInput } from './text'
import { Pressable } from './tap'
import { supabase } from './lib/supabase'
import { C, S } from './theme'
import { Btn, tr, useLang } from './ui'

export default function Login({ reason, done }: { reason?: string; done?(): void }) {
  useLang()
  const [register, setRegister] = useState(false)
  const [f, setF] = useState({ username: '', email: '', password: '' })
  const [show, setShow] = useState(false)
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState<{ text: string; ok?: boolean }>()

  const run = async (job: () => Promise<void>) => {
    if (busy) return
    setBusy(true); setNote(undefined)
    try {
      if (!supabase) throw new Error('Add your Supabase values to .env, then restart.')
      await job()
    } catch (e) { setNote({ text: (e as Error).message }) }
    setBusy(false)
  }
  const submit = () => run(async () => {
    const email = f.email.trim(), password = f.password, username = f.username.trim().toLowerCase()
    if (!email || !password) throw new Error('Enter your email and password.')
    if (register) {
      if (!/^[a-z0-9_]{3,20}$/.test(username)) throw new Error('Username: 3 to 20 letters, numbers or _.')
      const free = await supabase!.rpc('username_available', { name: username })
      if (free.error) throw free.error
      if (!free.data) throw new Error('That username is taken.')
    }
    const { data, error } = register
      ? await supabase!.auth.signUp({ email, password, options: { data: { username } } })
      : await supabase!.auth.signInWithPassword({ email, password })
    if (error) throw error
    if (data.session) done?.()
    else setNote({ text: 'Account created. Check your email to confirm it, then log in.', ok: true })
  })
  const reset = () => run(async () => {
    if (!f.email.trim()) throw new Error('Type your email first.')
    const { error } = await supabase!.auth.resetPasswordForEmail(f.email.trim())
    if (error) throw error
    setNote({ text: 'Password reset email sent.', ok: true })
  })

  const field = (key: keyof typeof f, icon: string, placeholder: string) => (
    <View style={[S.field, { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 0 }]}>
      <Text style={{ fontSize: 18 }}>{icon}</Text>
      <TextInput style={{ flex: 1, color: C.text, fontSize: 16, paddingVertical: 14 }} placeholder={placeholder} placeholderTextColor={C.muted}
        autoCapitalize="none" autoCorrect={false} keyboardType={key === 'email' ? 'email-address' : 'default'} autoComplete={key}
        secureTextEntry={key === 'password' && !show} value={f[key]} onChangeText={(v) => setF({ ...f, [key]: v })} onSubmitEditing={key === 'password' ? submit : undefined} />
      {key === 'password' && <Pressable onPress={() => setShow(!show)} hitSlop={10}><Text style={{ color: C.gold, fontWeight: '800' }}>{show ? 'Hide' : 'Show'}</Text></Pressable>}
    </View>
  )

  return (
    <View style={[S.panel, S.goldRim, { gap: 12, padding: 18 }]}>
      <Image source={require('../assets/ui/logo.png')} style={{ width: 130, height: 130, alignSelf: 'center' }} resizeMode="contain" />
      <Text style={[S.title, { fontSize: 24 }]}>{register ? 'Join the battle' : 'Welcome back'}</Text>
      <Text style={[S.title, { fontSize: 14, color: C.muted, fontWeight: '600' }]}>{reason ?? 'Keep your armies, rank and rewards.'}</Text>
      <View style={{ flexDirection: 'row', backgroundColor: '#0B0717', borderRadius: 14, padding: 4 }}>
        {[false, true].map((r) => (
          <Pressable key={String(r)} onPress={() => { setRegister(r); setNote(undefined) }} accessibilityRole="tab" accessibilityState={{ selected: register === r }} style={{ flex: 1, paddingVertical: 10, borderRadius: 11, backgroundColor: register === r ? C.purple : 'transparent' }}>
            <Text style={[S.title, { fontSize: 14, color: register === r ? '#fff' : C.muted }]}>{tr(r ? 'Create account' : 'Log in')}</Text>
          </Pressable>
        ))}
      </View>
      {register && field('username', '👤', 'Username')}
      {field('email', '✉️', 'Email')}
      {field('password', '🔒', 'Password')}
      {!!note && <Text accessibilityLiveRegion="polite" style={{ color: note.ok ? '#6BE58A' : '#FF9AA9', textAlign: 'center', fontWeight: '700' }}>{note.text}</Text>}
      {busy ? <ActivityIndicator size="large" color={C.gold} /> : <Btn label={register ? 'Create account' : 'Log in'} onPress={submit} />}
      {!register && <Pressable onPress={reset}><Text style={{ color: C.glow, textAlign: 'center', fontWeight: '700' }}>Forgot password?</Text></Pressable>}
    </View>
  )
}
