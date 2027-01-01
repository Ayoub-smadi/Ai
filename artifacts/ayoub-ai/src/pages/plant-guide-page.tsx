import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { ArrowLeft, ArrowRight, BookOpen, ChevronLeft, Download, Droplets, Leaf, QrCode, Search, ShieldAlert, ShoppingBag, Sprout, X } from 'lucide-react';
import { Link, useRoute } from 'wouter';
import { QRCodeSVG } from 'qrcode.react';
import { getUserAddedManagedPlants, MANAGED_PLANTS_STORAGE_KEY, type ManagedPlant } from '@/data/managed-plants';
import { resolveQuoteRequestImage } from '@/data/quote-requests';
import './plant-guide-page.css';

const basePath = (import.meta.env.BASE_URL || '/').replace(/\/$/, '');
const pageUrl = (path: string) => new URL(`${basePath}${path.startsWith('/') ? path : `/${path}`}`, window.location.origin).toString();
const plantUrl = (id: string) => pageUrl(`/plants/${encodeURIComponent(id)}`);
const normalize = (value: string) => value.normalize('NFKD').replace(/[\u064B-\u065F\u0670\u0640]/g, '').toLocaleLowerCase();
type GuideLanguage = 'ar' | 'en';
const categoryLabel = (value: string, lang: GuideLanguage) => lang === 'en' && ['أشجار مثمرة', 'اشجار مثمرة'].includes(value.trim()) ? 'Fruit trees' : value;
const safeFilename = (value: string) => value.normalize('NFKC').replace(/[^\p{L}\p{N}-]+/gu, '-').replace(/^-|-$/g, '') || 'plant';

type GuidePlant = Pick<ManagedPlant,
  'id' | 'nameAr' | 'nameEn' | 'scientificName' | 'categoryAr' | 'descriptionAr' | 'descriptionEn' | 'image' |
  'plantingSeasonAr' | 'plantingSeasonEn' | 'preferredClimateAr' | 'preferredClimateEn' | 'soilTypeAr' | 'soilTypeEn' | 'diseases'> & {
    imageUrl: string;
  };

function mapManagedPlant(plant: ManagedPlant): GuidePlant {
  return {
    id: plant.id,
    nameAr: plant.nameAr,
    nameEn: plant.nameEn,
    scientificName: plant.scientificName,
    categoryAr: plant.categoryAr,
    descriptionAr: plant.descriptionAr,
    descriptionEn: plant.descriptionEn,
    image: plant.image,
    imageUrl: plant.image ? resolveQuoteRequestImage(plant.image) || plant.image : '',
    plantingSeasonAr: plant.plantingSeasonAr,
    plantingSeasonEn: plant.plantingSeasonEn,
    preferredClimateAr: plant.preferredClimateAr,
    preferredClimateEn: plant.preferredClimateEn,
    soilTypeAr: plant.soilTypeAr,
    soilTypeEn: plant.soilTypeEn,
    diseases: plant.diseases,
  };
}

function useCurrentPlants() {
  const [plants, setPlants] = useState<GuidePlant[]>(() => getUserAddedManagedPlants().map(mapManagedPlant));
  useEffect(() => {
    const refresh = () => setPlants(getUserAddedManagedPlants().map(mapManagedPlant));
    const onStorage = (event: StorageEvent) => { if (!event.key || event.key === MANAGED_PLANTS_STORAGE_KEY) refresh(); };
    window.addEventListener('qadri-managed-plants-updated', refresh);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener('qadri-managed-plants-updated', refresh);
      window.removeEventListener('storage', onStorage);
    };
  }, []);
  return plants;
}

function PlantImage({ plant, className = '', lang = 'ar' }: { plant: GuidePlant; className?: string; lang?: GuideLanguage }) {
  const [failed, setFailed] = useState(false);
  const alt = lang === 'en' && plant.nameEn ? plant.nameEn : plant.nameAr;
  return <div className={`plant-guide-image ${className}`}>
    {plant.imageUrl && !failed
      ? <img src={plant.imageUrl} alt={alt} loading="lazy" onError={() => setFailed(true)} />
      : <div className="plant-guide-image-fallback" aria-hidden="true"><Leaf size={42} strokeWidth={1.25} /></div>}
    {plant.categoryAr && <span className="plant-guide-image-category">{categoryLabel(plant.categoryAr, lang)}</span>}
  </div>;
}

const navbarColor = '#020618';
function accentFor() { return navbarColor; }

export function PlantGuideHomeFeature({ lang }: { lang: 'ar' | 'en' }) {
  const isArabic = lang === 'ar';
  return <section className="plant-guide-home-section" aria-labelledby="plant-guide-home-title" dir={isArabic ? 'rtl' : 'ltr'}>
    <div className="plant-guide-home-shell">
      <div className="plant-guide-home-copy">
        <span className="plant-guide-kicker"><img className="plant-guide-brand-logo" src="/plant-guide-logo.png" alt="" /> {isArabic ? 'دليل النباتات' : 'Plant guide'}</span>
        <h2 id="plant-guide-home-title">{isArabic ? 'دليل النباتات الشامل لكل ما تحتاجه نباتاتك' : 'Your complete plant guide.'}</h2>
        <div className="plant-guide-region-chips" aria-label={isArabic ? 'معلومات الدليل' : 'Guide information'}>
          <span><BookOpen size={12} />{isArabic ? 'سجل ثنائي اللغة' : 'Bilingual plant records'}</span>
        </div>
        <Link className="plant-guide-home-button" href="/plants">{isArabic ? 'تصفّح النباتات' : 'Browse plants'} {isArabic ? <ArrowLeft size={16} /> : <ArrowRight size={16} />}</Link>
      </div>
      <div className="plant-guide-home-qr-stage">
        <div className="plant-guide-home-orbit plant-guide-home-orbit-one" />
        <div className="plant-guide-home-orbit plant-guide-home-orbit-two" />
        <div className="plant-guide-home-qr-card">
          <div className="plant-guide-home-qr-label"><span><QrCode size={15} /> PLANT LIBRARY</span><span className="plant-guide-live-dot" /></div>
          <div className="plant-guide-home-qr-box"><QRCodeSVG value={pageUrl('/plants')} size={176} level="H" includeMargin title={isArabic ? 'رمز QR لدليل النباتات' : 'QR code to the plant guide'} /></div>
        </div>
        <div className="plant-guide-qr-leaf leaf-one"><Leaf size={28} /></div>
        <div className="plant-guide-qr-leaf leaf-two"><Sprout size={25} /></div>
      </div>
    </div>
  </section>;
}

export function PlantGuidePage({ lang }: { lang: GuideLanguage }) {
  const isArabic = lang === 'ar';
  const plants = useCurrentPlants();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const categories = useMemo(() => [...new Set(plants.map((plant) => plant.categoryAr.trim()).filter(Boolean))]
    .sort((a, b) => a.localeCompare(b, isArabic ? 'ar' : 'en'))
    .map((name) => ({ name, count: plants.filter((plant) => plant.categoryAr.trim() === name).length })), [plants, isArabic]);
  const filtered = useMemo(() => {
    const query = normalize(search.trim());
    return plants.filter((plant) => {
      const matchesCategory = category === 'all' || plant.categoryAr.trim() === category;
      const searchable = `${plant.nameAr} ${plant.nameEn || ''} ${plant.scientificName || ''} ${plant.categoryAr || ''}`;
      return matchesCategory && (!query || normalize(searchable).includes(query));
    });
  }, [plants, search, category]);

  return <main className="plant-guide-page" dir={isArabic ? 'rtl' : 'ltr'} lang={lang}>
    <section className="plant-guide-list-hero">
      <div className="plant-guide-list-hero-inner">
        <div className="plant-guide-list-copy">
          <div className="plant-guide-kicker"><img className="plant-guide-brand-logo" src="/plant-guide-logo.png" alt="" /> {isArabic ? 'دليل النباتات' : 'Plant guide'}</div>
          <h1>{isArabic ? 'دليل النباتات الشامل لكل ما تحتاجه نباتاتك' : 'Your complete plant guide.'}</h1>
        </div>
        <div className="plant-guide-list-hero-art" aria-hidden="true"><img className="plant-guide-hero-logo" src="/growth.png" alt="" /></div>
      </div>
    </section>

    <section className="plant-guide-catalog-wrap">
      <div className="plant-guide-catalog-head">
        <div><span className="plant-guide-kicker">{isArabic ? 'كتالوج النباتات' : 'PLANT CATALOG'}</span><h2>{isArabic ? 'اكتشف نبتتك' : 'Find your plant'}</h2></div>
        <label className="plant-guide-search"><Search size={18} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={isArabic ? 'ابحث بالاسم أو التصنيف…' : 'Search name or category…'} aria-label={isArabic ? 'ابحث في النباتات' : 'Search plants'} /><span>{filtered.length}</span>{search && <button type="button" onClick={() => setSearch('')} aria-label={isArabic ? 'مسح البحث' : 'Clear search'}><X size={14} /></button>}</label>
      </div>
      <div className="plant-guide-category-pills"><button className={category === 'all' ? 'active' : ''} onClick={() => setCategory('all')}>{isArabic ? 'كل النباتات' : 'All plants'} <span>{plants.length}</span></button>{categories.map((item) => <button key={item.name} className={category === item.name ? 'active' : ''} onClick={() => setCategory(item.name)}>{categoryLabel(item.name, lang)}<span>{item.count}</span></button>)}</div>
      {filtered.length ? <div className="plant-guide-grid">{filtered.map((plant) => {
        const accent = accentFor();
        return <div className="plant-guide-card-frame" key={plant.id} style={{ '--plant-accent': accent } as CSSProperties}>
          <Link className="plant-guide-card" href={`/plants/${encodeURIComponent(plant.id)}`}>
            <PlantImage plant={plant} lang={lang} />
            <div className="plant-guide-card-copy">{plant.categoryAr && <span className="plant-guide-card-category">{categoryLabel(plant.categoryAr, lang)}</span>}<h3>{plant.nameAr}</h3>{plant.nameEn && <span className="plant-card-name-en" dir="ltr">{plant.nameEn}</span>}<em>{plant.scientificName}</em><span className="plant-guide-card-bottom">{isArabic ? 'تفاصيل النبتة' : 'Plant details'} {isArabic ? <ChevronLeft size={15} /> : <ArrowRight size={15} />}</span></div>
          </Link>
        </div>;
      })}</div> : <div className="plant-guide-empty"><Leaf size={26} />{plants.length ? <><h3>{isArabic ? 'لم نعثر على نبتة بهذا الاسم' : 'No plants found'}</h3><p>{isArabic ? 'جرّب كلمة بحث أخرى أو أزل مرشح القسم.' : 'Try another search or clear the category filter.'}</p><button onClick={() => { setSearch(''); setCategory('all'); }}>{isArabic ? 'إظهار كل النباتات' : 'Show all plants'}</button></> : <><h3>{isArabic ? 'لا توجد نباتات مضافة بعد' : 'No plants added yet'}</h3><p>{isArabic ? 'عند إضافة النباتات من إدارة دليل النباتات ستظهر هنا.' : 'Plants added in Plant guide management will appear here.'}</p></>}</div>}
    </section>
  </main>;
}

const careFieldsFor = (plant: GuidePlant, lang: GuideLanguage) => {
  const isArabic = lang === 'ar';
  return [
    { key: 'planting-season', label: isArabic ? 'موعد الزراعة' : 'Planting time', value: (isArabic ? plant.plantingSeasonAr : plant.plantingSeasonEn) || '' },
    { key: 'climate-light', label: isArabic ? 'الطقس والإضاءة' : 'Weather and light', value: (isArabic ? plant.preferredClimateAr : plant.preferredClimateEn) || '' },
    { key: 'soil', label: isArabic ? 'التربة المناسبة' : 'Suitable soil', value: (isArabic ? plant.soilTypeAr : plant.soilTypeEn) || '' },
  ].filter((field) => field.value.trim());
};

const PASSION_FRUIT_DISEASES = [
  {
    key: 'woodiness-virus',
    title: { ar: 'فيروس تخشّب فاكهة العاطفة (PWV)', en: 'Passion fruit woodiness virus (PWV)' },
    pathogen: 'Passion fruit woodiness virus',
    symptoms: {
      ar: 'تجعّد أو التفاف وتشوه الأوراق، تبرقش وبقع صفراء حلقية؛ وقد تتشوه الثمار ويصبح اللب قاسيًا أو خشبيًا.',
      en: 'Crinkled, rolled, or distorted leaves with mottling or yellow rings; fruit may become misshapen with a hard, woody pulp.',
    },
    management: {
      ar: 'لا يوجد علاج يعكس الإصابة الفيروسية. استخدم شتلات موثوقة خالية من الفيروس، عقّم أدوات التقليم بين النباتات، راقب المنّ، وأزل النبات المصاب وأتلفه وفق الإرشاد المحلي. مكافحة المنّ لا تشفي النبات المصاب.',
      en: 'There is no cure that reverses viral infection. Use certified virus-free plants, sanitize pruning tools between plants, monitor aphids, and remove/destroy infected plants according to local guidance. Aphid control does not cure an infected plant.',
    },
    image: '/plant-diseases/woodiness-virus-ufifas.jpg',
    alt: { ar: 'أوراق مس فلورا متجعّدة ومشوّهة في صورة أعراض فيروس التخَشُّب من UF/IFAS', en: 'Distorted passion-fruit leaves shown as woodiness-virus symptoms by UF/IFAS' },
    caption: { ar: 'أعراض فيروس التخَشُّب؛ الشكل 4، تصوير Jeff Wasielewski، UF/IFAS.', en: 'Woodiness-virus symptoms; Figure 4, photo by Jeff Wasielewski, UF/IFAS.' },
    source: 'https://ask.ifas.ufl.edu/publication/HS1397',
  },
  {
    key: 'brown-spot',
    title: { ar: 'البقعة البنية (Alternaria spp.)', en: 'Brown spot (Alternaria spp.)' },
    pathogen: 'Alternaria passiflora / A. alternata',
    symptoms: {
      ar: 'بقع بنية محمرة على الأوراق، وقد تظهر بقع رمادية ثم بنية على الثمار وآفات ممدودة على السوق؛ الرطوبة العالية تساعد على انتشارها.',
      en: 'Reddish-brown leaf spots, gray-to-brown fruit spots, and elongated stem lesions; high humidity can favor spread.',
    },
    management: {
      ar: 'خفّف تزاحم الأفرع بقصّ مدروس لزيادة الضوء وحركة الهواء، وأزل الأوراق الميتة والأجزاء المصابة والأعشاب، ونظّف أدوات التقليم. لا تستخدم مبيدًا إلا إذا كان مسجّلًا لهذا المحصول والمرض في بلدك وبحسب الملصق وإرشاد مختص.',
      en: 'Prune selectively to improve light and airflow; remove dead leaves, infected parts, and weeds; clean pruning tools. Use a pesticide only if it is registered for this crop and disease in your country, following its label and local expert advice.',
    },
    image: '/plant-diseases/brown-spot-airflow-ufifas.jpg',
    alt: { ar: 'أوراق ميتة متراكمة تحت المجموع الخضري تعيق التهوية؛ صورة مرتبطة بإدارة البقعة البنية', en: 'Dead leaves trapped beneath the canopy and restricting airflow; an image related to brown-spot management' },
    caption: { ar: 'تراكم الأوراق الميتة يعيق التهوية؛ إزالتها وتحسين تدفق الهواء من ممارسات الإدارة. الشكل 5، تصوير Mark Bailey، UF/IFAS.', en: 'Dead leaves restricting airflow; removing them and improving ventilation are management practices. Figure 5, photo by Mark Bailey, UF/IFAS.' },
    source: 'https://ask.ifas.ufl.edu/publication/HS1397',
  },
  {
    key: 'fusarium-wilt',
    title: { ar: 'ذبول الفيوزاريوم', en: 'Fusarium wilt' },
    pathogen: 'Fusarium oxysporum',
    symptoms: {
      ar: 'شحوب واصفرار الأوراق، ذبول وتساقطها وموت تدريجي للأفرع؛ قد يُلاحظ اسمرار الأنسجة الوعائية عند الساق أو التاج أو الجذر.',
      en: 'Pale or yellow leaves, wilting, leaf drop, and progressive dieback; vascular browning may be visible in stems, collar, or roots.',
    },
    management: {
      ar: 'اشترِ شتلات سليمة، لا تنقل تربة أو مياه جريان من موضع مصاب، وتجنّب جرح الساق والجذور. لا تعِد الزراعة في تربة موبوءة قبل تقييمها؛ اسأل مختصًا عن أصل مقاوم مناسب للصنف والمنطقة. أكّد التشخيص قبل إزالة النبات أو أي معالجة.',
      en: 'Use healthy planting material, avoid moving soil or runoff from affected sites, and prevent stem/root injuries. Do not replant in infested soil without assessment; ask a local specialist about a resistant rootstock suitable for the cultivar and region. Confirm the diagnosis before removal or treatment.',
    },
    image: '/plant-diseases/fusarium-fruit-ufifas.jpg',
    alt: { ar: 'ثمار فاكهة العاطفة المتأثرة بالفيوزاريوم وفق وصف UF/IFAS للشكل 6', en: 'Passion-fruit fruit affected by Fusarium, as described in UF/IFAS Figure 6' },
    caption: { ar: 'ثمار متأثرة بالفيوزاريوم؛ الشكل 6، تصوير Mark Bailey، UF/IFAS.', en: 'Fruit affected by Fusarium; Figure 6, photo by Mark Bailey, UF/IFAS.' },
    source: 'https://ask.ifas.ufl.edu/publication/HS1397',
  },
];

const OTHER_PASSION_FRUIT_DISEASES = [
  {
    title: { ar: 'التبقّع البكتيري', en: 'Bacterial spot' },
    pathogen: 'Xanthomonas axonopodis',
    note: {
      ar: 'بقع داكنة بهالة صفراء قد تتسع وتسبب تساقط الأوراق وآفات على الثمار. استخدم شتلات سليمة، أزل الأجزاء المصابة، عقّم الأدوات، وتجنب الإفراط بالري؛ يذكر UF/IFAS أن المكافحة الكيميائية غير فعّالة.',
      en: 'Dark spots with yellow halos may enlarge, causing leaf drop and fruit lesions. Use clean stock, remove infected parts, sanitize tools, and avoid over-irrigation; UF/IFAS reports chemical control is ineffective.',
    },
  },
  {
    title: { ar: 'عفن الجذور/التاج أو عفن الرقبة', en: 'Root/crown rot or collar rot' },
    pathogen: 'Phytophthora spp. / Fusarium solani',
    note: {
      ar: 'قد يظهر اصفرار وذبول وتساقط أوراق مع تدهور عند قاعدة الساق. حسّن الصرف وتجنب بقاء التربة مشبعة بالماء والجروح، واستخدم شتلات سليمة؛ لا تستخدم مبيدًا إلا بعد تشخيص وتحقق من تسجيله محليًا.',
      en: 'Yellowing, wilting, leaf drop, or collar decline may occur. Improve drainage, avoid waterlogged soil and injuries, and use clean planting material; use no pesticide without diagnosis and local registration.',
    },
  },
  {
    title: { ar: 'الأنثراكنوز والجرب', en: 'Anthracnose and scab' },
    pathogen: 'Colletotrichum spp. / Cladosporium oxysporum',
    note: {
      ar: 'قد تُشاهد بقع أو آفات داكنة على الأوراق والسوق والثمار. تساعد النظافة الزراعية والتقليم لتحسين التهوية واستخدام شتلات سليمة؛ تجنب كثافة الزراعة والري الزائد، واطلب تشخيصًا قبل اختيار أي علاج.',
      en: 'Dark spots or lesions may occur on leaves, stems, and fruit. Sanitation, pruning for airflow, and healthy planting material help; avoid dense planting and excess irrigation, and seek diagnosis before treatment.',
    },
  },
];

export function PlantDetailPage({ lang }: { lang: GuideLanguage }) {
  const isArabic = lang === 'ar';
  const [, params] = useRoute('/plants/:plantId');
  const plants = useCurrentPlants();
  const plant = plants.find((item) => item.id === decodeURIComponent(params?.plantId || ''));
  const cardRef = useRef<HTMLElement | null>(null);
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState('');
  if (!plant) return <main className="plant-guide-page" dir={isArabic ? 'rtl' : 'ltr'} lang={lang}><section className="plant-guide-not-found"><div className="plant-guide-not-found-icon"><Leaf size={30} /></div><span className="plant-guide-kicker">{isArabic ? 'سجل النبتة' : 'PLANT RECORD'}</span><h1>{isArabic ? 'لم نعثر على هذا السجل' : 'Plant record not found'}</h1><p>{isArabic ? 'قد يكون الرابط قديمًا أو أن السجل غير موجود في القائمة.' : 'This link may be outdated, or the record is no longer in the list.'}</p><Link className="plant-guide-home-button" href="/plants">{isArabic ? <ArrowRight size={16} /> : <ArrowLeft size={16} />}{isArabic ? 'العودة إلى دليل النباتات' : 'Back to plant guide'}</Link></section></main>;

  const accent = accentFor();
  const qrUrl = plantUrl(plant.id);
  const description = isArabic ? plant.descriptionAr : plant.descriptionEn;
  const careFields = careFieldsFor(plant, lang);
  const isPassionFruit = plant.id === 'd28d99c6-3f76-4cb2-91e5-913b555ec5f7' || normalize(plant.scientificName || '').includes('passiflora edulis');
  const genericDiseases = (plant.diseases || []).filter((disease) => (disease.nameAr || '').trim() || (disease.nameEn || '').trim());
  const showHardcodedPassionDiseases = isPassionFruit && genericDiseases.length === 0;
  const downloadCard = async () => {
    if (!cardRef.current || downloading) return;
    setDownloading(true);
    setDownloadError('');
    try {
      const cardPhoto = cardRef.current.querySelector<HTMLImageElement>('.plant-passport-photo img');
      if (cardPhoto) await cardPhoto.decode();
      await document.fonts?.ready;
      const { default: html2canvas } = await import('html2canvas');
      const canvas = await html2canvas(cardRef.current, {
        scale: 1,
        windowWidth: 1280,
        windowHeight: 720,
        backgroundColor: '#f4f2e9',
        useCORS: true,
        allowTaint: false,
        logging: false,
        onclone: (clonedDocument) => {
          clonedDocument.querySelector('.plant-passport-card')?.classList.add('plant-passport-card-export');
        },
      });
      const png = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob((blob) => {
          if (blob) resolve(blob);
          else reject(new Error('PNG export failed'));
        }, 'image/png');
      });
      const objectUrl = URL.createObjectURL(png);
      const link = document.createElement('a');
      link.href = objectUrl;
      link.download = `qadri-${safeFilename(plant.nameAr)}-plant-card.png`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
    } catch (error) {
      console.error('Plant card PNG export failed', error);
      setDownloadError(isArabic ? 'تعذر تنزيل البطاقة الآن. أعد المحاولة بعد تحميل الصفحة بالكامل.' : 'The card could not be downloaded. Please try again after the page finishes loading.');
    } finally {
      setDownloading(false);
    }
  };

  return <main className="plant-guide-page plant-detail-page" dir={isArabic ? 'rtl' : 'ltr'} lang={lang} style={{ '--plant-accent': accent } as CSSProperties}>
    <div className="plant-detail-topbar"><Link href="/plants">{isArabic ? <ArrowRight size={16} /> : <ArrowLeft size={16} />}{isArabic ? 'العودة إلى دليل النباتات' : 'Back to plant guide'}</Link><span>{isArabic ? 'سجل النبتة' : 'PLANT RECORD'}</span></div>
    <section className="plant-detail-hero">
      <div className="plant-detail-hero-copy">
        <span className="plant-guide-kicker"><Sprout size={14} /> {isArabic ? 'بطاقة تعريف نباتية' : 'Plant profile'}</span>
        <h1>{plant.nameAr}</h1>
        {plant.nameEn && <p className="plant-detail-name-en" dir="ltr">{plant.nameEn}</p>}
        <em>{plant.scientificName}</em>
        {plant.categoryAr && <span className="plant-detail-category">{categoryLabel(plant.categoryAr, lang)}</span>}
        <div className="plant-detail-hero-actions">
          <button className="plant-guide-download-button" onClick={downloadCard} disabled={downloading}>
            <Download size={16} />{downloading ? (isArabic ? 'يتم تجهيز البطاقة…' : 'Preparing card…') : (isArabic ? 'تنزيل البطاقة' : 'Download card')}
          </button>
        </div>
        {downloadError && <p className="plant-guide-download-error" role="alert">{downloadError}</p>}
      </div>
      <PlantImage plant={plant} className="plant-detail-main-image" lang={lang} />
    </section>

    {description && <section className="plant-detail-section plant-entered-descriptions"><div className="plant-detail-section-heading"><span className="plant-guide-kicker"><BookOpen size={14} /> {isArabic ? 'وصف النبتة' : 'Plant description'}</span><h2>{isArabic ? 'الوصف' : 'Description'}</h2></div><div className="plant-evidence-language-grid is-single"><article dir={lang}><p>{description}</p></article></div></section>}

    {careFields.length > 0 && <section className="plant-detail-section plant-entered-care"><div className="plant-detail-section-heading"><span className="plant-guide-kicker"><Sprout size={14} /> {isArabic ? 'معلومات العناية' : 'Plant care'}</span><h2>{isArabic ? 'معلومات الزراعة' : 'Growing information'}</h2></div><div className="plant-care-field-grid">{careFields.map((field) => <article key={field.key}><h3>{field.label}</h3><p dir={lang}>{field.value}</p></article>)}</div></section>}

    {genericDiseases.length > 0 && <section className="plant-detail-section plant-diseases-section">
      <div className="plant-detail-section-heading"><span className="plant-guide-kicker"><ShieldAlert size={14} /> {isArabic ? 'الوقاية وإدارة الأمراض' : 'Disease prevention and management'}</span><h2>{isArabic ? `أمراض محتملة في ${plant.nameAr}` : `Possible diseases of ${plant.nameEn || plant.nameAr}`}</h2><p>{isArabic ? 'ملخص إرشادي عام؛ وجود الأعراض لا يؤكد المرض وحده.' : 'General guidance; symptoms alone do not confirm a disease.'}</p></div>
      <div className="plant-disease-grid">{genericDiseases.map((disease, index) => {
        const title = (isArabic ? disease.nameAr || disease.nameEn : disease.nameEn || disease.nameAr) || '';
        const signs = (isArabic ? disease.signsAr || disease.signsEn : disease.signsEn || disease.signsAr) || '';
        const management = (isArabic ? disease.managementAr || disease.managementEn : disease.managementEn || disease.managementAr) || '';
        const imageUrl = disease.image ? resolveQuoteRequestImage(disease.image) || disease.image : '';
        return <article className="plant-disease-card" key={`${title}-${index}`}>
          {imageUrl && <figure><img src={imageUrl} alt={title} loading="lazy" />{(disease.imageCaption || disease.sourceUrl) && <figcaption>{disease.imageCaption && <span>{disease.imageCaption}</span>}{disease.sourceUrl && <a href={disease.sourceUrl} target="_blank" rel="noreferrer">{isArabic ? 'مرجع الصورة' : 'Image source'}</a>}</figcaption>}</figure>}
          <div className="plant-disease-copy"><h3>{title}</h3>{disease.pathogen && <p className="plant-disease-pathogen" dir="ltr">{disease.pathogen}</p>}{signs && <p><strong>{isArabic ? 'علامات محتملة: ' : 'Possible signs: '}</strong>{signs}</p>}{management && <p><strong>{isArabic ? 'الإدارة: ' : 'Management: '}</strong>{management}</p>}</div>
        </article>;
      })}</div>
      <aside className="plant-disease-caution" role="note"><ShieldAlert size={18} /><p>{isArabic ? 'صور الأعراض ليست تشخيصًا لنبتتك؛ أمراض النبات ونقص العناصر والإجهاد المائي قد تتشابه. اعزل العينة أو صوّرها بوضوح واطلب فحص مختص/مختبر عند الاشتباه. لا تخلط مبيدات ولا تعتمد جرعة قبل تشخيص وتحقق من التسجيل والملصق المحلي.' : 'These reference photos do not diagnose your plant; disease, nutrient disorders, and water stress can look alike. Seek expert or laboratory assessment when concerned. Do not mix pesticides or use a dose without diagnosis and checking local registration and label directions.'}</p></aside>
    </section>}

    {showHardcodedPassionDiseases && <section className="plant-detail-section plant-diseases-section">
      <div className="plant-detail-section-heading"><span className="plant-guide-kicker"><ShieldAlert size={14} /> {isArabic ? 'الوقاية وإدارة الأمراض' : 'Disease prevention and management'}</span><h2>{isArabic ? 'أمراض محتملة في مس فلورا' : 'Possible diseases of passion fruit'}</h2><p>{isArabic ? 'ملخص إرشادي عام مستند إلى UF/IFAS؛ وجود الأعراض لا يؤكد المرض.' : 'General guidance based on UF/IFAS; symptoms alone do not confirm a disease.'}</p></div>
      <div className="plant-disease-grid">{PASSION_FRUIT_DISEASES.map((disease) => <article className="plant-disease-card" key={disease.key}>
        <figure><img src={disease.image} alt={disease.alt[lang]} loading="lazy" /><figcaption><span>{disease.caption[lang]}</span><a href={disease.source} target="_blank" rel="noreferrer">{isArabic ? 'مرجع الصورة' : 'Image source'}</a></figcaption></figure>
        <div className="plant-disease-copy"><h3>{disease.title[lang]}</h3><p className="plant-disease-pathogen" dir="ltr">{disease.pathogen}</p><p><strong>{isArabic ? 'علامات محتملة: ' : 'Possible signs: '}</strong>{disease.symptoms[lang]}</p><p><strong>{isArabic ? 'الإدارة: ' : 'Management: '}</strong>{disease.management[lang]}</p></div>
      </article>)}</div>
      <div className="plant-disease-other"><h3>{isArabic ? 'أمراض أخرى مذكورة في المراجع' : 'Other diseases reported in references'}</h3><div className="plant-disease-other-grid">{OTHER_PASSION_FRUIT_DISEASES.map((disease) => <article key={disease.title.en}><h4>{disease.title[lang]}</h4><p className="plant-disease-pathogen" dir="ltr">{disease.pathogen}</p><p>{disease.note[lang]}</p></article>)}</div></div>
      <aside className="plant-disease-caution" role="note"><ShieldAlert size={18} /><p>{isArabic ? 'صور الأعراض ليست تشخيصًا لنبتتك؛ أمراض النبات ونقص العناصر والإجهاد المائي قد تتشابه. اعزل العينة أو صوّرها بوضوح واطلب فحص مختص/مختبر عند الاشتباه. لا تخلط مبيدات ولا تعتمد جرعة قبل تشخيص وتحقق من التسجيل والملصق المحلي.' : 'These reference photos do not diagnose your plant; disease, nutrient disorders, and water stress can look alike. Seek expert or laboratory assessment when concerned. Do not mix pesticides or use a dose without diagnosis and checking local registration and label directions.'}</p></aside>
      <div className="plant-disease-sources"><a href="https://ask.ifas.ufl.edu/publication/HS1397" target="_blank" rel="noreferrer">{isArabic ? 'مرجع UF/IFAS: مشكلات فاكهة العاطفة وأمراضها' : 'UF/IFAS: Passion Fruit Problems in the Home Landscape'}</a><a href="https://blogs.ifas.ufl.edu/stlucieco/2021/07/19/passion-fruit-woodiness-virus/" target="_blank" rel="noreferrer">{isArabic ? 'UF/IFAS: فيروس تخشّب فاكهة العاطفة' : 'UF/IFAS: Passion fruit woodiness virus'}</a></div>
    </section>}

    <section className="plant-detail-section plant-detail-actions-section">
      <div className="plant-detail-section-heading"><span className="plant-guide-kicker"><Leaf size={14} /> {isArabic ? 'خدمات لهذه النبتة' : 'Services for this plant'}</span><h2>{isArabic ? 'شو الخطوة التالية؟' : 'What would you like to do next?'}</h2><p>{isArabic ? 'اطلب تسعير النبتة من الكتالوج، أو ابدأ إعداد خطة ري مخصصة بعد إدخال الموقع وصورة التربة.' : 'Request a quote from the catalog or start a tailored irrigation plan with your location and soil photo.'}</p></div>
      <div className="plant-detail-action-cards">
        <article><span className="plant-detail-action-icon"><ShoppingBag size={20} /></span><div><h3>{isArabic ? 'طلب عرض سعر لهذه النبتة' : 'Request a quote for this plant'}</h3><p>{isArabic ? 'حدد الحجم والكمية وأرسل معلومات الطلب.' : 'Choose size and quantity, then submit your request.'}</p><Link href={`/quotes?plantId=${encodeURIComponent(plant.id)}`}>{isArabic ? 'اطلب عرض سعر' : 'Request a quote'} {isArabic ? <ChevronLeft size={15} /> : <ArrowRight size={15} />}</Link></div></article>
        <article><span className="plant-detail-action-icon"><Droplets size={20} /></span><div><h3>{isArabic ? 'أضفها إلى جدول الري' : 'Add it to your irrigation schedule'}</h3><p>{isArabic ? 'أكمل الدولة والمنطقة ومرحلة النمو، ثم أرفق صورة التربة لتحليل مواعيد الري.' : 'Add location, growth stage, and a soil photo to create a supported schedule.'}</p><Link href={`/irrigation-plan?plantName=${encodeURIComponent(plant.nameAr)}`}>{isArabic ? 'أضف إلى خطة الري' : 'Add to irrigation plan'} {isArabic ? <ChevronLeft size={15} /> : <ArrowRight size={15} />}</Link></div></article>
      </div>
    </section>

    <section className="plant-card-download-section"><div className="plant-detail-section-heading"><span className="plant-guide-kicker"><QrCode size={14} /> {isArabic ? 'بطاقة قابلة للتنزيل' : 'Downloadable card'}</span><h2>{isArabic ? 'بطاقة تعريف النبات' : 'Plant identification card'}</h2></div>
      <article ref={cardRef} className={`plant-passport-card${plant.imageUrl ? ' has-plant-photo' : ''}`} dir="ltr" style={{ '--plant-accent': accent } as CSSProperties}>
        <div className="plant-passport-qr"><div className="plant-passport-qr-frame"><QRCodeSVG value={qrUrl} size={256} level="H" includeMargin title={isArabic ? `رمز QR لصفحة ${plant.nameAr}` : `QR code for ${plant.nameAr}`} /></div></div>
        <div className="plant-passport-card-copy">
          <h3 dir="rtl">{plant.nameAr}</h3>
          {plant.nameEn && <span className="plant-passport-name-en" dir="ltr">{plant.nameEn}</span>}
          <em dir="ltr">{plant.scientificName}</em>
        </div>
        {plant.imageUrl && <div className="plant-passport-photo"><img src={plant.imageUrl} alt={plant.nameAr} loading="eager" /></div>}
      </article>
    </section>
    <footer className="plant-detail-bottom"><Link href="/plants">{isArabic ? <ArrowRight size={15} /> : <ArrowLeft size={15} />}{isArabic ? 'كل النباتات' : 'All plants'}</Link><Link href={`/quotes?plantId=${encodeURIComponent(plant.id)}`}>{isArabic ? 'طلب عرض سعر لهذه النبتة' : 'Request a quote for this plant'} {isArabic ? <ChevronLeft size={15} /> : <ArrowRight size={15} />}</Link></footer>
  </main>;
}
