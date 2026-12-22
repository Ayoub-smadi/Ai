import ReactMarkdown from 'react-markdown';
import './assistant-response.css';
import { normalizeAssistantMarkdown } from './assistant-response-markdown';

export { assistantResponsePlainText } from './assistant-response-markdown';

type AssistantResponseProps = {
  content: string;
};

export default function AssistantResponse({ content }: AssistantResponseProps) {
  return <div className="ai-assistant-response">
    <ReactMarkdown>{normalizeAssistantMarkdown(content)}</ReactMarkdown>
  </div>;
}
