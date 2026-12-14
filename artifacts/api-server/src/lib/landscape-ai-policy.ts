export type LandscapePolicyMessage = {
  role: 'user' | 'assistant';
  content: string;
};

function normalizeText(value: string): string {
  return value
    .normalize('NFKC')
    .toLocaleLowerCase('ar')
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[ؤ]/g, 'و')
    .replace(/[ئ]/g, 'ي');
}

function isAffirmative(message: string): boolean {
  const value = normalizeText(message).replace(/[.!؟?،,؛;]+$/g, '').trim();
  return /^(?:yes|yeah|yep|ok|okay|confirm|confirmed|نعم|اجل|تمام|موافق|موافقه|اكيد|اه|صح)$/i.test(value);
}

function getImmediateDestructiveQuestion(message: string, history: LandscapePolicyMessage[]): string {
  const last = history.at(-1);
  if (!isAffirmative(message) || last?.role !== 'assistant') return '';
  const questions = last.content.match(/[?؟]/g) ?? [];
  const questionText = normalizeText(last.content);
  const asksForWholeLayoutClear = /\b(?:clear|reset|erase|wipe|delete|remove)\b.*\b(?:layout|plan|design|canvas)\b/i.test(questionText)
    || /(?:مسح|امسح|حذف|احذف|افراغ|افرغ|فرغ|صفر|اعد\s+ضبط)\s+(?:(?:كل|كامل|كافه)\s+)?(?:ال)?(?:مخطط|خطه|تصميم|لوحه)/.test(questionText);
  const containsDestructiveQuestion = /\b(?:clear|reset|erase|wipe|delete|remove|replace)\b|(?:مسح|حذف|ازاله|ازال|امسح|احذف|تحذف|تمسح|ازل|أزل|شيل|استبدل|بدل)/i.test(questionText);
  if (questions.length !== 1 || !containsDestructiveQuestion || /\bor\b|(?:أو|او)/i.test(questionText)) return '';
  if (asksForWholeLayoutClear) return 'clear the entire layout';
  return last.content
    .replace(/[?؟]/g, ' ')
    .replace(/^\s*(?:هل\s+)?(?:تريد(?:ين|ون)?|هل\s+يمكن|do\s+you\s+want\s+me\s+to|would\s+you\s+like\s+me\s+to|should\s+i|shall\s+i)\s+/i, '')
    .trim();
}

function isNegatedDestructiveRequest(text: string): boolean {
  return /\b(?:do not|don't|never|must not|should not)\s+(?:clear|reset|erase|wipe|delete|remove|replace)\b/i.test(text)
    || /(?:لا|ما|مش|مو)\s*(?:بدي\s+)?(?:ت?مسح|امسح|تحذف|احذف|تزيل|ازل|تشيل|شيل|حذف|تبدل|تستبدل|تعمل\s+(?:مسح|حذف))/.test(text)
    || /(?:لا|ما)\s+(?:اريد|بدي)\s+(?:ان\s+)?(?:امسح|احذف|حذف|مسح|ازيل|اشيل)/.test(text);
}

function isQuestionOrAdvice(text: string): boolean {
  return /[?؟]/.test(text)
    || /\b(?:can you|could you|would you|should i|how do i|how can i|what if|is it possible)\b/i.test(text)
    || /(?:^|\s)(?:هل|كيف|ماذا|ما\s+رايك|اقترح|اشرح)(?:\s|$)/.test(text);
}

function explicitlyRequestsFullLayoutClear(text: string): boolean {
  const english = /\b(?:clear|erase|wipe|reset|delete|remove)\s+(?:(?:the|my)\s+)?(?:(?:all|whole|entire|complete|full)\s+)?(?:layout|plan|design|canvas)\b/i.test(text)
    || /\b(?:clear|erase|wipe|reset|delete|remove)\s+(?:all|everything)\s+(?:of\s+)?(?:the\s+)?(?:layout|plan|design|canvas)\b/i.test(text)
    || /\b(?:clear|erase|wipe|reset|delete|remove)\s+everything\s+(?:in|from)\s+(?:the\s+)?(?:layout|plan|design|canvas)\b/i.test(text);
  const arabic = /(?:امسح|احذف|مسح|حذف|افرغ|فرغ|صفر|اعد\s+ضبط)\s+(?:(?:كل|كامل|كافه)\s+)?(?:ال)?(?:مخطط|خطه|تصميم|لوحه)(?:ك|ي)?(?:\s+(?:بالكامل|كله|كلها|كاملا|كامل))?/.test(text)
    || /(?:امسح|احذف|افرغ|فرغ|صفر)\s+كل\s+شيء\s+(?:في|من)\s+(?:ال)?(?:مخطط|خطه|تصميم|لوحه)/.test(text);
  return (english || arabic) && !isNegatedDestructiveRequest(text) && !isQuestionOrAdvice(text);
}

function explicitlyRequestsRemoval(text: string): boolean {
  const intent = /\b(?:remove|delete|erase|wipe|replace)\b/i.test(text)
    || /(?:احذف|تحذف|امسح|تمسح|ازاله|ازل|شيل|تشيل|حذف|استبدل|بدل)/.test(text);
  return intent && !isNegatedDestructiveRequest(text) && !isQuestionOrAdvice(text);
}

export function filterUnauthorizedDestructiveOperations<T extends { type: string }>(
  message: string,
  history: LandscapePolicyMessage[],
  operations: T[],
): T[] {
  const currentText = normalizeText(message);
  const priorQuestion = normalizeText(getImmediateDestructiveQuestion(message, history));
  const allowsFullClear = explicitlyRequestsFullLayoutClear(currentText) || explicitlyRequestsFullLayoutClear(priorQuestion);
  const allowsRemoval = explicitlyRequestsRemoval(currentText)
    || (Boolean(priorQuestion) && !explicitlyRequestsFullLayoutClear(priorQuestion) && explicitlyRequestsRemoval(priorQuestion));
  return operations.filter((operation) => {
    if (operation.type === 'clear_layout') return allowsFullClear;
    if (operation.type === 'remove_item' || operation.type === 'remove_drawing' || operation.type === 'delete_text') return allowsRemoval;
    return true;
  });
}
