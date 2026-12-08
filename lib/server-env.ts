import "server-only";

export function readServerEnv(name: string) {
  const value = process.env[name]?.trim();
  if (!value) return undefined;

  const quote = value[0];
  if (
    (quote === "\"" || quote === "'") &&
    value[value.length - 1] === quote
  ) {
    return value.slice(1, -1).trim() || undefined;
  }

  return value;
}
