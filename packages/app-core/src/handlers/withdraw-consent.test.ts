import { ConsentPurpose } from '@stamina/domain';
import { Locale } from '@stamina/i18n';
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import { describe, expect, it } from 'vitest';
import {
  AppErrorCode,
  exportData,
  getSafety,
  grantConsent,
  SafetyStatus,
  withdrawConsent,
} from '../index.ts';
import { createDexiePlanCache } from '../services/create-dexie-plan-cache.ts';
import { createLocalDatabase } from '../services/create-local-database.ts';
import { readyToTrain } from '../testing/ready-to-train.ts';
import { setupMediator } from '../testing/setup-mediator.ts';
import type { Services } from '../types.ts';

const WITHDRAWAL = { purpose: ConsentPurpose.HealthData } as const;

describe('withdrawConsent through the mediator', () => {
  it('takes the health-data consent back and keeps the disclaimer', async () => {
    const { mediator } = await readyToTrain();

    const state = await mediator.send(withdrawConsent(WITHDRAWAL));

    expect(state).toEqual({ granted: [ConsentPurpose.Disclaimer] });
    expect(await mediator.send(getSafety())).toEqual({
      status: SafetyStatus.ConsentNeeded,
      missing: [ConsentPurpose.HealthData],
    });
  });

  it('only stamps withdrawn_at on the consent row: the record stays, nothing else changes', async () => {
    const { mediator } = await readyToTrain();
    const before = (await mediator.send(exportData())).consents;

    await mediator.send(withdrawConsent(WITHDRAWAL));

    const after = (await mediator.send(exportData())).consents;
    expect(after).toHaveLength(before.length);
    for (const row of after) {
      const was = before.find(({ purpose }) => purpose === row.purpose)!;
      const withdrawn = row.purpose === ConsentPurpose.HealthData;
      expect({ ...row, withdrawnAt: null }).toEqual({ ...was, withdrawnAt: null });
      expect(row.withdrawnAt === null).toBe(!withdrawn);
    }
  });

  it('is harmless twice, and keeps the first withdrawal time', async () => {
    const { mediator } = await readyToTrain();
    await mediator.send(withdrawConsent(WITHDRAWAL));
    const first = (await mediator.send(exportData())).consents;

    expect(await mediator.send(withdrawConsent(WITHDRAWAL))).toEqual({
      granted: [ConsentPurpose.Disclaimer],
    });

    expect((await mediator.send(exportData())).consents).toEqual(first);
  });

  it('lets the person give the consent again: a new row, the old one stays withdrawn', async () => {
    const { mediator } = await readyToTrain();
    await mediator.send(withdrawConsent(WITHDRAWAL));

    const state = await mediator.send(
      grantConsent({ purpose: ConsentPurpose.HealthData, locale: Locale.El }),
    );

    expect(new Set(state.granted)).toEqual(new Set(Object.values(ConsentPurpose)));
    const rows = (await mediator.send(exportData())).consents.filter(
      ({ purpose }) => purpose === ConsentPurpose.HealthData,
    );
    expect(rows.map(({ withdrawnAt }) => withdrawnAt === null)).toEqual([false, true]);
  });

  it('refuses a purpose that cannot be withdrawn', async () => {
    const { mediator } = await readyToTrain();

    await expect(
      mediator.send(withdrawConsent({ purpose: ConsentPurpose.Disclaimer } as never)),
    ).rejects.toMatchObject({ code: AppErrorCode.ValidationFailed });
  });

  it('needs the network and a signed-in person', async () => {
    const network = { online: true };
    const offline = await readyToTrain(undefined, [], {
      network: { isOnline: () => network.online },
    });
    network.online = false;
    await expect(offline.mediator.send(withdrawConsent(WITHDRAWAL))).rejects.toMatchObject({
      code: AppErrorCode.Offline,
    });

    const { mediator } = setupMediator();
    await expect(mediator.send(withdrawConsent(WITHDRAWAL))).rejects.toMatchObject({
      code: AppErrorCode.Unauthorized,
    });
  });

  it('forgets the cached cleared Screening: it is not served offline after a withdrawal', async () => {
    const database = createLocalDatabase({ indexedDB: new IDBFactory(), IDBKeyRange });
    const planCache: Partial<Services> = { planCache: createDexiePlanCache(database) };
    const network = { online: true };
    const { mediator } = await readyToTrain(undefined, [], {
      network: { isOnline: () => network.online },
      ...planCache,
    });
    await mediator.send(getSafety());

    await mediator.send(withdrawConsent(WITHDRAWAL));
    network.online = false;

    await expect(mediator.send(getSafety())).rejects.toMatchObject({ code: AppErrorCode.Offline });
  });
});
