import { useEffect, useState } from 'react'
import { loadCosmetics, loadEquippedSkins } from './services/economy'
import type { EquippedVisuals } from './skins/types'

export const skinImage = (url?: string | null) => {
  if (!url) return undefined
  const uri = url.startsWith('http') ? url : process.env.EXPO_PUBLIC_WEB_ORIGIN && process.env.EXPO_PUBLIC_WEB_ORIGIN + url
  return uri ? { uri } : undefined
}

/** The signed-in player's equipped skins; empty when signed out or offline */
export function useMySkins() {
  const [skins, setSkins] = useState<EquippedVisuals>({})
  useEffect(() => {
    Promise.all([loadCosmetics(), loadEquippedSkins()]).then(([all, on]) => setSkins(Object.fromEntries(Object.entries(on).flatMap(([target, id]) => {
      const c: any = all.find((x) => x.id === id)
      return c ? [[target, { id: c.id, name: c.name, imageUrl: c.image_url, palette: c.palette }]] : []
    })))).catch(() => {})
  }, [])
  return skins
}
