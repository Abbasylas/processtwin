/** Only invitation links may be returned to after signing in. */
export function safeNext(value: string | string[] | undefined) {
  return typeof value === "string" && /^\/invite\/[\w-]+$/.test(value)
    ? value
    : "/projects";
}
