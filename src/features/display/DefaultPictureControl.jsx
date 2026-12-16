import FilePicker from '../../components/FilePicker'

// Mode-bar control for the default picture: choose one, show it now (the
// thumbnail), change or remove it. /display shows it after every mode switch.
export default function DefaultPictureControl({ picture, showing, onChoose, onShow, onRemove }) {
  if (!picture) {
    return (
      <div className="ctl-default-pic" title="Shown on the audience display whenever you switch mode">
        <FilePicker label="Set default picture" accept="image/*" onFiles={(files) => onChoose(files[0])} />
      </div>
    )
  }

  return (
    <div className="ctl-default-pic" role="group" aria-label="Default picture">
      <button
        type="button"
        className="ctl-default-pic__show"
        data-live={showing || undefined}
        aria-pressed={showing}
        title={`Show the default picture now (${picture.name})`}
        onClick={onShow}
      >
        <img src={picture.previewUrl} alt="" className="ctl-default-pic__thumb" />
        <span>Default picture</span>
      </button>
      <FilePicker label="Change" accept="image/*" onFiles={(files) => onChoose(files[0])} />
      <button type="button" className="ctl-button" onClick={onRemove}>
        Remove
      </button>
    </div>
  )
}
