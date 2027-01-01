import { useEffect, useMemo, useRef, useState } from 'react';
import { Bot, Circle, Download, MousePointer2, RectangleHorizontal, Send, Sparkles, Sprout, Square, Trash2, Triangle, Wind } from 'lucide-react';
import { getUserAddedManagedPlants, MANAGED_PLANTS_STORAGE_KEY, type ManagedPlant } from '@/data/managed-plants';
import { plantLandscapeIcon } from '@/data/plant-landscape-icons';
import { getCurrentAccessToken } from '@/lib/supabase';
import './landscape-2d-page.css';

type BoardItem = { id: string; x: number; y: number; label: string; plant: ManagedPlant };
type CoordShape = 'rectangle' | 'square' | 'circle' | 'triangle';
type CoordItem = { id: string; x: number; y: number; width: number; height: number; shape: CoordShape; label: string };
const COORD_SHAPES: { key: CoordShape; label: string }[] = [
  { key: 'rectangle', label: 'مستطيل' },
  { key: 'square', label: 'مربع' },
  { key: 'circle', label: 'دائري' },
  { key: 'triangle', label: 'مثلث' },
];
type ChatMessage = { role: 'user' | 'assistant'; text: string };

const STORAGE_BOARD = 'landscape-2d-board-v2';
const STORAGE_CHAT = 'landscape-2d-chat-v1';
const STORAGE_COORDS = 'landscape-2d-coords-v1';

function readStorage<T>(key: string, fallback: T): T {
  try { const value = window.localStorage.getItem(key); return value ? JSON.parse(value) as T : fallback; } catch { return fallback; }
}

function BoardItemView({ item, selected, onSelect, onDragStart }: { item: BoardItem; selected: boolean; onSelect: () => void; onDragStart: (event: React.PointerEvent) => void }) {
  const icon = plantLandscapeIcon(item.plant);
  return <g className={`landscape-2d-item ${selected ? 'is-selected' : ''}`} onPointerDown={(event) => { event.stopPropagation(); onSelect(); onDragStart(event); }} onClick={(event) => event.stopPropagation()}>
    <image href={icon} x={item.x - 5.5} y={item.y - 5.5} width="11" height="11" preserveAspectRatio="xMidYMid meet" />
    <text x={item.x} y={item.y + 8.5} textAnchor="middle" className="landscape-2d-item-label">{item.label}</text>
  </g>;
}

function CoordItemView({ item, selected, onSelect, onDragStart }: { item: CoordItem; selected: boolean; onSelect: () => void; onDragStart: (event: React.PointerEvent) => void }) {
  const strokeWidth = selected ? 0.8 : 0.45;
  const common = { fill: 'rgba(0,0,0,0.05)', stroke: '#111111', strokeWidth } as const;
  const w = item.width; const h = item.shape === 'square' ? item.width : item.height;
  return <g className={`landscape-2d-coord ${selected ? 'is-selected' : ''}`} onPointerDown={(event) => { event.stopPropagation(); onSelect(); onDragStart(event); }} onClick={(event) => event.stopPropagation()}>
    {item.shape === 'circle'
      ? <ellipse cx={item.x} cy={item.y} rx={w / 2} ry={h / 2} {...common} />
      : item.shape === 'triangle'
        ? <polygon points={`${item.x},${item.y - h / 2} ${item.x - w / 2},${item.y + h / 2} ${item.x + w / 2},${item.y + h / 2}`} {...common} />
        : <rect x={item.x - w / 2} y={item.y - h / 2} width={w} height={h} {...common} />}
    <text x={item.x} y={item.y + 0.8} textAnchor="middle" className="landscape-2d-coord-label">{item.label}</text>
  </g>;
}

export default function Landscape2DPage() {
  const boardRef = useRef<SVGSVGElement>(null);
  const [plants, setPlants] = useState<ManagedPlant[]>(getUserAddedManagedPlants);
  const [selectedPlantId, setSelectedPlantId] = useState<string | null>(null);
  const [items, setItems] = useState<BoardItem[]>(() => readStorage(STORAGE_BOARD, []));
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [coords, setCoords] = useState<CoordItem[]>(() => readStorage(STORAGE_COORDS, []));
  const [selectedCoordId, setSelectedCoordId] = useState<string | null>(null);
  const [tool, setTool] = useState<'plant' | 'coordinate'>('plant');
  const [coordShape, setCoordShape] = useState<CoordShape>('rectangle');
  const [coordWidth, setCoordWidth] = useState(18);
  const [coordHeight, setCoordHeight] = useState(10);
  const [prompt, setPrompt] = useState('');
  const [chat, setChat] = useState<ChatMessage[]>(() => readStorage(STORAGE_CHAT, [{ role: 'assistant', text: 'اختر نبتة من السايدبار ثم اضغط داخل اللوحة لوضعها.' }]));
  const [aiBusy, setAiBusy] = useState(false);
  const [aiError, setAiError] = useState('');

  useEffect(() => {
    const refreshPlants = () => setPlants(getUserAddedManagedPlants());
    const handleStorage = (event: StorageEvent) => { if (!event.key || event.key === MANAGED_PLANTS_STORAGE_KEY) refreshPlants(); };
    window.addEventListener('qadri-managed-plants-updated', refreshPlants);
    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener('qadri-managed-plants-updated', refreshPlants);
      window.removeEventListener('storage', handleStorage);
    };
  }, []);
  useEffect(() => { window.localStorage.setItem(STORAGE_BOARD, JSON.stringify(items)); }, [items]);
  useEffect(() => { window.localStorage.setItem(STORAGE_COORDS, JSON.stringify(coords)); }, [coords]);
  useEffect(() => { window.localStorage.setItem(STORAGE_CHAT, JSON.stringify(chat)); }, [chat]);

  const selected = useMemo(() => items.find((item) => item.id === selectedId), [items, selectedId]);
  const selectedPlant = useMemo(() => plants.find((plant) => plant.id === selectedPlantId), [plants, selectedPlantId]);
  const selectedCoord = useMemo(() => coords.find((coord) => coord.id === selectedCoordId), [coords, selectedCoordId]);
  const shapeIcon = (shape: CoordShape) => shape === 'circle' ? <Circle size={16} /> : shape === 'triangle' ? <Triangle size={16} /> : shape === 'square' ? <Square size={16} /> : <RectangleHorizontal size={16} />;
  const shapeLabel = (shape: CoordShape) => COORD_SHAPES.find((item) => item.key === shape)?.label || shape;

  const pointFromClient = (clientX: number, clientY: number) => {
    const rect = boardRef.current?.getBoundingClientRect();
    if (!rect) return { x: 50, y: 35 };
    return { x: Math.max(2, Math.min(98, ((clientX - rect.left) / rect.width) * 100)), y: Math.max(2, Math.min(68, ((clientY - rect.top) / rect.height) * 70)) };
  };
  const pointFromEvent = (event: React.MouseEvent<SVGSVGElement>) => {
    const point = pointFromClient(event.clientX, event.clientY);
    return { x: Math.max(5, Math.min(95, point.x)), y: Math.max(7, Math.min(93, point.y)) };
  };
  const beginDrag = (event: React.PointerEvent, startX: number, startY: number, move: (x: number, y: number) => void) => {
    event.preventDefault();
    const startClient = { x: event.clientX, y: event.clientY };
    const onMove = (moveEvent: PointerEvent) => {
      const point = pointFromClient(moveEvent.clientX, moveEvent.clientY);
      move(Number(Math.max(2, Math.min(98, startX + (point.x - pointFromClient(startClient.x, startClient.y).x))).toFixed(1)), Number(Math.max(2, Math.min(68, startY + (point.y - pointFromClient(startClient.x, startClient.y).y))).toFixed(1)));
    };
    const onUp = () => { window.removeEventListener('pointermove', onMove); window.removeEventListener('pointerup', onUp); };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp, { once: true });
  };
  const dragPlant = (event: React.PointerEvent, item: BoardItem) => beginDrag(event, item.x, item.y, (x, y) => setItems((current) => current.map((entry) => entry.id === item.id ? { ...entry, x, y } : entry)));
  const dragCoord = (event: React.PointerEvent, item: CoordItem) => beginDrag(event, item.x, item.y, (x, y) => setCoords((current) => current.map((entry) => entry.id === item.id ? { ...entry, x, y } : entry)));
  const addCoordAt = (x: number, y: number) => {
    const width = Math.max(4, Math.min(90, Number(coordWidth) || 18));
    const height = coordShape === 'square' ? width : Math.max(4, Math.min(60, Number(coordHeight) || 10));
    const coord: CoordItem = { id: `coord-${Date.now()}`, x: Number(x.toFixed(1)), y: Number(y.toFixed(1)), width, height, shape: coordShape, label: `إحداثي ${coords.length + 1}` };
    setCoords((current) => [...current, coord]);
    setSelectedCoordId(coord.id);
    setSelectedId(null);
  };
  const addPlant = (event: React.MouseEvent<SVGSVGElement>) => {
    const target = event.target as Element;
    const isBackground = target === event.currentTarget || target.classList.contains('landscape-2d-ground');
    if (!isBackground) return;
    const point = pointFromEvent(event);
    if (tool === 'coordinate') { addCoordAt(point.x, point.y); return; }
    if (!selectedPlant) { setSelectedId(null); setSelectedCoordId(null); return; }
    const item: BoardItem = { id: `plant-${selectedPlant.id}-${Date.now()}`, x: Number(point.x.toFixed(1)), y: Number(point.y.toFixed(1)), label: selectedPlant.nameAr || selectedPlant.nameEn, plant: selectedPlant };
    setItems((current) => [...current, item]);
    setSelectedId(item.id);
    setSelectedCoordId(null);
  };
  const addPlantFromSidebar = (plant: ManagedPlant) => {
    setTool('plant');
    setSelectedPlantId(plant.id);
    const item: BoardItem = { id: `plant-${plant.id}-${Date.now()}`, x: 50, y: 35, label: plant.nameAr || plant.nameEn, plant };
    setItems((current) => [...current, item]);
    setSelectedId(item.id);
    setSelectedCoordId(null);
  };
  const downloadPdf = () => {
    const svg = boardRef.current;
    if (!svg) return;
    const clone = svg.cloneNode(true) as SVGSVGElement;
    clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    clone.setAttribute('width', '1000');
    clone.setAttribute('height', '700');
    const style = document.createElementNS('http://www.w3.org/2000/svg', 'style');
    style.textContent = '.landscape-2d-item-label{fill:#355c3b;font-size:2px;font-weight:700}.landscape-2d-coord-label{fill:#111;font-size:2px;font-weight:700}';
    clone.insertBefore(style, clone.firstChild);
    const xml = new XMLSerializer().serializeToString(clone);
    const svgBlob = new Blob([xml], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(svgBlob);
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = 1000; canvas.height = 700;
      const ctx = canvas.getContext('2d');
      if (!ctx) { URL.revokeObjectURL(url); return; }
      ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      const win = window.open('', '_blank');
      if (!win) return;
      win.document.write(`<html dir="rtl"><head><title>لاندسكيب 2D</title><style>body{margin:0;font-family:sans-serif}img{width:100%;display:block}</style></head><body><img src="${canvas.toDataURL('image/png')}"><script>window.onload=()=>setTimeout(()=>window.print(),300)<\/script></body></html>`);
      win.document.close();
    };
    img.onerror = () => URL.revokeObjectURL(url);
    img.src = url;
  };
  const removeItem = () => {
    if (selectedCoordId) { setCoords((current) => current.filter((coord) => coord.id !== selectedCoordId)); setSelectedCoordId(null); return; }
    if (!selectedId) return; setItems((current) => current.filter((item) => item.id !== selectedId)); setSelectedId(null);
  };
  const clearBoard = () => { setItems([]); setCoords([]); setSelectedId(null); setSelectedCoordId(null); };
  const applyAiOperations = (operations: unknown[]) => {
    const created: BoardItem[] = [];
    operations.forEach((raw) => {
      if (!raw || typeof raw !== 'object') return;
      const operation = raw as Record<string, unknown>;
      if (String(operation.type || '') !== 'add_plant') return;
      const requestedId = String(operation.plantId || '');
      const requestedName = String(operation.plantName || '').toLocaleLowerCase();
      const chosen = plants.find((plant) => plant.id === requestedId || plant.nameAr.toLocaleLowerCase().includes(requestedName) || plant.nameEn.toLocaleLowerCase().includes(requestedName));
      if (!chosen) return;
      const positions = Array.isArray(operation.positions) ? operation.positions : [];
      positions.forEach((position) => {
        if (!position || typeof position !== 'object') return;
        const p = position as Record<string, unknown>;
        const x = Number(p.x); const y = Number(p.y);
        if (!Number.isFinite(x) || !Number.isFinite(y)) return;
        created.push({ id: `ai-${chosen.id}-${Date.now()}-${created.length}`, x, y: y * .7, label: chosen.nameAr || chosen.nameEn, plant: chosen });
      });
    });
    if (created.length) setItems((current) => [...current, ...created]);
  };
  const askAi = async () => {
    const message = prompt.trim(); if (!message || aiBusy) return;
    setAiBusy(true); setAiError(''); setChat((current) => [...current, { role: 'user', text: message }]); setPrompt('');
    try {
      const accessToken = await getCurrentAccessToken();
      const response = await fetch('/api/landscape-ai/generate', { method: 'POST', headers: { 'Content-Type': 'application/json', ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}) }, body: JSON.stringify({ message, history: chat.slice(-6), plan: { items, availablePlants: plants.map((plant) => ({ id: plant.id, name: plant.nameAr || plant.nameEn, category: plant.categoryAr, scientificName: plant.scientificName })), drawings: [], textNotes: [] } }) });
      const data = await response.json().catch(() => null) as { reply?: string; operations?: unknown[]; error?: string } | null;
      if (!response.ok) throw new Error(data?.error || 'تعذر الوصول إلى المساعد الآن.');
      if (Array.isArray(data?.operations)) applyAiOperations(data.operations);
      setChat((current) => [...current, { role: 'assistant', text: data?.reply || 'أضفت الاقتراحات إلى اللوحة. يمكنك تعديلها يدويًا.' }]);
    } catch { setAiError('المساعد غير متصل حاليًا؛ يمكنك متابعة وضع النباتات يدويًا وستبقى اللوحة محفوظة على هذا الجهاز.'); setChat((current) => [...current, { role: 'assistant', text: 'لم أستطع الاتصال بالخدمة الآن. اختر نبتة من السايدبار وأضفها يدويًا.' }]); }
    finally { setAiBusy(false); }
  };

  return <main className="landscape-2d-page" dir="rtl"><header className="landscape-2d-header"><div><a href="/landscape-editor" className="landscape-2d-back">← العودة إلى محرر الصورة</a><span className="landscape-2d-eyebrow">QADRI AI / LANDSCAPE 2D</span><h1>لاندسكيب 2D</h1><p>مساحة رسم بيضاء لترتيب النباتات التي أضفتها، ثم مراجعة الاقتراحات مع AI قبل التنفيذ.</p></div><div className="landscape-2d-header-badge"><Sparkles size={16} /> لوحة مستقلة قابلة للتعديل</div></header>
    <section className="landscape-2d-workspace"><aside className="landscape-2d-tools landscape-2d-plant-sidebar"><div className="landscape-2d-panel-title"><Sprout size={17} /><strong>نباتاتي</strong></div><p>اختر أيقونة نبتة ثم اضغط داخل المساحة البيضاء لإضافتها.</p><div className="landscape-2d-plant-grid">{plants.length ? plants.map((plant) => <button type="button" key={plant.id} className={`landscape-2d-plant-tool ${selectedPlantId === plant.id ? 'is-active' : ''}`} onClick={() => addPlantFromSidebar(plant)} title={plant.nameAr || plant.nameEn}><img src={plantLandscapeIcon(plant)} alt="" /><span>{plant.nameAr || plant.nameEn}</span></button>) : <div className="landscape-2d-plant-empty">المساحة جاهزة. أضف النباتات من إدارة النباتات لتظهر أيقوناتها هنا.</div>}</div><div className="landscape-2d-coords-panel"><div className="landscape-2d-panel-title"><MousePointer2 size={15} /><strong>الإحداثيات</strong></div><p>اختر الشكل والحجم، ثم اضغط داخل اللوحة فينزل الشكل بخطوط سوداء. تقدر تسحبه لأي مكان بعدها.</p><div className="landscape-2d-shape-grid">{COORD_SHAPES.map((shape) => <button type="button" key={shape.key} className={`landscape-2d-shape-tool ${tool === 'coordinate' && coordShape === shape.key ? 'is-active' : ''}`} onClick={() => { setTool('coordinate'); setCoordShape(shape.key); }} title={shape.label}>{shapeIcon(shape.key)}<span>{shape.label}</span></button>)}</div><div className="landscape-2d-coord-size"><label>العرض<input type="number" min="4" max="90" value={coordWidth} onChange={(event) => setCoordWidth(Number(event.target.value))} /></label>{coordShape !== 'square' && <label>الارتفاع<input type="number" min="4" max="60" value={coordHeight} onChange={(event) => setCoordHeight(Number(event.target.value))} /></label>}</div><button type="button" className={`landscape-2d-secondary ${tool === 'coordinate' ? 'is-active-tool' : ''}`} onClick={() => { setTool('coordinate'); addCoordAt(50, 35); }}>إضافة إحداثي {shapeLabel(coordShape)} في المنتصف</button>{coords.length > 0 && <div className="landscape-2d-coord-list">{coords.map((coord) => <div key={coord.id} className={`landscape-2d-coord-row ${selectedCoordId === coord.id ? 'is-active' : ''}`}><button type="button" onClick={() => { setSelectedCoordId(coord.id); setSelectedId(null); }}>{shapeIcon(coord.shape)}<span>{coord.label} ({shapeLabel(coord.shape)})</span></button><button type="button" className="landscape-2d-coord-delete" onClick={() => { setCoords((current) => current.filter((entry) => entry.id !== coord.id)); if (selectedCoordId === coord.id) setSelectedCoordId(null); }} aria-label={`حذف ${coord.label}`}><Trash2 size={13} /></button></div>)}</div>}</div><div className="landscape-2d-selection">{selectedCoord ? <><small>الإحداثي المحدد</small><strong>{selectedCoord.label} ({shapeLabel(selectedCoord.shape)})</strong><button type="button" className="landscape-2d-secondary" onClick={removeItem}><Trash2 size={14} />حذف المحدد</button></> : selected ? <><small>العنصر المحدد</small><strong>{selected.label}</strong><button type="button" className="landscape-2d-secondary" onClick={removeItem}><Trash2 size={14} />حذف المحدد</button></> : <><small>{selectedPlant ? 'النبتة المختارة' : 'لا يوجد نبات مختار'}</small><span>{selectedPlant ? `اضغط داخل اللوحة لإضافة ${selectedPlant.nameAr || selectedPlant.nameEn}` : 'اختر أيقونة من نباتاتي للبدء.'}</span></>}</div><button type="button" className="landscape-2d-secondary landscape-2d-clear" onClick={clearBoard} disabled={!items.length && !coords.length}>مسح اللوحة</button></aside>
      <div className="landscape-2d-canvas-panel"><div className="landscape-2d-canvas-top"><div><strong>مخطط قابل للتعديل</strong></div><span><MousePointer2 size={13} />{tool === 'coordinate' ? `إضافة إحداثي: ${shapeLabel(coordShape)} — اضغط داخل اللوحة` : selectedPlant ? `إضافة: ${selectedPlant.nameAr || selectedPlant.nameEn} — اسحب الأيقونات لأي مكان` : 'اختر نبتة من السايدبار'}</span><button type="button" className="landscape-2d-secondary" onClick={downloadPdf} disabled={!items.length && !coords.length}><Download size={14} />تنزيل PDF</button></div><div className="landscape-2d-canvas-wrap"><svg ref={boardRef} className={`landscape-2d-canvas ${tool === 'coordinate' ? 'is-coord-tool' : ''}`} viewBox="0 0 100 70" role="img" aria-label="مساحة رسم لاندسكيب 2D" onClick={addPlant}><rect width="100" height="70" className="landscape-2d-ground" />{coords.map((coord) => <CoordItemView key={coord.id} item={coord} selected={coord.id === selectedCoordId} onSelect={() => { setSelectedCoordId(coord.id); setSelectedId(null); }} onDragStart={(event) => dragCoord(event, coord)} />)}{items.map((item) => <BoardItemView key={item.id} item={item} selected={item.id === selectedId} onSelect={() => { setSelectedId(item.id); setSelectedCoordId(null); }} onDragStart={(event) => dragPlant(event, item)} />)}</svg>{!items.length && !coords.length && <div className="landscape-2d-empty"><Sprout size={28} /><strong>المساحة البيضاء جاهزة</strong><span>اختر نبتة من السايدبار واضغط داخل اللوحة لإضافتها.</span></div>}</div><div className="landscape-2d-legend"><span><i className="legend-green" />نباتات مضافة — اسحبها لأي مكان</span><span><i className="legend-coord" />إحداثيات بخطوط سوداء</span></div></div>
      <aside className="landscape-2d-ai"><div className="landscape-2d-panel-title"><Bot size={17} /><strong>مساعد AI</strong></div><p>صف التوزيع الذي تريده وسأضيف نباتاتك إلى اللوحة.</p><div className="landscape-2d-chat">{chat.map((message, index) => <div key={`${message.role}-${index}`} className={`landscape-2d-message ${message.role}`}><span>{message.role === 'assistant' ? 'AI' : 'أنت'}</span><p>{message.text}</p></div>)}</div><div className="landscape-2d-chat-form"><textarea value={prompt} onChange={(event) => setPrompt(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); void askAi(); } }} placeholder="مثال: أضف صفين من النباتات التي أضفتها" rows={3} /><button type="button" onClick={() => void askAi()} disabled={!prompt.trim() || aiBusy}>{aiBusy ? <Wind className="landscape-2d-spin" size={15} /> : <Send size={15} />}<span>{aiBusy ? 'جارٍ التحليل' : 'إرسال إلى AI'}</span></button></div>{aiError && <p className="landscape-2d-ai-error" role="alert">{aiError}</p>}</aside></section></main>;
}
