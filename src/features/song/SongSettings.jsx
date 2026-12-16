import FilePicker from '../../components/FilePicker'
import { comboLabel } from '../../lib/shortcuts'
import { BACKGROUNDS } from '../background/backgrounds'
import { THEMES } from '../background/themes'
import { shortcutChar } from './parseSong'

// Song mode's "current content settings": which song, jump to a section,
// lyric size, and the background behind the lyrics.
export default function SongSettings({ songs, openSong, onSelectSong, onSelectSection, settings }) {
  const {
    background,
    backgroundMode,
    videoName,
    fontSize,
    theme,
    setBackground,
    setBackgroundMode,
    setFontSize,
    setTheme,
    pickVideoFile,
  } = settings

  return (
    <div className="ctl-settings__groups">
      <fieldset className="ctl-group ctl-group--wide">
        <legend className="ctl-group__title">Song</legend>
        {songs.length === 0 ? (
          <p className="ctl-empty">
            No songs found. Add <code>.txt</code> files to the <code>songs/</code> folder.
          </p>
        ) : (
          <>
            <select
              className="ctl-select"
              aria-label="Song"
              value={openSong?.id ?? ''}
              onChange={(event) => onSelectSong(event.target.value)}
            >
              {songs.map((song) => (
                <option key={song.id} value={song.id}>
                  {song.artist ? `${song.title} — ${song.artist}` : song.title}
                </option>
              ))}
            </select>
            {openSong && openSong.sections.length > 0 && (
              <div className="ctl-chips" role="group" aria-label="Jump to section">
                {openSong.sections.map((section) => (
                  <button
                    key={section.id}
                    type="button"
                    className="ctl-chip"
                    title={`Jump to ${section.label} (${comboLabel(section.shortcut)})`}
                    onClick={() => onSelectSection(openSong.id, section.id)}
                  >
                    <span>{section.label}</span>
                    {section.shortcut?.key && <kbd>{shortcutChar(section.shortcut)}</kbd>}
                  </button>
                ))}
              </div>
            )}
          </>
        )}
      </fieldset>

      <fieldset className="ctl-group">
        <legend className="ctl-group__title">Text size</legend>
        <div className="ctl-range">
          <input
            type="range"
            min={2}
            max={8}
            step={0.5}
            value={fontSize}
            aria-label="Lyric text size"
            onChange={(event) => setFontSize(Number(event.target.value))}
          />
          <output className="ctl-range__value">{fontSize.toFixed(1)}</output>
        </div>
      </fieldset>

      <fieldset className="ctl-group ctl-group--wide">
        <legend className="ctl-group__title">Background</legend>
        <div className="ctl-row">
          <div className="ctl-segmented ctl-segmented--small" role="radiogroup" aria-label="Background type">
            {[
              ['generated', 'Animated'],
              ['video', 'Video'],
            ].map(([value, label]) => (
              <label key={value} className="ctl-segmented__option">
                <input
                  type="radio"
                  name="background-mode"
                  value={value}
                  checked={backgroundMode === value}
                  onChange={() => setBackgroundMode(value)}
                />
                <span>{label}</span>
              </label>
            ))}
          </div>

          {backgroundMode === 'generated' ? (
            <select
              className="ctl-select"
              aria-label="Animation"
              value={background}
              onChange={(event) => setBackground(event.target.value)}
            >
              {BACKGROUNDS.map((bg) => (
                <option key={bg.id} value={bg.id}>
                  {bg.label}
                </option>
              ))}
            </select>
          ) : (
            <FilePicker
              label={videoName ? 'Change video' : 'Choose video'}
              accept="video/*"
              hint={videoName || 'No video chosen'}
              onFiles={(files) => pickVideoFile(files[0])}
            />
          )}
        </div>

        {backgroundMode === 'generated' && (
          <div className="ctl-swatches" role="radiogroup" aria-label="Color theme">
            {Object.entries(THEMES).map(([id, palette]) => (
              <label key={id} className="ctl-swatch">
                <input
                  type="radio"
                  name="background-theme"
                  value={id}
                  checked={theme === id}
                  onChange={() => setTheme(id)}
                />
                <span
                  className="ctl-swatch__color"
                  style={{ background: `linear-gradient(135deg, ${palette.gradient.slice(0, 3).join(', ')})` }}
                  aria-hidden="true"
                />
                <span className="ctl-swatch__label">{palette.label}</span>
              </label>
            ))}
          </div>
        )}
      </fieldset>
    </div>
  )
}
