export function normalizeAssistantMarkdown(content: string): string {
  return content.split('\n').map((line) => {
    const markerCount = line.match(/\*\*/g)?.length ?? 0;
    return markerCount % 2 === 0 ? line : line.replace(/\*\*/g, '');
  }).join('\n');
}

export function assistantResponsePlainText(content: string): string {
  return normalizeAssistantMarkdown(content)
    .replace(/^\s{0,3}#{1,6}\s+/gm, '')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/__([^_]+)__/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/^\s*[-*+]\s+/gm, '')
    .replace(/^\s*\d+[.)]\s+/gm, '')
    .replace(/\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g, '$1 ($2)')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}
