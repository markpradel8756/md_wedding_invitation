import { sanitizeSpreadsheetCell } from './security'

/**
 * RFC-4180 compliant CSV parser handling quoted commas, escaped quotes, and CRLF/LF.
 */
export function parseCsv(input: string): Record<string, string>[] {
  const clean = input.replace(/^\uFEFF/, '')
  const rows: string[][] = []
  let currentRow: string[] = []
  let currentField = ''
  let inQuotes = false

  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i]
    const next = clean[i + 1]

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        currentField += '"'
        i++
      } else if (ch === '"') {
        inQuotes = false
      } else {
        currentField += ch
      }
    } else {
      if (ch === '"') {
        inQuotes = true
      } else if (ch === ',') {
        currentRow.push(currentField.trim())
        currentField = ''
      } else if (ch === '\r' && next === '\n') {
        currentRow.push(currentField.trim())
        if (currentRow.some((cell) => cell.length > 0)) {
          rows.push(currentRow)
        }
        currentRow = []
        currentField = ''
        i++
      } else if (ch === '\n' || ch === '\r') {
        currentRow.push(currentField.trim())
        if (currentRow.some((cell) => cell.length > 0)) {
          rows.push(currentRow)
        }
        currentRow = []
        currentField = ''
      } else {
        currentField += ch
      }
    }
  }

  if (currentField.length > 0 || currentRow.length > 0) {
    currentRow.push(currentField.trim())
    if (currentRow.some((cell) => cell.length > 0)) {
      rows.push(currentRow)
    }
  }

  if (rows.length < 2) return []

  const headers = rows[0].map((h) =>
    h
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_|_$/g, '')
  )

  return rows.slice(1).map((row) => {
    const obj: Record<string, string> = {}
    headers.forEach((header, idx) => {
      if (header) {
        obj[header] = row[idx] ?? ''
      }
    })
    return obj
  })
}

export function toCsv(headers: string[], rows: Array<Array<string | number | null | undefined>>): string {
  const escape = (val: string | number | null | undefined) => {
    const safe = sanitizeSpreadsheetCell(val)
    if (/[",\r\n]/.test(safe)) {
      return `"${safe.replace(/"/g, '""')}"`
    }
    return safe
  }

  const lines = [
    headers.map(escape).join(','),
    ...rows.map((r) => r.map(escape).join(','))
  ]
  return `\uFEFF${lines.join('\r\n')}`
}
