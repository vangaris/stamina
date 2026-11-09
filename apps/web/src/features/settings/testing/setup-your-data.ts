import {
  createAppMediator,
  createServices,
  FAKE_INVITE,
  ServicesMode,
  type Services,
} from '@stamina/app-core';
import {
  SportKind,
  type ApiClient,
  type ProfileAnswers,
  type ScreeningSubmission,
} from '@stamina/contracts';
import {
  ConsentPurpose,
  Goal,
  Intensity,
  LaunchSport,
  Need,
  SCREENING_QUESTIONS,
  StartingLevel,
  Units,
  Weekday,
} from '@stamina/domain';
import { Locale } from '@stamina/i18n';

const EMAIL = 'ada@example.com';
const FAKE_CODE = '424242';

const PROFILE: ProfileAnswers = {
  needs: Need.Both,
  birthYear: 1990,
  country: 'GR',
  sport: { kind: SportKind.Launch, sport: LaunchSport.Padel },
  playDays: [Weekday.Tue],
  playVaries: false,
  playMinutes: 90,
  playIntensity: Intensity.Moderate,
  goal: Goal.Strength,
  trainingWeek: {
    sessionsPerWeek: 3,
    sessionMinutes: 45,
    availableDays: [Weekday.Mon, Weekday.Wed, Weekday.Fri],
  },
  locale: Locale.En,
  units: Units.Metric,
};

const ALL_NO: ScreeningSubmission = {
  answers: Object.fromEntries(
    SCREENING_QUESTIONS.map((question) => [question, false]),
  ) as ScreeningSubmission['answers'],
  bodyAreas: [],
  startingLevel: StartingLevel.Beginner,
};

export interface SetupYourDataOptions {
  signedIn?: boolean;
  /** Replaces some API calls. */
  api?: (base: ApiClient) => Partial<ApiClient>;
}

/** The real mediator over the in-memory services: signed in, onboarded, both consents given and cleared by an all-no Screening. */
export async function setupYourData({ signedIn = true, api }: SetupYourDataOptions = {}) {
  const services: Services = createServices({ mode: ServicesMode.Test });
  if (api) services.api = { ...services.api, ...api(services.api) };
  if (signedIn) {
    await services.auth.verifyEmailCode(EMAIL, FAKE_CODE);
    await services.api.saveProfile({ ...PROFILE, inviteCode: FAKE_INVITE.validCode });
    for (const purpose of Object.values(ConsentPurpose)) {
      await services.api.grantConsent({ purpose, locale: Locale.En });
    }
    await services.api.saveScreening(ALL_NO);
  }
  const mediator = createAppMediator({
    services,
    stores: { health: { set: () => undefined }, session: { set: () => undefined } },
  });
  return { services, mediator };
}
