import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { advancePlantAfterWatering, calculateIrrigationMeasurements, createIrrigationPlanForFirstWatering, type IrrigationMeasurements, type VerifiedIrrigationPlant } from './irrigation-plan';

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
const measurements: IrrigationMeasurements = {
  fieldCapacityPercent: 30, wiltingPointPercent: 10, currentMoisturePercent: 18,
  rootDepthM: 0.5, wettedAreaM2: 2, etoMmPerDay: 4, cropCoefficient: 0.8,
  allowableDepletionFraction: 0.5, irrigationEfficiencyPercent: 80,
};

describe('deterministic irrigation calculations', () => {
  it('calculates root-zone refill volume and interval from measured inputs', () => {
    const result = calculateIrrigationMeasurements(measurements);
    assert.ok(result);
    assert.equal(result.litersPerPlant, 150);
    assert.equal(result.intervalDays, 15);
    assert.equal(result.waterDue, true);
    assert.equal(result.triggerMoisturePercent, 20);
  });

  it('withholds due status until measured moisture reaches the MAD threshold', () => {
    const result = calculateIrrigationMeasurements({ ...measurements, currentMoisturePercent: 25 });
    assert.ok(result);
    assert.equal(result.waterDue, false);
    assert.equal(result.daysUntilDue, 8);
    assert.equal(result.litersPerPlant, 125);
  });

  it('rejects missing, impossible, or out-of-range measurements', () => {
    assert.equal(calculateIrrigationMeasurements({ ...measurements, fieldCapacityPercent: 9 }), null);
    assert.equal(calculateIrrigationMeasurements({ ...measurements, etoMmPerDay: Number.NaN }), null);
    assert.equal(calculateIrrigationMeasurements({ ...measurements, irrigationEfficiencyPercent: 0 }), null);
  });
});

describe('irrigation plan scheduling', () => {
  it('uses the selected first watering appointment as the initial reminder for each plant', () => {
    const now = new Date(2026, 4, 17, 12, 34, 0, 0);
    const firstWaterAt = new Date(2026, 4, 20, 8, 15, 0, 0).toISOString();
    const plan = createIrrigationPlanForFirstWatering({
      id: 'plan-1',
      summaryAr: 'ملخص نتيجة ري موثقة.',
      firstWaterAt,
      reminderTime: '08:15',
      notificationsEnabled: false,
      plants: [plant, secondPlant],
      now,
    });
    assert.equal(plan.firstWaterAt, firstWaterAt);
    assert.equal(plan.activatedAt, now.toISOString());
    assert.equal(plan.plants[0].lastWateredAt, null);
    assert.equal(plan.plants[0].nextWaterAt, firstWaterAt);
    assert.equal(plan.plants[1].nextWaterAt, firstWaterAt);
  });

  it('recalculates only the watered plant from the actual watering time', () => {
    const initial = new Date(2026, 4, 17, 12, 34, 0, 0);
    const plan = createIrrigationPlanForFirstWatering({
      id: 'plan-2', summaryAr: 'ملخص نتيجة ري موثقة.', firstWaterAt: new Date(2026, 4, 18, 7, 30).toISOString(), reminderTime: '07:30',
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
    assert.throws(() => createIrrigationPlanForFirstWatering({
      id: 'plan-3', summaryAr: 'ملخص نتيجة ري موثقة.', firstWaterAt: new Date(2026, 4, 20, 8, 0).toISOString(), reminderTime: '08:00',
      notificationsEnabled: false, plants: [{ ...plant, intervalDays: 0 }],
    }));
  });

  it('rejects an initial appointment in the past', () => {
    assert.throws(() => createIrrigationPlanForFirstWatering({
      id: 'plan-past', summaryAr: 'ملخص نتيجة ري موثقة.', firstWaterAt: new Date(2026, 4, 16, 8, 0).toISOString(),
      reminderTime: '08:00', notificationsEnabled: false, plants: [plant], now: new Date(2026, 4, 17),
    }));
  });
});
