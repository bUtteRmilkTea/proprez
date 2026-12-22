import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { isEditableTarget } from '../../lib/isEditableTarget'
import { matchesCombo } from '../../lib/shortcuts'
import { getSongs, subscribeSongs } from './songLibrary'

function clampIndex(index, length) {
  if (index === null || index === undefined || length === 0) return null
  return Math.min(length - 1, Math.max(0, index))
}

// Songs loaded from the songs/ folder (read-only - edit the .txt files;
// changes show up live under `pnpm dev`, see songLibrary.js).
// Each song is a flat list of slides (title slide, then one per lyric line);
// opening a song starts at its title slide. Only the open song's section shortcuts are listened for, so
// different songs can reuse the same keys.
export function useSongs({ enabled = true } = {}) {
  const songs = useSyncExternalStore(subscribeSongs, getSongs)
  const [openSongId, setOpenSongId] = useState(() => songs[0]?.id ?? null)
  const [activeIndexBySong, setActiveIndexBySong] = useState({})
  const [activationNonce, setActivationNonce] = useState(0)

  // A song file can disappear while the dev server is running - fall back to
  // the first song instead of showing nothing.
  const openSong = songs.find((song) => song.id === openSongId) ?? songs[0] ?? null
  const activeSlideIndex = openSong
    ? clampIndex(activeIndexBySong[openSong.id], openSong.slides.length)
    : null
  const activeSlide = activeSlideIndex === null ? null : openSong.slides[activeSlideIndex]

  const openSongRef = useRef(openSong)
  const activeSlideIndexRef = useRef(activeSlideIndex)
  useEffect(() => {
    openSongRef.current = openSong
    activeSlideIndexRef.current = activeSlideIndex
  })

  // Bumps a nonce alongside the index so re-selecting the same slide still
  // re-broadcasts (needed to resync after Clear).
  const selectSlide = useCallback((songId, index) => {
    setActiveIndexBySong((prev) => ({ ...prev, [songId]: index }))
    setActivationNonce((n) => n + 1)
  }, [])

  // Opening a song (picker or Ctrl+Left/Right) goes straight to its title
  // slide, which goes live when Song mode is active.
  const selectSong = useCallback(
    (songId) => {
      setOpenSongId(songId)
      selectSlide(songId, 0)
    },
    [selectSlide],
  )

  const selectSection = useCallback(
    (songId, sectionId) => {
      const song = songs.find((s) => s.id === songId)
      const index = song?.slides.findIndex((slide) => slide.sectionId === sectionId) ?? -1
      if (index !== -1) selectSlide(songId, index)
    },
    [songs, selectSlide],
  )

  // Steps one slide (line) at a time across section boundaries, clamped.
  const navigate = useCallback(
    (direction) => {
      const song = openSongRef.current
      if (!song || song.slides.length === 0) return
      const current = activeSlideIndexRef.current
      const next = current === null ? 0 : clampIndex(current + direction, song.slides.length)
      selectSlide(song.id, next)
    },
    [selectSlide],
  )

  useEffect(() => {
    if (!enabled) return
    function handleKeyDown(event) {
      if (isEditableTarget(event.target)) return
      const song = openSongRef.current
      if (!song) return
      const match = song.sections.find((section) => matchesCombo(event, section.shortcut))
      if (!match) return
      // Stops e.g. a focused <select>'s type-ahead from also reacting.
      event.preventDefault()
      selectSection(song.id, match.id)
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [enabled, selectSection])

  return {
    songs,
    openSongId: openSong?.id ?? null,
    openSong,
    activeSlideIndex,
    activeSlide,
    activationNonce,
    selectSong,
    selectSlide,
    selectSection,
    navigate,
  }
}
