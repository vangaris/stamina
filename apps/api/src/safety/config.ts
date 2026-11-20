import { ApiPath } from '@stamina/contracts';

/**
 * The route prefixes that process health data (Screening, stop flags, training, Check-ins,
 * Nutrition and everything computed from them). Each answers `403 consent_required` once the
 * health-data consent is withdrawn. Not in the list on purpose: `/me`, `/me/export`, `/consent*`,
 * `/safety` (the state the client reads to learn what to ask), `/profile`, `/feedback`,
 * `/exercises`, `/sports`, `/reminders` (settings and device, no health data), and `/invites`:
 * only `GET /invites` reads health-data tables (to tell whether the person is active), so that one
 * method is gated in its own route (`requireHealthConsent`), while `POST /invites/check` stays public.
 */
export const HEALTH_DATA_PATHS: readonly ApiPath[] = [
  ApiPath.Screening,
  ApiPath.StopFlags,
  ApiPath.Program,
  ApiPath.Calendar,
  ApiPath.ChangeSets,
  ApiPath.Sessions,
  ApiPath.Activities,
  ApiPath.Checkins,
  ApiPath.Adaptations,
  ApiPath.Progress,
  ApiPath.WeighIns,
  ApiPath.Nutrition,
  ApiPath.Water,
  ApiPath.MealLogs,
  ApiPath.ExerciseDislikes,
  ApiPath.ExerciseLikes,
  ApiPath.Advice,
];
