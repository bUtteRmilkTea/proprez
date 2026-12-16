import { useEffect, useRef, useState } from 'react'
import { send } from '../../lib/channel'
import { deleteBlob, makeMediaId, putBlob } from '../../lib/mediaStore'

// The operator's default picture: stored in the IndexedDB blob store (so
// /display, another tab, can read it) and shown full screen on /display
// after every mode switch. `previewUrl` is a local object URL for Control.
export function useDefaultPicture() {
  const [picture, setPicture] = useState(null) // { id, name, previewUrl }
  const pictureRef = useRef(picture)
  useEffect(() => {
    pictureRef.current = picture
  })

  function release(previous) {
    if (!previous) return
    URL.revokeObjectURL(previous.previewUrl)
    deleteBlob(previous.id).catch(() => {})
  }

  async function choose(file) {
    if (!file) return
    const id = makeMediaId()
    await putBlob(id, file)
    const previous = pictureRef.current
    setPicture({ id, name: file.name, previewUrl: URL.createObjectURL(file) })
    send({ type: 'setDefaultPicture', pictureId: id })
    release(previous)
  }

  function remove() {
    const previous = pictureRef.current
    setPicture(null)
    send({ type: 'setDefaultPicture', pictureId: null })
    release(previous)
  }

  function show() {
    if (pictureRef.current) send({ type: 'showDefaultPicture' })
  }

  useEffect(() => {
    return () => {
      if (pictureRef.current) URL.revokeObjectURL(pictureRef.current.previewUrl)
    }
  }, [])

  return { picture, choose, remove, show }
}
