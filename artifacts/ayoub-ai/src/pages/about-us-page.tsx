import {
  ArrowLeft,
  BookOpen,
  Camera,
  Check,
  Droplets,
  Leaf,
  Map,
  MessageCircle,
  ShieldCheck,
  Sprout,
  TrendingUp,
  UserRound,
} from 'lucide-react';
import { useEffect, type CSSProperties } from 'react';
import { Link } from 'wouter';
import './about-us-page.css';

const services = [
  {
    icon: MessageCircle,
    number: '01',
    title: 'مساعد زراعي ذكي',
    description: 'اسأل عن النباتات والعناية بها، ونظّم معلوماتك لتحصل على توجيه أولي يساعدك في معرفة الخطوة التالية.',
    href: '/chat',
    action: 'ابدأ محادثة',
  },
  {
    icon: Droplets,
    number: '02',
    title: 'خطة ري ذكية',
    description: 'أدخل معلومات النبات والتربة والطقس لتنظيم مواعيد الري وكمياته بما يلائم احتياجك.',
    href: '/irrigation-plan',
    action: 'اكتشف خطة الري',
  },
  {
    icon: Camera,
    number: '03',
    title: 'فحص مشاكل النباتات',
    description: 'ارفع صورة واضحة للنبات واشرح ما تلاحظه للحصول على قراءة أولية وإرشادات حول الخطوات التالية.',
    href: '/plant-treatment',
    action: 'افحص نباتك',
  },
  {
    icon: BookOpen,
    number: '04',
    title: 'دليل النباتات',
    description: 'تصفّح سجلات النباتات ومعلومات العناية المتاحة، واستفد من الدليل لاختيار ما يناسب مساحتك.',
    href: '/plants',
    action: 'تصفّح الدليل',
  },
  {
    icon: Map,
    number: '05',
    title: 'تصميم المساحات الخضراء',
    description: 'خطّط للحدائق والمساحات الخارجية، وجرّب توزيع النباتات والعناصر لتكوين تصور متناسق.',
    href: '/landscape-editor',
    action: 'ابدأ التصميم',
  },
  {
    icon: TrendingUp,
    number: '06',
    title: 'الجدوى الاقتصادية',
    description: 'نظّم بيانات مشروعك الزراعي وراجع قراءة أولية للتكاليف والإيرادات والفرص والمخاطر.',
    href: '/economic-feasibility',
    action: 'استكشف الجدوى',
  },
] as const;

const steps = [
  { icon: UserRound, title: 'اختر الخدمة', text: 'ابدأ بالأداة الأقرب إلى سؤالك أو مشروعك الزراعي.' },
  { icon: Sprout, title: 'أضف التفاصيل', text: 'أدخل المعلومات والصور ذات الصلة لتحصل على قراءة أوضح.' },
  { icon: Check, title: 'راجع الخطوة التالية', text: 'استفد من الإرشادات، ثم قارنها بظروف موقعك وخبرة المختص.' },
] as const;

export default function AboutUsPage({ primaryColor = '#020618' }: { primaryColor?: string }) {
  useEffect(() => {
    const previousTitle = document.title;
    document.title = 'من نحن | المهندس الزراعي الذكي';
    return () => { document.title = previousTitle; };
  }, []);

  return (
    <main className="about-site-page" dir="rtl" lang="ar" style={{ '--about-primary': primaryColor } as CSSProperties}>
      <section className="about-site-hero" aria-labelledby="about-site-title">
        <div className="about-site-hero-glow" aria-hidden="true" />
        <div className="about-site-hero-content">
          <span className="about-site-eyebrow"><Leaf size={15} /> من نحن · دليل الزراعي الذكي</span>
          <h1 id="about-site-title">المهندس الزراعي<br /><span>الذكي، أقرب إليك.</span></h1>
          <p>منصة رقمية تجمع أدوات ومعلومات زراعية عملية للمزارعين وأصحاب الحدائق ومحبي النباتات. تساعدك على فهم احتياجات نباتاتك، تنظيم الري، استكشاف المشكلات، تخطيط المساحات الخضراء، والبدء بقراءة أولية لمشروعك الزراعي.</p>
          <div className="about-site-hero-actions">
            <a href="#about-site-services" className="about-site-primary-action">استكشف خدمات الموقع <ArrowLeft size={17} /></a>
            <Link href="/plants" className="about-site-secondary-action">دليل النباتات</Link>
          </div>
          <div className="about-site-trust-note"><ShieldCheck size={17} /><span>إرشادات تساعدك على اتخاذ خطوة أوضح، مع احترام خبرة المختص.</span></div>
        </div>
        <div className="about-site-hero-art">
          <div className="about-site-art-orbit orbit-one" aria-hidden="true" />
          <div className="about-site-art-orbit orbit-two" aria-hidden="true" />
          <figure className="about-site-brand-frame">
            <img
              src="/brand/ayoub-ai-icon.jpeg"
              alt="أيقونة المهندس الزراعي الذكي: نبتة مبتسمة مع رمز تقني"
              width={400}
              height={400}
              decoding="async"
            />
          </figure>
          <div className="about-site-brand-signature"><span>دليل الزراعي الذكي</span><small>زراعة أذكى، خطوة بخطوة</small></div>
        </div>
      </section>

      <section className="about-site-services" id="about-site-services" aria-labelledby="about-site-services-title">
        <div className="about-site-section-heading">
          <span className="about-site-eyebrow">مساحة واحدة لاحتياجات متعددة</span>
          <h2 id="about-site-services-title">كيف يساعدك الموقع؟</h2>
          <p>اختر الأداة التي تناسبك، وأدخل التفاصيل المطلوبة لتصل إلى معلومات وإرشادات منظّمة تدعم عملك الزراعي اليومي.</p>
        </div>
        <div className="about-site-service-grid">
          {services.map(({ icon: Icon, number, title, description, href, action }) => (
            <article className="about-site-service-card" key={number}>
              <div className="about-site-service-card-top"><span className="about-site-service-icon"><Icon size={22} strokeWidth={1.8} /></span><span className="about-site-service-number">{number}</span></div>
              <h3>{title}</h3>
              <p>{description}</p>
              <Link href={href} className="about-site-card-link">{action}<ArrowLeft size={15} /></Link>
            </article>
          ))}
        </div>
      </section>

      <section className="about-site-how" aria-labelledby="about-site-how-title">
        <div className="about-site-how-heading">
          <span className="about-site-eyebrow">تجربة واضحة</span>
          <h2 id="about-site-how-title">من سؤالك إلى خطوة عملية</h2>
          <p>صُممت الخدمات لتساعدك على تنظيم المعلومات وفهم الخيارات المتاحة قبل البدء أو اتخاذ قرار.</p>
        </div>
        <div className="about-site-steps">
          {steps.map(({ icon: Icon, title, text }, index) => (
            <article className="about-site-step" key={title}>
              <span className="about-site-step-icon"><Icon size={21} /></span>
              <span className="about-site-step-number">الخطوة {index + 1}</span>
              <h3>{title}</h3>
              <p>{text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="about-site-note" aria-labelledby="about-site-note-title">
        <div className="about-site-note-icon"><ShieldCheck size={24} /></div>
        <div>
          <h2 id="about-site-note-title">معلومات إرشادية بوضوح ومسؤولية</h2>
          <p>تختلف احتياجات النباتات والمشاريع بحسب النوع والموقع والطقس والتربة. النتائج المعروضة تقديرية وتعتمد على المعلومات التي تدخلها، ولا تُعد تشخيصاً نهائياً أو ضماناً للنتائج، ولا تغني عن استشارة مهندس زراعي أو مختص محلي عند الحاجة.</p>
        </div>
      </section>

      <section className="about-site-bottom-cta" aria-labelledby="about-site-cta-title">
        <span className="about-site-eyebrow">ابدأ من احتياجك</span>
        <h2 id="about-site-cta-title">ما الخطوة التي تريد أن تبدأ بها؟</h2>
        <div>
          <Link href="/plant-treatment">فحص نبات <ArrowLeft size={15} /></Link>
          <Link href="/plants">دليل النباتات <ArrowLeft size={15} /></Link>
          <Link href="/landscape-editor">تصميم المساحات <ArrowLeft size={15} /></Link>
          <Link href="/economic-feasibility">جدوى مشروعك <ArrowLeft size={15} /></Link>
        </div>
      </section>
    </main>
  );
}
