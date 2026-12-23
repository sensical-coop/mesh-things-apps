export const ProtocolStatus = {
  Current: "current",
  Supported: "supported",
  Deprecated: "deprecated",
  Sunset: "sunset",
} as const;
export type ProtocolStatus = (typeof ProtocolStatus)[keyof typeof ProtocolStatus];

/** Whether a mesh can be declared on a version: not past its sunset, unless it is already on it. */
export function isChoosableProtocol(
  protocol: { version: string; status: ProtocolStatus },
  current: string | null | undefined,
): boolean {
  return protocol.status !== ProtocolStatus.Sunset || protocol.version === current;
}

/** Orders versions such as `2.7` and `2.10` by their numbers, not as text. */
function compareProtocols(a: string, b: string): number {
  const left = a.split(".").map(Number);
  const right = b.split(".").map(Number);
  for (let i = 0; i < Math.max(left.length, right.length); i++) {
    const diff = (left[i] ?? 0) - (right[i] ?? 0);
    if (diff !== 0) {
      return diff;
    }
  }
  return 0;
}

/**
 * Why a device's readings are lost or misread under its mesh's protocol, or null while they are not:
 * - `unsupported`: it runs a version newer than every one this instance decodes;
 * - `ahead`: it sends fields its mesh's version does not know, and `version` decodes them;
 * - `behind`: its firmware speaks an older version, `version`, which reads some values differently.
 */
export type ProtocolMismatch =
  | { kind: "unsupported" }
  | { kind: "ahead"; version: string }
  | { kind: "behind"; version: string };

const UNSUPPORTED_PROTOCOL = "unsupported";

export function protocolMismatch(device: {
  protocol: string;
  observedProtocol?: string | null;
  firmwareProtocol?: string | null;
  mismatch: boolean;
}): ProtocolMismatch | null {
  if (!device.mismatch) {
    return null;
  }
  const { observedProtocol: observed, firmwareProtocol: firmware } = device;
  if (observed === UNSUPPORTED_PROTOCOL || firmware === UNSUPPORTED_PROTOCOL) {
    return { kind: "unsupported" };
  }
  if (firmware && compareProtocols(firmware, device.protocol) < 0) {
    return { kind: "behind", version: firmware };
  }
  return { kind: "ahead", version: observed ?? firmware ?? device.protocol };
}
