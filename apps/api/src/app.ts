import { EVENT_PREP_REVIEWED } from '@stamina/domain';
import {
  ApiPath,
  DatabaseStatus,
  HealthStatus,
  HttpStatus,
  healthResponseSchema,
  type HealthResponse,
} from '@stamina/contracts';
import { sql } from 'drizzle-orm';
import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { HTTPException } from 'hono/http-exception';
import type { AiGateway } from './ai/index.ts';
import { authenticate, type TokenVerifier } from './auth/index.ts';
import { isOriginAllowed } from './cors.ts';
import type { FieldCipher } from './crypto/index.ts';
import type { Db } from './db/types.ts';
import { ApiErrorCode } from './enums/api-error-code.ts';
import type { ErrorReporter } from './error-reporter.ts';
import { requestLog, type AppEnv, type LogSink } from './request-log.ts';
import { activityRoutes } from './routes/activity-routes.ts';
import { adaptationRoutes } from './routes/adaptation-routes.ts';
import { checkinRoutes } from './routes/checkin-routes.ts';
import { consentRoutes } from './routes/consent-routes.ts';
import { doctorOkRoutes } from './routes/doctor-ok-routes.ts';
import { exerciseRoutes } from './routes/exercise-routes.ts';
import { calendarRoutes } from './routes/calendar-routes.ts';
import { changeSetRoutes } from './routes/change-set-routes.ts';
import { exportRoutes } from './routes/export-routes.ts';
import { feedbackRoutes } from './routes/feedback-routes.ts';
import { inviteRoutes } from './routes/invite-routes.ts';
import { meRoutes } from './routes/me-routes.ts';
import { programRoutes } from './routes/program-routes.ts';
import { sessionRoutes } from './routes/session-routes.ts';
import { nutritionRoutes } from './routes/nutrition-routes.ts';
import { progressRoutes } from './routes/progress-routes.ts';
import { profileRoutes } from './routes/profile-routes.ts';
import { reminderRoutes } from './routes/reminder-routes.ts';
import { safetyRoutes } from './routes/safety-routes.ts';
import { screeningRoutes } from './routes/screening-routes.ts';
import { sportRoutes } from './routes/sport-routes.ts';
import { stopFlagRoutes } from './routes/stop-flag-routes.ts';
import { adviceRoutes } from './routes/advice-routes.ts';
import { exerciseDislikeRoutes } from './routes/exercise-dislike-routes.ts';
import { exerciseLikeRoutes } from './routes/exercise-like-routes.ts';
import { equipmentRoutes } from './routes/equipment-routes.ts';
import { trainingStyleRoutes } from './routes/training-style-routes.ts';
import { mealLogRoutes } from './routes/meal-log-routes.ts';
import { waterRoutes } from './routes/water-routes.ts';
import { weighInRoutes } from './routes/weigh-in-routes.ts';
import { HEALTH_DATA_PATHS } from './safety/config.ts';
import { requireHealthConsent } from './safety/require-health-consent.ts';

export interface AppDeps {
  db: Db;
  /** Every model call goes through it (caps, kill switch, call log); fakes or the unavailable provider sit behind it. */
  ai: AiGateway;
  /** Verifies the Bearer JWT on authenticated routes. */
  auth: TokenVerifier;
  /** Encrypts Screening answers at rest. */
  cipher: FieldCipher;
  corsOrigins?: readonly string[];
  /** Receives one allowlisted JSON line per request. Defaults to `console.log`. */
  log?: LogSink;
  /** Receives unexpected (5xx) errors. Omitted when no Sentry DSN is configured. */
  errorReporter?: ErrorReporter;
  /** The clock; a Program starts the day after it. Defaults to the system clock. */
  now?: () => Date;
  /** Whether tournament preparation is offered and applied. Defaults to the rules' own flag. */
  eventPrepReviewed?: boolean;
  /** What a browser subscribes to push with (the VAPID public key); omitted when push is not configured. */
  vapidPublicKey?: string;
}

export function createApp({
  db,
  ai,
  auth,
  cipher,
  corsOrigins = [],
  log = (line) => console.log(line),
  errorReporter,
  now = () => new Date(),
  vapidPublicKey,
  eventPrepReviewed = EVENT_PREP_REVIEWED,
}: AppDeps) {
  const app = new Hono<AppEnv>();

  app.use('*', requestLog(log));
  app.use(
    '*',
    cors({ origin: (origin) => (isOriginAllowed(origin, corsOrigins) ? origin : null) }),
  );

  app.onError(async (error, c) => {
    if (error instanceof HTTPException && error.status < 500) return error.getResponse();
    await errorReporter?.report(error, { requestId: c.get('requestId') });
    // The message is never echoed: it can embed what the user sent.
    return c.json({ error: ApiErrorCode.InternalError }, HttpStatus.InternalServerError);
  });

  app.get(ApiPath.Health, async (c) => {
    let body: HealthResponse;
    try {
      await db.execute(sql`select 1`);
      body = { status: HealthStatus.Ok, database: DatabaseStatus.Up };
    } catch {
      body = { status: HealthStatus.Degraded, database: DatabaseStatus.Down };
    }
    return c.json(
      healthResponseSchema.parse(body),
      body.status === HealthStatus.Ok ? HttpStatus.Ok : HttpStatus.ServiceUnavailable,
    );
  });

  // Health data is processed only while the health-data consent is active (see `requireHealthConsent`).
  // `/path/*` matches `/path` too. The route's own `authenticate` then finds the user already verified.
  for (const path of HEALTH_DATA_PATHS) {
    app.use(`${path}/*`, authenticate(auth), requireHealthConsent(db));
  }

  app.route(ApiPath.Me, meRoutes({ db, auth, now }));
  app.route(ApiPath.MeExport, exportRoutes({ db, auth, cipher, now }));
  app.route(ApiPath.Profile, profileRoutes({ db, auth, now }));
  app.route(ApiPath.Program, programRoutes({ db, ai, auth, now }));
  app.route(ApiPath.Calendar, calendarRoutes({ db, auth }));
  app.route(ApiPath.ChangeSets, changeSetRoutes({ db, auth, now }));
  app.route(ApiPath.Sessions, sessionRoutes({ db, auth, now }));
  app.route(ApiPath.Activities, activityRoutes({ db, auth, now, eventPrepReviewed }));
  app.route(ApiPath.Adaptations, adaptationRoutes({ db, auth, now }));
  app.route(ApiPath.Progress, progressRoutes({ db, auth, now }));
  app.route(ApiPath.WeighIns, weighInRoutes({ db, auth, now }));
  app.route(ApiPath.Nutrition, nutritionRoutes({ db, ai, auth, now }));
  app.route(ApiPath.Water, waterRoutes({ db, auth, now }));
  app.route(ApiPath.MealLogs, mealLogRoutes({ db, auth, now }));
  app.route(ApiPath.Checkins, checkinRoutes({ db, auth, now }));
  app.route(
    ApiPath.Reminders,
    reminderRoutes({ db, auth, vapidPublicKey: vapidPublicKey ?? null }),
  );
  app.route(ApiPath.Safety, safetyRoutes({ db, auth }));
  app.route(ApiPath.StopFlags, stopFlagRoutes({ db, auth, now }));
  app.route(ApiPath.Consent, consentRoutes({ db, auth }));
  app.route(ApiPath.Screening, screeningRoutes({ db, auth, cipher, now }));
  app.route(ApiPath.DoctorOk, doctorOkRoutes({ db, auth, now }));
  app.route(ApiPath.Invites, inviteRoutes({ db, auth }));
  app.route(ApiPath.Feedback, feedbackRoutes({ db, auth, now }));
  app.route(ApiPath.Exercises, exerciseRoutes({ db, auth }));
  app.route(ApiPath.ExerciseDislikes, exerciseDislikeRoutes({ db, auth }));
  app.route(ApiPath.ExerciseLikes, exerciseLikeRoutes({ db, auth }));
  app.route(ApiPath.TrainingStyle, trainingStyleRoutes({ db, auth }));
  app.route(ApiPath.Equipment, equipmentRoutes({ db, auth }));
  app.route(ApiPath.Advice, adviceRoutes({ db, ai, auth, now }));
  app.route(ApiPath.Sports, sportRoutes({ db, auth }));

  return app;
}
