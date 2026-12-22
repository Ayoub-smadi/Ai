import assert from 'node:assert/strict';
import test from 'node:test';
import React from 'react';
import ReactMarkdown from 'react-markdown';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  assistantResponsePlainText,
  normalizeAssistantMarkdown,
} from './assistant-response-markdown';

function renderAssistantMarkdown(content: string): string {
  return renderToStaticMarkup(
    <ReactMarkdown>{normalizeAssistantMarkdown(content)}</ReactMarkdown>,
  );
}

test('renders headings and emphasis without visible Markdown delimiters', () => {
  const content = '## **Important**\n\n**Water less** when the soil is still moist.';
  const html = renderAssistantMarkdown(content);

  assert.match(html, /<h2><strong>Important<\/strong><\/h2>/);
  assert.match(html, /<strong>Water less<\/strong>/);
  assert.doesNotMatch(html, /\*\*/);
  assert.equal(
    assistantResponsePlainText(content),
    'Important\n\nWater less when the soil is still moist.',
  );
  assert.doesNotMatch(assistantResponsePlainText(content), /\*\*/);
});

test('removes unmatched bold markers without damaging valid emphasis on another line', () => {
  const content = '## **Important**\nCheck this **unfinished emphasis';
  const html = renderAssistantMarkdown(content);

  assert.match(html, /<h2><strong>Important<\/strong><\/h2>/);
  assert.match(html, /Check this unfinished emphasis/);
  assert.doesNotMatch(html, /\*\*/);
  assert.equal(
    assistantResponsePlainText(content),
    'Important\nCheck this unfinished emphasis',
  );
  assert.doesNotMatch(assistantResponsePlainText(content), /\*\*/);
});
