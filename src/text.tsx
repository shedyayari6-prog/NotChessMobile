import { createContext, useContext, type ReactNode } from 'react'
import { StyleSheet, Text as BaseText, TextInput as BaseInput, type TextInputProps, type TextProps, type TextStyle } from 'react-native'
import { LuckiestGuy_400Regular } from '@expo-google-fonts/luckiest-guy/400Regular'
import { Nunito_600SemiBold } from '@expo-google-fonts/nunito/600SemiBold'
import { Nunito_800ExtraBold } from '@expo-google-fonts/nunito/800ExtraBold'

/** The only place fonts are configured. */
export const fontFiles = { LuckiestGuy_400Regular, Nunito_600SemiBold, Nunito_800ExtraBold }
export const FONT = { game: 'LuckiestGuy_400Regular', body: 'Nunito_600SemiBold', strong: 'Nunito_800ExtraBold' }

// Arabic, Hebrew, Indic, Thai and CJK: neither font has these glyphs, so keep the system font
const UNSUPPORTED = /[\u0590-\u08FF\u0900-\u0E7F\u3040-\u30FF\u3400-\u9FFF\uAC00-\uD7AF\uFB50-\uFDFF\uFE70-\uFEFF]/
const CYRILLIC_GREEK = /[\u0370-\u04FF]/ // Nunito covers Cyrillic; Luckiest Guy does not
const plain = (c: ReactNode): string => (typeof c === 'string' || typeof c === 'number' ? String(c) : Array.isArray(c) ? c.map(plain).join('') : '')

function pick(text: string, s: TextStyle): string | undefined {
  if (s.fontFamily || UNSUPPORTED.test(text)) return
  const weight = s.fontWeight === 'bold' ? 700 : Number(s.fontWeight ?? 400) || 400
  const numeric = /^[\d\s.,:/+%x×-]+$/.test(text)
  if (numeric) return FONT.strong
  const heading = (weight >= 800 || (s.fontSize ?? 14) >= 20) && text.length <= 48
  if (heading && !CYRILLIC_GREEK.test(text)) return FONT.game
  return weight >= 700 ? FONT.strong : FONT.body
}

const Nested = createContext(false)

export function Text({ style, children, ...props }: TextProps) {
  const nested = useContext(Nested)
  const s = (StyleSheet.flatten(style) ?? {}) as TextStyle
  // a nested span with no size or weight of its own inherits its parent's font
  const family = nested && !s.fontWeight && !s.fontSize ? undefined : pick(plain(children), s)
  return (
    <Nested.Provider value>
      {/* Android drops a custom font if a weight is also applied, so reset it */}
      <BaseText {...props} style={family ? [style, { fontFamily: family, fontWeight: 'normal' }] : style}>{children}</BaseText>
    </Nested.Provider>
  )
}

export function TextInput({ style, ...props }: TextInputProps) {
  const typed = UNSUPPORTED.test(`${props.value ?? ''}${props.placeholder ?? ''}`)
  return <BaseInput {...props} style={typed ? style : [style, { fontFamily: FONT.body, fontWeight: 'normal' }]} />
}
