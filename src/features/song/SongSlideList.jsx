import { comboLabel } from '../../lib/shortcuts'
import { shortcutChar } from './parseSong'
import './SongSlideList.css'

// The open song as a list of slides: the title slide, then each section's
// header (label + shortcut) followed by one item per lyric line. Clicking an
// item puts it live; the live slide is highlighted (unless the display is
// cleared). Parser warnings for the file are shown on top.
export default function SongSlideList({ song, activeIndex, cleared = false, onSelectSlide }) {
  if (!song) return null

  const groups = []
  song.slides.forEach((slide, index) => {
    const last = groups[groups.length - 1]
    if (last && last.sectionId === slide.sectionId) last.items.push({ slide, index })
    else groups.push({ sectionId: slide.sectionId, items: [{ slide, index }] })
  })
  const sectionsById = new Map(song.sections.map((section) => [section.id, section]))

  return (
    <div className="song-slide-list">
      {song.warnings.length > 0 && (
        <ul className="song-slide-list__warnings" aria-label={`Problems in ${song.fileName}`}>
          {song.warnings.map((warning) => (
            <li key={warning}>{warning}</li>
          ))}
        </ul>
      )}

      {groups.map((group) => {
        const section = group.sectionId ? sectionsById.get(group.sectionId) : null
        return (
          <section key={group.sectionId ?? 'title'} className="song-slide-list__group">
            <header className="song-slide-list__header">
              <span>{section ? section.label : 'Title'}</span>
              {section?.shortcut?.key && (
                <kbd className="song-slide-list__key" title={comboLabel(section.shortcut)}>
                  {shortcutChar(section.shortcut)}
                </kbd>
              )}
            </header>
            {group.items.map(({ slide, index }) => {
              const live = index === activeIndex && !cleared
              return (
                <button
                  key={index}
                  type="button"
                  className="song-slide-list__item"
                  data-live={live || undefined}
                  data-kind={slide.kind}
                  aria-current={live ? 'true' : undefined}
                  onClick={() => onSelectSlide(index)}
                >
                  <span className="song-slide-list__text">{slide.text}</span>
                  {live && <span className="ctl-live-tag">Live</span>}
                </button>
              )
            })}
          </section>
        )
      })}
    </div>
  )
}
