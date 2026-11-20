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
    case "\r":
      return index + 1;
    default:
      state.field += char;
      state.atFieldStart = false;
      return index + 1;
  }
}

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

export function findColumn(header: string[], keys: string[]): number {
  for (let index = 0; index < header.length; index += 1) {
    if (keys.includes(normalize(header[index] ?? ""))) return index;
  }
  return -1;
}

export function cellAt(row: string[], index: number): string {
  return index < 0 ? "" : (row[index] ?? "").trim();
}
