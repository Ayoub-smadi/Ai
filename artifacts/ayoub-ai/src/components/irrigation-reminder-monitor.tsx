import { useCallback, useEffect } from 'react';
import {
  IRRIGATION_PLAN_UPDATED_EVENT,
  getActiveIrrigationPlan,
  setActiveIrrigationPlan,
} from '@/lib/irrigation-plan';

export default function IrrigationReminderMonitor() {
  const refreshAndNotify = useCallback(() => {
    const currentPlan = getActiveIrrigationPlan();
    if (!currentPlan?.notificationsEnabled || typeof Notification === 'undefined' || Notification.permission !== 'granted') return;

    const now = Date.now();
    let changed = false;
    const plants = currentPlan.plants.map((plant) => {
      const dueTime = new Date(plant.nextWaterAt).getTime();
      if (!Number.isFinite(dueTime) || dueTime > now || plant.lastNotifiedFor === plant.nextWaterAt) return plant;
      try {
        new Notification(`موعد ري ${plant.plantName}`, {
          body: `${plant.litersPerPlant} لتر لكل نبتة · موعد الري المستحق الآن.`,
          tag: `qadri-irrigation-${plant.id}-${plant.nextWaterAt}`,
        });
        changed = true;
        return { ...plant, lastNotifiedFor: plant.nextWaterAt };
      } catch {
        return plant;
      }
    });
    if (changed) setActiveIrrigationPlan({ ...currentPlan, plants });
  }, []);

  useEffect(() => {
    const refreshForCurrentAccount = () => {
      refreshAndNotify();
    };
    const onVisibility = () => { if (document.visibilityState === 'visible') refreshForCurrentAccount(); };
    refreshForCurrentAccount();
    const timer = window.setInterval(refreshForCurrentAccount, 60_000);
    window.addEventListener('focus', refreshForCurrentAccount);
    window.addEventListener('storage', refreshForCurrentAccount);
    window.addEventListener('qadri-account-updated', refreshForCurrentAccount);
    window.addEventListener(IRRIGATION_PLAN_UPDATED_EVENT, refreshForCurrentAccount);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', refreshForCurrentAccount);
      window.removeEventListener('storage', refreshForCurrentAccount);
      window.removeEventListener('qadri-account-updated', refreshForCurrentAccount);
      window.removeEventListener(IRRIGATION_PLAN_UPDATED_EVENT, refreshForCurrentAccount);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [refreshAndNotify]);

  return null;
}
