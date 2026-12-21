import { X } from 'lucide-react';
import { useLocation } from 'wouter';
import { safeSameSitePath, SELECTED_PLAN_KEY } from '@/lib/guest-identity';
import './subscription-paywall.css';

export type PaywallFeature = 'chat' | 'feasibility' | 'plant' | 'landscape' | 'irrigation';
const plans = [
  { id: 'starter', ar: 'Starter', en: 'Starter', price: '$9.99' },
  { id: 'professional', ar: 'Professional', en: 'Professional', price: '$24.99' },
  { id: 'business', ar: 'Business', en: 'Business', price: '$59.99' },
];
const featureTitle: Record<PaywallFeature, { ar: string; en: string }> = {
  chat: { ar: 'للمتابعة بعد السؤالين الزراعيين المجانيين', en: 'Continue after the first two free agriculture questions' },
  feasibility: { ar: 'لإعداد دراسة جدوى بعد الدراسة المجانية الأولى', en: 'Prepare a feasibility study after the first free study' },
  plant: { ar: 'لتحليل النبات بعد التحليل المجاني الأول', en: 'Analyze plants after the first free analysis' },
  landscape: { ar: 'لاستخدام تصميم Landscape بالذكاء الاصطناعي', en: 'Use AI-assisted Landscape design' },
  irrigation: { ar: 'لمراجعة خطة الري بالذكاء الاصطناعي', en: 'Get an AI review of your irrigation plan' },
};
const features = [
  { ar: 'محادثة زراعية: سؤالان مجانيان للضيف', en: 'Agricultural chat: two free guest questions' },
  { ar: 'دراسة جدوى: مرة واحدة مجانًا', en: 'Feasibility study: one free use' },
  { ar: 'خطة ري وتصميم Landscape ومعالجة نبات: مرة واحدة لكل ميزة', en: 'Irrigation plan, landscape and plant treatment: one free use each' },
];

export default function SubscriptionPaywall({ open, onClose, lang = 'ar', feature = 'chat' }: {
  open: boolean;
  onClose: () => void;
  lang?: 'ar' | 'en';
  feature?: PaywallFeature;
}) {
  if (!open) return null;
  const ar = lang === 'ar';
  const [, setLocation] = useLocation();
  const choosePlan = (planId: string) => {
    localStorage.setItem(SELECTED_PLAN_KEY, planId);
    const current = safeSameSitePath(`${window.location.pathname}${window.location.search}${window.location.hash}`, '/');
    setLocation(`/sign-up?next=${encodeURIComponent(current)}`);
  };
  return <div className="subscription-overlay" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <section className="subscription-dialog" role="dialog" aria-modal="true" aria-labelledby="subscription-title" dir={ar ? 'rtl' : 'ltr'}>
      <button className="subscription-close" type="button" onClick={onClose} aria-label={ar ? 'إغلاق' : 'Close'}><X size={18} /></button>
      <div className="subscription-kicker">AYOUB AI · {ar ? 'الاشتراك' : 'SUBSCRIPTION'}</div>
      <h2 id="subscription-title">{ar ? 'اشترك لمواصلة استخدام ميزات AI' : 'Subscribe to continue using AI features'}</h2>
      <p className="subscription-lead">{featureTitle[feature][ar ? 'ar' : 'en']}</p>
      <div className="subscription-plan-grid">
        {plans.map((plan) => <article className="subscription-plan" key={plan.id}>
          <h3>{plan[ar ? 'ar' : 'en']}</h3>
          <strong>{plan.price}</strong>
          <span>{ar ? 'شهريًا' : 'per month'}</span>
          <button type="button" onClick={() => choosePlan(plan.id)}>{ar ? 'اختيار الخطة والتسجيل' : 'Choose plan & register'}</button>
        </article>)}
      </div>
      <div className="subscription-includes">
        <strong>{ar ? 'الميزات المشمولة' : 'Included features'}</strong>
        <ul>{features.map((item) => <li key={item.en}>{item[ar ? 'ar' : 'en']}</li>)}</ul>
      </div>
      <p className="subscription-payment-note">{ar
        ? 'اختيار الخطة يحفظ تفضيلك وينقلك إلى التسجيل فقط؛ لا يوجد دفع أو تفعيل اشتراك الآن. PayPal وPayTabs غير مفعّلين، والعودة من أي صفحة دفع لا تفعّل الاشتراك.'
        : 'Choosing a plan saves your preference and takes you to registration only; no payment or subscription activation occurs. PayPal and PayTabs are disabled, and returning from any payment page never activates a subscription.'}</p>
    </section>
  </div>;
}
