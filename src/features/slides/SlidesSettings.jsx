import FilePicker from '../../components/FilePicker'

// Slides mode's "current content settings": build the deck from image files
// or from a .pptx (best-effort, rendered to images).
export default function SlidesSettings({ slideCount, onLoadFiles, onLoadPptx, pptxStatus, pptxProgress, pptxError }) {
  const converting = pptxStatus === 'loading'

  return (
    <div className="ctl-settings__groups">
      <fieldset className="ctl-group">
        <legend className="ctl-group__title">Images</legend>
        <FilePicker
          label="Choose images"
          accept="image/*"
          multiple
          hint={slideCount > 0 ? `${slideCount} slide${slideCount === 1 ? '' : 's'} loaded` : 'Sorted by file name'}
          onFiles={onLoadFiles}
        />
      </fieldset>

      <fieldset className="ctl-group ctl-group--wide">
        <legend className="ctl-group__title">PowerPoint</legend>
        <FilePicker
          label={converting ? 'Importing…' : 'Import .pptx'}
          accept=".pptx,application/vnd.openxmlformats-officedocument.presentationml.presentation"
          disabled={converting}
          hint={
            converting
              ? `Converting slide ${pptxProgress.done} of ${pptxProgress.total || '…'}`
              : undefined
          }
          onFiles={(files) => onLoadPptx(files[0])}
        />
        {pptxStatus === 'error' && (
          <p className="ctl-message ctl-message--error" role="alert">
            Couldn't read that .pptx: {pptxError}. Try exporting the deck as images instead.
          </p>
        )}
        <p className="ctl-note">
          Each slide is flattened into an image. Animations, unusual fonts and complex layouts may
          not match PowerPoint; for anything critical, export the deck as images.
        </p>
      </fieldset>
    </div>
  )
}
