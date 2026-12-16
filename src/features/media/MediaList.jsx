import ShortcutRecorder from '../../components/ShortcutRecorder'

// Media mode's sidebar: every photo/video with its (editable) shortcut. The
// item on the audience display is marked live.
export default function MediaList({ items, activeIndex, cleared, onSelect, onUpdateShortcut }) {
  if (items.length === 0) {
    return (
      <p className="ctl-empty">
        No media yet. Choose photos or videos in the settings below the preview.
      </p>
    )
  }

  return (
    <ol className="ctl-thumbs">
      {items.map((item, index) => {
        const live = index === activeIndex && !cleared
        return (
          <li key={item.id} className="ctl-media-item">
            <button
              type="button"
              className="ctl-thumb"
              data-live={live || undefined}
              aria-current={live ? 'true' : undefined}
              onClick={() => onSelect(index)}
            >
              {item.type === 'video' ? (
                <video src={item.previewUrl} muted preload="metadata" className="ctl-thumb__image" />
              ) : (
                <img src={item.previewUrl} alt="" className="ctl-thumb__image" />
              )}
              <span className="ctl-thumb__meta">
                <span className="ctl-thumb__type">{item.type === 'video' ? 'Video' : 'Photo'}</span>
                <span className="ctl-thumb__name">{item.name}</span>
                {live && <span className="ctl-live-tag">Live</span>}
              </span>
            </button>
            <div className="ctl-media-item__shortcut">
              <span>Shortcut</span>
              <ShortcutRecorder
                combo={item.shortcut}
                onChange={(shortcut) => onUpdateShortcut(item.id, shortcut)}
              />
            </div>
          </li>
        )
      })}
    </ol>
  )
}
