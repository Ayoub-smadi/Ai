import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { advancePlantAfterWatering, createIrrigationPlanAfterWateringToday, type VerifiedIrrigationPlant } from './irrigation-plan';

const plant: VerifiedIrrigationPlant = {
  id: 'plant-1',
  plantName: 'زيتون',
  country: 'الأردن',
  region: 'إربد',
  stage: 'شجرة مثمرة',
  litersPerPlant: 12,
  intervalDays: 3,
  recommendationAr: 'توصية اختبارية صالحة.',
  citations: [{ title: 'مرجع زراعي', url: 'https://www.fao.org/4/t7202e/t7202e06.htm' }],
};
const secondPlant: VerifiedIrrigationPlant = { ...plant, id: 'plant-2', plantName: 'ليمون', intervalDays: 5 };

describe('irrigation plan scheduling', () => {
  it('uses today as the initial watering anchor and schedules the next reminder after the plant interval', () => {
    const now = new Date(2026, 4, 17, 12, 34, 0, 0);
    const plan = createIrrigationPlanAfterWateringToday({
      id: 'plan-1',
      summaryAr: 'ملخص نتيجة ري موثقة.',
      reminderTime: '08:15',
      notificationsEnabled: false,
      plants: [plant, secondPlant],
      now,
    });
    const next = new Date(plan.plants[0].nextWaterAt);
    const secondNext = new Date(plan.plants[1].nextWaterAt);

    assert.equal(plan.firstWaterAt, now.toISOString());
    assert.equal(plan.plants[0].lastWateredAt, null);
    assert.equal(next.getFullYear(), now.getFullYear());
    assert.equal(next.getMonth(), now.getMonth());
    assert.equal(next.getDate(), now.getDate() + plant.intervalDays);
    assert.equal(next.getHours(), 8);
    assert.equal(next.getMinutes(), 15);
    assert.equal(secondNext.getDate(), now.getDate() + secondPlant.intervalDays);
    assert.equal(secondNext.getHours(), 8);
    assert.equal(secondNext.getMinutes(), 15);
  });

  it('recalculates only the watered plant from the actual watering time', () => {
    const initial = new Date(2026, 4, 17, 12, 34, 0, 0);
    const plan = createIrrigationPlanAfterWateringToday({
      id: 'plan-2', summaryAr: 'ملخص نتيجة ري موثقة.', reminderTime: '07:30',
      notificationsEnabled: false, plants: [plant], now: initial,
    });
    const wateredAt = new Date(2026, 4, 18, 16, 5, 0, 0);
    const advanced = advancePlantAfterWatering(plan, plant.id, wateredAt);
    const next = new Date(advanced.plants[0].nextWaterAt);

    assert.equal(advanced.plants[0].lastWateredAt, wateredAt.toISOString());
    assert.equal(next.getDate(), wateredAt.getDate() + plant.intervalDays);
    assert.equal(next.getHours(), 7);
    assert.equal(next.getMinutes(), 30);
  });

  it('rejects an invalid interval rather than creating a reminder schedule', () => {
    assert.throws(() => createIrrigationPlanAfterWateringToday({
      id: 'plan-3', summaryAr: 'ملخص نتيجة ري موثقة.', reminderTime: '08:00',
      notificationsEnabled: false, plants: [{ ...plant, intervalDays: 0 }],
    }));
  });
});
