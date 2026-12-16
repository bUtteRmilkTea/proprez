// A native file input dressed as a button. The input stays in the DOM (only
// visually hidden), so it keeps keyboard focus, screen-reader semantics and
// the OS picker; `hint` describes the current selection next to it.
export default function FilePicker({ label, accept, multiple = false, disabled = false, hint, onFiles }) {
  return (
    <div className="ctl-file">
      <label className="ctl-button" data-disabled={disabled || undefined}>
        <input
          type="file"
          accept={accept}
          multiple={multiple}
          disabled={disabled}
          className="ctl-visually-hidden"
          onChange={(event) => {
            // Copy before resetting the input below, which empties its list.
            const files = Array.from(event.target.files ?? [])
            if (files.length > 0) onFiles(files)
            // Allow picking the same file again later.
            event.target.value = ''
          }}
        />
        {label}
      </label>
      {hint && <span className="ctl-file__hint">{hint}</span>}
    </div>
  )
}
