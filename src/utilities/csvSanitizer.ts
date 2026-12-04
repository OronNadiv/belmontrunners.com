/**
 * Neutralizes spreadsheet formula injection (CSV injection) by prefixing
 * leading formula trigger characters (=, +, -, @, tab, CR) with a single quote.
 */
export function sanitizeCsvValue<T>(value: T): T | string {
  if (typeof value !== 'string') {
    return value
  }
  const trimmedLeading = value.trimStart()
  if (/^[=+\-@]/.test(value) || /^[\t\r]/.test(value) || /^[=+\-@]/.test(trimmedLeading)) {
    return `'${value}`
  }
  return value
}
