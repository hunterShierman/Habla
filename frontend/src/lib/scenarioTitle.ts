/** Format scenario headings consistently, including titles loaded from the database. */
export function scenarioTitle(title: string): string {
  const minorWords = new Set(['a', 'an', 'and', 'at', 'by', 'for', 'in', 'of', 'on', 'or', 'the', 'to', 'with'])
  return title.trim().split(/\s+/).map((word, index, words) => {
    const lower = word.toLocaleLowerCase()
    if (index > 0 && index < words.length - 1 && minorWords.has(lower)) return lower
    return word.charAt(0).toLocaleUpperCase() + word.slice(1)
  }).join(' ')
}
