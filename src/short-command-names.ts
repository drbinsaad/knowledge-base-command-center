/** Per-device choice, kept in Obsidian's App local storage, never in data.json. */
export const SHORT_COMMAND_NAMES_KEY = "ent-vault-command-center.short-command-names.v1";
const SHORT_PREFIX = "KBCC: ";

/**
 * Obsidian shows each command as "<public plugin name>: <name>" and keeps the
 * object it returned from addCommand, so swapping that prefix shows at once.
 * Anything unexpected is left alone; Reflect.set never throws on a read-only name.
 */
export function renameCommandPrefix(command: unknown, longName: string, short: boolean): void {
  const name = (command as { name?: unknown } | null)?.name;
  const long = `${longName}: `;
  const [from, to] = short ? [long, SHORT_PREFIX] : [SHORT_PREFIX, long];
  if (typeof name === "string" && name.startsWith(from) && typeof command === "object") {
    Reflect.set(command as object, "name", to + name.slice(from.length));
  }
}
