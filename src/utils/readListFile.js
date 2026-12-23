const MAX_BYTES = 2 * 1024 * 1024;

/** Returns the text of a CSV or text file, or throws a message for the visitor. */
export async function readListFile(file) {
  if (/\.(xlsx?|ods|numbers|pdf|docx?)$/i.test(file.name)) {
    throw new Error('This file type cannot be read here. Save it as CSV first, then open it.');
  }
  if (file.size > MAX_BYTES) {
    throw new Error('This file is larger than 2 MB. Split it into smaller files.');
  }
  const text = await file.text();
  if (text.includes('\0')) {
    throw new Error('This does not look like a text file. Save it as CSV first, then open it.');
  }
  if (!text.trim()) throw new Error('This file is empty.');

  // The first line of a CSV is usually column names. It has no digits.
  const [first, ...rest] = text.split(/\r\n|\r|\n/);
  const isHeader = rest.some((line) => line.trim()) && !/\d/.test(first);
  return (isHeader ? rest : [first, ...rest]).join('\n').trim();
}
