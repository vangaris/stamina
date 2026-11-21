/** Paths of the API, shared by the typed client and the server's routes. */
export enum ApiPath {
  Health = '/health',
  Me = '/me',
  /** The signed-in user's data as JSON. */
  MeExport = '/me/export',
  Profile = '/profile',
  /** `GET` the signed-in person's own invite codes (issued on read, up to the cap); `POST /invites/check` checks a code (no sign-in). */
  Invites = '/invites',
  /** The curated exercise library, filtered by the query string. */
  Exercises = '/exercises',
  /** `POST` asks one ready-made question about one item of the plan; always `200` with text or why there is none. */
  Advice = '/advice',
  /** The sports the signed-in user may see: approved ones, plus their own requests. */
  Sports = '/sports',
  /** What the signed-in user has consented to and their latest Screening. */
  Safety = '/safety',
  Consent = '/consent',
  /** `POST` takes the health-data consent back; the health-data routes then answer `403 consent_required`. */
  ConsentWithdraw = '/consent/withdraw',
  Screening = '/screening',
  /** "A doctor has said I can train", after a referral. */
  DoctorOk = '/screening/doctor-ok',
  /** The Screening questions asked again after a stop flag. */
  ScreeningRecheck = '/screening/recheck',
  /** `POST` reports a stop flag; `POST /safety/stop-flags/confirm` ends the pauses. */
  StopFlags = '/safety/stop-flags',
  /** `POST /checkins` sends the daily Check-in; `GET /checkins/latest` reads the latest. */
  Checkins = '/checkins',
  /** `POST` sends a note; `GET /feedback/prompt` says whether the week-4 prompt is due; `POST /feedback/week4` answers it. */
  Feedback = '/feedback',
  /** The daily Check-in reminder: `GET` reads it, `PUT` saves it; `PUT`/`DELETE /reminders/push-subscription` register or remove this device. */
  Reminders = '/reminders',
  /** The signed-in user's Program: `GET` reads the week, `POST` creates it if there is none. */
  Program = '/program',
  /** One Session: `GET /sessions/{id}`, `POST /sessions/{id}/sets`, `POST /sessions/{id}/finish`. */
  Sessions = '/sessions',
  /** Activities: `POST /activities` logs one, `GET /activities/week` reads this week's Load. */
  Activities = '/activities',
  /** Adaptation suggestions: `GET /adaptations` lists the pending ones; `POST /adaptations/{id}/accept` and `/decline` decide one. */
  Adaptations = '/adaptations',
  /** The Calendar: `GET /calendar?from=&to=` reads one cell per day, at most 42 days. */
  Calendar = '/calendar',
  /** Accepted changes to the Program: `GET /change-sets` lists them, `POST /change-sets/{id}/undo` undoes one. */
  ChangeSets = '/change-sets',
  /** How the week is going: `GET /progress` reads Sessions, Activities, the Load bars, the verdict and the weigh-in state. */
  Progress = '/progress',
  /** The optional weekly weigh-in: `POST /weigh-ins` stores one (kilograms). */
  WeighIns = '/weigh-ins',
  /** Meals: `GET /nutrition?date=` reads the day's targets, `PUT /nutrition/setup` saves the Unlock Meals setup. */
  Nutrition = '/nutrition',
  /** `POST /water` logs 250 or 500 ml, idempotent on the client-made id. */
  Water = '/water',
  /** The exercises the person does not want in their plan: `GET` reads the list, `PUT` replaces it. */
  ExerciseDislikes = '/exercise-dislikes',
  ExerciseLikes = '/exercise-likes',
  TrainingStyle = '/training-style',
  Equipment = '/equipment',
  /** `POST /meal-logs` records ate it / something else / skipped for a meal slot, idempotent on the client-made id. */
  MealLogs = '/meal-logs',
}
