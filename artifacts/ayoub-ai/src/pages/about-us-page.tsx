import {
  ArrowLeft,
  BookOpen,
  Camera,
  Check,
  Droplets,
  Leaf,
  Map,
  ShieldCheck,
  Sprout,
  UserRound,
} from 'lucide-react';
import type { CSSProperties } from 'react';
import { Link } from 'wouter';
import './about-us-page.css';

const services = [
  {
    icon: Droplets,
    number: '01',
    title: 'خطة ري ذكية',
    description: 'أدخل معلومات الأشجار والنباتات والتربة لتحصل على إرشادات ري عملية تساعدك على تنظيم الكمية والتوقيت.',
    href: '/irrigation-plan',
    action: 'اكتشف خطة الري',
  },
  {
    icon: Camera,
    number: '02',
    title: 'معالجة النباتات',
    description: 'ارفع صورة للنبات ووصف ما تلاحظه للحصول على قراءة أولية تساعدك على فهم المشكلة والخطوات التالية.',
    href: '/plant-treatment',
    action: 'افحص نباتك',
  },
  {
    icon: Map,
    number: '03',
    title: 'تصميم لاندسكيب',
    description: 'خطط للمساحات الخضراء واختر النباتات والعناصر المناسبة لتكوين تصور متناسق لمشروعك.',
    href: '/landscape-editor',
    action: 'ابدأ التصميم',
  },
  {
    icon: BookOpen,
    number: '04',
    title: 'دليل النباتات',
    description: 'تصفح سجلات النباتات وتصنيفاتها والمعلومات المتاحة عنها، مع إظهار المراجع وحالة التوثيق عند توفرها.',
    href: '/plants',
    action: 'تصفح الدليل',
  },
] as const;

const steps = [
  { icon: UserRound, title: 'اختر الخدمة', text: 'انتقل مباشرة إلى الأداة التي تناسب احتياجك الزراعي.' },
  { icon: Sprout, title: 'أضف التفاصيل', text: 'أدخل وصفًا أو معلومات وصورًا ذات صلة بحسب الخدمة.' },
  { icon: Check, title: 'راجع الإرشادات', text: 'استفد من النتائج كخطوة عملية أولى، وتحقق منها بما يلائم ظروف موقعك.' },
] as const;

export default function AboutUsPage({ primaryColor = '#020618' }: { primaryColor?: string }) {
  return (
    <main className="about-site-page" dir="rtl" lang="ar" style={{ '--about-primary': primaryColor } as CSSProperties}>
      <section className="about-site-hero">
        <div className="about-site-hero-glow" aria-hidden="true" />
        <div className="about-site-hero-content">
          <span className="about-site-eyebrow"><Leaf size={15} /> منصة خدمات زراعية رقمية</span>
          <h1>كل ما تحتاجه لنباتاتك،<br /><span>في مكان واحد.</span></h1>
          <p>موقع يجمع أدوات تساعدك على العناية بالنباتات، وتخطيط الري، واستكشاف دليل النباتات، وتصميم المساحات الخضراء—بتجربة واضحة وسهلة الاستخدام.</p>
          <div className="about-site-hero-actions">
            <Link href="/irrigation-plan" className="about-site-primary-action">اكتشف خدمات الموقع <ArrowLeft size={17} /></Link>
            <Link href="/economic-feasibility" className="about-site-secondary-action">الجدوى الاقتصادية</Link>
          </div>
          <div className="about-site-trust-note"><ShieldCheck size={17} /><span>معلومات وأدوات عملية لمساعدتك على اتخاذ قرارات زراعية أوضح.</span></div>
        </div>
        <div className="about-site-hero-art" aria-hidden="true">
          <div className="about-site-art-orbit orbit-one" />
          <div className="about-site-art-orbit orbit-two" />
          <div className="about-site-art-leaf"><Sprout size={104} strokeWidth={1.15} /></div>
          <span className="about-site-art-caption">GROW WITH CARE</span>
        </div>
      </section>

      <section className="about-site-services" aria-labelledby="about-site-services-title">
        <div className="about-site-section-heading">
          <span className="about-site-eyebrow">أدوات تخدم احتياجك</span>
          <h2 id="about-site-services-title">خدمات الموقع</h2>
          <p>ابدأ من الخدمة التي تحتاجها، ثم أضف المعلومات اللازمة للحصول على إرشادات تناسب حالتك.</p>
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

      <section className="about-site-how">
        <div className="about-site-how-heading"><span className="about-site-eyebrow">تجربة بسيطة</span><h2>من سؤالك إلى خطوة عملية</h2><p>صُممت الخدمات لتساعدك على تنظيم المعلومات وفهم الخيارات المتاحة قبل البدء.</p></div>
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

      <section className="about-site-note">
        <div className="about-site-note-icon"><ShieldCheck size={24} /></div>
        <div><h2>إرشادات تساعدك، لا تخمينات</h2><p>قد تختلف احتياجات النباتات حسب نوعها وموقعها والطقس والتربة. استخدم النتائج كإرشاد أولي، واستشر مختصًا عند وجود حالة مرضية خطرة أو قرار زراعي مؤثر.</p></div>
      </section>

      <section className="about-site-bottom-cta">
        <span className="about-site-eyebrow">ابدأ من هنا</span>
        <h2>ما الخدمة التي تحتاجها اليوم؟</h2>
        <div><Link href="/plant-treatment">معالجة النباتات <ArrowLeft size={15} /></Link><Link href="/plants">دليل النباتات <ArrowLeft size={15} /></Link><Link href="/landscape-editor">تصميم المساحات <ArrowLeft size={15} /></Link></div>
      </section>
    </main>
  );
}
