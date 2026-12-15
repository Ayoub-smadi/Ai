import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import { getUserAddedManagedPlants, MANAGED_PLANTS_STORAGE_KEY } from './managed-plants';

const storage = new Map<string, string>();
Object.defineProperty(globalThis, 'localStorage', {
  configurable: true,
  value: {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => storage.set(key, value),
    removeItem: (key: string) => storage.delete(key),
    clear: () => storage.clear(),
  },
});

afterEach(() => storage.clear());

test('user-added plant fields stay exactly as entered without Gold Star defaults', () => {
  storage.set(MANAGED_PLANTS_STORAGE_KEY, JSON.stringify({ plants: [{
    id: 'user-added-goldstar-regression',
    nameAr: 'جود ستار',
    nameEn: '',
    scientificName: "Cupressus macrocarpa 'Goldcrest'",
    categoryId: 'managed-category-fruit-trees',
    categoryAr: 'أشجار مثمرة',
    categoryEn: 'أشجار مثمرة',
    descriptionAr: '',
    descriptionEn: '',
    plantingSeasonAr: '',
    plantingSeasonEn: '',
    preferredClimateAr: '',
    preferredClimateEn: '',
    soilTypeAr: '',
    soilTypeEn: '',
    image: '',
    source: 'plant',
  }] }));

  const [plant] = getUserAddedManagedPlants();
  assert.ok(plant);
  assert.equal(plant.nameEn, '');
  assert.equal(plant.descriptionAr, '');
  assert.equal(plant.descriptionEn, '');
  assert.equal(plant.plantingSeasonAr, '');
  assert.equal(plant.preferredClimateAr, '');
  assert.equal(plant.soilTypeAr, '');
});
