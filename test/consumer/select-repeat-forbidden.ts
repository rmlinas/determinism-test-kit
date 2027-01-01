import { select } from 'determinism-test-kit/select';

void select({ joined: 'apple,banana,cherry' }, ['joined']);

async function forbidden(): Promise<void> {
  // @ts-expect-error The select submodule does not export repeat.
  const repeatExport = await import('determinism-test-kit/select').then((mod) => mod.repeat);
  void repeatExport;
}

void forbidden;
