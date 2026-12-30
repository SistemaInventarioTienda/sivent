export function formatIdentification(value: string, identification = true) {
  const n = value.replace(/\D/g, "").slice(0, identification ? 9 : 8);
  return identification
    ? n.replace(/^(\d)(\d{1,4})(\d*)$/, (_, a, b, c) => [a, b, c].filter(Boolean).join("-"))
    : n.replace(/^(\d{4})(\d+)$/, "$1-$2");
}
