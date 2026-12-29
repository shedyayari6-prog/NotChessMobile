// Arcane Arena tokens
export const C = {
  bg: '#170D2D', panel: '#32165F', deep: '#241047', purple: '#7435CF', violet: '#A56BFF', glow: '#C5A1FF',
  gold: '#FFD45A', text: '#FFF0D0', muted: '#B9A9D5', light: '#D8CBEA', dark: '#57416F',
  select: '#E9BD66', last: '#A995D1', move: '#A56BFF', capture: '#B8246B', ability: '#FF8A3D',
}

// Game-UI kit: hard bottom lips and gold rims give the chunky, pressable look
export const lip = (color: string, depth = 5) => ({ borderBottomWidth: depth, borderBottomColor: color })
export const S = {
  title: { color: '#fff', fontSize: 18, fontWeight: '900', textAlign: 'center', textShadowColor: '#07030F', textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 1 },
  panel: { backgroundColor: '#32165FF2', borderRadius: 18, borderWidth: 2, borderColor: '#A96A25', ...lip('#0E0620', 6), boxShadow: '0 6px 12px #0008, inset 0 2px 0 #ffffff22', padding: 12 },
  goldRim: { borderWidth: 3, borderColor: C.gold, ...lip('#A96A25', 7) },
  field: { backgroundColor: '#170D2D', color: C.text, borderRadius: 14, borderWidth: 2, borderColor: '#A96A25', padding: 14, fontSize: 16 },
} as const
