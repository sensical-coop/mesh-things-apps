export const SourceStatus = { Connected: "connected", Disconnected: "disconnected", Paused: "paused" } as const;
export type SourceStatus = (typeof SourceStatus)[keyof typeof SourceStatus];
