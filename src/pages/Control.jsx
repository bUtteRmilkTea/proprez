import { useEffect, useRef, useState } from 'react'
import { send } from '../lib/channel'
import { useSongs } from '../features/song/useSongs'
import SongSettings from '../features/song/SongSettings'
import SongSlideList from '../features/song/SongSlideList'
import { useSlides } from '../features/slides/useSlides'
import { usePptxImport } from '../features/slides/usePptxImport'
import SlidesSettings from '../features/slides/SlidesSettings'
import SlidesList from '../features/slides/SlidesList'
import { useMedia } from '../features/media/useMedia'
import MediaSettings from '../features/media/MediaSettings'
import MediaList from '../features/media/MediaList'
import { useGlobalShortcuts } from '../features/shortcuts/useGlobalShortcuts'
import ControlPreview from '../features/display/ControlPreview'
import { useDisplaySettings } from '../features/display/useDisplaySettings'
import { useDisplaySync } from '../features/display/useDisplaySync'
import ConfirmDialog from '../components/ConfirmDialog'
import ShortcutsHelp from '../components/ShortcutsHelp'
import './Control.css'

const MODES = [
  { id: 'song', label: 'Song', key: 'Ctrl+1' },
  { id: 'slides', label: 'Slides', key: 'Ctrl+2' },
  { id: 'media', label: 'Media', key: 'Ctrl+3' },
]

function clampStep(index, direction, length) {
  if (length === 0) return null
  if (index === null) return 0
  return Math.min(length - 1, Math.max(0, index + direction))
}

export default function Control() {
  const [mode, setMode] = useState('song')
  const [confirmClearOpen, setConfirmClearOpen] = useState(false)

  const songs = useSongs({ enabled: mode === 'song' })
  const slides = useSlides({ enabled: mode === 'slides' })
  const pptx = usePptxImport()
  const media = useMedia({ enabled: mode === 'media' })
  const settings = useDisplaySettings()

  function handleModeChange(next) {
    setMode(next)
    send({ type: 'setMode', mode: next })
  }

  function handleNavigate(direction) {
    if (mode === 'song') {
      songs.navigate(direction)
    } else if (mode === 'slides') {
      const next = clampStep(slides.activeIndex, direction, slides.slides.length)
      if (next !== null) slides.setActiveIndex(next)
    } else if (mode === 'media') {
      const next = clampStep(media.activeIndex, direction, media.items.length)
      if (next !== null) media.setActiveIndex(next)
    }
  }

  useGlobalShortcuts({
    enabled: true,
    onModeChange: handleModeChange,
    songs: songs.songs,
    openSongId: songs.openSongId,
    onSelectSong: songs.selectSong,
    onNavigate: handleNavigate,
  })

  const activeSongSlide = songs.activeSlide
  useEffect(() => {
    if (mode === 'song' && activeSongSlide) {
      send({ type: 'showText', text: activeSongSlide.text })
    }
  }, [mode, activeSongSlide, songs.activationNonce])

  const activeSlide = slides.activeSlide
  useEffect(() => {
    if (mode === 'slides' && activeSlide) {
      send({ type: 'showImage', src: activeSlide.url })
    }
  }, [mode, activeSlide, slides.activationNonce])

  const activeMediaItem = media.activeItem
  useEffect(() => {
    if (mode === 'media' && activeMediaItem) {
      send({ type: 'showMedia', mediaId: activeMediaItem.id, mediaType: activeMediaItem.type })
    }
  }, [mode, activeMediaItem, media.activationNonce])

  const { cleared } = useDisplaySync({
    mode,
    background: settings.background,
    backgroundMode: settings.backgroundMode,
    videoId: settings.videoId,
    theme: settings.theme,
    fontSize: settings.fontSize,
  })

  // Keep the live item visible in the sidebar as it changes (keyboard
  // navigation can move it off-screen).
  const sidebarRef = useRef(null)
  const liveIndex =
    mode === 'song' ? songs.activeSlideIndex : mode === 'slides' ? slides.activeIndex : media.activeIndex
  const liveKey = `${mode}:${songs.openSongId}:${liveIndex}:${cleared}`
  useEffect(() => {
    const live = sidebarRef.current?.querySelector('[aria-current="true"]')
    if (!live) return
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    live.scrollIntoView({ block: 'nearest', behavior: reduceMotion ? 'auto' : 'smooth' })
  }, [liveKey])

  const openSong = songs.openSong
  const modeLabel = MODES.find((m) => m.id === mode).label

  return (
    <div className="ctl">
      <div className="ctl-main">
        <section className="ctl-stage" aria-label="Audience display preview">
          <ControlPreview />
          <span className="ctl-stage__status" data-cleared={cleared || undefined}>
            {cleared ? 'Screen cleared' : 'Live'}
          </span>
        </section>

        <div className="ctl-modebar">
          <div className="ctl-segmented" role="radiogroup" aria-label="Mode">
            {MODES.map(({ id, label, key }) => (
              <label key={id} className="ctl-segmented__option" title={`${label} mode (${key})`}>
                <input
                  type="radio"
                  name="mode"
                  value={id}
                  checked={mode === id}
                  onChange={() => handleModeChange(id)}
                />
                <span>
                  {label}
                  <kbd>{key}</kbd>
                </span>
              </label>
            ))}
          </div>
          <div className="ctl-modebar__actions">
            <ShortcutsHelp />
            <button
              type="button"
              className="ctl-button"
              onClick={() => setConfirmClearOpen(true)}
            >
              Clear screen
            </button>
          </div>
        </div>

        <section className="ctl-settings" aria-label={`${modeLabel} settings`}>
          {mode === 'song' && (
            <SongSettings
              songs={songs.songs}
              openSong={openSong}
              onSelectSong={songs.selectSong}
              onSelectSection={songs.selectSection}
              settings={settings}
            />
          )}
          {mode === 'slides' && (
            <SlidesSettings
              slideCount={slides.slides.length}
              onLoadFiles={slides.loadFiles}
              onLoadPptx={(file) => pptx.importPptx(file, slides.loadRenderedSlides)}
              pptxStatus={pptx.status}
              pptxProgress={pptx.progress}
              pptxError={pptx.error}
            />
          )}
          {mode === 'media' && (
            <MediaSettings itemCount={media.items.length} onLoadFiles={media.loadFiles} />
          )}
        </section>
      </div>

      <aside className="ctl-sidebar" aria-label={`${modeLabel} content`}>
        <header className="ctl-sidebar__header">
          {mode === 'song' && openSong ? (
            <>
              <h1 className="ctl-sidebar__title">{openSong.title}</h1>
              {openSong.artist && <p className="ctl-sidebar__subtitle">{openSong.artist}</p>}
            </>
          ) : (
            <>
              <h1 className="ctl-sidebar__title">{modeLabel}</h1>
              <p className="ctl-sidebar__subtitle">
                {mode === 'song' && 'No song open'}
                {mode === 'slides' && `${slides.slides.length} slide${slides.slides.length === 1 ? '' : 's'}`}
                {mode === 'media' && `${media.items.length} item${media.items.length === 1 ? '' : 's'}`}
              </p>
            </>
          )}
        </header>
        <div ref={sidebarRef} className="ctl-sidebar__body">
          {mode === 'song' &&
            (openSong ? (
              <SongSlideList
                song={openSong}
                activeIndex={songs.activeSlideIndex}
                cleared={cleared}
                onSelectSlide={(index) => songs.selectSlide(openSong.id, index)}
              />
            ) : (
              <p className="ctl-empty">
                No songs found. Add <code>.txt</code> files to the <code>songs/</code> folder.
              </p>
            ))}
          {mode === 'slides' && (
            <SlidesList
              slides={slides.slides}
              activeIndex={slides.activeIndex}
              cleared={cleared}
              onSelect={slides.setActiveIndex}
            />
          )}
          {mode === 'media' && (
            <MediaList
              items={media.items}
              activeIndex={media.activeIndex}
              cleared={cleared}
              onSelect={media.setActiveIndex}
              onUpdateShortcut={media.updateItemShortcut}
            />
          )}
        </div>
      </aside>

      <ConfirmDialog
        open={confirmClearOpen}
        title="Clear the audience screen?"
        message="The audience display goes black until you show something again."
        confirmLabel="Clear screen"
        onCancel={() => setConfirmClearOpen(false)}
        onConfirm={() => {
          send({ type: 'clear' })
          setConfirmClearOpen(false)
        }}
      />
    </div>
  )
}
