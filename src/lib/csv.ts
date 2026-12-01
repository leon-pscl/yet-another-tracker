const formulaPrefixes = ["=", "+", "-", "@", "\t", "\r"];

export function toCsv(rows: (string | number)[][]): string {
  return rows
    .map((row) =>
      row
        .map((cell) => {
          let value = String(cell ?? "");
          // Neutralise spreadsheet formulas from user-entered fields.
          if (formulaPrefixes.some((prefix) => value.startsWith(prefix))) value = `'${value}`;
          return /[",\r\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
        })
        .join(",")
    )
    .join("\r\n");
}
