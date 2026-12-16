import { useEffect, useRef, useState } from 'react'
import { useDisplayState } from './useDisplayState'
import DisplayView from './DisplayView'

// A 16:9 "virtual screen" is rendered at full size then scaled down with a
// CSS transform, so DisplayView's rem-based font sizing stays proportional
// to the preview instead of looking tiny/huge relative to it. The scale
// follows the container (ResizeObserver): the preview fills whatever space
// the layout gives it, letterboxed to 16:9 and centred.
const VIRTUAL_WIDTH = 1920
const VIRTUAL_HEIGHT = 1080

export default function ControlPreview() {
  const displayState = useDisplayState()
  const containerRef = useRef(null)
  const [scale, setScale] = useState(0)

  useEffect(() => {
    const container = containerRef.current
    if (!container) return
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect
      setScale(Math.max(0, Math.min(width / VIRTUAL_WIDTH, height / VIRTUAL_HEIGHT)))
    })
    observer.observe(container)
    return () => observer.disconnect()
  }, [])

  return (
    <div ref={containerRef} className="ctl-preview">
      <div
        className="ctl-preview__screen"
        style={{ width: VIRTUAL_WIDTH * scale, height: VIRTUAL_HEIGHT * scale }}
      >
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: VIRTUAL_WIDTH,
            height: VIRTUAL_HEIGHT,
            transform: `scale(${scale})`,
            transformOrigin: 'top left',
            visibility: scale > 0 ? 'visible' : 'hidden',
          }}
        >
          <DisplayView {...displayState} />
        </div>
      </div>
    </div>
  )
}
