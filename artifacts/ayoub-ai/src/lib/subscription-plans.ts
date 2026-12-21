export const subscriptionPlans = [
  { id: 'starter', name: 'Starter', price: '$9.99', period: 'per month' },
  { id: 'professional', name: 'Professional', price: '$24.99', period: 'per month' },
  { id: 'business', name: 'Business', price: '$59.99', period: 'per month' },
] as const;

export const subscriptionFeatures = [
  'محادثات AI زراعية بعد السؤالين المجانيين للضيف',
  'دراسة جدوى وخطة ري مجانيتان مرة واحدة لكل منهما',
  'تصميم Landscape ومعالجة نبات مجانيان مرة واحدة لكل منهما',
  'لا يتفعّل الاشتراك إلا بعد تأكيد دفع موثوق من الخادم',
] as const;

export const futurePaymentMethods = ['PayPal', 'PayTabs'] as const;
