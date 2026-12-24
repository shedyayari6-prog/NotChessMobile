// Arcane Arena tokens
export const C = {
  bg: '#100B20', panel: '#19112D', deep: '#251644', purple: '#7038C7', violet: '#A56BFF', glow: '#C5A1FF',
  gold: '#E9BD66', text: '#F2ECFF', muted: '#B9A9D5', light: '#D8CBEA', dark: '#57416F',
  select: '#E9BD66', last: '#A995D1', move: '#A56BFF', capture: '#B8246B', ability: '#FF8A3D',
}

// Game-UI kit: hard bottom lips and gold rims give the chunky, pressable look
export const lip = (color: string, depth = 5) => ({ borderBottomWidth: depth, borderBottomColor: color })
export const S = {
  title: { color: '#fff', fontSize: 18, fontWeight: '900', textAlign: 'center', textShadowColor: '#07030F', textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 1 },
  panel: { backgroundColor: '#1F1538EE', borderRadius: 18, borderWidth: 2, borderColor: '#4A2F80', ...lip('#0A0614'), padding: 12 },
  goldRim: { borderWidth: 2, borderColor: C.gold, ...lip('#8A5A17', 6) },
  field: { backgroundColor: '#0B0717', color: C.text, borderRadius: 14, borderWidth: 2, borderColor: C.dark, padding: 14, fontSize: 16 },
} as const
