/** `pointwise` algorithms run on one reading at a time; they are the only ones a blueprint may use. */
export const AlgorithmMode = { Pointwise: "pointwise" } as const;

/** What validating a step needs from the registry. */
export type AlgorithmSpec = {
  name: string;
  inputs: ReadonlyArray<string>;
  outputs: ReadonlyArray<string>;
  params: ReadonlyArray<{ name: string; calibration: boolean; required: boolean }>;
  mode: string;
};

export function algorithmNamed<T extends { name: string }>(catalog: ReadonlyArray<T>, name: string): T | undefined {
  return catalog.find((algorithm) => algorithm.name === name);
}

export function calibrationParams<P extends { calibration: boolean }>(
  spec: { params: ReadonlyArray<P> } | undefined,
): Array<P> {
  return (spec?.params ?? []).filter((param) => param.calibration);
}

export function configParams<P extends { calibration: boolean }>(
  spec: { params: ReadonlyArray<P> } | undefined,
): Array<P> {
  return (spec?.params ?? []).filter((param) => !param.calibration);
}
