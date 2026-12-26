type WasmOutput = {
  readonly stdout: string;
  readonly stderr: string;
  readonly exitCode: number;
  free: () => void;
};

export const readOutput = (output: WasmOutput) => {
  try {
    return (output.exitCode === 0 ? output.stdout : output.stderr).replace(
      /\n$/u,
      "",
    );
  } finally {
    output.free();
  }
};
