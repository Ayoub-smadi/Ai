import { X } from 'lucide-react';
import './subscription-paywall.css';

export type PaywallFeature = 'chat' | 'plant' | 'landscape' | 'irrigation';
const plans = [
  { id: 'monthly', ar: 'شهري', en: 'Monthly', price: '$3', periodAr: 'شهريًا', periodEn: 'per month', totalAr: 'يُخطط أن يتجدد شهريًا', totalEn: 'Planned monthly term' },
  { id: 'six-month', ar: 'ستة أشهر', en: 'Six months', price: '$5', periodAr: 'إجماليًا لمدة 6 أشهر', periodEn: 'total for 6 months', totalAr: 'المبلغ الإجمالي للفترة', totalEn: 'Total for the term' },
  { id: 'annual', ar: 'سنوي', en: 'Annual', price: '$90', periodAr: 'سنويًا', periodEn: 'per year', totalAr: 'المبلغ الإجمالي للسنة', totalEn: 'Total for the year' },
];
const featureTitle: Record<PaywallFeature, { ar: string; en: string }> = {
  chat: { ar: 'للمتابعة بعد الأسئلة الزراعية الثلاثة المجانية', en: 'Continue after the first three free agriculture questions' },
  plant: { ar: 'لتحليل النبات بعد التحليل المجاني الأول', en: 'Analyze plants after the first free analysis' },
  landscape: { ar: 'لاستخدام تصميم Landscape بالذكاء الاصطناعي', en: 'Use AI-assisted Landscape design' },
  irrigation: { ar: 'لمراجعة خطة الري بالذكاء الاصطناعي', en: 'Get an AI review of your irrigation plan' },
};
const features = [
  { ar: 'محادثات AI زراعية بعد أول 3 أسئلة مجانية', en: 'Agricultural AI chat after 3 free questions' },
  { ar: 'تحليل النبات بعد تحليل مجاني واحد', en: 'Plant analysis after 1 free analysis' },
  { ar: 'تصميم Landscape بمساعدة AI؛ التصميم اليدوي مجاني', en: 'AI-assisted Landscape design; manual design stays free' },
  { ar: 'مراجعة خطة الري بالـAI', en: 'AI irrigation-plan review' },
];

export default function SubscriptionPaywall({ open, onClose, lang = 'ar', feature = 'chat' }: {
  open: boolean;
  onClose: () => void;
  lang?: 'ar' | 'en';
  feature?: PaywallFeature;
}) {
  if (!open) return null;
  const ar = lang === 'ar';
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
          <span>{plan[ar ? 'periodAr' : 'periodEn']}</span>
          <small>{plan[ar ? 'totalAr' : 'totalEn']}</small>
          <button type="button" disabled>{ar ? 'غير متاح الآن' : 'Not available yet'}</button>
        </article>)}
      </div>
      <div className="subscription-includes">
        <strong>{ar ? 'الميزات المخطط تضمينها في كل خطة' : 'Planned features in every plan'}</strong>
        <ul>{features.map((item) => <li key={item.en}>{item[ar ? 'ar' : 'en']}</li>)}</ul>
      </div>
      <p className="subscription-payment-note">{ar
        ? 'بوابة الدفع غير مربوطة بعد. لا يمكن الاشتراك أو الدفع الآن، ولن نطلب بيانات بطاقة. Visa وMastercard وPayPal خيارات مستقبلية فقط.'
        : 'A payment gateway is not connected. You cannot subscribe or pay here, and no card details are requested. Visa, Mastercard and PayPal are future options only.'}</p>
    </section>
  </div>;
}
