import AsyncStorage from '@react-native-async-storage/async-storage'
import { useSyncExternalStore } from 'react'
import { BOARDS } from './boards'

export interface Settings { showLegalMoves: boolean; autoQueen: boolean; boardTheme: keyof typeof BOARDS }
const KEY = 'notchess.settings.v1'
let current: Settings = { showLegalMoves: true, autoQueen: false, boardTheme: 'arcane_arena' }
const listeners = new Set<() => void>()
const apply = (next: Settings) => { current = next; listeners.forEach((f) => f()) }
export const getSettings = () => current
export function updateSettings(change: Partial<Settings>) {
  apply({ ...current, ...change })
  AsyncStorage.setItem(KEY, JSON.stringify(current)).catch(() => {})
}
AsyncStorage.getItem(KEY).then((raw) => { if (!raw) return; const saved = { ...current, ...JSON.parse(raw) }; if (saved.boardTheme in BOARDS) apply(saved) }).catch(() => {})
export const useSettings = () => useSyncExternalStore((f) => { listeners.add(f); return () => { listeners.delete(f) } }, getSettings)
