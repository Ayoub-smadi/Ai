import { useEffect, useRef, useState, type ChangeEvent, type FormEvent, type PointerEvent as ReactPointerEvent } from 'react';
import { AlignCenter, AlignLeft, AlignRight, Bold, ChevronDown, FileDown, FileText, ImagePlus, LayoutDashboard, MoveHorizontal, MoveVertical, Plus, RotateCcw, Save, Trash2, Type, Underline, X } from 'lucide-react';
import { Link } from 'wouter';
import { createAdminDocumentId, dateBasedDocumentNumber, migrateLegacyDocumentNumber } from '@/lib/admin-document-storage';
import './official-letter-page.css';

type BlockPosition = { x: number; y: number; width: number; height: number };
type LetterBlock = {
  id: string;
  type: 'text' | 'images';
  text?: string;
  images?: string[];
  position?: BlockPosition;
  fontFamily?: string;
  fontSize?: number;
  fontWeight?: 'normal' | 'bold';
  textDecoration?: 'none' | 'underline';
  textAlign?: 'right' | 'center' | 'left';
};

type LetterPage = {
  id: string;
  text?: string;
  blocks: LetterBlock[];
};

type OfficialLetterDraft = {
  number: string;
  date: string;
  institution: string;
  title: string;
  recipient: string;
  attention: string;
  attentionLabel: string;
  projectSite: string;
  projectName: string;
  greeting: string;
  body: string;
  pages: LetterPage[];
  closing: string;
  signatureLabel: string;
  footerName: string;
  hiddenSections?: string[];
};

type SavedOfficialLetter = OfficialLetterDraft & { id: string; savedAt: string };
type LegacyLetter = Partial<OfficialLetterDraft> & {
  recipient?: string;
  subject?: string;
  body?: string;
  images?: unknown;
  extraText?: unknown;
  textBeforeImagesAfterText?: unknown;
  imagesAfterText?: unknown;
  textAfterImages?: unknown;
};

const STORAGE_KEY = 'qadri-official-letters';
const makeId = (prefix: string) => `${prefix}-${createAdminDocumentId()}`;
const DEFAULT_LETTER: OfficialLetterDraft = {
  number: dateBasedDocumentNumber('LTR', '2026-11-05'),
  date: '2026-11-05',
  institution: 'مؤسسة القادري الزراعية',
  title: 'إشعار المباشرة بتنفيذ الأعمال',
  recipient: 'الشركة الأردنية لتطوير المدن والمرافق',
  attention: 'السادة إدارة المشروع / مدير المشروع',
  attentionLabel: 'عناية',
  projectSite: 'مبنى الاستقلال',
  projectName: 'أعمال الزراعة والتشجير وعزل الأحواض وصيانة شبكة الري',
  greeting: 'تحية طيبة وبعد،',
  body: 'يسرنا بالإشارة إلى العطاء المذكور أعلاه، وبناءً على كتاب الإحالة وأمر المباشرة الصادر عنكم، إعلامكم بأن مؤسسة القادري الزراعية ستباشر بتنفيذ الأعمال الموكلة إليها اعتباراً من يوم الخميس الموافق 2026/11/05، وذلك وفقاً للشروط والمواصفات الفنية وجدول الكميات والبرنامج الزمني المعتمد في وثائق العطاء.\n\nونؤكد التزامنا بتنفيذ الأعمال وفق الأصول الفنية والمهنية المتبعة، وبما يضمن جودة التنفيذ والالتزام بالمدة الزمنية المحددة، مع التنسيق المستمر مع إدارة المشروع والجهات المعنية.\n\nراجين التكرم بالعلم واتخاذ ما يلزم حسب الأصول.',
  pages: [{ id: 'page-1', blocks: [] }],
  closing: 'وتفضلوا بقبول فائق الاحترام والتقدير....',
  signatureLabel: 'التوقيع والختم',
  footerName: 'مؤسسة القادري الزراعية',
  hiddenSections: [],
};

const LETTER_SECTIONS: { key: string; label: string }[] = [
  { key: 'header', label: 'رأس الكتاب (المؤسسة والتاريخ)' },
  { key: 'title', label: 'عنوان الكتاب' },
  { key: 'recipient', label: 'الجهة الموجّه إليها' },
  { key: 'attention', label: 'عناية' },
  { key: 'projectSite', label: 'موقع المشروع' },
  { key: 'projectName', label: 'المشروع' },
  { key: 'greeting', label: 'التحية' },
  { key: 'body', label: 'نص الكتاب' },
  { key: 'closing', label: 'عبارة الختام' },
  { key: 'signature', label: 'التوقيع والختم' },
];

function asImages(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((image): image is string => typeof image === 'string') : [];
}

function defaultBlockPosition(pageIndex: number, blockIndex: number, type: LetterBlock['type']): BlockPosition {
  return { x: 10, y: pageIndex === 0 ? Math.min(72 + blockIndex * 12, 86) : Math.min(40 + blockIndex * 12, 86), width: 80, height: type === 'images' ? 22 : 12 };
}

function normalizeBlock(block: Partial<LetterBlock>, pageIndex: number, blockIndex: number): LetterBlock {
  const type = block.type === 'images' ? 'images' : 'text';
  return {
    id: block.id || makeId('block'),
    type,
    text: type === 'text' ? String(block.text || '') : undefined,
    images: type === 'images' ? asImages(block.images) : undefined,
    position: block.position || defaultBlockPosition(pageIndex, blockIndex, type),
    fontFamily: block.fontFamily || 'Noto Sans Arabic, Tahoma, sans-serif',
    fontSize: block.fontSize || 16,
    fontWeight: block.fontWeight === 'bold' ? 'bold' : 'normal',
    textDecoration: block.textDecoration === 'underline' ? 'underline' : 'none',
    textAlign: block.textAlign || 'right',
  };
}

function migrateLegacyPages(old: LegacyLetter): LetterPage[] {
  if (Array.isArray(old.pages) && old.pages.length) {
    const pages = old.pages.filter((page): page is LetterPage => Boolean(page && typeof page === 'object' && Array.isArray(page.blocks)));
    if (pages.length) return pages.map((page, index) => ({ id: page.id || `page-${index + 1}`, text: typeof page.text === 'string' ? page.text : '', blocks: page.blocks.filter((block) => block?.type === 'text' || block?.type === 'images').map((block, blockIndex) => normalizeBlock(block, index, blockIndex)) }));
  }
  const blocks: LetterBlock[] = [];
  const images = asImages(old.images);
  const extraText = typeof old.extraText === 'string' ? old.extraText : '';
  const beforeImages = typeof old.textBeforeImagesAfterText === 'string' ? old.textBeforeImagesAfterText : '';
  const imagesAfterText = asImages(old.imagesAfterText);
  const afterImages = typeof old.textAfterImages === 'string' ? old.textAfterImages : '';
  if (images.length) blocks.push({ id: makeId('block'), type: 'images', images, position: defaultBlockPosition(0, blocks.length, 'images') });
  if (extraText) blocks.push({ id: makeId('block'), type: 'text', text: extraText, position: defaultBlockPosition(0, blocks.length, 'text') });
  if (beforeImages) blocks.push({ id: makeId('block'), type: 'text', text: beforeImages, position: defaultBlockPosition(0, blocks.length, 'text') });
  if (imagesAfterText.length) blocks.push({ id: makeId('block'), type: 'images', images: imagesAfterText, position: defaultBlockPosition(0, blocks.length, 'images') });
  if (afterImages) blocks.push({ id: makeId('block'), type: 'text', text: afterImages, position: defaultBlockPosition(0, blocks.length, 'text') });
  return [{ id: 'page-1', blocks }];
}

function readSavedLetters(): SavedOfficialLetter[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    if (!Array.isArray(value)) return [];
    const records = value.map((item, index) => {
      const old = item as LegacyLetter & { id?: string; savedAt?: string; date?: string; number?: string };
      const date = old.date || DEFAULT_LETTER.date;
      const number = old.number ? migrateLegacyDocumentNumber(old.number, 'LTR', date) : dateBasedDocumentNumber('LTR', date);
      return {
        ...DEFAULT_LETTER,
        ...old,
        number,
        title: old.title || old.subject || DEFAULT_LETTER.title,
        recipient: old.recipient || DEFAULT_LETTER.recipient,
        body: old.body || DEFAULT_LETTER.body,
        pages: migrateLegacyPages(old),
        id: old.id || `legacy-${index}-${old.savedAt || ''}`,
        savedAt: old.savedAt || '',
      } as SavedOfficialLetter;
    });
    localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
    return records;
  } catch {
    return [];
  }
}

function formattedDate(date: string) {
  return date ? date.split('-').join('/ ') : '—';
}

function paragraphs(text: string) {
  return text.split(/\n\s*\n/).filter((paragraph) => paragraph.trim());
}

function isBulletLine(line: string) {
  return /^\s*[-•·]\s+/.test(line) || /^\s*\d+[.)\u066b-]\s+/.test(line);
}
function cleanListLine(line: string) {
  return line.replace(/^\s*[-•·]\s+/, '').replace(/^\s*\d+[.)\u066b-]\s+/, '');
}
function isOrderedList(lines: string[]) {
  return lines.length > 0 && /^\s*\d+[.)\u066b-]\s+/.test(lines[0]);
}
function renderRichText(text: string) {
  const groups: string[][] = [];
  paragraphs(text).forEach((paragraph) => {
    const lines = paragraph.split('\n').map((line) => line.trim()).filter(Boolean);
    if (lines.length > 1 && lines.every(isBulletLine)) {
      groups.push(lines);
    } else {
      lines.forEach((line) => groups.push([line]));
    }
  });
  return groups.map((lines, index) => {
    if (lines.length === 1) return <p key={index}>{cleanListLine(lines[0])}</p>;
    const items = lines.map((line, itemIndex) => <li key={itemIndex}>{cleanListLine(line)}</li>);
    return isOrderedList(lines) ? <ol className="official-letter-rich-list official-letter-rich-list--ordered" key={index}>{items}</ol> : <ul className="official-letter-rich-list" key={index}>{items}</ul>;
  });
}

export default function OfficialLetterPage() {
  const [form, setForm] = useState<OfficialLetterDraft>({ ...DEFAULT_LETTER });
  const [saved, setSaved] = useState<SavedOfficialLetter[]>(readSavedLetters);
  const [pdfMode, setPdfMode] = useState<'multi' | 'single' | null>(null);
  const [sectionsOpen, setSectionsOpen] = useState(false);
  const [pagesOpen, setPagesOpen] = useState(true);
  const [status, setStatus] = useState('');
  const paperRef = useRef<HTMLElement>(null);
  const pdfBusy = pdfMode !== null;

  const update = (key: keyof OfficialLetterDraft, value: string) => {
    setForm((current) => ({ ...current, [key]: value, ...(key === 'date' ? { number: dateBasedDocumentNumber('LTR', value) } : {}) }));
    setStatus('');
  };

  const updatePages = (updater: (pages: LetterPage[]) => LetterPage[]) => {
    setForm((current) => ({ ...current, pages: updater(current.pages) }));
    setStatus('');
  };

  const hiddenSections = form.hiddenSections || [];
  const isHidden = (key: string) => hiddenSections.includes(key);
  const toggleSection = (key: string) => {
    setForm((current) => {
      const currentHidden = current.hiddenSections || [];
      return { ...current, hiddenSections: currentHidden.includes(key) ? currentHidden.filter((item) => item !== key) : [...currentHidden, key] };
    });
    setStatus('');
  };
  const isHeaderSectionHidden = (key: string) => key === 'project' ? (isHidden('projectSite') && isHidden('projectName')) : isHidden(key);
  const headerHeights: Record<string, number> = { header: 0.54, title: 0.42, recipient: 0.47, attention: 0.53, project: 1.06 };
  const topFor = (key: string, originalTop: number) => {
    let offset = 0;
    for (const above of ['header', 'title', 'recipient', 'attention', 'project']) {
      if (above === key) break;
      if (isHeaderSectionHidden(above)) offset += headerHeights[above];
    }
    return Math.max(0.35, originalTop - offset);
  };
  const contentTop = Math.max(0.65, 3.98 - ['header', 'title', 'recipient', 'attention', 'project'].reduce((sum, key) => sum + (isHeaderSectionHidden(key) ? headerHeights[key] : 0), 0));

  const [selectedKeys, setSelectedKeys] = useState<string[]>([]);
  const blockKey = (pageId: string, blockId: string) => `${pageId}:${blockId}`;
  const selectBlock = (pageId: string, blockId: string, additive = false) => {
    const key = blockKey(pageId, blockId);
    setSelectedKeys((current) => additive ? (current.includes(key) ? current.filter((item) => item !== key) : [...current, key]) : [key]);
  };
  const selectedEntries = form.pages.flatMap((page) => page.blocks.filter((block) => selectedKeys.includes(blockKey(page.id, block.id))).map((block) => ({ page, block })));
  const updateSelectedBlocks = (updater: (block: LetterBlock) => LetterBlock) => updatePages((pages) => pages.map((page) => ({ ...page, blocks: page.blocks.map((block) => selectedKeys.includes(blockKey(page.id, block.id)) ? updater(block) : block) })));
  const deleteSelected = () => {
    if (!selectedKeys.length) return;
    updatePages((pages) => pages.map((page) => ({ ...page, blocks: page.blocks.filter((block) => !selectedKeys.includes(blockKey(page.id, block.id))) })));
    setSelectedKeys([]);
  };
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (event.key === 'Delete' && selectedKeys.length && target && !['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) {
        event.preventDefault();
        deleteSelected();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedKeys]);
  const formatSelected = (next: Partial<LetterBlock>) => updateSelectedBlocks((block) => ({ ...block, ...next }));
  const alignSelected = (alignment: 'left' | 'center' | 'right') => updateSelectedBlocks((block) => {
    if (block.type === 'images' && block.position) {
      return { ...block, position: { ...block.position, x: alignment === 'left' ? 4 : alignment === 'center' ? (100 - block.position.width) / 2 : 96 - block.position.width } };
    }
    return { ...block, textAlign: alignment };
  });
  const equalizeSelectedImages = () => {
    const images = selectedEntries.filter(({ block }) => block.type === 'images');
    if (images.length < 2) return;
    const size = images[0].block.position || defaultBlockPosition(0, 0, 'images');
    updateSelectedBlocks((block) => block.type === 'images' ? { ...block, position: { ...(block.position || size), width: size.width, height: size.height } } : block);
  };
  const arrangeSelectedImages = (direction: 'horizontal' | 'vertical') => {
    const images = selectedEntries.filter(({ block }) => block.type === 'images');
    if (images.length < 2) return;
    const ordered = [...images].sort((a, b) => (a.block.position?.[direction === 'horizontal' ? 'x' : 'y'] || 0) - (b.block.position?.[direction === 'horizontal' ? 'x' : 'y'] || 0));
    updatePages((pages) => pages.map((page) => ({ ...page, blocks: page.blocks.map((block) => {
      const index = ordered.findIndex(({ page: selectedPage, block: selectedBlock }) => selectedPage.id === page.id && selectedBlock.id === block.id);
      if (index < 0) return block;
      const position = block.position || defaultBlockPosition(0, index, 'images');
      const previous = index ? (ordered[index - 1].block.position || position) : position;
      return { ...block, position: direction === 'horizontal' ? { ...position, y: previous.y, x: index ? Math.min(92, previous.x + previous.width + 2) : 5 } : { ...position, x: previous.x, y: index ? Math.min(92, previous.y + previous.height + 2) : 5 } };
    }) })));
  };

  const updateBlockPosition = (pageId: string, blockId: string, position: BlockPosition) => updatePages((pages) => pages.map((page) => page.id === pageId ? { ...page, blocks: page.blocks.map((block) => block.id === blockId ? { ...block, position } : block) } : page));

  const beginBlockInteraction = (event: ReactPointerEvent<HTMLElement>, pageId: string, block: LetterBlock, mode: 'move' | 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w') => {
    event.preventDefault();
    event.stopPropagation();
    selectBlock(pageId, block.id, event.shiftKey || event.ctrlKey || event.metaKey);
    const layer = event.currentTarget.closest('.official-letter-free-layer');
    if (!layer) return;
    const bounds = layer.getBoundingClientRect();
    const start = block.position || defaultBlockPosition(0, 0, block.type);
    const startX = event.clientX;
    const startY = event.clientY;
    const onMove = (moveEvent: PointerEvent) => {
      const dx = ((moveEvent.clientX - startX) / bounds.width) * 100;
      const dy = ((moveEvent.clientY - startY) / bounds.height) * 100;
      if (mode === 'move') {
        updateBlockPosition(pageId, block.id, { ...start, x: Math.max(0, Math.min(100 - start.width, start.x + dx)), y: Math.max(0, Math.min(100 - start.height, start.y + dy)) });
        return;
      }
      let x = start.x;
      let y = start.y;
      let width = start.width;
      let height = start.height;
      if (mode.includes('e')) width = Math.max(8, Math.min(100 - x, start.width + dx));
      if (mode.includes('s')) height = Math.max(6, Math.min(100 - y, start.height + dy));
      if (mode.includes('w')) { x = Math.max(0, Math.min(start.x + start.width - 8, start.x + dx)); width = start.width - (x - start.x); }
      if (mode.includes('n')) { y = Math.max(0, Math.min(start.y + start.height - 6, start.y + dy)); height = start.height - (y - start.y); }
      updateBlockPosition(pageId, block.id, { x, y, width, height });
    };
    const onUp = () => { window.removeEventListener('pointermove', onMove); window.removeEventListener('pointerup', onUp); };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp, { once: true });
  };


  const saveLetter = (event: FormEvent) => {
    event.preventDefault();
    const record: SavedOfficialLetter = { ...form, id: createAdminDocumentId(), savedAt: new Date().toISOString() };
    const next = [record, ...saved];
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      setSaved(next);
      setStatus('تم حفظ الكتاب على هذا الجهاز.');
    } catch {
      setStatus('تعذر حفظ الكتاب في المتصفح.');
    }
  };

  const updateTextBlock = (pageId: string, blockId: string, text: string) => updatePages((pages) => pages.map((page) => page.id === pageId ? { ...page, blocks: page.blocks.map((block) => block.id === blockId ? { ...block, text } : block) } : page));
  const updatePageText = (pageId: string, text: string) => updatePages((pages) => pages.map((page) => page.id === pageId ? { ...page, text } : page));

  const addPage = () => {
    updatePages((pages) => [...pages, { id: makeId('page'), text: '', blocks: [] }]);
    setStatus('تمت إضافة صفحة جديدة. قسم الختام والتوقيع والختم يظهر في آخر صفحة فقط.');
  };
  const removePage = (pageId: string) => {
    updatePages((pages) => pages.length > 1 ? pages.filter((page) => page.id !== pageId) : pages);
    setSelectedKeys((current) => current.filter((key) => !key.startsWith(`${pageId}:`)));
  };
  const insertTextBlock = (pageId: string) => {
    updatePages((pages) => pages.map((page, pageIndex) => page.id === pageId ? { ...page, blocks: [...page.blocks, normalizeBlock({ type: 'text', text: 'نص جديد', fontFamily: 'Times New Roman, Noto Sans Arabic, Tahoma, serif', fontSize: 16, textAlign: 'right' }, pageIndex, page.blocks.length)] } : page));
  };
  const addImagesToPage = async (pageId: string, files: FileList | null) => {
    if (!files?.length) return;
    const images = await Promise.all(Array.from(files).map((file) => new Promise<string>((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(String(reader.result || '')); reader.onerror = reject; reader.readAsDataURL(file); })));
    updatePages((pages) => pages.map((page, pageIndex) => page.id === pageId ? { ...page, blocks: [...page.blocks, normalizeBlock({ type: 'images', images: images.filter(Boolean) }, pageIndex, page.blocks.length)] } : page));
  };

  const openSaved = (record: SavedOfficialLetter) => {
    const { id: _id, savedAt: _savedAt, ...draft } = record;
    setForm({ ...DEFAULT_LETTER, ...draft, pages: migrateLegacyPages(record) });
    setStatus('تم فتح الكتاب المحفوظ.');
  };

  const downloadPdf = async () => {
    const paper = paperRef.current;
    if (!paper) return;
    setPdfMode('multi');
    setStatus('');
    try {
      await document.fonts?.ready;
      const [{ default: html2canvas }, { jsPDF }] = await Promise.all([import('html2canvas'), import('jspdf')]);
      const pageElements = Array.from(paper.querySelectorAll<HTMLElement>('.official-letter-export-page'));
      if (!pageElements.length) throw new Error('No export pages found');
      const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'letter', compress: true });
      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      paper.classList.add('official-letter-exporting');
      for (const [index, pageElement] of pageElements.entries()) {
        await Promise.all(Array.from(pageElement.querySelectorAll('img')).map((image) => image.decode().catch(() => undefined)));
        const canvas = await html2canvas(pageElement, { scale: 2.5, backgroundColor: '#ffffff', useCORS: true, logging: false, width: pageElement.scrollWidth, height: pageElement.scrollHeight });
        if (index > 0) pdf.addPage();
        pdf.addImage(canvas.toDataURL('image/jpeg', 0.98), 'JPEG', 0, 0, pageWidth, pageHeight);
      }
      const safeName = (form.title.trim() || 'كتاب-رسمي').replace(/[\\/:*?"<>|]+/g, '-').slice(0, 80);
      pdf.save(`${safeName}.pdf`);
      setStatus(`تم تنزيل ${pageElements.length} صفحات PDF، وكل صفحة مطابقة لمحتوى الصفحة المقابل لها.`);
    } catch (error) {
      console.error('Official letter PDF generation failed', error);
      setStatus('تعذر إنشاء ملف PDF. أعد المحاولة بعد اكتمال تحميل الصفحة.');
    } finally {
      paper.classList.remove('official-letter-exporting');
      setPdfMode(null);
    }
  };

  const downloadSinglePagePdf = async () => {
    const paper = paperRef.current;
    if (!paper) return;
    setPdfMode('single');
    setStatus('');
    try {
      await document.fonts?.ready;
      await Promise.all(Array.from(paper.querySelectorAll('img')).map((image) => image.decode().catch(() => undefined)));
      const [{ default: html2canvas }, { jsPDF }] = await Promise.all([import('html2canvas'), import('jspdf')]);
      paper.classList.add('official-letter-exporting');
      const canvas = await html2canvas(paper, { scale: 2.5, backgroundColor: '#ffffff', useCORS: true, logging: false, width: paper.scrollWidth, height: paper.scrollHeight });
      const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'letter', compress: true });
      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      const fullHeight = canvas.height * pageWidth / canvas.width;
      const scaleToFit = Math.min(1, pageHeight / fullHeight);
      const imageWidth = pageWidth * scaleToFit;
      const imageHeight = fullHeight * scaleToFit;
      pdf.addImage(canvas.toDataURL('image/jpeg', 0.98), 'JPEG', (pageWidth - imageWidth) / 2, (pageHeight - imageHeight) / 2, imageWidth, imageHeight);
      const safeName = (form.title.trim() || 'كتاب-رسمي').replace(/[\\/:*?"<>|]+/g, '-').slice(0, 80);
      pdf.save(`${safeName}-صفحة-واحدة.pdf`);
      setStatus('تم تنزيل الكتاب كاملًا في صفحة PDF واحدة.');
    } catch (error) {
      console.error('Single-page official letter PDF generation failed', error);
      setStatus('تعذر إنشاء ملف PDF من صفحة واحدة. أعد المحاولة بعد اكتمال تحميل الصفحة.');
    } finally {
      paper.classList.remove('official-letter-exporting');
      setPdfMode(null);
    }
  };

  const renderLetterHeader = (pageNumber?: number) => <>
    {!isHidden('header') && <><div className="official-letter-top-rule" style={{ top: `${topFor('header', 0.94)}in` }} /><header className="official-letter-header-row" style={{ top: `${topFor('header', 0.96)}in` }}><strong>{form.institution || '—'}</strong><span><b>التاريخ:</b> {formattedDate(form.date)}</span></header></>}
    {!isHidden('title') && <h2 className="official-letter-title" style={{ top: `${topFor('title', 1.5)}in` }}><span className="official-letter-title-text">{form.title || '—'}</span></h2>}
    {!isHidden('recipient') && <div className="official-letter-recipient" style={{ top: `${topFor('recipient', 1.92)}in` }}><b>إلى :</b><span>{form.recipient || '—'}</span></div>}
    {!isHidden('attention') && <div className="official-letter-attention" style={{ top: `${topFor('attention', 2.39)}in` }}><b>{form.attentionLabel || '—'} :</b><span>{form.attention || '—'}</span></div>}
    {!(isHidden('projectSite') && isHidden('projectName')) && <div className="official-letter-project-grid" style={{ top: `${topFor('project', 2.92)}in`, gridTemplateColumns: `${!isHidden('projectSite') && !isHidden('projectName') ? '1fr 1fr' : '1fr'}` }}>{!isHidden('projectSite') && <div><b>موقع المشروع</b><span>{form.projectSite || '—'}</span></div>}{!isHidden('projectName') && <div><b>المشروع</b><span>{form.projectName || '—'}</span></div>}</div>}
    {pageNumber && <span className="official-letter-page-number">صفحة {pageNumber}</span>}
  </>;

  const renderClosingSignature = () => <>{!isHidden('closing') && <p className="official-letter-closing">{form.closing || '—'}</p>}{!isHidden('signature') && <footer className="official-letter-signature"><strong>{form.signatureLabel || '—'}</strong><img src="/official-letter-signature.jpg" alt="التوقيع والختم" /><b>{form.footerName || '—'}</b></footer>}</>;

  const renderCanvasBlocks = (blocks: LetterBlock[], pageIndex: number) => <div className="official-letter-free-layer">{blocks.map((block, index) => {
    const position = block.position || defaultBlockPosition(pageIndex, index, block.type);
    return <div className={`official-letter-canvas-block official-letter-canvas-block--${block.type}${selectedKeys.includes(blockKey(form.pages[pageIndex]?.id || '', block.id)) ? ' is-selected' : ''}`} key={block.id} style={{ left: `${position.x}%`, top: `${position.y}%`, width: `${position.width}%`, height: `${position.height}%` }} onPointerDown={(event) => beginBlockInteraction(event, form.pages[pageIndex]?.id || '', block, 'move')}>
      <div className="official-letter-canvas-block-label">{block.type === 'text' ? 'اسحب النص' : 'اسحب الصورة'}</div>
      {block.type === 'text' ? <textarea value={block.text || ''} onChange={(event) => updateTextBlock(form.pages[pageIndex]?.id || '', block.id, event.target.value)} onPointerDown={(event) => { event.stopPropagation(); selectBlock(form.pages[pageIndex]?.id || '', block.id, event.shiftKey || event.ctrlKey || event.metaKey); }} style={{ fontFamily: block.fontFamily, fontSize: `${block.fontSize || 16}pt`, fontWeight: block.fontWeight, textDecoration: block.textDecoration, textAlign: block.textAlign }} placeholder="اكتب النص هنا... اكتب كل بند في سطر يبدأ بـ - أو 1. للّستات" /> : <div className="official-letter-canvas-images">{(block.images || []).map((image, imageIndex) => <img key={`${imageIndex}-${image.slice(-24)}`} src={image} alt="صورة مضافة" />)}{!(block.images || []).length && <span>أضف صورًا من لوحة التحكم</span>}</div>}
      {block.type === 'images' && (['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'] as const).map((handle) => <span key={handle} className={`official-letter-resize-handle official-letter-resize-handle--${handle}`} onPointerDown={(event) => beginBlockInteraction(event, form.pages[pageIndex]?.id || '', block, handle)} />)}
    </div>;
  })}</div>;

  const firstPageBlocks = form.pages[0]?.blocks || [];
  return <main className="admin-page operations-page official-letter-page" dir="rtl">
    <div className="admin-head"><div><div className="eyebrow">QADRI AI / OFFICIAL LETTERS</div><h1>الكتب الرسمية</h1><p className="page-desc"></p></div><div className="admin-head-actions"><button className="btn" type="button" onClick={downloadPdf} disabled={pdfBusy}><FileDown size={14} />{pdfMode === 'multi' ? 'جاري تجهيز PDF...' : 'تنزيل PDF متعدد الصفحات'}</button><button className="btn secondary" type="button" onClick={downloadSinglePagePdf} disabled={pdfBusy}><FileDown size={14} />{pdfMode === 'single' ? 'جاري تجهيز صفحة واحدة...' : 'تنزيل PDF صفحة واحدة'}</button><button className="btn secondary" type="button" onClick={() => { setForm({ ...DEFAULT_LETTER }); setStatus('تمت استعادة بيانات النموذج المرفق.'); }}><RotateCcw size={14} />استعادة النموذج</button><Link className="btn secondary" href="/admin"><LayoutDashboard size={14} />لوحة التحكم</Link></div></div>
    <div className="official-letter-workspace">
      <form className="panel official-letter-form" onSubmit={saveLetter}><div className="official-letter-form-head"><div><span className="eyebrow">DOCUMENT BUILDER</span><h2>بيانات الكتاب والصفحات</h2></div><span className="operations-live-dot">معاينة مباشرة</span></div>
        <div className="official-letter-fields">{!isHidden('header') && <label>التاريخ<input type="date" value={form.date} onChange={(event) => update('date', event.target.value)} /></label>}{!isHidden('header') && <label>اسم المؤسسة<input value={form.institution} onChange={(event) => update('institution', event.target.value)} /></label>}{!isHidden('title') && <label className="official-letter-field-wide">عنوان الكتاب<input value={form.title} onChange={(event) => update('title', event.target.value)} /></label>}{!isHidden('recipient') && <label className="official-letter-field-wide">الجهة الموجّه إليها<input value={form.recipient} onChange={(event) => update('recipient', event.target.value)} /></label>}{!isHidden('attention') && <label>تسمية عناية<input value={form.attentionLabel} onChange={(event) => update('attentionLabel', event.target.value)} /></label>}{!isHidden('attention') && <label className="official-letter-field-wide">الاسم بعد عناية<input value={form.attention} onChange={(event) => update('attention', event.target.value)} /></label>}{!isHidden('projectSite') && <label>موقع المشروع<input value={form.projectSite} onChange={(event) => update('projectSite', event.target.value)} /></label>}{!isHidden('projectName') && <label>اسم المشروع<input value={form.projectName} onChange={(event) => update('projectName', event.target.value)} /></label>}{!isHidden('greeting') && <label className="official-letter-field-wide">التحية<input value={form.greeting} onChange={(event) => update('greeting', event.target.value)} /></label>}{!isHidden('body') && <label className="official-letter-field-wide">نص الكتاب<textarea rows={12} value={form.body} onChange={(event) => update('body', event.target.value)} /></label>}</div>
                <div className="official-letter-fields">{!isHidden('closing') && <label className="official-letter-field-wide">عبارة الختام<input value={form.closing} onChange={(event) => update('closing', event.target.value)} /></label>}{!isHidden('signature') && <label>تسمية التوقيع والختم<input value={form.signatureLabel} onChange={(event) => update('signatureLabel', event.target.value)} /></label>}{!isHidden('signature') && <label>الاسم أسفل التوقيع<input value={form.footerName} onChange={(event) => update('footerName', event.target.value)} /></label>}</div>
        <section className="official-letter-sections-manager"><button type="button" className="official-letter-manager-toggle" onClick={() => setSectionsOpen((open) => !open)} aria-expanded={sectionsOpen}><span><strong>أقسام الصفحة</strong><small>احذف أي قسم من الصفحة كاملًا، أو استرجعه من هنا.</small></span><ChevronDown size={17} className={`official-letter-manager-chevron${sectionsOpen ? ' is-open' : ''}`} /></button>{sectionsOpen && <div className="official-letter-section-rows">{LETTER_SECTIONS.map((section) => <div className={`official-letter-section-row${isHidden(section.key) ? ' is-hidden' : ''}`} key={section.key}><span>{section.label}</span><button type="button" className="btn secondary small" onClick={() => toggleSection(section.key)}>{isHidden(section.key) ? 'استرجاع القسم' : 'حذف القسم'}</button></div>)}</div>}</section>
        <section className="official-letter-pages-manager"><div className="official-letter-manager-head"><button type="button" className="official-letter-manager-toggle" onClick={() => setPagesOpen((open) => !open)} aria-expanded={pagesOpen}><span><strong>الصفحات</strong><small>أضف صفحات واحذف أي صفحة إضافية. كل صفحة إضافية لها حقل «نص الكتاب» خاص بها بنفس تنسيق أول صفحة — اكتب كل بند في سطر يبدأ بـ - أو 1. لتظهر كقائمة. عبارة الختام والتوقيع والختم تظهر في آخر صفحة فقط.</small></span><ChevronDown size={17} className={`official-letter-manager-chevron${pagesOpen ? ' is-open' : ''}`} /></button><button type="button" className="btn secondary small" onClick={addPage}><Plus size={13} />إضافة صفحة</button></div>{pagesOpen && <div className="official-letter-page-rows">{form.pages.map((page, pageIndex) => <div className="official-letter-page-row" key={page.id}><span className="official-letter-page-row-title">صفحة {pageIndex + 1}{pageIndex === form.pages.length - 1 && form.pages.length > 1 ? <b className="official-letter-last-page-badge">آخر صفحة</b> : null}</span>{pageIndex > 0 && <label className="official-letter-page-text-field">نص الكتاب<textarea rows={8} value={page.text || ''} onChange={(event) => updatePageText(page.id, event.target.value)} placeholder="اكتب نص هذه الصفحة هنا... كل بند في سطر يبدأ بـ - أو 1. يظهر كقائمة" /></label>}<span className="official-letter-page-row-actions"><button type="button" className="btn secondary small" onClick={() => insertTextBlock(page.id)}><Type size={13} />إضافة نص</button><label className="btn secondary small official-letter-add-image"><ImagePlus size={13} />إضافة صور<input className="official-letter-file-input" type="file" accept="image/*" multiple onChange={(event) => { void addImagesToPage(page.id, event.target.files); event.target.value = ''; }} /></label>{pageIndex > 0 && <button type="button" className="btn secondary small" onClick={() => removePage(page.id)}><Trash2 size={13} />حذف الصفحة</button>}</span></div>)}</div>}</section>
        {status && <p className="official-letter-status" role="status">{status}</p>}<button className="btn official-letter-save" type="submit"><Save size={14} />حفظ الكتاب</button>
        <section className="official-letter-history"><div className="official-letter-history-head"><h2>الكتب المحفوظة</h2><span>{saved.length}</span></div>{saved.length ? saved.map((record) => <button type="button" className="official-letter-record" key={record.id} onClick={() => openSaved(record)}><span className="official-letter-record-icon"><FileText size={15} /></span><span className="official-letter-record-copy"><strong>{record.title || 'كتاب رسمي'}</strong><small>{record.number} · {record.recipient || 'بدون جهة'} · {formattedDate(record.date)}</small></span><span className="official-letter-open">فتح</span></button>) : <p className="operations-empty">لا توجد كتب محفوظة بعد.</p>}</section>
      </form>
      <section className="panel official-letter-preview-panel"><div className="official-letter-preview-toolbar"><span>معاينة الورقة الرسمية</span><small>{form.pages.length} صفحة · Letter · 8.5 × 11 بوصة</small></div><div className="official-letter-canvas-toolbar">
          <span className="official-letter-selection-count">{selectedEntries.length ? `${selectedEntries.length} محدد` : 'حدد عنصرًا أو عدة صور بـ Shift'}</span>
          <button type="button" className="btn secondary small" onClick={deleteSelected} disabled={!selectedEntries.length}><Trash2 size={13} />حذف</button>
          <span className="official-letter-toolbar-divider" />
          <button type="button" className="btn secondary small" onClick={equalizeSelectedImages} disabled={selectedEntries.filter(({ block }) => block.type === 'images').length < 2}>توحيد الحجم</button>
          <button type="button" className="btn secondary small" onClick={() => arrangeSelectedImages('horizontal')} disabled={selectedEntries.filter(({ block }) => block.type === 'images').length < 2}><MoveHorizontal size={13} />جنب بعض</button>
          <button type="button" className="btn secondary small" onClick={() => arrangeSelectedImages('vertical')} disabled={selectedEntries.filter(({ block }) => block.type === 'images').length < 2}><MoveVertical size={13} />بالطول</button>
          <span className="official-letter-toolbar-divider" />
          <select aria-label="نوع الخط" defaultValue="Noto Sans Arabic, Tahoma, sans-serif" onChange={(event) => formatSelected({ fontFamily: event.target.value })}><option value="Noto Sans Arabic, Tahoma, sans-serif">Noto Arabic</option><option value="Tahoma, sans-serif">Tahoma</option><option value="Arial, sans-serif">Arial</option><option value="'Times New Roman', serif">Times</option></select>
          <select aria-label="حجم الخط" defaultValue="16" onChange={(event) => formatSelected({ fontSize: Number(event.target.value) })}>{[10, 12, 14, 16, 18, 20, 24, 28, 32, 40].map((size) => <option key={size} value={size}>{size}</option>)}</select>
          <button type="button" className="btn secondary small" onClick={() => formatSelected({ fontWeight: 'bold' })} disabled={!selectedEntries.some(({ block }) => block.type === 'text')}><Bold size={13} /></button>
          <button type="button" className="btn secondary small" onClick={() => formatSelected({ textDecoration: 'underline' })} disabled={!selectedEntries.some(({ block }) => block.type === 'text')}><Underline size={13} /></button>
          <button type="button" className="btn secondary small" onClick={() => alignSelected('right')}><AlignRight size={13} /></button><button type="button" className="btn secondary small" onClick={() => alignSelected('center')}><AlignCenter size={13} /></button><button type="button" className="btn secondary small" onClick={() => alignSelected('left')}><AlignLeft size={13} /></button>
        </div><div className="official-letter-paper-scroll"><article className="official-letter-paper" ref={paperRef}><section className="official-letter-export-page official-letter-first-page"><span className="official-letter-page-chip">صفحة 1 من {form.pages.length}</span>{renderLetterHeader()}<section className="official-letter-content" style={{ paddingTop: `${contentTop}in` }}>{!isHidden('greeting') && <p className="official-letter-greeting">{form.greeting || '—'}</p>}{!isHidden('body') && <div className="official-letter-body">{form.body.trim() ? renderRichText(form.body) : <p>اكتب نص الكتاب ليظهر هنا.</p>}</div>}</section>{renderCanvasBlocks(firstPageBlocks, 0)}{form.pages.length === 1 && (!isHidden('closing') || !isHidden('signature')) && <div className="official-letter-last-page-footer">{renderClosingSignature()}</div>}</section>{form.pages.slice(1).map((page, pageIndex) => <section className="official-letter-export-page official-letter-additional-page" key={page.id}><span className="official-letter-page-chip">صفحة {pageIndex + 2} من {form.pages.length}{pageIndex === form.pages.length - 2 ? ' · آخر صفحة' : ''}</span><div className="official-letter-additional-header"><strong>{form.institution || '—'}</strong><span>صفحة {pageIndex + 2}</span></div><div className="official-letter-additional-content">{(page.text || '').trim() && <div className="official-letter-page-body">{renderRichText(page.text || '')}</div>}{renderCanvasBlocks(page.blocks, pageIndex + 1)}</div>{pageIndex === form.pages.length - 2 && (!isHidden('closing') || !isHidden('signature')) && <div className="official-letter-additional-page-footer">{renderClosingSignature()}</div>}</section>)}</article></div></section>
    </div>
  </main>;
}
