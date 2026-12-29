import { getCurrentAccount, readUserData, saveUserData } from '@/lib/user-account';

export const IRRIGATION_PLAN_STORAGE_KEY = 'qadri-irrigation-plan-v1';
export const IRRIGATION_PLAN_UPDATED_EVENT = 'qadri-irrigation-plan-updated';

export type IrrigationCitation = { title: string; url: string };
export const IRRIGATION_ALLOWED_SOURCE_URLS = new Set([
  'https://www.fao.org/4/t7202e/t7202e06.htm',
  'https://openknowledge.fao.org/bitstreams/e7d053e8-9c16-4ceb-80d5-990865b794c6/download',
  'https://extension.umn.edu/natural-resources/conservation/agricultural-soil-and-water/basics-of-irrigation-scheduling',
  'https://www.nrcs.usda.gov/sites/default/files/2022-11/texture-by-feel.pdf',
]);

export type IrrigationActivePlant = {
  id: string;
  plantName: string;
  country?: string;
  region: string;
  stage: string;
  litersPerPlant: number;
  intervalDays: number;
  recommendationAr: string;
  citations: IrrigationCitation[];
  nextWaterAt: string;
  lastNotifiedFor?: string | null;
  lastWateredAt?: string | null;
};

export type IrrigationActivePlan = {
  id: string;
  summaryAr: string;
  activatedAt: string;
  firstWaterAt?: string;
  reminderTime: string;
  notificationsEnabled: boolean;
  plants: IrrigationActivePlant[];
};

export type VerifiedIrrigationPlant = Omit<IrrigationActivePlant, 'nextWaterAt' | 'lastNotifiedFor' | 'lastWateredAt'>;

/** Schedule a due time after the interval while preserving the selected local clock time. */
export function scheduleNextWaterAt(base: Date, intervalDays: number, reminderTime: string): string {
  const match = /^(\d{1,2}):(\d{2})$/.exec(reminderTime);
  const hours = match ? Math.min(23, Number(match[1])) : 8;
  const minutes = match ? Math.min(59, Number(match[2])) : 0;
  const due = new Date(base);
  due.setDate(due.getDate() + Math.max(0, Math.floor(Number.isFinite(intervalDays) ? intervalDays : 0)));
  due.setHours(hours, minutes, 0, 0);
  return due.toISOString();
}

/** Mark one plant watered and schedule its next due time from the supplied current time. */
export function advancePlantAfterWatering(plan: IrrigationActivePlan, plantId: string, now: Date = new Date()): IrrigationActivePlan {
  return {
    ...plan,
    plants: plan.plants.map((plant) => plant.id !== plantId ? plant : {
      ...plant,
      lastWateredAt: now.toISOString(),
      lastNotifiedFor: null,
      nextWaterAt: scheduleNextWaterAt(now, plant.intervalDays, plan.reminderTime),
    }),
  };
}

/** Build a plan only after the user confirms they will water today; reminders start after each verified interval. */
export function createIrrigationPlanAfterWateringToday(input: {
  id: string;
  summaryAr: string;
  reminderTime: string;
  notificationsEnabled: boolean;
  plants: VerifiedIrrigationPlant[];
  now?: Date;
}): IrrigationActivePlan {
  const now = input.now ?? new Date();
  const timeIsValid = /^([01]\d|2[0-3]):[0-5]\d$/.test(input.reminderTime);
  if (!Number.isFinite(now.getTime()) || !input.id.trim() || input.summaryAr.trim().length < 8
    || !timeIsValid || input.plants.length < 1) {
    throw new Error('Invalid verified irrigation plan input.');
  }
  const ids = new Set<string>();
  for (const plant of input.plants) {
    if (!plant.id.trim() || ids.has(plant.id) || !Number.isFinite(plant.litersPerPlant)
      || plant.litersPerPlant <= 0 || plant.litersPerPlant > 5000
      || !Number.isInteger(plant.intervalDays) || plant.intervalDays < 1 || plant.intervalDays > 90
      || !Array.isArray(plant.citations) || plant.citations.length < 1 || plant.citations.length > 4
      || !plant.citations.every((citation) => typeof citation.title === 'string' && citation.title.trim().length > 2
        && typeof citation.url === 'string' && IRRIGATION_ALLOWED_SOURCE_URLS.has(citation.url))) {
      throw new Error('Invalid verified irrigation plant.');
    }
    ids.add(plant.id);
  }
  const plannedWaterAt = now.toISOString();
  return {
    id: input.id,
    summaryAr: input.summaryAr,
    activatedAt: plannedWaterAt,
    firstWaterAt: plannedWaterAt,
    reminderTime: input.reminderTime,
    notificationsEnabled: input.notificationsEnabled,
    plants: input.plants.map((plant) => ({
      ...plant,
      nextWaterAt: scheduleNextWaterAt(now, plant.intervalDays, input.reminderTime),
      lastNotifiedFor: null,
      lastWateredAt: null,
    })),
  };
}

export function getActiveIrrigationPlan(): IrrigationActivePlan | null {
  const plan = readUserData<IrrigationActivePlan | null>(IRRIGATION_PLAN_STORAGE_KEY, null, getCurrentAccount());
  if (!plan || typeof plan !== 'object' || typeof plan.id !== 'string' || !Array.isArray(plan.plants)) return null;
  return plan;
}

export function setActiveIrrigationPlan(plan: IrrigationActivePlan | null): void {
  saveUserData(IRRIGATION_PLAN_STORAGE_KEY, plan, getCurrentAccount());
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(IRRIGATION_PLAN_UPDATED_EVENT));
}
