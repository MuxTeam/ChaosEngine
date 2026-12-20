import { readFileSync } from 'node:fs';
import { DomainError } from '../src/domain/validation.ts';
import { parseUsageMonitor, resolverUsageUpperBound, withinStopCeilings, type ResourceTotals } from '../src/platform/usageBudget.ts';

// Offline only: stdin must contain the exact candidate configuration, not a reconstructed secret.
// This verifies parser compatibility and two-call baseline headroom, not provenance or the live ledger.
try {
  const usage = parseUsageMonitor(readFileSync(0, 'utf8'));
  const twoCalls = Object.fromEntries(
    Object.entries(resolverUsageUpperBound).map(([key, value]) => [key, value * 2]),
  ) as ResourceTotals;
  if (!withinStopCeilings(usage.currentAppUsage, twoCalls)) {
    throw new DomainError('RESOURCE_BUDGET_BLOCKED', 'Resource budget unavailable (STOP_CEILING_REACHED); pause and verify current usage');
  }
  console.log('PASS: candidate parser and two-call baseline projection only; evidence provenance and existing ledger are not verified.');
} catch (error) {
  console.error(error instanceof DomainError ? error.message : 'BLOCKED: could not validate candidate configuration.');
  process.exitCode = 1;
}
