import { useEffect, useReducer, useRef } from 'react'
import { onMessage, send } from '../../lib/channel'
import { INITIAL_DISPLAY_STATE, displayReducer } from './useDisplayState'

// Control is the single source of truth for what /display shows. Display
// tabs (and Control's own preview) only receive incremental messages, so a
// tab that reloads or opens late - or a /display left over from an earlier
// Control session - would otherwise keep stale or default state. This hook:
// - broadcasts a full snapshot once when Control mounts, and
// - answers every `requestState` (sent by useDisplayState on mount) with one.
//
// `settings` (mode, background, theme, ...) come straight from Control's
// state. The live content and the cleared flag come from a mirror of every
// message Control has broadcast, run through the same reducer /display uses:
// that is exactly what /display is showing, which can differ from what is
// merely selected (e.g. switching songs doesn't change /display until a
// slide goes live). Returns `{ cleared, showingDefault }` from that mirror.
export function useDisplaySync(settings) {
  const [live, dispatch] = useReducer(displayReducer, INITIAL_DISPLAY_STATE)
  useEffect(() => onMessage(dispatch), [])

  const snapshot = {
    ...settings,
    cleared: live.cleared,
    showingDefault: live.showingDefault,
    content: {
      text: live.text,
      imageSrc: live.imageSrc,
      mediaId: live.mediaId,
      mediaType: live.mediaType,
    },
  }
  const snapshotRef = useRef(snapshot)
  useEffect(() => {
    snapshotRef.current = snapshot
  })

  useEffect(() => {
    const unsubscribe = onMessage((message) => {
      if (message.type === 'requestState') {
        send({ type: 'syncState', state: snapshotRef.current })
      }
    })
    send({ type: 'syncState', state: snapshotRef.current })
    return unsubscribe
  }, [])

  return { cleared: live.cleared, showingDefault: live.showingDefault }
}
