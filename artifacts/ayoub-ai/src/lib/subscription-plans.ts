export const subscriptionPlans = [
  { id: 'monthly', price: '$3', term: 'شهريًا' },
  { id: 'six-month', price: '$5', term: 'إجماليًا لمدة ستة أشهر' },
  { id: 'annual', price: '$90', term: 'سنويًا' },
] as const;

export const subscriptionFeatures = [
  'محادثات AI زراعية بعد أول ثلاثة أسئلة مجانية',
  'تحليل النبات بعد تحليل مجاني واحد',
  'تصميم Landscape بالـAI؛ التصميم اليدوي مجاني',
  'مراجعة خطة الري بالـAI',
] as const;

export const futurePaymentMethods = ['Visa', 'Mastercard', 'PayPal'] as const;
