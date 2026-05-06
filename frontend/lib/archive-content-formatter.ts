const MAX_TITLE_LENGTH = 48

function clipText(text: string, maxLength: number): string {
  if (text.length <= maxLength) {
    return text
  }

  return `${text.slice(0, maxLength).trimEnd()}...`
}

export function formatArchiveContent(content: string): string {
  // Keep the search engine output as-is without summary/restructure.
  return content
}

export function formatArchiveTitle(title: string, fallbackContent?: string): string {
  const normalizedTitle = title.trim()
  if (normalizedTitle) {
    return clipText(normalizedTitle, MAX_TITLE_LENGTH)
  }

  const firstLine = (fallbackContent || "")
    .split("\n")
    .map((line) => line.trim())
    .find(Boolean)

  return clipText(firstLine || "검색 정보", MAX_TITLE_LENGTH)
}
