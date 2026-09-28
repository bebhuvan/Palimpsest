interface CsvState {
  rows: string[][];
  row: string[];
  field: string;
  quoted: boolean;
  atFieldStart: boolean;
}

function endField(state: CsvState): void {
  state.row.push(state.field);
  state.field = "";
  state.atFieldStart = true;
}

function endRow(state: CsvState): void {
  endField(state);
  const blank = state.row.length === 1 && state.row[0] === "";
  if (!blank) state.rows.push(state.row);
  state.row = [];
}

function consumeQuoted(state: CsvState, text: string, index: number, char: string): number {
  if (char !== '"') {
    state.field += char;
    return index + 1;
  }
  if (text[index + 1] === '"') {
    state.field += '"';
    return index + 2;
  }
  state.quoted = false;
  return index + 1;
}

function consumePlain(state: CsvState, index: number, char: string): number {
  switch (char) {
    case '"':
      // A quote opens quoting only as a field's first character; anywhere else it is literal
      // text, so an unquoted `Foo"bar` cannot swallow the rows that follow it.
      if (state.atFieldStart) state.quoted = true;
      else state.field += char;
      state.atFieldStart = false;
      return index + 1;
    case ",":
      endField(state);
      return index + 1;
    case "\n":
      endRow(state);
      return index + 1;
    // A lone CR from a Windows file is part of a line ending, never a row of its own.
    case "\r":
      return index + 1;
    default:
      state.field += char;
      state.atFieldStart = false;
      return index + 1;
  }
}

/**
 * RFC 4180 CSV shared by the dataset parsers: a double-quoted field may hold commas and
 * escaped `""` quotes. A stray opening quote at end of file is refused rather than
 * swallowing the remaining rows into one field.
 */
export function parseCsv(text: string): string[][] {
  const state: CsvState = { rows: [], row: [], field: "", quoted: false, atFieldStart: true };
  let index = 0;
  while (index < text.length) {
    const char = text[index] ?? "";
    index = state.quoted
      ? consumeQuoted(state, text, index, char)
      : consumePlain(state, index, char);
  }
  if (state.quoted) throw new Error("CSV ended inside an unterminated quote");
  endRow(state);
  return state.rows;
}

function normalize(cell: string): string {
  return cell
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

/** The index of the first header cell matching any key, or -1 when none does. */
export function findColumn(header: string[], keys: string[]): number {
  for (let index = 0; index < header.length; index += 1) {
    if (keys.includes(normalize(header[index] ?? ""))) return index;
  }
  return -1;
}

/** A trimmed cell, treating a negative (absent) column index as empty. */
export function cellAt(row: string[], index: number): string {
  return index < 0 ? "" : (row[index] ?? "").trim();
}
