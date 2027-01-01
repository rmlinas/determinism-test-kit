export type JsonScalar = string | number | boolean | null;

export type SelectedFields = Record<string, JsonScalar>;

export declare function select(
  result: object,
  keys: readonly string[],
): SelectedFields;

export type RunFunction = () => unknown | Promise<unknown>;

export type MakeRun = () => RunFunction | Promise<RunFunction>;

export interface RepeatOptions {
  makeRun: MakeRun;
  keys: readonly string[];
  runs?: number;
}

export interface RepeatReport {
  stable: boolean;
  completed: number;
  firstMismatch: number | null;
  changedKeys: string[];
}

export declare class RepeatRunError extends Error {
  readonly trial: number;
  readonly id?: string;
  constructor(trial: number, cause?: unknown, id?: string);
}

export declare function repeat(options: RepeatOptions): Promise<RepeatReport>;

export interface RepeatSuiteCase extends RepeatOptions {
  id: string;
}

export interface RepeatSuiteResult {
  id: string;
  report: RepeatReport;
}

export declare function repeatSuite(
  cases: readonly RepeatSuiteCase[],
): Promise<RepeatSuiteResult[]>;
