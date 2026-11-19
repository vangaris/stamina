import type {
  Adaptation,
  Calendar,
  Checkin,
  NutritionState,
  ProgramWeek,
  Progress,
  SavedScreening,
  SessionDetail,
  WeekLoad,
} from '@stamina/contracts';
import type { StopState } from '@stamina/domain';
import type { Clearable, PlanCache } from '../types.ts';

/** Lost on reload; Test and Dev modes. Production uses the Dexie plan cache. */
export function createMemoryPlanCache(): PlanCache & Clearable {
  let program: ProgramWeek | undefined;
  let cleared: SavedScreening | undefined;
  let weekLoad: WeekLoad | undefined;
  let calendar: Calendar | undefined;
  let progress: Progress | undefined;
  let nutrition: { date: string; state: NutritionState } | undefined;
  let stop: StopState | undefined;
  let latestCheckin: Checkin | null | undefined;
  let adaptations: Adaptation[] | undefined;
  const details = new Map<string, SessionDetail>();
  return {
    async saveProgram(week) {
      program = structuredClone(week);
    },
    async readProgram() {
      return program && structuredClone(program);
    },
    async saveSessionDetail(detail) {
      details.set(detail.id, structuredClone(detail));
    },
    async readSessionDetail(sessionId) {
      const detail = details.get(sessionId);
      return detail && structuredClone(detail);
    },
    async deleteSessionDetail(sessionId) {
      details.delete(sessionId);
    },
    async saveAdaptations(pending) {
      adaptations = structuredClone([...pending]);
    },
    async readAdaptations() {
      return adaptations && structuredClone(adaptations);
    },
    async saveWeekLoad(week) {
      weekLoad = structuredClone(week);
    },
    async readWeekLoad() {
      return weekLoad && structuredClone(weekLoad);
    },
    async saveCalendar(fresh) {
      calendar = structuredClone(fresh);
    },
    async readCalendar() {
      return calendar && structuredClone(calendar);
    },
    async saveProgress(fresh) {
      progress = structuredClone(fresh);
    },
    async readProgress() {
      return progress && structuredClone(progress);
    },
    async saveNutrition(date, state) {
      nutrition = { date, state: structuredClone(state) };
    },
    async readNutrition(date) {
      return nutrition?.date === date ? structuredClone(nutrition.state) : undefined;
    },
    async saveClearedScreening(screening) {
      cleared = structuredClone(screening);
    },
    async readClearedScreening() {
      return cleared && structuredClone(cleared);
    },
    async deleteClearedScreening() {
      cleared = undefined;
      stop = undefined;
    },
    async saveStop(state) {
      stop = structuredClone(state);
    },
    async readStop() {
      return stop && structuredClone(stop);
    },
    async saveLatestCheckin(checkin) {
      latestCheckin = structuredClone(checkin);
    },
    async readLatestCheckin() {
      return latestCheckin && structuredClone(latestCheckin);
    },
    clear() {
      program = undefined;
      cleared = undefined;
      stop = undefined;
      latestCheckin = undefined;
      adaptations = undefined;
      weekLoad = undefined;
      progress = undefined;
      nutrition = undefined;
      details.clear();
    },
  };
}
