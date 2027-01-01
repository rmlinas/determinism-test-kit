import { select, type SelectedFields } from 'determinism-test-kit/select';

const selected: SelectedFields = select({ joined: 'apple,banana', extra: 1 }, ['joined']);
void selected.joined;

async function forbiddenSelectImports(): Promise<void> {
  // @ts-expect-error The select submodule does not export repeat.
  const repeatModule = await import('determinism-test-kit/select').then((mod) => mod.repeat);
  // @ts-expect-error The select submodule does not export RepeatRunError.
  const errorModule = await import('determinism-test-kit/select').then((mod) => mod.RepeatRunError);
  void repeatModule;
  void errorModule;
}

void forbiddenSelectImports;
