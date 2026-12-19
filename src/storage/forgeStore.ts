import { Filter, FilterConditions, kvs } from '@forge/kvs';
import type { LeaseCondition, SnapshotStore, StorageOperation } from './snapshot.ts';

const LOCK_ENTITY = 'chaos-engine-lease-locks-v1';
type Lease = { token: string; leaseUntil: number };
export type ForgeKvsPort = Pick<typeof kvs, 'get' | 'entity' | 'transact'>;

function isLease(value: unknown): value is Lease {
  return !!value && typeof value === 'object' && !Array.isArray(value) &&
    typeof (value as Record<string, unknown>).token === 'string' &&
    Number.isSafeInteger((value as Record<string, unknown>).leaseUntil);
}

/** Forge TTL cleanup is asynchronous, so expired locks are reclaimed by an atomic owner-conditional delete. */
export function createForgeSnapshotStore(storage: ForgeKvsPort = kvs, now: () => number = Date.now): SnapshotStore {
  const locks = storage.entity<Lease>(LOCK_ENTITY);
  return {
    get: key => storage.get(key),
    acquireLease: async (key, token, leaseUntil, ttlSeconds) => {
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          await locks.set(key, { token, leaseUntil }, {
            keyPolicy: 'FAIL_IF_EXISTS',
            ttl: { value: ttlSeconds, unit: 'SECONDS' },
          });
          return true;
        } catch (setError) {
          const existing = await locks.get(key);
          if (existing === undefined) {
            if (attempt === 0) continue;
            throw setError;
          }
          if (!isLease(existing) || existing.leaseUntil > now()) return false;

          try {
            await storage.transact().delete(key, {
              entityName: LOCK_ENTITY,
              conditions: new Filter<Lease>().and('token', FilterConditions.equalTo(existing.token)),
            }).execute();
          } catch {
            return false;
          }
        }
      }
      return false;
    },
    releaseLease: async (key, token) => {
      await storage.transact().delete(key, {
        entityName: LOCK_ENTITY,
        conditions: new Filter<Lease>().and('token', FilterConditions.equalTo(token)),
      }).execute();
    },
    transact: async (operations: StorageOperation[], leaseCondition?: LeaseCondition) => {
      const transaction = storage.transact();
      if (leaseCondition) {
        transaction.check(leaseCondition.key, {
          entityName: LOCK_ENTITY,
          conditions: new Filter<Lease>().and('token', FilterConditions.equalTo(leaseCondition.token)),
        });
      }
      for (const operation of operations) {
        if (operation.kind === 'delete') transaction.delete(operation.key);
        else transaction.set(operation.key, operation.value, undefined, operation.ttlSeconds
          ? { ttl: { value: operation.ttlSeconds, unit: 'SECONDS' } }
          : undefined);
      }
      await transaction.execute();
    },
  };
}

export const forgeSnapshotStore = createForgeSnapshotStore();
