import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Crosshair, Search, Sparkles, Trash2, TreePine } from 'lucide-react';
import { Link } from 'wouter';
import { getManagedPlants, type ManagedPlant } from '@/data/managed-plants';
import LandscapePlan, {
  type LandscapeAiPlant,
  type LandscapeCoordinateShape,
  type LandscapeDrawing,
  type LandscapeGlobalShape,
  type LandscapePoint,
  type LandscapeQuote,
  type LandscapeQuoteItem,
} from '@/pages/landscape-plan';
import { plantLandscapeIcon } from '@/data/plant-landscape-icons';
import { userStorageKey } from '@/lib/user-account';
import './landscape-editor-unified.css';

const STORAGE_KEY = 'qadri-site-plan-v1';
const CUSTOM_TOOLS_STORAGE_KEY = 'qadri-landscape-custom-tools-v1';
const scopedKey = (key: string) => userStorageKey(key);
type LegacyPlanItem = {
  id?: string;
  kind?: 'plant' | 'shape';
  name?: string;
  image?: string;
  x?: number;
  y?: number;
  size?: number;
  rotation?: number;
  width?: number;
  height?: number;
  shapeType?: 'building' | 'paving' | 'lawn' | 'parking' | 'planter' | 'pool' | 'path';
};

const emptyPlan = (): LandscapeQuote => ({
  number: 'STUDIO',
  items: [],
  showScientificNames: true,
  landscapeDefaultSize: 58,
  landscapeDefaultShape: 'circle',
  landscapeAnnotations: [],
  landscapeDrawings: [],
  landscapeShowGrid: true,
});
const pointFor = (index: number) => ({ x: 34 + (index % 4) * 11, y: 35 + (Math.floor(index / 4) % 4) * 11 });

function migrateLegacyPlan(value: unknown): LandscapeQuote {
  if (!Array.isArray(value)) return emptyPlan();
  const items: LandscapeQuoteItem[] = [];
  const drawings: LandscapeDrawing[] = [];
  const shapeMap: Record<NonNullable<LegacyPlanItem['shapeType']>, Extract<LandscapeDrawing, { kind: 'rectangle' }>['tool']> = {
    building: 'building', paving: 'paving', lawn: 'lawn', parking: 'parking', planter: 'planter', pool: 'water', path: 'path-area',
  };
  (value as LegacyPlanItem[]).forEach((legacy, index) => {
    if (legacy.kind === 'plant') {
      const point = pointFor(index);
      items.push({
        id: legacy.id || `legacy-plant-${index}`,
        name: legacy.name || 'نبات',
        category: 'نباتات',
        quantity: 1,
        image: legacy.image,
        landscapeIcon: legacy.image,
        landscapeAdded: true,
        landscapeX: legacy.x ?? point.x,
        landscapeY: legacy.y ?? point.y,
        landscapeSize: legacy.size ?? 58,
        landscapeShape: 'circle',
      });
      return;
    }
    if (legacy.kind !== 'shape') return;
    const shapeType = legacy.shapeType || 'paving';
    const tool = shapeMap[shapeType];
    const point = pointFor(index);
    drawings.push({
      id: legacy.id || `legacy-shape-${index}`,
      kind: 'rectangle',
      tool,
      x: legacy.x ?? point.x,
      y: legacy.y ?? point.y,
      width: legacy.width ?? 12,
      height: legacy.height ?? 12,
      rotation: legacy.rotation ?? 0,
    });
  });
  return { ...emptyPlan(), items, landscapeDrawings: drawings };
}

function readSavedPlan(): LandscapeQuote {
  if (typeof window === 'undefined') return emptyPlan();
  try {
    const stored = localStorage.getItem(scopedKey(STORAGE_KEY));
    const separateTools = localStorage.getItem(scopedKey(CUSTOM_TOOLS_STORAGE_KEY));
    const savedTools = separateTools ? JSON.parse(separateTools) : null;
    const tools = Array.isArray(savedTools) ? savedTools : undefined;
    if (!stored) return { ...emptyPlan(), landscapeCustomTools: tools ?? [] };
    const parsed: unknown = JSON.parse(stored);
    if (Array.isArray(parsed)) return { ...migrateLegacyPlan(parsed), landscapeCustomTools: tools ?? [] };
    if (!parsed || typeof parsed !== 'object') return { ...emptyPlan(), landscapeCustomTools: tools ?? [] };
    const saved = parsed as Partial<LandscapeQuote>;
    return {
      ...emptyPlan(),
      ...saved,
      number: typeof saved.number === 'string' ? saved.number : 'STUDIO',
      items: Array.isArray(saved.items) ? saved.items : [],
      landscapeAnnotations: Array.isArray(saved.landscapeAnnotations) ? saved.landscapeAnnotations : [],
      landscapeDrawings: Array.isArray(saved.landscapeDrawings) ? saved.landscapeDrawings : [],
      landscapeCustomTools: tools ?? (Array.isArray(saved.landscapeCustomTools) ? saved.landscapeCustomTools : []),
      landscapeCustomStamps: Array.isArray(saved.landscapeCustomStamps) ? saved.landscapeCustomStamps : [],
      landscapeTextNotes: Array.isArray(saved.landscapeTextNotes) ? saved.landscapeTextNotes : [],
      landscapeShowGrid: true,
    };
  } catch {
    return emptyPlan();
  }
}

export default function LandscapeEditorPage() {
  const [plan, setPlan] = useState<LandscapeQuote>(readSavedPlan);
  const [saveError, setSaveError] = useState(false);
  const [aiChatOpen, setAiChatOpen] = useState(false);
  const [plants] = useState<ManagedPlant[]>(getManagedPlants);
  const [search, setSearch] = useState('');
  const [coordinateShape, setCoordinateShape] = useState<LandscapeCoordinateShape>('diamond');
  const filteredPlants = useMemo(() => {
    const query = search.trim().toLocaleLowerCase('ar');
    return plants.filter((plant) => `${plant.nameAr} ${plant.nameEn} ${plant.scientificName}`.toLocaleLowerCase('ar').includes(query));
  }, [plants, search]);

  useEffect(() => {
    try {
      const customTools = plan.landscapeCustomTools ?? [];
      localStorage.setItem(scopedKey(CUSTOM_TOOLS_STORAGE_KEY), JSON.stringify(customTools));
      const { landscapeCustomTools: _storedSeparately, ...planWithoutCustomTools } = plan;
      localStorage.setItem(scopedKey(STORAGE_KEY), JSON.stringify(planWithoutCustomTools));
      setSaveError(false);
    } catch (error) {
      console.error('Landscape auto-save failed:', error);
      setSaveError(true);
    }
  }, [plan]);

  const addPlant = (plant: ManagedPlant) => {
    const index = plan.items.length;
    const point = pointFor(index);
    const shape = plan.landscapeDefaultShape === 'auto' ? 'circle' : plan.landscapeDefaultShape ?? 'circle';
    const item: LandscapeQuoteItem = {
      id: `studio-${plant.id}-${Date.now()}`,
      name: plant.nameAr || plant.nameEn,
      category: plant.categoryAr || 'نباتات',
      quantity: 1,
      scientificName: plant.scientificName,
      image: plant.image,
      landscapeIcon: plantLandscapeIcon(plant),
      landscapeAdded: true,
      landscapeX: point.x,
      landscapeY: point.y,
      landscapeSize: plan.landscapeDefaultSize ?? 58,
      landscapeShape: shape,
    };
    setPlan((current) => ({ ...current, items: [...current.items, item] }));
  };

  const addAiPlant = (plantId: string, quantity: number, positions: LandscapePoint[], size?: number) => {
    const plant = plants.find((candidate) => candidate.id === plantId);
    if (!plant) return;
    const name = plant.nameAr || plant.nameEn || 'نبات';
    const safeQuantity = Math.max(1, Math.min(100, Math.round(quantity)));
    const safePositions = positions.slice(0, safeQuantity);
    if (!safePositions.length) return;
    setPlan((current) => {
      const existing = current.items.find((item) => item.name.split(' / ')[0].trim() === name.trim());
      if (existing) {
        return {
          ...current,
          items: current.items.map((item) => item.id === existing.id ? {
            ...item,
            quantity: safeQuantity,
            landscapeAdded: true,
            landscapeX: safePositions[0].x,
            landscapeY: safePositions[0].y,
            landscapeInstances: safePositions,
            ...(size ? { landscapeSize: size } : {}),
          } : item),
        };
      }
      const shape = current.landscapeDefaultShape === 'auto' ? 'circle' : current.landscapeDefaultShape ?? 'circle';
      const item: LandscapeQuoteItem = {
        id: `studio-ai-${plant.id}-${Date.now()}`,
        name,
        category: plant.categoryAr || 'نباتات',
        quantity: safeQuantity,
        scientificName: plant.scientificName,
        image: plant.image,
        landscapeIcon: plantLandscapeIcon(plant),
        landscapeAdded: true,
        landscapeX: safePositions[0].x,
        landscapeY: safePositions[0].y,
        landscapeInstances: safePositions,
        landscapeSize: size ?? current.landscapeDefaultSize ?? 58,
        landscapeShape: shape,
      };
      return { ...current, items: [...current.items, item] };
    });
  };

  const aiAvailablePlants = useMemo<LandscapeAiPlant[]>(() => plants
    .filter((plant) => plant.source === 'plant')
    .map((plant) => ({
      id: plant.id,
      name: plant.nameAr || plant.nameEn || 'نبات',
      category: plant.categoryAr || 'نباتات',
      scientificName: plant.scientificName,
      image: plant.image,
      landscapeIcon: plantLandscapeIcon(plant),
    })), [plants]);

  const updateItem = (id: string, patch: Partial<LandscapeQuoteItem>) => {
    setPlan((current) => ({ ...current, items: current.items.map((item) => item.id === id ? { ...item, ...patch } : item) }));
  };
  const updateGlobalSettings = (size: number, shape: LandscapeGlobalShape) => {
    setPlan((current) => ({
      ...current,
      landscapeDefaultSize: size,
      landscapeDefaultShape: shape,
      items: current.items.map((item) => ({
        ...item,
        landscapeSize: size,
        landscapeShape: shape,
      })),
    }));
  };
  const clearPlan = () => {
    setPlan((current) => ({ ...current, items: [], landscapeDrawings: [], landscapeCoordinateMarkers: [], landscapeAnnotations: [], landscapeCustomStamps: [], landscapeTextNotes: [], landscapeShowGrid: true }));
  };
  const updateCoordinate = (key: 'x' | 'y', value: string) => {
    const numericValue = value.trim() === '' ? undefined : Number(value);
    setPlan((current) => ({
      ...current,
      landscapeCoordinates: {
        ...current.landscapeCoordinates,
        [key]: numericValue === undefined || !Number.isFinite(numericValue) ? undefined : numericValue,
      },
    }));
  };
  const addCoordinateShape = () => {
    const x = plan.landscapeCoordinates?.x;
    const y = plan.landscapeCoordinates?.y;
    if (x === undefined || y === undefined || !Number.isFinite(x) || !Number.isFinite(y)) return;
    const marker = { id: `coordinate-marker-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, x: Math.max(0, Math.min(100, x)), y: Math.max(0, Math.min(100, y)), shape: coordinateShape, size: 8, color: '#c7779c' };
    setPlan((current) => ({ ...current, landscapeCoordinateMarkers: [...(current.landscapeCoordinateMarkers ?? []), marker] }));
  };

  return <main className="landscape-studio-page" dir="rtl">
    <header className="landscape-studio-header">
      <div>
        <Link href="/" className="landscape-studio-back"><ArrowRight size={15} />العودة للموقع</Link>
        <div className="eyebrow">QADRI AI / LANDSCAPE STUDIO</div>
        <h1>مخطط Landscape</h1>
        <p>ابدأ من لوحة بيضاء، وارسم حدود الأرض والعناصر بنفسك. تحفظ تغييراتك تلقائيًا.</p>
      </div>
      <div className="landscape-studio-header-actions">
        <div className="landscape-studio-coordinates" aria-label="إحداثيات المخطط">
          <div className="landscape-studio-coordinates-title"><Crosshair size={15} /><span>إحداثيات المخطط</span><small>تُحفظ مع التصميم</small></div>
          <label><span>إحداثي X</span><input type="number" step="any" inputMode="decimal" placeholder="0.00" value={plan.landscapeCoordinates?.x ?? ''} onChange={(event) => updateCoordinate('x', event.target.value)} /></label>
          <label><span>إحداثي Y</span><input type="number" step="any" inputMode="decimal" placeholder="0.00" value={plan.landscapeCoordinates?.y ?? ''} onChange={(event) => updateCoordinate('y', event.target.value)} /></label>
          <label><span>شكل العنصر</span><select value={coordinateShape} onChange={(event) => setCoordinateShape(event.target.value as LandscapeCoordinateShape)}><option value="diamond">معين</option><option value="triangle">مثلث</option><option value="rectangle">مستطيل</option><option value="square">مربع</option><option value="hexagon">سداسي</option></select></label>
          <button type="button" className="landscape-coordinate-add" onClick={addCoordinateShape} disabled={plan.landscapeCoordinates?.x === undefined || plan.landscapeCoordinates?.y === undefined}>إضافة الشكل للمخطط</button>
        </div>
        <button type="button" className="landscape-studio-ai-button" aria-expanded={aiChatOpen} onClick={() => setAiChatOpen((open) => !open)}><Sparkles size={14} />مساعد AI</button>
        <button type="button" onClick={clearPlan}><Trash2 size={14} />مسح المخطط</button>
      </div>
    </header>

    <div className="landscape-studio-layout">
      <aside className="landscape-studio-library">
        <div className="landscape-studio-library-head">
          <span className="landscape-studio-library-icon"><TreePine size={19} /></span>
          <div><span className="eyebrow">PLANT LIBRARY</span><h2>أيقونات النباتات</h2><small>اضغط إضافة ثم حرّك الأيقونة على اللوحة.</small></div>
        </div>
        <label className="landscape-studio-search"><Search size={15} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="ابحث عن نبتة أو اسم علمي..." /></label>
        <div className="landscape-studio-plant-list">
          {filteredPlants.map((plant) => <button type="button" className="landscape-studio-plant" key={plant.id} onClick={() => addPlant(plant)}>
            <span className="landscape-studio-plant-image"><img src={plantLandscapeIcon(plant)} alt="" /></span>
            <span className="landscape-studio-plant-names"><strong>{plant.nameAr || plant.nameEn}</strong><small>{plant.nameEn || plant.scientificName}</small></span>
            <span className="landscape-studio-add">+</span>
          </button>)}
          {!filteredPlants.length && <p className="landscape-studio-no-results">لا توجد نباتات مطابقة للبحث.</p>}
        </div>
      </aside>

      <div className="landscape-studio-workspace">
        <LandscapePlan
          quote={plan}
          onItemChange={updateItem}
          onGlobalSettingsChange={updateGlobalSettings}
          onAnnotationsChange={(landscapeAnnotations) => setPlan((current) => ({ ...current, landscapeAnnotations }))}
          onDrawingsChange={(landscapeDrawings: LandscapeDrawing[]) => setPlan((current) => ({ ...current, landscapeDrawings }))}
          onCoordinateMarkersChange={(landscapeCoordinateMarkers) => setPlan((current) => ({ ...current, landscapeCoordinateMarkers }))}
          onGridChange={(landscapeShowGrid) => setPlan((current) => ({ ...current, landscapeShowGrid }))}
          onCustomToolsChange={(landscapeCustomTools) => setPlan((current) => ({ ...current, landscapeCustomTools }))}
          onCustomStampsChange={(landscapeCustomStamps) => setPlan((current) => ({ ...current, landscapeCustomStamps }))}
          onTextNotesChange={(landscapeTextNotes) => setPlan((current) => ({ ...current, landscapeTextNotes }))}
          availablePlants={aiAvailablePlants}
          onAiAddPlant={addAiPlant}
          aiChatOpen={aiChatOpen}
          onAiChatOpenChange={setAiChatOpen}
          hideAiChatToggle
        />
      </div>
    </div>
  </main>;
}
