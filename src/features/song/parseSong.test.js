import assert from 'node:assert/strict'
import { test } from 'node:test'
import { buildSlides, parseSong, shortcutChar } from './parseSong.js'

const T = 'testtesttesttesttesttesttesttesttesttest'
const N = '112345112345112345112345112345112345112345'

// The example from the feedback, verbatim (including the *chorus-v* typo).
const FEEDBACK_EXAMPLE = `*title*
grenade-bruno mars
*verse1-v*
${T}
${T}
${T}
*verse2-V*
${T}
${T}
${T}
*chorus-v*
${N}
${N}
`

const keys = (song) => song.sections.map((s) => shortcutChar(s.shortcut))

test('feedback example: title, sections, one slide per line', () => {
  const song = parseSong(FEEDBACK_EXAMPLE, 'grenade.txt')
  assert.equal(song.title, 'grenade')
  assert.equal(song.artist, 'bruno mars')
  assert.deepEqual(
    song.sections.map((s) => [s.label, s.lines.length]),
    [
      ['verse1', 3],
      ['verse2', 3],
      ['chorus', 2],
    ],
  )

  const slides = buildSlides(song)
  assert.equal(slides.length, 1 + 3 + 3 + 2)
  assert.deepEqual(slides[0], { kind: 'title', sectionId: null, text: 'grenade\nbruno mars' })
  assert.equal(slides[1].text, T)
  assert.equal(slides[1].sectionId, song.sections[0].id)
  assert.equal(slides[8].sectionId, song.sections[2].id)
})

test('capital shortcut means Shift + letter', () => {
  const song = parseSong(FEEDBACK_EXAMPLE, 'grenade.txt')
  assert.deepEqual(song.sections[0].shortcut, { key: 'v', ctrl: false, shift: false, alt: false, meta: false })
  assert.deepEqual(song.sections[1].shortcut, { key: 'v', ctrl: false, shift: true, alt: false, meta: false })
})

test('duplicate shortcut is reassigned by the rule, with a warning', () => {
  const song = parseSong(FEEDBACK_EXAMPLE, 'grenade.txt')
  assert.deepEqual(keys(song), ['v', 'V', 'c'])
  assert.deepEqual(song.warnings, ['chorus: shortcut v already used by verse1, using c instead'])
})

test('derivation falls back to the capital, then the next free auto key', () => {
  const song = parseSong('*title*\na-b\n*verse1-v*\nx\n*verse2*\nx\n*verse3*\nx\n', 'a.txt')
  assert.deepEqual(keys(song), ['v', 'V', '1'])
  assert.equal(song.warnings.length, 2)
  assert.match(song.warnings[0], /verse2: no shortcut given, using V/)
  assert.match(song.warnings[1], /verse3: no shortcut given, using 1/)
})

test('digits and invalid shortcuts', () => {
  const song = parseSong('*title*\na-b\n*intro-1*\nx\n*bridge-#*\nx\n', 'a.txt')
  assert.deepEqual(keys(song), ['1', 'b'])
  assert.deepEqual(song.warnings, ['bridge: invalid shortcut "#", using b instead'])
})

test('a hyphenated part name without a shortcut keeps its hyphen', () => {
  const song = parseSong('*title*\na-b\n*pre-chorus*\nx\n*pre-chorus-p*\ny\n', 'a.txt')
  assert.deepEqual(
    song.sections.map((s) => s.label),
    ['pre-chorus', 'pre-chorus'],
  )
  // The explicit p on the second wins; the first derives the capital.
  assert.deepEqual(keys(song), ['P', 'p'])
})

test('title line: first hyphen splits, spaces trimmed, no hyphen = title only', () => {
  assert.equal(parseSong('*title*\nOb-La-Di - The Beatles\n*v-v*\nx', 'a.txt').title, 'Ob')
  const spaced = parseSong('*title*\ngrenade - bruno mars\n*v-v*\nx', 'a.txt')
  assert.deepEqual([spaced.title, spaced.artist], ['grenade', 'bruno mars'])
  const noBy = parseSong('*title*\nAmazing Grace\n*v-v*\nx', 'a.txt')
  assert.deepEqual([noBy.title, noBy.artist], ['Amazing Grace', ''])
  assert.equal(buildSlides(noBy)[0].text, 'Amazing Grace')
})

test('missing title block falls back to the file name', () => {
  const song = parseSong('*verse1-v*\nx\n', 'my song.txt')
  assert.equal(song.title, 'my song')
  assert.deepEqual(song.warnings, ['No *title* block - using the file name "my song"'])
})

test('header with no lines is skipped; extra title lines are ignored', () => {
  const song = parseSong('*title*\na-b\nstray line\n*empty-e*\n*verse-v*\nx\n', 'a.txt')
  assert.deepEqual(
    song.sections.map((s) => [s.label, s.lines]),
    [['verse', ['x']]],
  )
  assert.deepEqual(song.warnings, [
    'Extra line under *title* ignored: "stray line"',
    'empty: section has no lines - skipped',
  ])
})

test('lyrics before any header go into an (untitled) section', () => {
  const song = parseSong('hello\n*verse-v*\nx\n', 'a.txt')
  assert.deepEqual(song.sections[0].label, '(untitled)')
  assert.deepEqual(song.sections[0].lines, ['hello'])
  assert.ok(song.warnings.some((w) => w.startsWith('Lyrics found before the first section header')))
})

test('CRLF line endings and blank lines', () => {
  const song = parseSong(FEEDBACK_EXAMPLE.replace(/\n/g, '\r\n').replace(`*verse2-V*`, `\r\n*verse2-V*`), 'a.txt')
  assert.equal(song.title, 'grenade')
  assert.equal(buildSlides(song).length, 9)
  assert.ok(buildSlides(song).every((s) => !s.text.includes('\r')))
})
