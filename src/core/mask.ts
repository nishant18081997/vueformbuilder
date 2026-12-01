const tokens: Record<string, RegExp> = {
  '#': /\d/,
  A: /[a-zA-Z]/,
  '*': /[a-zA-Z0-9]/
}

/**
 * Applies a simple input mask.
 * `#` = digit, `A` = letter, `*` = letter or digit, `\\` escapes the next char; other characters are literals.
 */
export function applyMask(raw: string | null | undefined, mask: string | undefined): string {
  if (!mask || raw == null) return raw ?? ''
  const input = String(raw)
  let out = ''
  let i = 0
  for (let m = 0; m < mask.length && i < input.length; m++) {
    let mc = mask[m]
    if (mc === '\\') {
      mc = mask[++m]
      if (mc === undefined) break
      if (input[i] === mc) i++
      out += mc
      continue
    }
    const re = tokens[mc]
    if (re) {
      while (i < input.length && !re.test(input[i])) i++
      if (i < input.length) out += input[i++]
    } else {
      out += mc
      if (input[i] === mc) i++
    }
  }
  return out
}

/** Returns true when the value fully matches the mask length. */
export function isMaskComplete(value: string, mask: string): boolean {
  return applyMask(value, mask).length === mask.replace(/\\/g, '').length
}
