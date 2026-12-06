/** Field name to message, the same keys the API answers 400 with. */
export type SourceErrors = Partial<Record<"server" | "topic" | "qos", string>>;

/** `host:port` with a port in 1–65535. */
function isHostPort(value: string): boolean {
  const at = value.lastIndexOf(":");
  if (at <= 0) {
    return false;
  }
  const port = value.slice(at + 1);
  return /^\d+$/.test(port) && Number(port) > 0 && Number(port) < 65_536;
}

/** A plain filter: `$share` and `$SYS` topics are refused. */
function isPlainTopic(value: string): boolean {
  return value !== "" && !value.startsWith("$");
}

/** The checks of the API's source write that need no server configuration; the server answers the rest with a 400. */
export function validateSource(input: { server?: string; topic?: string; qos?: number }): SourceErrors {
  const errors: SourceErrors = {};
  const server = input.server?.trim();
  const topic = input.topic?.trim();
  if (server !== undefined && !isHostPort(server)) {
    errors.server = "Must be host:port.";
  }
  if (topic !== undefined && !isPlainTopic(topic)) {
    errors.topic = "Must be a plain topic filter; $share and $SYS topics are not accepted.";
  }
  if (input.qos !== undefined && input.qos !== 0 && input.qos !== 1) {
    errors.qos = "Must be 0 or 1.";
  }
  return errors;
}
