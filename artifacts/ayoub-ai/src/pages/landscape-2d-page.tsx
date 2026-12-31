import { useEffect, useMemo, useRef, useState } from 'react';
import { Bot, Download, MousePointer2, Send, Sparkles, Sprout, Trash2, Wind } from 'lucide-react';
import { getUserAddedManagedPlants, MANAGED_PLANTS_STORAGE_KEY, type ManagedPlant } from '@/data/managed-plants';
import { plantLandscapeIcon } from '@/data/plant-landscape-icons';
import { getCurrentAccessToken } from '@/lib/supabase';
import './landscape-2d-page.css';

type BoardItem = { id: string; x: number; y: number; label: string; plant: ManagedPlant };
type ChatMessage = { role: 'user' | 'assistant'; text: string };

const STORAGE_BOARD = 'landscape-2d-board-v2';
const STORAGE_CHAT = 'landscape-2d-chat-v1';

function readStorage<T>(key: string, fallback: T): T {
  try { const value = window.localStorage.getItem(key); return value ? JSON.parse(value) as T : fallback; } catch { return fallback; }
}

function BoardItemView({ item, selected, onSelect }: { item: BoardItem; selected: boolean; onSelect: () => void }) {
  const icon = plantLandscapeIcon(item.plant);
  return <g className={`landscape-2d-item ${selected ? 'is-selected' : ''}`} onClick={(event) => { event.stopPropagation(); onSelect(); }}>
    <image href={icon} x={item.x - 5.5} y={item.y - 5.5} width="11" height="11" preserveAspectRatio="xMidYMid meet" />
    <text x={item.x} y={item.y + 8.5} textAnchor="middle" className="landscape-2d-item-label">{item.label}</text>
  </g>;
}

export default function Landscape2DPage() {
  const boardRef = useRef<SVGSVGElement>(null);
  const [plants, setPlants] = useState<ManagedPlant[]>(getUserAddedManagedPlants);
  const [selectedPlantId, setSelectedPlantId] = useState<string | null>(null);
  const [items, setItems] = useState<BoardItem[]>(() => readStorage(STORAGE_BOARD, []));
  const [selectedId, setSelectedId] = useState<string | null>(null);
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
  useEffect(() => { window.localStorage.setItem(STORAGE_CHAT, JSON.stringify(chat)); }, [chat]);

  const selected = useMemo(() => items.find((item) => item.id === selectedId), [items, selectedId]);
  const selectedPlant = useMemo(() => plants.find((plant) => plant.id === selectedPlantId), [plants, selectedPlantId]);

  const pointFromEvent = (event: React.MouseEvent<SVGSVGElement>) => {
    const rect = boardRef.current?.getBoundingClientRect();
    if (!rect) return { x: 50, y: 35 };
    return { x: Math.max(5, Math.min(95, ((event.clientX - rect.left) / rect.width) * 100)), y: Math.max(7, Math.min(93, ((event.clientY - rect.top) / rect.height) * 70)) };
  };
  const addPlant = (event: React.MouseEvent<SVGSVGElement>) => {
    if (event.target !== event.currentTarget || !selectedPlant) { if (event.target === event.currentTarget) setSelectedId(null); return; }
    const point = pointFromEvent(event);
    const item: BoardItem = { id: `plant-${selectedPlant.id}-${Date.now()}`, x: Number(point.x.toFixed(1)), y: Number(point.y.toFixed(1)), label: selectedPlant.nameAr || selectedPlant.nameEn, plant: selectedPlant };
    setItems((current) => [...current, item]);
    setSelectedId(item.id);
  };
  const addPlantFromSidebar = (plant: ManagedPlant) => {
    setSelectedPlantId(plant.id);
    const item: BoardItem = { id: `plant-${plant.id}-${Date.now()}`, x: 50, y: 35, label: plant.nameAr || plant.nameEn, plant };
    setItems((current) => [...current, item]);
    setSelectedId(item.id);
  };
  const downloadPdf = () => {
    const svg = boardRef.current;
    if (!svg) return;
    const clone = svg.cloneNode(true) as SVGSVGElement;
    clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    clone.setAttribute('width', '1000');
    clone.setAttribute('height', '700');
    const style = document.createElementNS('http://www.w3.org/2000/svg', 'style');
    style.textContent = '.landscape-2d-item-label{fill:#355c3b;font-size:2px;font-weight:700}';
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
  const removeItem = () => { if (!selectedId) return; setItems((current) => current.filter((item) => item.id !== selectedId)); setSelectedId(null); };
  const clearBoard = () => { setItems([]); setSelectedId(null); };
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
    <section className="landscape-2d-workspace"><aside className="landscape-2d-tools landscape-2d-plant-sidebar"><div className="landscape-2d-panel-title"><Sprout size={17} /><strong>نباتاتي</strong></div><p>اختر أيقونة نبتة ثم اضغط داخل المساحة البيضاء لإضافتها.</p><div className="landscape-2d-plant-grid">{plants.length ? plants.map((plant) => <button type="button" key={plant.id} className={`landscape-2d-plant-tool ${selectedPlantId === plant.id ? 'is-active' : ''}`} onClick={() => addPlantFromSidebar(plant)} title={plant.nameAr || plant.nameEn}><img src={plantLandscapeIcon(plant)} alt="" /><span>{plant.nameAr || plant.nameEn}</span></button>) : <div className="landscape-2d-plant-empty">المساحة جاهزة. أضف النباتات من إدارة النباتات لتظهر أيقوناتها هنا.</div>}</div><div className="landscape-2d-selection">{selected ? <><small>العنصر المحدد</small><strong>{selected.label}</strong><button type="button" className="landscape-2d-secondary" onClick={removeItem}><Trash2 size={14} />حذف المحدد</button></> : <><small>{selectedPlant ? 'النبتة المختارة' : 'لا يوجد نبات مختار'}</small><span>{selectedPlant ? `اضغط داخل اللوحة لإضافة ${selectedPlant.nameAr || selectedPlant.nameEn}` : 'اختر أيقونة من نباتاتي للبدء.'}</span></>}</div><button type="button" className="landscape-2d-secondary landscape-2d-clear" onClick={clearBoard} disabled={!items.length}>مسح اللوحة</button></aside>
      <div className="landscape-2d-canvas-panel"><div className="landscape-2d-canvas-top"><div><strong>مخطط قابل للتعديل</strong></div><span><MousePointer2 size={13} />{selectedPlant ? `إضافة: ${selectedPlant.nameAr || selectedPlant.nameEn}` : 'اختر نبتة من السايدبار'}</span><button type="button" className="landscape-2d-secondary" onClick={downloadPdf} disabled={!items.length}><Download size={14} />تنزيل PDF</button></div><div className="landscape-2d-canvas-wrap"><svg ref={boardRef} className="landscape-2d-canvas" viewBox="0 0 100 70" role="img" aria-label="مساحة رسم لاندسكيب 2D" onClick={addPlant}><rect width="100" height="70" className="landscape-2d-ground" />{items.map((item) => <BoardItemView key={item.id} item={item} selected={item.id === selectedId} onSelect={() => setSelectedId(item.id)} />)}</svg>{!items.length && <div className="landscape-2d-empty"><Sprout size={28} /><strong>المساحة البيضاء جاهزة</strong><span>اختر نبتة من السايدبار واضغط داخل اللوحة لإضافتها.</span></div>}</div><div className="landscape-2d-legend"><span><i className="legend-green" />نباتات مضافة</span></div></div>
      <aside className="landscape-2d-ai"><div className="landscape-2d-panel-title"><Bot size={17} /><strong>مساعد AI</strong></div><p>صف التوزيع الذي تريده وسأضيف نباتاتك إلى اللوحة.</p><div className="landscape-2d-chat">{chat.map((message, index) => <div key={`${message.role}-${index}`} className={`landscape-2d-message ${message.role}`}><span>{message.role === 'assistant' ? 'AI' : 'أنت'}</span><p>{message.text}</p></div>)}</div><div className="landscape-2d-chat-form"><textarea value={prompt} onChange={(event) => setPrompt(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); void askAi(); } }} placeholder="مثال: أضف صفين من النباتات التي أضفتها" rows={3} /><button type="button" onClick={() => void askAi()} disabled={!prompt.trim() || aiBusy}>{aiBusy ? <Wind className="landscape-2d-spin" size={15} /> : <Send size={15} />}<span>{aiBusy ? 'جارٍ التحليل' : 'إرسال إلى AI'}</span></button></div>{aiError && <p className="landscape-2d-ai-error" role="alert">{aiError}</p>}</aside></section></main>;
}
