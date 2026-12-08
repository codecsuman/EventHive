let counter = 0

export function makeLocalId(prefix = 'local') {
  counter += 1
  return `${prefix}-${Date.now()}-${counter}`
}
