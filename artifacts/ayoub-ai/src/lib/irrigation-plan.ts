import { getCurrentAccount, readUserData, saveUserData } from '@/lib/user-account';

export const IRRIGATION_PLAN_STORAGE_KEY = 'qadri-irrigation-plan-v1';
export const IRRIGATION_PLAN_UPDATED_EVENT = 'qadri-irrigation-plan-updated';

export type IrrigationCitation = { title: string; url: string };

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

/** Resolve the user's selected first watering date/time as local time. */
export function scheduleFirstWaterAt(startDate: string, reminderTime: string): string | null {
  const dateMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(startDate);
  const timeMatch = /^(\d{2}):(\d{2})$/.exec(reminderTime);
  if (!dateMatch || !timeMatch) return null;
  const [, yearText, monthText, dayText] = dateMatch;
  const [, hourText, minuteText] = timeMatch;
  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);
  const hour = Number(hourText);
  const minute = Number(minuteText);
  const due = new Date(year, month - 1, day, hour, minute, 0, 0);
  if (due.getFullYear() !== year || due.getMonth() !== month - 1 || due.getDate() !== day
    || hour > 23 || minute > 59) return null;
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

export function getActiveIrrigationPlan(): IrrigationActivePlan | null {
  const plan = readUserData<IrrigationActivePlan | null>(IRRIGATION_PLAN_STORAGE_KEY, null, getCurrentAccount());
  if (!plan || typeof plan !== 'object' || typeof plan.id !== 'string' || !Array.isArray(plan.plants)) return null;
  return plan;
}

export function setActiveIrrigationPlan(plan: IrrigationActivePlan | null): void {
  saveUserData(IRRIGATION_PLAN_STORAGE_KEY, plan, getCurrentAccount());
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(IRRIGATION_PLAN_UPDATED_EVENT));
}
