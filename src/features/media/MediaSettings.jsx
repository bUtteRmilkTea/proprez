import FilePicker from '../../components/FilePicker'

// Media mode's "current content settings": choose the photos/videos to show.
export default function MediaSettings({ itemCount, onLoadFiles }) {
  return (
    <div className="ctl-settings__groups">
      <fieldset className="ctl-group ctl-group--wide">
        <legend className="ctl-group__title">Photos &amp; videos</legend>
        <FilePicker
          label="Choose media"
          accept="image/*,video/*"
          multiple
          hint={
            itemCount > 0
              ? `${itemCount} item${itemCount === 1 ? '' : 's'} loaded. Choosing again replaces them.`
              : 'Videos play with sound; each item gets a shortcut key.'
          }
          onFiles={onLoadFiles}
        />
      </fieldset>
    </div>
  )
}
