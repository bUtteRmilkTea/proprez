import { GLOBAL_SHORTCUTS, comboLabel } from '../lib/shortcuts'

const MODE_SHORTCUTS = [
  { keys: 'v, Shift+V, c…', description: 'Jump to a song section (keys come from the song file)' },
  { keys: '1–9, 0', description: 'Jump to slide 1–10 (Slides mode)' },
  { keys: 'Per item', description: 'Show a photo or video (set next to each item, Media mode)' },
]

// Reference for the fixed, global shortcuts plus the per-mode ones, in a
// native popover (escapes every container, closes on Escape / outside click).
export default function ShortcutsHelp() {
  return (
    <>
      <button type="button" className="ctl-button" popoverTarget="ctl-shortcuts">
        Shortcuts
      </button>
      <div id="ctl-shortcuts" popover="auto" className="ctl-popover" aria-label="Keyboard shortcuts">
        <h2 className="ctl-popover__title">Keyboard shortcuts</h2>
        <table className="ctl-shortcuts">
          <tbody>
            {GLOBAL_SHORTCUTS.map(({ combo, description }) => (
              <tr key={description}>
                <td>
                  <kbd>{comboLabel(combo)}</kbd>
                </td>
                <td>{description}</td>
              </tr>
            ))}
            {MODE_SHORTCUTS.map(({ keys, description }) => (
              <tr key={keys}>
                <td>
                  <kbd>{keys}</kbd>
                </td>
                <td>{description}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}
