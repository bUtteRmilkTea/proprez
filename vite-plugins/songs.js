import fs from 'node:fs'
import path from 'node:path'

const VIRTUAL_ID = 'virtual:songs'
const RESOLVED_ID = '\0virtual:songs'
export const SONGS_EVENT = 'proprez:songs'

// Serves every <root>/songs/*.txt as `import files from 'virtual:songs'`
// ([{ fileName, text }]). Under `pnpm dev`, adding/editing/removing a file
// pushes the new list to the page over a custom HMR event instead of
// going through Vite's module graph - a module-graph update for a deleted
// (or deleted-then-re-added) file would trigger a full page reload of
// /control, and a reloaded Control resets /display. A built copy (dist/)
// has the songs baked in at build time.
export default function songsPlugin({ dir = 'songs' } = {}) {
  let songsDir

  function readSongs() {
    if (!fs.existsSync(songsDir)) return []
    return fs
      .readdirSync(songsDir)
      .filter((fileName) => fileName.toLowerCase().endsWith('.txt'))
      .map((fileName) => ({
        fileName,
        text: fs.readFileSync(path.join(songsDir, fileName), 'utf8'),
      }))
  }

  function isSongFile(file) {
    const relative = path.relative(songsDir, file)
    return (
      relative !== '' &&
      !relative.startsWith('..') &&
      !path.isAbsolute(relative) &&
      !relative.includes(path.sep) &&
      relative.toLowerCase().endsWith('.txt')
    )
  }

  return {
    name: 'proprez-songs',

    configResolved(config) {
      songsDir = path.resolve(config.root, dir)
    },

    resolveId(id) {
      if (id === VIRTUAL_ID) return RESOLVED_ID
    },

    load(id) {
      if (id === RESOLVED_ID) return `export default ${JSON.stringify(readSongs())}`
    },

    configureServer(server) {
      server.watcher.add(songsDir)
      const moduleGraph = server.environments?.client?.moduleGraph ?? server.moduleGraph

      function onSongsChanged(file) {
        if (!isSongFile(file)) return
        // So a later full page load gets the current list too.
        const mod = moduleGraph.getModuleById(RESOLVED_ID)
        if (mod) moduleGraph.invalidateModule(mod)
        server.ws.send({ type: 'custom', event: SONGS_EVENT, data: readSongs() })
      }

      server.watcher.on('add', onSongsChanged)
      server.watcher.on('change', onSongsChanged)
      server.watcher.on('unlink', onSongsChanged)
    },
  }
}
