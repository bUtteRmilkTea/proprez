import { useState } from 'react'
import { send } from '../../lib/channel'
import { DEFAULT_BACKGROUND } from '../background/backgrounds'
import { DEFAULT_THEME } from '../background/themes'
import { makeMediaId, putBlob } from '../../lib/mediaStore'

// Song-mode look of /display: background (generated animation or a video
// file), color theme and lyric font size. Every change is broadcast
// immediately; the current values also feed Control's sync snapshot.
export function useDisplaySettings() {
  const [background, setBackgroundState] = useState(DEFAULT_BACKGROUND)
  const [backgroundMode, setBackgroundModeState] = useState('generated')
  const [videoId, setVideoId] = useState(null)
  const [videoName, setVideoName] = useState('')
  const [fontSize, setFontSizeState] = useState(4)
  const [theme, setThemeState] = useState(DEFAULT_THEME)

  function setBackground(next) {
    setBackgroundState(next)
    send({ type: 'setBackground', background: next })
  }

  function setBackgroundMode(next) {
    setBackgroundModeState(next)
    send({ type: 'setBackgroundMode', mode: next })
  }

  function setFontSize(next) {
    setFontSizeState(next)
    send({ type: 'setFontSize', fontSize: next })
  }

  function setTheme(next) {
    setThemeState(next)
    send({ type: 'setTheme', theme: next })
    // A theme only shows up on an animated background - if "None" is
    // selected, switch to the gradient animation so the theme is visible.
    if (background === 'none') setBackground('gradient')
  }

  async function pickVideoFile(file) {
    if (!file) return
    const id = makeMediaId()
    await putBlob(id, file)
    setVideoId(id)
    setVideoName(file.name)
    setBackgroundModeState('video')
    send({ type: 'setBackgroundMode', mode: 'video', videoId: id })
  }

  return {
    background,
    backgroundMode,
    videoId,
    videoName,
    fontSize,
    theme,
    setBackground,
    setBackgroundMode,
    setFontSize,
    setTheme,
    pickVideoFile,
  }
}
