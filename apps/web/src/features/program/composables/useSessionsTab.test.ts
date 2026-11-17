import { finishSession } from '@stamina/app-core';
import { newId } from '@stamina/ids';
import { describe, expect, it, vi } from 'vitest';
import { watch } from 'vue';
import { ProgramMessageKey } from '../enums/program-message-key.ts';
import { ProgramPhase } from '../enums/program-phase.ts';
import { setupProgram } from '../testing/setup-program.ts';
import { useSessionsTab } from './useSessionsTab.ts';

describe('useSessionsTab', () => {
  it('lists the week’s Sessions in date order and starts on the first', async () => {
    const { mediator, services } = await setupProgram();
    await services.api.createProgram();
    const tab = useSessionsTab({ onNavigate: vi.fn(), mediator });

    await tab.load();

    expect(tab.phase.value).toBe(ProgramPhase.Ready);
    const dates = tab.sessions.value.map(({ date }) => date);
    expect(dates).toHaveLength(3);
    expect(dates).toEqual([...dates].sort());
    expect(tab.index.value).toBe(0);
  });

  it('starts on the first Session that is not done', async () => {
    const { mediator, services } = await setupProgram();
    const created = await services.api.createProgram();
    if (!('program' in created)) throw new Error('no Program');
    await mediator.send(finishSession(created.program.sessions[0]!.id, { id: newId(), rpe: 7 }));
    const tab = useSessionsTab({ onNavigate: vi.fn(), mediator });

    await tab.load();

    expect(tab.index.value).toBe(1);
  });

  it('is not Ready until the start slide is set, so the carousel mounts on it', async () => {
    const { mediator, services } = await setupProgram();
    const created = await services.api.createProgram();
    if (!('program' in created)) throw new Error('no Program');
    await mediator.send(finishSession(created.program.sessions[0]!.id, { id: newId(), rpe: 7 }));
    const tab = useSessionsTab({ onNavigate: vi.fn(), mediator });
    const seen: [ProgramPhase, number][] = [];
    watch(tab.phase, (phase) => seen.push([phase, tab.index.value]), { flush: 'sync' });

    await tab.load();

    expect(seen.filter(([phase]) => phase === ProgramPhase.Ready)).toEqual([
      [ProgramPhase.Ready, 1],
    ]);
  });

  it('says there is no Program yet, with no Sessions, and does not create one', async () => {
    const { mediator, services } = await setupProgram();
    const tab = useSessionsTab({ onNavigate: vi.fn(), mediator });

    await tab.load();

    expect(tab.phase.value).toBe(ProgramPhase.Unavailable);
    expect(tab.messageKey.value).toBe(ProgramMessageKey.NoProgramYet);
    expect(tab.sessions.value).toEqual([]);
    expect(await services.api.getProgram()).toBeNull();
  });
});
