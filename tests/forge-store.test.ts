import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createForgeSnapshotStore, type ForgeKvsPort } from '../src/storage/forgeStore.ts';

type LockRecord = { token: string; leaseUntil: number };
type Conditions = { filters(): Array<{ property: string; condition: string; values: unknown[] }> };

function fakeForgeKvs(seed = new Map<string, unknown>()) {
  const primary = new Map<string, unknown>();
  const setOptions: Array<{ keyPolicy?: string; ttl?: { unit: string; value: number } }> = [];
  let entityName = '';
  const entity = {
    get: async <T>(key: string) => seed.get(key) as T | undefined,
    set: async (key: string, value: unknown, options?: { keyPolicy?: string; ttl?: { unit: string; value: number } }) => {
      setOptions.push(options ?? {});
      if (seed.has(key)) throw new Error('key already exists');
      seed.set(key, value);
    },
  };
  const storage = {
    get: async <T>(key: string) => primary.get(key) as T | undefined,
    entity: (name: string) => { entityName = name; return entity; },
    transact: () => {
      let deletion: { key: string; entity?: { entityName: string; conditions?: Conditions } } | undefined;
      const builder = {
        set: () => builder,
        delete: (key: string, target?: { entityName: string; conditions?: Conditions }) => {
          deletion = { key, entity: target };
          return builder;
        },
        execute: async () => {
          if (!deletion) return;
          assert.equal(deletion.entity?.entityName, entityName);
          const current = seed.get(deletion.key) as Record<string, unknown> | undefined;
          const filters = deletion.entity?.conditions?.filters() ?? [];
          if (!current || !filters.every(filter => filter.condition === 'EQUAL_TO' && current[filter.property] === filter.values[0])) {
            throw new Error('conditional entity delete did not match');
          }
          seed.delete(deletion.key);
        },
      };
      return builder;
    },
  } as unknown as ForgeKvsPort;
  return { storage, setOptions, seed };
}

test('expired KVS lease is reclaimed despite asynchronous TTL deletion', async () => {
  const now = 1_800_000_000_000;
  const key = 'resource-budget:v1:lock';
  const { storage, setOptions, seed } = fakeForgeKvs(new Map([[key, { token: 'expired-owner', leaseUntil: now - 1 } satisfies LockRecord]]));
  const store = createForgeSnapshotStore(storage, () => now);

  assert.equal(await store.acquireLease(key, 'new-owner', now + 30_000, 30), true);
  assert.deepEqual(seed.get(key), { token: 'new-owner', leaseUntil: now + 30_000 });
  assert.deepEqual(setOptions.at(-1), { keyPolicy: 'FAIL_IF_EXISTS', ttl: { value: 30, unit: 'SECONDS' } });
});

test('lease release conditionally deletes only the current token', async () => {
  const key = 'scope-lock:test';
  const { storage, seed } = fakeForgeKvs(new Map([[key, { token: 'new-owner', leaseUntil: Date.now() + 30_000 } satisfies LockRecord]]));
  const store = createForgeSnapshotStore(storage);

  await assert.rejects(store.releaseLease(key, 'old-owner'));
  assert.equal(seed.has(key), true);
  await store.releaseLease(key, 'new-owner');
  assert.equal(seed.has(key), false);
});

test('concurrent callers cannot both reclaim the same expired lease', async () => {
  const now = 1_800_000_000_000;
  const key = 'resource-budget:v1:lock';
  const { storage, seed } = fakeForgeKvs(new Map([[key, { token: 'expired-owner', leaseUntil: now - 1 } satisfies LockRecord]]));
  const left = createForgeSnapshotStore(storage, () => now);
  const right = createForgeSnapshotStore(storage, () => now);

  const acquired = await Promise.all([
    left.acquireLease(key, 'left-owner', now + 30_000, 30),
    right.acquireLease(key, 'right-owner', now + 30_000, 30),
  ]);
  assert.equal(acquired.filter(Boolean).length, 1);
  const current = seed.get(key) as LockRecord;
  assert.ok(['left-owner', 'right-owner'].includes(current.token));
});
