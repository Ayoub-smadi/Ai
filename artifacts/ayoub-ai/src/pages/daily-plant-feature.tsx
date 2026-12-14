import { Fragment, useEffect, useMemo, useState, type ReactNode } from 'react';
import { CalendarDays, Leaf, Sprout, Sun } from 'lucide-react';
import { getUserAddedManagedPlants, type ManagedPlant } from '@/data/managed-plants';
import { plantHomepageCareByProfileId, plantHomepageCareProfileIdByPlantId } from '@/data/plant-homepage-care';
import './daily-plant-feature.css';

const FIRST_DAY = '2026-11-01';
const GOLD_STAR_ID = 'id-1779350171772-4t3d6';
const IMAGE_ORIGIN = 'https://www.alqadrioffers.online';
const NON_PLANT_CATALOG_IDS = new Set([
  'id-1781349460241-t4igd',
  'id-1786877713986-1c8ac',
  'id-1782653633845-qulsm',
  'id-1782653767927-2wnuk',
  'id-1782653789928-hw6td',
  'id-1787817965957-kaxv6',
  'id-1780917880079-s4e5t',
  'id-1780918021372-huh6d',
  'id-1780921572001-ccqkr',
  'id-1780922331170-31xi5',
  'id-1780922515746-4y3ig',
  'id-1780922645834-bwbj1',
  'id-1783330327430-a4ob0',
  'id-1783330435668-y37sg',
  'id-1786877951229-u9kk9',
  'id-1788674432331-2hj29',
  'id-1788674616582-yscqr',
]);

const FALLBACK_CARE = {
  ar: {
    plantingSeason: 'ازرع في فترة معتدلة بعد التحقق من موسم النوع المحدد، وتجنب الحر الشديد والصقيع.',
    climate: 'تحقق من احتياج النوع للضوء والحرارة؛ اختر موقعًا مناسبًا وعرّض النبات للشمس تدريجيًا.',
    soil: 'استخدم تربة مناسبة للنوع وجيدة التصريف، وتجنب بقاء الجذور في ماء راكد.',
  },
  en: {
    plantingSeason: 'Plant during a mild period suited to the identified species; avoid extreme heat and frost.',
    climate: 'Check the identified species’ light and temperature needs; choose a suitable site and acclimate it gradually to sun.',
    soil: 'Use well-drained soil suited to the species, and avoid leaving the roots in standing water.',
  },
};

type Language = 'ar' | 'en';

function localDayKey(date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function toUtcDay(day: string): number {
  const [year, month, date] = day.split('-').map(Number);
  return Math.floor(Date.UTC(year, month - 1, date) / 86_400_000);
}

function isGoldStar(plant: ManagedPlant): boolean {
  const names = `${plant.id} ${plant.nameAr} ${plant.nameEn} ${plant.scientificName}`.toLocaleLowerCase();
  return plant.id === GOLD_STAR_ID || /gold\s*star|goldcrest|جولد\s*ستار|غولد\s*ستار/.test(names);
}

function getDailyPlant(plants: ManagedPlant[], day: string): ManagedPlant | null {
  const addedPlants = plants.filter((plant) => plant.source === 'plant' && !NON_PLANT_CATALOG_IDS.has(plant.id));
  if (!addedPlants.length) return null;
  const firstPlant = addedPlants.find(isGoldStar) || addedPlants[0];
  const rotation = [firstPlant, ...addedPlants.filter((plant) => plant.id !== firstPlant.id)];
  const offset = toUtcDay(day) - toUtcDay(FIRST_DAY);
  const index = ((offset % rotation.length) + rotation.length) % rotation.length;
  return rotation[index];
}

function normalizeCareText(value: string): string {
  return value.toLocaleLowerCase().replace(/[()،؛:—–-]/g, ' ').replace(/\s+/g, ' ').trim();
}

const CARE_NAME_STOP_WORDS = new Set(['autumn', 'spring', 'summer', 'winter', 'ornamental', 'flowering', 'tropical', 'trees', 'plants', 'improved', 'variety', 'all']);

function careNameParts(value: string): string[] {
  const normalized = normalizeCareText(value);
  const words = normalized.split(/\s+/);
  const firstWord = words[0];
  const aliases = words.length > 1 && !CARE_NAME_STOP_WORDS.has(firstWord) ? [firstWord] : [];
  return [normalized, ...aliases].filter((part) => part.length >= 5);
}

function isCareProfileCompatible(plant: ManagedPlant, profile: typeof plantHomepageCareByProfileId[string], allPlants: ManagedPlant[]): boolean {
  const profileText = normalizeCareText([
    profile.plantingSeasonAr,
    profile.plantingSeasonEn,
    profile.preferredClimateAr,
    profile.preferredClimateEn,
    profile.soilTypeAr,
    profile.soilTypeEn,
    ...profile.sources.flatMap((source) => [source.title, source.url]),
  ].join(' '));
  const currentNames = [plant.nameAr, plant.nameEn, plant.scientificName]
    .filter((name): name is string => Boolean(name && name.trim()))
    .flatMap(careNameParts);
  const otherPlantNames = allPlants
    .filter((candidate) => candidate.id !== plant.id)
    .flatMap((candidate) => [candidate.nameAr, candidate.nameEn, candidate.scientificName])
    .filter((name): name is string => Boolean(name && name.trim()))
    .flatMap(careNameParts)
    .filter((name) => !currentNames.includes(name));
  return !otherPlantNames.some((name) => profileText.includes(name));
}

function resolveImageUrl(image: string): string {
  if (/^(https?:|data:|blob:)/i.test(image)) return image;
  if (image.startsWith('/api/images/')) {
    const origin = window.location.hostname.endsWith('alqadrioffers.online') ? window.location.origin : IMAGE_ORIGIN;
    return `${origin}${image}`;
  }
  return image;
}

function InfoItem({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return <article className="daily-plant-fact"><span className="daily-plant-fact-icon">{icon}</span><div><span className="daily-plant-fact-label">{label}</span><p>{value}</p></div></article>;
}

export default function DailyPlantFeature({ lang }: { lang: Language }) {
  const [today, setToday] = useState(localDayKey);
  const [plants, setPlants] = useState<ManagedPlant[]>(getUserAddedManagedPlants);
  const [imageFailed, setImageFailed] = useState(false);

  useEffect(() => {
    const refreshPlants = () => setPlants(getUserAddedManagedPlants());
    window.addEventListener('storage', refreshPlants);
    window.addEventListener('qadri-managed-plants-updated', refreshPlants);
    const tomorrow = new Date();
    tomorrow.setHours(24, 0, 0, 300);
    const timer = window.setTimeout(() => setToday(localDayKey()), Math.max(1000, tomorrow.getTime() - Date.now()));
    return () => {
      window.removeEventListener('storage', refreshPlants);
      window.removeEventListener('qadri-managed-plants-updated', refreshPlants);
      window.clearTimeout(timer);
    };
  }, [today]);

  const plant = useMemo(() => getDailyPlant(plants, today), [plants, today]);
  useEffect(() => setImageFailed(false), [plant?.id, plant?.image]);

  const dateLabel = new Intl.DateTimeFormat(lang === 'ar' ? 'ar-JO' : 'en-US', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(`${today}T12:00:00`));
  const arabic = lang === 'ar';
  const careProfileId = plant ? plantHomepageCareProfileIdByPlantId[plant.id] : undefined;
  const candidateCareFields = careProfileId ? plantHomepageCareByProfileId[careProfileId] : undefined;
  const careFields = plant && candidateCareFields && isCareProfileCompatible(plant, candidateCareFields, plants) ? candidateCareFields : undefined;
  const fallbackCare = arabic ? FALLBACK_CARE.ar : FALLBACK_CARE.en;
  const plantingSeason = (arabic ? plant?.plantingSeasonAr : plant?.plantingSeasonEn)?.trim() || careFields?.[arabic ? 'plantingSeasonAr' : 'plantingSeasonEn'] || fallbackCare.plantingSeason;
  const preferredClimate = (arabic ? plant?.preferredClimateAr : plant?.preferredClimateEn)?.trim() || careFields?.[arabic ? 'preferredClimateAr' : 'preferredClimateEn'] || fallbackCare.climate;
  const soilType = (arabic ? plant?.soilTypeAr : plant?.soilTypeEn)?.trim() || careFields?.[arabic ? 'soilTypeAr' : 'soilTypeEn'] || fallbackCare.soil;
  const displayName = plant && !arabic && isGoldStar(plant) ? 'Goldcrest Cypress' : (plant?.[arabic ? 'nameAr' : 'nameEn'] || plant?.nameAr || '');
  const displayCategory = plant ? (arabic ? plant.categoryAr : plant.categoryEn) : '';

  return <section className="daily-plant-section" dir={arabic ? 'rtl' : 'ltr'} aria-labelledby="daily-plant-title">
    <div className="daily-plant-inner">
      <div className="daily-plant-heading">
        <div><div className="daily-plant-eyebrow"><span><Leaf size={15} /></span>{arabic ? 'من النباتات التي أضفتها' : 'FROM YOUR ADDED PLANTS'}</div><h2 id="daily-plant-title">{arabic ? 'نبتة اليوم' : 'Plant of the day'}</h2><p>{arabic ? 'كل يوم نختار نبتة من النباتات التي أضفتها إلى دليل النباتات، مع إرشادات مختصرة تساعدك على زراعتها في المكان المناسب.' : 'A daily pick from the plants you add to the plant guide, with concise guidance for choosing the right place and soil.'}</p></div>
        <div className="daily-plant-date"><CalendarDays size={16} /><span>{dateLabel}</span><i>{arabic ? 'تتغيّر يوميًا' : 'NEW EACH DAY'}</i></div>
      </div>
      {plant ? <div className="daily-plant-card">
        <div className="daily-plant-visual">
          {!imageFailed ? <img src={resolveImageUrl(plant.image || '')} alt={arabic ? `صورة ${plant.nameAr}` : `Photo of ${displayName}`} loading="lazy" decoding="async" onError={() => setImageFailed(true)} /> : <div className="daily-plant-image-fallback"><Leaf size={42} /><span>{arabic ? 'الصورة ستظهر هنا بعد تحديثها من كتالوج النباتات' : 'A plant photo will appear here once added in the catalog'}</span></div>}
          <div className="daily-plant-image-shade" />
          <span className="daily-plant-photo-label"><span />{arabic ? 'اختيار اليوم' : 'TODAY’S PICK'}</span>
          <div className="daily-plant-photo-caption"><span>{displayCategory}</span><strong>{displayName}</strong><em>{plant.scientificName || plant.nameEn}</em></div>
        </div>
        <div className="daily-plant-copy">
          <div className="daily-plant-copy-top"><span className="daily-plant-species-tag"><Leaf size={13} />{arabic ? 'نبات مختار' : 'FEATURED PLANT'}</span><span className="daily-plant-season-mark">{arabic ? 'إرشادات العناية' : 'CARE NOTES'}</span></div>
          <h3>{displayName}</h3>
          <p className="daily-plant-scientific">{plant.scientificName || plant.nameEn}</p>
          <p className="daily-plant-description">{arabic ? plant.descriptionAr : plant.descriptionEn}</p>
          <div className="daily-plant-facts">
            <InfoItem icon={<CalendarDays size={17} />} label={arabic ? 'موعد الزراعة' : 'Planting time'} value={plantingSeason} />
            <InfoItem icon={<Sun size={17} />} label={arabic ? 'الطقس والإضاءة' : 'Weather & light'} value={preferredClimate} />
            <InfoItem icon={<Sprout size={17} />} label={arabic ? 'التربة المناسبة' : 'Suitable soil'} value={soilType} />
          </div>
          {careFields?.sources.length ? <div className="daily-plant-source">
            <span>{arabic ? 'مراجع العناية:' : 'Care references:'}</span>
            {careFields.sources.map((source, index) => <Fragment key={source.url}>
              {index > 0 && <span aria-hidden="true">·</span>}
              <a href={source.url} target="_blank" rel="noreferrer">{source.title}</a>
            </Fragment>)}
          </div> : null}
        </div>
      </div> : <div className="daily-plant-empty"><Leaf size={32} /><strong>{arabic ? 'أضف نباتاتك إلى دليل النباتات' : 'Add your plants to the plant guide'}</strong><span>{arabic ? 'ستظهر هنا نبتة مختلفة كل يوم من النباتات التي تضيفها أنت إلى الكتالوج.' : 'A different plant will appear here each day from the plants you add to the catalogue.'}</span></div>}
    </div>
  </section>;
}
