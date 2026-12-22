import { useEffect, useReducer, useRef, useState } from 'react'
import { onMessage, send } from '../../lib/channel'
import { DEFAULT_BACKGROUND } from '../background/backgrounds'
import { DEFAULT_THEME } from '../background/themes'
import { getBlob } from '../../lib/mediaStore'

export const INITIAL_DISPLAY_STATE = {
  mode: 'song',
  text: '',
  background: DEFAULT_BACKGROUND,
  backgroundMode: 'generated',
  videoId: null,
  imageSrc: null,
  mediaId: null,
  mediaType: null,
  cleared: false,
  // The operator's default picture (blob-store id), shown full screen after
  // every mode switch until something in the new mode goes live.
  defaultPictureId: null,
  showingDefault: false,
  fontSize: 4,
  theme: DEFAULT_THEME,
}

// Applies one BroadcastChannel message to the display state. Shared by
// useDisplayState and Control's own mirror (useDisplaySync).
export function displayReducer(state, message) {
  switch (message.type) {
    case 'syncState': {
      // Full snapshot from Control (the source of truth) - replaces every
      // field at once, so a reloaded/late tab can never keep stale state.
      const { content = {}, ...settings } = message.state
      return {
        ...INITIAL_DISPLAY_STATE,
        ...settings,
        text: content.text ?? '',
        imageSrc: content.imageSrc ?? null,
        mediaId: content.mediaId ?? null,
        mediaType: content.mediaType ?? null,
      }
    }
    case 'showText':
      return { ...state, text: message.text, cleared: false, showingDefault: false }
    case 'clear':
      return {
        ...state,
        text: '',
        imageSrc: null,
        mediaId: null,
        mediaType: null,
        cleared: true,
        showingDefault: false,
      }
    case 'setDefaultPicture':
      return {
        ...state,
        defaultPictureId: message.pictureId ?? null,
        showingDefault: message.pictureId ? state.showingDefault : false,
      }
    case 'showDefaultPicture':
      return state.defaultPictureId ? { ...state, showingDefault: true, cleared: false } : state
    case 'setBackground':
      return { ...state, background: message.background }
    case 'setBackgroundMode':
      return {
        ...state,
        backgroundMode: message.mode,
        videoId: message.videoId ?? state.videoId,
      }
    case 'setMode':
      return { ...state, mode: message.mode }
    case 'showImage':
      return { ...state, imageSrc: message.src, cleared: false, showingDefault: false }
    case 'setFontSize':
      return { ...state, fontSize: message.fontSize }
    case 'setTheme':
      return { ...state, theme: message.theme }
    case 'showMedia':
      return {
        ...state,
        mediaId: message.mediaId,
        mediaType: message.mediaType,
        cleared: false,
        showingDefault: false,
      }
    default:
      return state
  }
}

// Subscribes to the BroadcastChannel and resolves the stored video Blob into
// a local object URL, returning everything DisplayView needs to render.
// Used independently by both /display (fullscreen) and Control's live
// preview, so both always reflect the exact same state. On mount it asks
// Control for a full snapshot (requestState -> syncState).
export function useDisplayState() {
  const [state, dispatch] = useReducer(displayReducer, INITIAL_DISPLAY_STATE)
  const [videoUrl, setVideoUrl] = useState(null)
  const videoUrlRef = useRef(null)
  const { videoId } = state

  useEffect(() => {
    const unsubscribe = onMessage(dispatch)
    send({ type: 'requestState' })
    return unsubscribe
  }, [])

  // Resolve the stored video Blob into a local object URL whenever the id
  // changes (including after this subscriber reloads/mounts after the id
  // was already broadcast).
  useEffect(() => {
    if (!videoId) return
    let cancelled = false
    getBlob(videoId).then((blob) => {
      if (cancelled || !blob) return
      if (videoUrlRef.current) URL.revokeObjectURL(videoUrlRef.current)
      const url = URL.createObjectURL(blob)
      videoUrlRef.current = url
      setVideoUrl(url)
    })
    return () => {
      cancelled = true
    }
  }, [videoId])

  useEffect(() => {
    return () => {
      if (videoUrlRef.current) URL.revokeObjectURL(videoUrlRef.current)
    }
  }, [])

  return { ...state, videoUrl: videoId ? videoUrl : null }
}
