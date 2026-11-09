import { SportKind, type UserExport } from '@stamina/contracts';
import { CSV_LINE_END, LOGS_CSV_COLUMNS } from '../config.ts';
import { LogKind } from '../enums/log-kind.ts';
import { LogsCsvColumn } from '../enums/logs-csv-column.ts';
import { toCsvCell } from './to-csv-cell.ts';

type Row = Partial<Record<LogsCsvColumn, string | number | boolean>>;

const loggedAt = (row: Row) => Date.parse(String(row[LogsCsvColumn.LoggedAt]));

function toRows(data: UserExport): Row[] {
  return [
    ...data.setLogs.map((log): Row => ({
      [LogsCsvColumn.Kind]: LogKind.Set,
      [LogsCsvColumn.LoggedAt]: log.loggedAt,
      [LogsCsvColumn.SessionId]: log.sessionId,
      [LogsCsvColumn.ExerciseId]: log.exerciseId,
      [LogsCsvColumn.SetNumber]: log.setNumber,
      [LogsCsvColumn.WeightKg]: log.weightKg,
      [LogsCsvColumn.Reps]: log.reps,
      [LogsCsvColumn.Rpe]: log.rpe,
    })),
    ...data.sessionLogs.map((log): Row => ({
      [LogsCsvColumn.Kind]: LogKind.Session,
      [LogsCsvColumn.LoggedAt]: log.finishedAt,
      [LogsCsvColumn.SessionId]: log.sessionId,
      [LogsCsvColumn.Minutes]: log.minutes,
      [LogsCsvColumn.Rpe]: log.rpe,
      [LogsCsvColumn.Load]: log.load,
    })),
    ...data.activities.map((log): Row => ({
      [LogsCsvColumn.Kind]: LogKind.Activity,
      [LogsCsvColumn.LoggedAt]: log.loggedAt,
      [LogsCsvColumn.Date]: log.date,
      [LogsCsvColumn.Sport]: log.sport.kind === SportKind.Launch ? log.sport.sport : log.sport.name,
      [LogsCsvColumn.Minutes]: log.minutes,
      [LogsCsvColumn.Intensity]: log.intensity,
      [LogsCsvColumn.Hot]: log.hot,
      [LogsCsvColumn.Rpe]: log.rpe,
      [LogsCsvColumn.Load]: log.load,
    })),
    ...data.mealLogs.map((log): Row => ({
      [LogsCsvColumn.Kind]: LogKind.Meal,
      [LogsCsvColumn.LoggedAt]: log.loggedAt,
      [LogsCsvColumn.Date]: log.date,
      [LogsCsvColumn.SlotIndex]: log.slotIndex,
      [LogsCsvColumn.MealStatus]: log.status,
      ...(log.templateId === null ? {} : { [LogsCsvColumn.MealTemplate]: log.templateId }),
    })),
    ...data.waterLogs.map((log): Row => ({
      [LogsCsvColumn.Kind]: LogKind.Water,
      [LogsCsvColumn.LoggedAt]: log.loggedAt,
      [LogsCsvColumn.Date]: log.date,
      [LogsCsvColumn.WaterMl]: log.ml,
    })),
  ];
}

/**
 * The person's Logs as one spreadsheet-ready CSV (RFC 4180, CRLF line ends): a header row, then
 * a row per set, finished Session, Activity, meal log and water log, oldest first (the order the
 * export lists them in, kept for equal times). Holds only what the export already holds. Never logged.
 */
export function toLogsCsv(userExport: UserExport): string {
  const rows = toRows(userExport).sort((a, b) => loggedAt(a) - loggedAt(b));
  return [
    LOGS_CSV_COLUMNS.join(','),
    ...rows.map((row) => LOGS_CSV_COLUMNS.map((column) => toCsvCell(row[column])).join(',')),
  ].join(CSV_LINE_END);
}
