export const LIBRARY_BACKUP_APP = 'Pathway Notes Daily — Creative Laboratory'

export const LIBRARY_BACKUP_LIMITS = Object.freeze({
  savedVerses: 2000,
  highlightedVerses: 2000,
  verseNotes: 2000,
  bookNameLength: 80,
  verseKeyLength: 160,
  noteLength: 4000,
  totalNoteCharacters: 500000,
})

const isPlainRecord = (value) =>
  value !== null && typeof value === 'object' && !Array.isArray(value)

export function validateLibraryBackup(parsed, isKnownVerse) {
  if (!isPlainRecord(parsed) || parsed.app !== LIBRARY_BACKUP_APP || parsed.version !== 1) return false
  const data = parsed.data
  if (!isPlainRecord(data) || typeof isKnownVerse !== 'function') return false

  const isKnown = (book, chapter, verse) => {
    try {
      return isKnownVerse(book, chapter, verse) === true
    } catch {
      return false
    }
  }

  const isValidVerseKey = (key) => {
    if (typeof key !== 'string' || key.length > LIBRARY_BACKUP_LIMITS.verseKeyLength) return false
    const parts = key.split('|')
    if (parts.length !== 3 || !parts[0].trim() ||
        parts[0].length > LIBRARY_BACKUP_LIMITS.bookNameLength ||
        !/^\d+$/.test(parts[1]) || !/^\d+$/.test(parts[2])) return false
    const chapter = Number(parts[1])
    const verse = Number(parts[2])
    return Number.isSafeInteger(chapter) && chapter > 0 &&
      Number.isSafeInteger(verse) && verse > 0 &&
      isKnown(parts[0], chapter, verse)
  }

  if (!Array.isArray(data.savedVerses) ||
      data.savedVerses.length > LIBRARY_BACKUP_LIMITS.savedVerses) return false
  const savedKeys = new Set()
  const validSaved = data.savedVerses.every((item) => {
    if (!isPlainRecord(item) || typeof item.book !== 'string' ||
        !item.book.trim() || item.book.length > LIBRARY_BACKUP_LIMITS.bookNameLength ||
        !Number.isSafeInteger(item.chapter) || item.chapter <= 0 ||
        !Number.isSafeInteger(item.verse) || item.verse <= 0 ||
        !isKnown(item.book, item.chapter, item.verse)) return false
    const key = `${item.book}|${item.chapter}|${item.verse}`
    if (savedKeys.has(key)) return false
    savedKeys.add(key)
    return true
  })

  const validHighlights = isPlainRecord(data.highlightedVerses) &&
    Object.keys(data.highlightedVerses).length <= LIBRARY_BACKUP_LIMITS.highlightedVerses &&
    Object.entries(data.highlightedVerses).every(([key, value]) =>
      isValidVerseKey(key) && typeof value === 'boolean')

  const noteEntries = isPlainRecord(data.verseNotes) ? Object.entries(data.verseNotes) : []
  const totalNoteCharacters = noteEntries.reduce(
    (total, [, value]) => total + (typeof value === 'string' ? value.length : 0), 0)
  const validNotes = isPlainRecord(data.verseNotes) &&
    noteEntries.length <= LIBRARY_BACKUP_LIMITS.verseNotes &&
    totalNoteCharacters <= LIBRARY_BACKUP_LIMITS.totalNoteCharacters &&
    noteEntries.every(([key, value]) =>
      isValidVerseKey(key) && typeof value === 'string' &&
      value.length <= LIBRARY_BACKUP_LIMITS.noteLength)

  return validSaved && validHighlights && validNotes &&
    typeof data.isBookmarked === 'boolean' && ['light', 'dark'].includes(data.theme)
}
