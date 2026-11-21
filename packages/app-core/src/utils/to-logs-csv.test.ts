import { SportKind, type UserExport } from '@stamina/contracts';
import {
  ActivitySource,
  Intensity,
  LaunchSport,
  MealLogStatus,
  WaterAmount,
} from '@stamina/domain';
import { describe, expect, it } from 'vitest';
import { CSV_LINE_END, LOGS_CSV_COLUMNS } from '../config.ts';
import { toLogsCsv } from './to-logs-csv.ts';

const SESSION_ID = '0198a3c4-0000-7000-8000-000000000001';
const HEADER = LOGS_CSV_COLUMNS.join(',');

function emptyExport(overrides: Partial<UserExport> = {}): UserExport {
  return {
    exportedAt: '2026-11-09T10:00:00.000Z',
    profile: null,
    consents: [],
    sportRequests: [],
    program: null,
    programHistory: [],
    setLogs: [],
    sessionLogs: [],
    activities: [],
    checkins: [],
    feedback: [],
    invitesIssued: [],
    adaptations: [],
    changeSets: [],
    stopFlags: [],
    weighIns: [],
    nutritionSetup: null,
    waterLogs: [],
    mealLogs: [],
    mealIdeaDays: [],
    reminder: null,
    exerciseDislikes: [],
    exerciseLikes: [],
    activityCancels: [],
    trainingStyle: null,
    equipment: [],
    screenings: [],
    ...overrides,
  };
}

const set = (loggedAt: string, setNumber = 1): UserExport['setLogs'][number] => ({
  id: `0198a3c4-0000-7000-8000-0000000001${setNumber}0`,
  sessionId: SESSION_ID,
  exerciseId: 'goblet-squat',
  setNumber,
  weightKg: 22.5,
  reps: 8,
  rpe: 7,
  loggedAt,
});

const activity = (
  loggedAt: string,
  sport: UserExport['activities'][number]['sport'],
): UserExport['activities'][number] => ({
  id: '0198a3c4-0000-7000-8000-000000000020',
  sport,
  date: '2026-11-08',
  minutes: 90,
  intensity: Intensity.Hard,
  hot: true,
  rpe: 8,
  load: 720,
  planned: true,
  source: ActivitySource.Manual,
  eventKind: null,
  loggedAt,
});

/** Splits on the CRLF the file uses, so a line break inside a quoted cell does not count. */
const lines = (csv: string) => csv.split(CSV_LINE_END);

describe('toLogsCsv', () => {
  it('is only the header row when there are no Logs', () => {
    expect(toLogsCsv(emptyExport())).toBe(HEADER);
  });

  it('writes one row per Log of every kind, with the columns of its kind filled', () => {
    const csv = toLogsCsv(
      emptyExport({
        setLogs: [set('2026-11-08T09:00:00.000Z')],
        sessionLogs: [
          {
            id: '0198a3c4-0000-7000-8000-000000000030',
            sessionId: SESSION_ID,
            rpe: 7,
            minutes: 45,
            load: 315,
            finishedAt: '2026-11-08T09:30:00.000Z',
          },
        ],
        activities: [
          activity('2026-11-08T18:00:00.000Z', {
            kind: SportKind.Launch,
            sport: LaunchSport.Padel,
          }),
        ],
        mealLogs: [
          {
            id: '0198a3c4-0000-7000-8000-000000000040',
            date: '2026-11-08',
            slotIndex: 1,
            status: MealLogStatus.Ate,
            templateId: 'mediterranean-lunch-2',
            ingredientId: null,
            loggedAt: '2026-11-08T12:00:00.000Z',
          },
        ],
        waterLogs: [
          {
            id: '0198a3c4-0000-7000-8000-000000000050',
            date: '2026-11-08',
            ml: WaterAmount.Small,
            loggedAt: '2026-11-08T13:00:00.000Z',
          },
        ],
      }),
    );

    expect(lines(csv)).toEqual([
      HEADER,
      `set,2026-11-08T09:00:00.000Z,,${SESSION_ID},goblet-squat,1,22.5,8,7,,,,,,,,,`,
      `session,2026-11-08T09:30:00.000Z,,${SESSION_ID},,,,,7,45,315,,,,,,,`,
      'meal,2026-11-08T12:00:00.000Z,2026-11-08,,,,,,,,,,,,1,ate,mediterranean-lunch-2,',
      'water,2026-11-08T13:00:00.000Z,2026-11-08,,,,,,,,,,,,,,,250',
      'activity,2026-11-08T18:00:00.000Z,2026-11-08,,,,,,8,90,720,padel,hard,true,,,,',
    ]);
  });

  it('lists the rows oldest first across kinds, and keeps the export order for equal times', () => {
    const csv = toLogsCsv(
      emptyExport({
        setLogs: [set('2026-11-09T08:00:00.000Z', 2), set('2026-11-07T08:00:00.000Z', 1)],
        activities: [
          activity('2026-11-08T08:00:00.000Z', {
            kind: SportKind.Launch,
            sport: LaunchSport.Padel,
          }),
          activity('2026-11-09T08:00:00.000Z', {
            kind: SportKind.Launch,
            sport: LaunchSport.Tennis,
          }),
        ],
      }),
    );

    const rows = lines(csv)
      .slice(1)
      .map((row) => row.split(',').slice(0, 2));
    expect(rows).toEqual([
      ['set', '2026-11-07T08:00:00.000Z'],
      ['activity', '2026-11-08T08:00:00.000Z'],
      ['set', '2026-11-09T08:00:00.000Z'],
      ['activity', '2026-11-09T08:00:00.000Z'],
    ]);
  });

  it('quotes a sport name with a comma, a quote or a line break, and stays one record', () => {
    const name = 'Beach, "volley"\nball';
    const csv = toLogsCsv(
      emptyExport({
        activities: [activity('2026-11-08T08:00:00.000Z', { kind: SportKind.Other, name })],
      }),
    );

    expect(csv).toContain(',"Beach, ""volley""\nball",');
    expect(csv.split(CSV_LINE_END)).toHaveLength(2);
  });

  it('does not let a typed sport name run as a spreadsheet formula', () => {
    const csv = toLogsCsv(
      emptyExport({
        activities: [
          activity('2026-11-08T08:00:00.000Z', { kind: SportKind.Other, name: '=HYPERLINK("x")' }),
        ],
      }),
    );

    expect(csv).toContain(`,"'=HYPERLINK(""x"")",`);
  });

  it('leaves out everything that is not a Log', () => {
    const csv = toLogsCsv(
      emptyExport({
        consents: [
          {
            purpose: 'health-data',
            textVersion: '1',
            locale: 'en',
            grantedAt: '2026-11-01T00:00:00.000Z',
            withdrawnAt: null,
          },
        ] as UserExport['consents'],
        sportRequests: [{ sportId: 'x', name: 'Curling', requestedAt: '2026-11-01T00:00:00.000Z' }],
      }),
    );

    expect(csv).toBe(HEADER);
  });
});
