import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router';
import { UNGATED_ROUTES } from './config.ts';
import { useMediator } from './mediator.ts';
import { RouteName } from './enums/route-name.ts';
import { RoutePath } from './enums/route-path.ts';
import { TabId } from './enums/tab-id.ts';
import { createSafetyGuard } from './utils/create-safety-guard.ts';

/** Labels are message keys (`nav.<id>`); the shell translates them. */
export const tabs = [
  { id: TabId.Calendar, path: RoutePath.Calendar },
  { id: TabId.Meals, path: RoutePath.Meals },
  { id: TabId.Progress, path: RoutePath.Progress },
] as const;

const routes: RouteRecordRaw[] = [
  { path: RoutePath.Root, redirect: RoutePath.Calendar },
  // Today lives in the Calendar's Day view now; the old address (a bookmark, a push) lands there.
  { path: RoutePath.Today, redirect: RoutePath.Calendar },
  {
    path: RoutePath.Calendar,
    name: RouteName.Calendar,
    component: () => import('./pages/CalendarPage.vue'),
  },
  {
    path: RoutePath.SessionDetail,
    name: RouteName.SessionDetail,
    props: true,
    component: () => import('./features/session/index.ts').then((m) => m.SessionContainer),
  },
  {
    path: RoutePath.Meals,
    name: RouteName.Meals,
    component: () => import('./pages/MealsPage.vue'),
  },
  {
    path: RoutePath.Progress,
    name: RouteName.Progress,
    component: () => import('./pages/ProgressPage.vue'),
  },
  {
    path: RoutePath.Settings,
    name: RouteName.Settings,
    component: () => import('./features/settings/index.ts').then((m) => m.SettingsContainer),
  },
  {
    path: RoutePath.SettingsSafety,
    name: RouteName.SettingsSafety,
    component: () => import('./features/settings/index.ts').then((m) => m.SettingsSafetyContainer),
  },
  {
    path: RoutePath.SettingsData,
    name: RouteName.SettingsData,
    component: () => import('./features/settings/index.ts').then((m) => m.SettingsDataContainer),
  },
  {
    path: RoutePath.SettingsReminders,
    name: RouteName.SettingsReminders,
    component: () =>
      import('./features/reminders/index.ts').then((m) => m.ReminderSettingsContainer),
  },
  {
    path: RoutePath.SettingsFood,
    name: RouteName.SettingsFood,
    component: () => import('./features/nutrition/index.ts').then((m) => m.FoodDislikesContainer),
  },
  {
    path: RoutePath.SettingsExercises,
    name: RouteName.SettingsExercises,
    component: () =>
      import('./features/exercise-dislikes/index.ts').then((m) => m.ExerciseDislikesContainer),
  },
  {
    path: RoutePath.SettingsLikes,
    name: RouteName.SettingsLikes,
    component: () =>
      import('./features/exercise-likes/index.ts').then((m) => m.ExerciseLikesContainer),
  },
  {
    path: RoutePath.SettingsStyle,
    name: RouteName.SettingsStyle,
    component: () =>
      import('./features/training-style/index.ts').then((m) => m.TrainingStyleContainer),
  },
  {
    path: RoutePath.SettingsFoodLikes,
    name: RouteName.SettingsFoodLikes,
    component: () => import('./features/nutrition/index.ts').then((m) => m.FoodLikesContainer),
  },
  {
    path: RoutePath.SettingsEquipment,
    name: RouteName.SettingsEquipment,
    component: () => import('./features/equipment/index.ts').then((m) => m.EquipmentContainer),
  },
  {
    path: RoutePath.SettingsHow,
    name: RouteName.SettingsHow,
    component: () => import('./features/settings/index.ts').then((m) => m.HowItWorksContainer),
  },
  {
    path: RoutePath.SettingsInvites,
    name: RouteName.SettingsInvites,
    component: () => import('./features/invites/index.ts').then((m) => m.InvitesContainer),
  },
  {
    path: RoutePath.SignIn,
    name: RouteName.SignIn,
    component: () => import('./features/sign-in/index.ts').then((m) => m.SignInContainer),
  },
  {
    path: RoutePath.Start,
    name: RouteName.Start,
    component: () => import('./features/onboarding/index.ts').then((m) => m.StartContainer),
  },
  {
    path: RoutePath.Onboarding,
    name: RouteName.Onboarding,
    component: () => import('./features/onboarding/index.ts').then((m) => m.OnboardingContainer),
  },
  {
    path: RoutePath.Consent,
    name: RouteName.Consent,
    component: () => import('./features/safety/index.ts').then((m) => m.ConsentContainer),
  },
  {
    path: RoutePath.Screening,
    name: RouteName.Screening,
    component: () => import('./features/safety/index.ts').then((m) => m.ScreeningContainer),
  },
  {
    path: RoutePath.Referred,
    name: RouteName.Referred,
    component: () => import('./features/safety/index.ts').then((m) => m.ReferredContainer),
  },
  {
    path: RoutePath.Paused,
    name: RouteName.Paused,
    component: () => import('./features/stop-flag/index.ts').then((m) => m.PausedContainer),
  },
  {
    path: RoutePath.Reveal,
    name: RouteName.Reveal,
    component: () => import('./features/program/index.ts').then((m) => m.RevealContainer),
  },
  {
    path: RoutePath.InstallGuide,
    name: RouteName.InstallGuide,
    component: () =>
      import('./features/install-guide/index.ts').then((m) => m.InstallGuideContainer),
  },
  {
    path: RoutePath.Week,
    name: RouteName.Week,
    component: () => import('./features/program/index.ts').then((m) => m.WeekContainer),
  },
];

// Developer-only UI kit page. `import.meta.env.DEV` is a build-time constant, so a production
// build drops this branch and the page's chunk with it.
if (import.meta.env.DEV) {
  routes.push({
    path: RoutePath.DevUi,
    name: RouteName.DevUi,
    component: () => import('./dev/UiKitPage.vue'),
  });
}

export const router = createRouter({ history: createWebHistory(), routes });

// Nobody reaches a screen outside the ungated list without onboarding, both consents and a
// Screening that allows training.
router.beforeEach(createSafetyGuard({ ungatedRoutes: UNGATED_ROUTES, mediator: useMediator }));
