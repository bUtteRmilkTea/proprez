import initialFiles from 'virtual:songs'
import { buildSlides, parseSong } from './parseSong.js'

// Songs from the songs/*.txt files at the project root, served by
// vite-plugins/songs.js. Under `pnpm dev`, the plugin pushes the new file
// list whenever a song file is added, edited or removed; subscribers
// re-render without reloading the page. A built copy (dist/) has the
// songs baked in at build time and needs a rebuild to pick up new ones.
function parseFiles(files) {
  return files
    .map(({ fileName, text }) => {
      const song = parseSong(text, fileName)
      return { id: fileName, fileName, ...song, slides: buildSlides(song) }
    })
    .sort((a, b) => a.fileName.localeCompare(b.fileName, undefined, { numeric: true }))
}

let songs = parseFiles(initialFiles)
const listeners = new Set()

export function getSongs() {
  return songs
}

export function subscribeSongs(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

if (import.meta.hot) {
  import.meta.hot.on('proprez:songs', (files) => {
    songs = parseFiles(files)
    for (const listener of listeners) listener()
  })
}
