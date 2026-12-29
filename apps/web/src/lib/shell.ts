/** Single quotes for a POSIX shell, so a password with `$` or `!` survives pasting. */
export function shellQuote(value: string): string {
  return `'${value.replaceAll("'", `'\\''`)}'`;
}
