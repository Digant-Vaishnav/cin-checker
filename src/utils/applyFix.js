/**
 * Puts a result's suggested number into the pasted text and leaves every other
 * line alone. `results` must come from checking this same text.
 */
export function applyFix(text, results, target) {
  const lines = text.split(/\r\n|\r|\n/);
  const line = lines[target.line - 1];
  const at = line.toUpperCase().indexOf(target.raw.toUpperCase());

  if (at >= 0) {
    lines[target.line - 1] =
      line.slice(0, at) + target.suggestion + line.slice(at + target.raw.length);
  } else {
    // The line held unusual characters that were cleaned up, so rebuild it.
    lines[target.line - 1] = results
      .filter((r) => r.line === target.line)
      .map((r) => (r === target ? r.suggestion : r.raw))
      .join(', ');
  }
  return lines.join('\n');
}
