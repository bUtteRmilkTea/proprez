import { useEffect, useRef } from 'react'
import { onMessage, send } from '../../lib/channel'

// Control is the single source of truth for what /display shows. Display
// tabs (and Control's own preview) only receive incremental messages, so a
// tab that reloads or opens late - or a /display left over from an earlier
// Control session - would otherwise keep stale or default state. This hook:
// - broadcasts a full snapshot once when Control mounts, and
// - answers every `requestState` (sent by useDisplayState on mount) with one.
export function useDisplaySync(snapshot) {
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
}
