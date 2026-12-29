import { useEffect, useRef } from 'react'
import { Vibration } from 'react-native'
import { clack } from './tap'

// iOS ignores the durations and only honours the number of pulses
const PATTERN = { turn: 60, ate: [0, 90], lost: [0, 120, 90, 120], check: [0, 250, 100, 250, 100, 250] }

/** One buzz per position change. Leave `me` out when players share the phone. */
export function useBuzz<T>(pieces: T[], turn: T, check: boolean, me?: T, over = false) {
  const prev = useRef<{ turn: T; pieces: T[] }>(undefined)
  const key = `${String(turn)}|${pieces.join()}|${check}`
  useEffect(() => {
    const was = prev.current
    prev.current = { turn, pieces }
    const count = (list: T[], mine: boolean) => list.filter((c) => (c === me) === mine).length
    const myTurn = !over && (me === undefined || turn === me)
    if (!was) {
      if (myTurn && me !== undefined) Vibration.vibrate(PATTERN.turn)
      return
    }
    // every move in every mode sounds like a button press
    if (was.pieces.length !== pieces.length || was.turn !== turn) clack()
    const fewer = pieces.length < was.pieces.length
    const lost = me !== undefined && count(pieces, true) < count(was.pieces, true)
    const ate = me === undefined ? fewer : was.turn === me && count(pieces, false) < count(was.pieces, false)
    const kind = check && myTurn ? 'check' : lost ? 'lost' : ate ? 'ate' : myTurn && was.turn !== turn ? 'turn' : undefined
    if (kind) Vibration.vibrate(PATTERN[kind])
  }, [key])
}
