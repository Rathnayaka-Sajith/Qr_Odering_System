/** Reads comma-separated fields, including escaped quotes and embedded newlines. */
export function parseMenuCsv(input: string) {
  const text = input.replace(/^\uFEFF/, '');
  const records: string[][] = [];
  let row: string[] = [];
  let field = '';
  let quoted = false;
  let closedQuote = false;

  function endField() {
    row.push(field.trim());
    field = '';
    closedQuote = false;
  }
  function endRecord() {
    endField();
    if (row.length > 1 || row[0]) records.push(row);
    row = [];
  }

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch !== '"') field += ch;
      else if (text[i + 1] === '"') { field += '"'; i++; }
      else { quoted = false; closedQuote = true; }
    } else if (ch === ',') endField();
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      endRecord();
    } else if (ch === '"' && !field && !closedQuote) quoted = true;
    else if (ch === '"' || closedQuote) throw new Error('Invalid quoting in the CSV file.');
    else field += ch;
  }
  if (quoted) throw new Error('A quoted CSV field is missing its closing quotation mark.');
  endRecord();
  const [headers, ...rows] = records;
  if (!headers || !rows.length) throw new Error('Include a header and at least one menu item.');
  if (headers.some(h => !h) || new Set(headers).size !== headers.length) throw new Error('Use a unique name for every column.');
  return { headers, rows: rows.map((cells, index) => {
    if (cells.length !== headers.length) throw new Error(`Record ${index + 2} has the wrong number of columns.`);
    return Object.fromEntries(headers.map((header, i) => [header, cells[i]]));
  }) };
}
