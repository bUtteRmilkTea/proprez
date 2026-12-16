// Parses a song .txt file from the songs/ folder. Format:
//
//   *title*
//   grenade-bruno mars        <- [title]-[by], split on the FIRST "-"
//   *verse1-v*                <- *[part]-[shortcut]*, split on the LAST "-"
//   first line                <- every non-empty line is one slide
//   second line
//   *verse2-V*                <- capital letter = Shift + that letter
//   ...
//
// Missing/invalid/duplicate shortcuts are derived (first letter of the part,
// then its capital, then the next free key in the 1-9,0,a-z sequence) and
// reported in `warnings` - parsing never throws.
//
// Pure and dependency-free apart from shortcuts.js (imported with its .js
// extension) so it also runs under plain `node --test`.
import { emptyCombo, nextAutoKey } from '../../lib/shortcuts.js'

const HEADER = /^\*(.*)\*$/

function comboFromChar(char) {
  if (/^[a-z0-9]$/.test(char)) return { ...emptyCombo(), key: char }
  if (/^[A-Z]$/.test(char)) return { ...emptyCombo(), key: char.toLowerCase(), shift: true }
  return null
}

// The character as written in a song file: "v", "V" (Shift+v), "1".
export function shortcutChar(combo) {
  if (!combo || !combo.key) return ''
  return combo.shift ? combo.key.toUpperCase() : combo.key
}

function comboId(combo) {
  return `${combo.shift ? 'S+' : ''}${combo.key}`
}

function stripExtension(fileName) {
  return fileName.replace(/\.[^.]+$/, '')
}

function splitTitleLine(line) {
  const dash = line.indexOf('-')
  if (dash === -1) return { title: line.trim(), artist: '' }
  return { title: line.slice(0, dash).trim(), artist: line.slice(dash + 1).trim() }
}

function splitHeader(inner) {
  const dash = inner.lastIndexOf('-')
  if (dash > 0) {
    const label = inner.slice(0, dash).trim()
    const shortcut = inner.slice(dash + 1).trim()
    if (comboFromChar(shortcut)) return { label, shortcut }
    // e.g. *pre-chorus* - the hyphen is part of the name, not a shortcut.
    if (shortcut.length > 1) return { label: inner, shortcut: '' }
    return { label, shortcut }
  }
  return { label: inner, shortcut: '' }
}

function assignShortcuts(sections, warnings) {
  const used = new Map() // comboId -> label of the section using it
  const usedCombos = []

  function take(section, combo) {
    used.set(comboId(combo), section.label)
    usedCombos.push(combo)
    section.shortcut = combo
  }

  function derive(label) {
    const first = label.match(/[a-z0-9]/i)?.[0]
    if (first) {
      const lower = comboFromChar(first.toLowerCase())
      if (!used.has(comboId(lower))) return lower
      const upper = comboFromChar(first.toUpperCase())
      if (upper && !used.has(comboId(upper))) return upper
    }
    const key = nextAutoKey(usedCombos)
    return key ? { ...emptyCombo(), key } : emptyCombo()
  }

  // Pass 1: shortcuts written in the file win (first one wins on a
  // duplicate), so a section without one can't steal a later section's key.
  const needsDerived = []
  for (const section of sections) {
    const explicit = section.shortcutRaw ? comboFromChar(section.shortcutRaw) : null
    if (explicit && !used.has(comboId(explicit))) take(section, explicit)
    else needsDerived.push(section)
  }

  // Pass 2: derive the rest.
  for (const section of needsDerived) {
    const written = section.shortcutRaw
    const explicit = written ? comboFromChar(written) : null
    const derived = derive(section.label)
    const derivedText = shortcutChar(derived) || 'none'
    if (explicit) {
      warnings.push(
        `${section.label}: shortcut ${written} already used by ${used.get(comboId(explicit))}, using ${derivedText} instead`,
      )
    } else if (written) {
      warnings.push(`${section.label}: invalid shortcut "${written}", using ${derivedText} instead`)
    } else {
      warnings.push(`${section.label}: no shortcut given, using ${derivedText}`)
    }
    if (derived.key) take(section, derived)
    else section.shortcut = derived
  }
}

export function parseSong(text, fileName = 'song.txt') {
  const warnings = []
  const rawSections = []
  let title = null
  let artist = ''
  let sawTitleHeader = false
  let inTitle = false
  let current = null

  const lines = String(text).replace(/\r\n?/g, '\n').split('\n')
  for (const rawLine of lines) {
    const line = rawLine.trim()
    if (!line) continue

    const header = HEADER.exec(line)
    if (header) {
      const inner = header[1].trim()
      if (inner.toLowerCase() === 'title') {
        sawTitleHeader = true
        inTitle = true
        continue
      }
      inTitle = false
      const { label, shortcut } = splitHeader(inner)
      current = { label: label || '(untitled)', shortcutRaw: shortcut, lines: [] }
      rawSections.push(current)
      continue
    }

    if (inTitle) {
      if (title === null) ({ title, artist } = splitTitleLine(line))
      else warnings.push(`Extra line under *title* ignored: "${line}"`)
      continue
    }

    if (!current) {
      warnings.push('Lyrics found before the first section header - put in an "(untitled)" section')
      current = { label: '(untitled)', shortcutRaw: '', lines: [] }
      rawSections.push(current)
    }
    current.lines.push(line)
  }

  if (!title) {
    title = stripExtension(fileName)
    warnings.push(
      sawTitleHeader
        ? `*title* has no "[title]-[by]" line - using the file name "${title}"`
        : `No *title* block - using the file name "${title}"`,
    )
  }

  const sections = []
  for (const section of rawSections) {
    if (section.lines.length === 0) {
      warnings.push(`${section.label}: section has no lines - skipped`)
      continue
    }
    sections.push(section)
  }

  // Warnings for missing shortcuts are only interesting once empty sections
  // are gone, so assign after filtering.
  const shortcutWarnings = []
  assignShortcuts(sections, shortcutWarnings)
  warnings.push(...shortcutWarnings)

  return {
    title,
    artist,
    sections: sections.map((section, index) => ({
      id: `s${index}`,
      label: section.label,
      shortcut: section.shortcut,
      lines: section.lines,
    })),
    warnings,
  }
}

// One slide per lyric line, preceded by a title slide ("title\nartist").
export function buildSlides(song) {
  const slides = []
  if (song.title) {
    slides.push({
      kind: 'title',
      sectionId: null,
      text: song.artist ? `${song.title}\n${song.artist}` : song.title,
    })
  }
  for (const section of song.sections) {
    for (const line of section.lines) {
      slides.push({ kind: 'line', sectionId: section.id, text: line })
    }
  }
  return slides
}
