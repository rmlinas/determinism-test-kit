export type JsonScalar = string | number | boolean | null;

export type SelectedFields = Record<string, JsonScalar>;

export declare function select(
  result: object,
  keys: readonly string[],
): SelectedFields;
