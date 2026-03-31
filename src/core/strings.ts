export function maskToken(token: string): string {
  if (token.length <= 8) {
    return "*".repeat(token.length);
  }
  const start = token.slice(0, 4);
  const end = token.slice(-4);
  return `${start}...${end}`;
}

export function deriveExcerpt(text: string, maxLength = 120): string {
  if (text.length <= maxLength) {
    return text;
  }
  return text.slice(0, maxLength).trimEnd() + "...";
}
