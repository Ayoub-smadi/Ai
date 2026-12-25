import { useEffect, useMemo, useRef, useState } from 'react';
import { Bot, CircleDot, Droplets, Eraser, Flower2, MousePointer2, Redo2, Send, Sparkles, Sprout, Trash2, TreePine, Undo2, Waves, Wind } from 'lucide-react';
import { plantLandscapeIcon } from '@/data/plant-landscape-icons';
import { getCurrentAccessToken } from '@/lib/supabase';
import './landscape-2d-page.css';

type ToolId = 'select' | 'tree' | 'palm' | 'flower' | 'water' | 'path' | 'seating' | 'light' | 'erase';
type BoardItem = { id: string; tool: Exclude<ToolId, 'select' | 'erase'>; x: number; y: number; label: string; plant?: { nameAr: string; nameEn: string; scientificName?: string } };
type ChatMessage = { role: 'user' | 'assistant'; text: string };

const STORAGE_BOARD = 'landscape-2d-board-v1';
const STORAGE_CHAT = 'landscape-2d-chat-v1';
const plant = (nameAr: string, nameEn: string, scientificName?: string) => ({ nameAr, nameEn, scientificName });
const tools: Array<{ id: ToolId; label: string; icon: typeof TreePine }> = [
  { id: 'select', label: 'تحديد', icon: MousePointer2 },
  { id: 'tree', label: 'شجرة', icon: TreePine },
  { id: 'palm', label: 'نخلة', icon: Wind },
  { id: 'flower', label: 'زهور', icon: Flower2 },
  { id: 'water', label: 'ماء', icon: Waves },
  { id: 'path', label: 'ممر', icon: Wind },
  { id: 'seating', label: 'جلسة', icon: CircleDot },
  { id: 'light', label: 'إضاءة', icon: Sparkles },
  { id: 'erase', label: 'حذف', icon: Eraser },
];
const plantIdentities: Record<'tree' | 'palm' | 'flower', { nameAr: string; nameEn: string; scientificName?: string }> = {
  tree: plant('شجرة ليمون', 'Lemon tree', 'Citrus limon'),
  palm: plant('نخلة', 'Palm', 'Phoenix dactylifera'),
  flower: plant('زهور موسمية', 'Flower bed'),
};

const initialItems: BoardItem[] = [
  { id: 'tree-1', tool: 'tree', x: 24, y: 29, label: 'ليمون', plant: plantIdentities.tree },
  { id: 'tree-2', tool: 'tree', x: 39, y: 29, label: 'ليمون', plant: plantIdentities.tree },
  { id: 'tree-3', tool: 'tree', x: 54, y: 29, label: 'ليمون', plant: plantIdentities.tree },
  { id: 'tree-4', tool: 'tree', x: 31, y: 52, label: 'ليمون', plant: plantIdentities.tree },
  { id: 'tree-5', tool: 'tree', x: 46, y: 52, label: 'ليمون', plant: plantIdentities.tree },
  { id: 'water-1', tool: 'water', x: 78, y: 31, label: 'خزان ماء' },
];

function readStorage<T>(key: string, fallback: T): T {
  try { const value = window.localStorage.getItem(key); return value ? JSON.parse(value) as T : fallback; } catch { return fallback; }
}

function BoardItemView({ item, selected, onSelect }: { item: BoardItem; selected: boolean; onSelect: () => void }) {
  if (item.tool === 'water') return <g className={`landscape-2d-item ${selected ? 'is-selected' : ''}`} onClick={(event) => { event.stopPropagation(); onSelect(); }}><rect x={item.x - 3.5} y={item.y - 3.5} width="7" height="7" rx="1.6" className="landscape-2d-water" /><text x={item.x} y={item.y + 1} textAnchor="middle" className="landscape-2d-mini-label">ماء</text></g>;
  if (item.tool === 'path') return <g className={`landscape-2d-item ${selected ? 'is-selected' : ''}`} onClick={(event) => { event.stopPropagation(); onSelect(); }}><rect x={item.x - 8} y={item.y - 1.7} width="16" height="3.4" rx="1.6" className="landscape-2d-path" /></g>;
  if (item.tool === 'seating') return <g className={`landscape-2d-item ${selected ? 'is-selected' : ''}`} onClick={(event) => { event.stopPropagation(); onSelect(); }}><rect x={item.x - 5} y={item.y - 3} width="10" height="6" rx="1.2" className="landscape-2d-seat" /><path d={`M${item.x - 3.5} ${item.y - 4.5}h7`} className="landscape-2d-seat-line" /></g>;
  if (item.tool === 'light') return <g className={`landscape-2d-item ${selected ? 'is-selected' : ''}`} onClick={(event) => { event.stopPropagation(); onSelect(); }}><circle cx={item.x} cy={item.y} r="2.2" className="landscape-2d-light" /><circle cx={item.x} cy={item.y} r="4.4" className="landscape-2d-light-halo" /></g>;
  const icon = item.plant ? plantLandscapeIcon(item.plant) : '';
  return <g className={`landscape-2d-item ${selected ? 'is-selected' : ''}`} onClick={(event) => { event.stopPropagation(); onSelect(); }}><image href={icon} x={item.x - 5.5} y={item.y - 5.5} width="11" height="11" preserveAspectRatio="xMidYMid meet" /><text x={item.x} y={item.y + 8.5} textAnchor="middle" className="landscape-2d-item-label">{item.label}</text></g>;
}

export default function Landscape2DPage() {
  const boardRef = useRef<SVGSVGElement>(null);
  const [tool, setTool] = useState<ToolId>('select');
  const [items, setItems] = useState<BoardItem[]>(() => readStorage(STORAGE_BOARD, initialItems));
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [prompt, setPrompt] = useState('');
  const [chat, setChat] = useState<ChatMessage[]>(() => readStorage(STORAGE_CHAT, [{ role: 'assistant', text: 'أخبرني بما تريد إضافته إلى اللوحة، وسأقترح توزيعًا قابلًا للتعديل.' }]));
  const [aiBusy, setAiBusy] = useState(false);
  const [aiError, setAiError] = useState('');

  useEffect(() => { window.localStorage.setItem(STORAGE_BOARD, JSON.stringify(items)); }, [items]);
  useEffect(() => { window.localStorage.setItem(STORAGE_CHAT, JSON.stringify(chat)); }, [chat]);
  const selected = useMemo(() => items.find((item) => item.id === selectedId), [items, selectedId]);

  const pointFromEvent = (event: React.MouseEvent<SVGSVGElement>) => {
    const rect = boardRef.current?.getBoundingClientRect();
    if (!rect) return { x: 50, y: 35 };
    return { x: Math.max(5, Math.min(95, ((event.clientX - rect.left) / rect.width) * 100)), y: Math.max(7, Math.min(93, ((event.clientY - rect.top) / rect.height) * 70)) };
  };
  const addItem = (event: React.MouseEvent<SVGSVGElement>) => {
    if (event.target !== event.currentTarget && tool !== 'erase') return;
    const point = pointFromEvent(event);
    if (tool === 'select') { setSelectedId(null); return; }
    if (tool === 'erase') return;
    const plantData = tool === 'tree' || tool === 'palm' || tool === 'flower' ? plantIdentities[tool] : undefined;
    const item: BoardItem = { id: `${tool}-${Date.now()}`, tool, x: Number(point.x.toFixed(1)), y: Number(point.y.toFixed(1)), label: tool === 'water' ? 'خزان ماء' : tool === 'path' ? 'ممر' : tool === 'seating' ? 'جلسة' : tool === 'light' ? 'ضوء' : plantData?.nameAr || 'عنصر', plant: plantData };
    setItems((current) => [...current, item]); setSelectedId(item.id); setTool('select');
  };
  const removeItem = () => { if (!selectedId) return; setItems((current) => current.filter((item) => item.id !== selectedId)); setSelectedId(null); };
  const clearBoard = () => { setItems([]); setSelectedId(null); };
  const applyAiOperations = (operations: unknown[]) => {
    const created: BoardItem[] = [];
    operations.forEach((raw) => {
      if (!raw || typeof raw !== 'object') return;
      const operation = raw as Record<string, unknown>;
      const type = String(operation.type || '');
      if (type === 'add_plant') {
        const positions = Array.isArray(operation.positions) ? operation.positions : [];
        positions.forEach((position) => { if (!position || typeof position !== 'object') return; const p = position as Record<string, unknown>; const x = Number(p.x); const y = Number(p.y); if (!Number.isFinite(x) || !Number.isFinite(y)) return; created.push({ id: `ai-${Date.now()}-${created.length}`, tool: 'tree', x, y: y * .7, label: String(operation.plantName || 'نبات'), plant: plantIdentities.tree }); });
      }
      if (type === 'add_rectangle' && String(operation.tool) === 'water') created.push({ id: `ai-${Date.now()}-${created.length}`, tool: 'water', x: Number(operation.x) || 78, y: (Number(operation.y) || 35) * .7, label: 'ماء' });
    });
    if (created.length) setItems((current) => [...current, ...created]);
  };
  const askAi = async () => {
    const message = prompt.trim(); if (!message || aiBusy) return;
    setAiBusy(true); setAiError(''); setChat((current) => [...current, { role: 'user', text: message }]); setPrompt('');
    try {
      const accessToken = await getCurrentAccessToken();
      const response = await fetch('/api/landscape-ai/generate', { method: 'POST', headers: { 'Content-Type': 'application/json', ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}) }, body: JSON.stringify({ message, history: chat.slice(-6), plan: { items, availablePlants: [], drawings: [], textNotes: [] } }) });
      const data = await response.json().catch(() => null) as { reply?: string; operations?: unknown[]; error?: string } | null;
      if (!response.ok) throw new Error(data?.error || 'تعذر الوصول إلى المساعد الآن.');
      if (Array.isArray(data?.operations)) applyAiOperations(data.operations);
      setChat((current) => [...current, { role: 'assistant', text: data?.reply || 'أضفت الاقتراحات إلى اللوحة. يمكنك تعديلها يدويًا.' }]);
    } catch { setAiError('المساعد غير متصل حاليًا؛ يمكنك متابعة الرسم يدويًا وستبقى اللوحة محفوظة على هذا الجهاز.'); setChat((current) => [...current, { role: 'assistant', text: 'لم أستطع الاتصال بالخدمة الآن. أضف العناصر يدويًا من شريط الأدوات.' }]); }
    finally { setAiBusy(false); }
  };

  return <main className="landscape-2d-page" dir="rtl"><header className="landscape-2d-header"><div><a href="/landscape-editor" className="landscape-2d-back">← العودة إلى محرر الصورة</a><span className="landscape-2d-eyebrow">QADRI AI / LANDSCAPE 2D</span><h1>لاندسكيب 2D</h1><p>مساحة رسم بيضاء لترتيب النباتات والعناصر، ثم مراجعة الاقتراحات مع AI قبل التنفيذ.</p></div><div className="landscape-2d-header-badge"><Sparkles size={16} /> لوحة مستقلة قابلة للتعديل</div></header>
    <section className="landscape-2d-workspace"><aside className="landscape-2d-tools"><div className="landscape-2d-panel-title"><Sprout size={17} /><strong>الأدوات</strong></div><p>اختر أداة ثم انقر داخل اللوحة لإضافة العنصر.</p><div className="landscape-2d-tool-grid">{tools.map(({ id, label, icon: Icon }) => <button type="button" key={id} className={`landscape-2d-tool ${tool === id ? 'is-active' : ''}`} onClick={() => setTool(id)}><Icon size={17} /><span>{label}</span></button>)}</div><div className="landscape-2d-tool-actions"><button type="button" className="landscape-2d-secondary" onClick={removeItem} disabled={!selectedId}><Trash2 size={14} />حذف المحدد</button><button type="button" className="landscape-2d-secondary" onClick={clearBoard} disabled={!items.length}><Undo2 size={14} />مسح اللوحة</button></div><div className="landscape-2d-selection">{selected ? <><small>العنصر المحدد</small><strong>{selected.label}</strong><span>اضغط حذف لإزالته</span></> : <><small>لا يوجد تحديد</small><span>يمكنك تحريك الفكرة لاحقًا بإعادة وضع العناصر.</span></>}</div></aside>
      <div className="landscape-2d-canvas-panel"><div className="landscape-2d-canvas-top"><div><span className="landscape-2d-eyebrow">IMPLEMENTATION BOARD</span><strong>مخطط قابل للتعديل</strong></div><div className="landscape-2d-canvas-actions"><button type="button" onClick={() => setItems(initialItems)}><Redo2 size={14} />مثال جاهز</button><span><MousePointer2 size={13} />{tool === 'select' ? 'وضع التحديد' : `أداة: ${tools.find((entry) => entry.id === tool)?.label}`}</span></div></div><div className="landscape-2d-canvas-wrap"><svg ref={boardRef} className="landscape-2d-canvas" viewBox="0 0 100 70" role="img" aria-label="مساحة رسم لاندسكيب 2D" onClick={addItem}><defs><pattern id="landscape-2d-grid" width="5" height="5" patternUnits="userSpaceOnUse"><path d="M 5 0 L 0 0 0 5" fill="none" /></pattern></defs><rect width="100" height="70" className="landscape-2d-ground" /><rect width="100" height="70" fill="url(#landscape-2d-grid)" /><rect x="1.4" y="1.4" width="97.2" height="67.2" rx="1.2" className="landscape-2d-boundary" /><text x="91" y="7" className="landscape-2d-north">N</text><path d="M91 9v5" className="landscape-2d-north-arrow" />{items.map((item) => <BoardItemView key={item.id} item={item} selected={item.id === selectedId} onSelect={() => tool === 'erase' ? removeItem() : setSelectedId(item.id)} />)}</svg>{!items.length && <div className="landscape-2d-empty"><Sprout size={28} /><strong>ابدأ برسم مساحتك</strong><span>اختر نباتًا أو عنصرًا من الأدوات ثم انقر داخل اللوحة البيضاء.</span></div>}</div><div className="landscape-2d-legend"><span><i className="legend-green" />نبات</span><span><i className="legend-water" />ماء</span><span><i className="legend-path" />ممر</span><span><i className="legend-light" />إضاءة</span></div></div>
      <aside className="landscape-2d-ai"><div className="landscape-2d-panel-title"><Bot size={17} /><strong>مساعد AI</strong></div><p>صف التوزيع الذي تريده وسأضيف اقتراحًا قابلًا للتعديل إلى اللوحة.</p><div className="landscape-2d-chat">{chat.map((message, index) => <div key={`${message.role}-${index}`} className={`landscape-2d-message ${message.role}`}><span>{message.role === 'assistant' ? 'AI' : 'أنت'}</span><p>{message.text}</p></div>)}</div><div className="landscape-2d-chat-form"><textarea value={prompt} onChange={(event) => setPrompt(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); void askAi(); } }} placeholder="مثال: أضف صفين من أشجار الليمون وممرًا في المنتصف" rows={3} /><button type="button" onClick={() => void askAi()} disabled={!prompt.trim() || aiBusy}>{aiBusy ? <Wind className="landscape-2d-spin" size={15} /> : <Send size={15} />}<span>{aiBusy ? 'جارٍ التحليل' : 'إرسال إلى AI'}</span></button></div>{aiError && <p className="landscape-2d-ai-error" role="alert">{aiError}</p>}</aside></section></main>;
}
