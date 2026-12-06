import { useEffect, useRef, useState, type CSSProperties } from 'react';
import './quote-delivery-logo.css';

function Sapling({ className = '' }: { className?: string }) {
  return <g className={className}>
    <path d="M0 9v13" stroke="#8a603d" strokeWidth="2.2" strokeLinecap="round" />
    <path d="M0 4C-8 3-7-3-3-4C-2-9 4-7 4-3C10-3 9 5 3 5Z" fill="#6d9a63" stroke="#426e4e" strokeWidth=".7" />
    <path d="M-2 3 2 0" stroke="#a9c483" strokeWidth=".8" strokeLinecap="round" />
  </g>;
}

export default function QuoteDeliveryLogo() {
  const sceneRef = useRef<HTMLDivElement>(null);
  const [viewBoxWidth, setViewBoxWidth] = useState(430);

  useEffect(() => {
    const node = sceneRef.current;
    if (!node || typeof ResizeObserver === 'undefined') return;
    const updateWidth = () => {
      const { width, height } = node.getBoundingClientRect();
      if (!width || !height) return;
      const nextWidth = Math.max(430, Math.ceil(width * 90 / height));
      setViewBoxWidth((current) => current === nextWidth ? current : nextWidth);
    };
    const observer = new ResizeObserver(updateWidth);
    observer.observe(node);
    updateWidth();
    return () => observer.disconnect();
  }, []);

  const houseX = viewBoxWidth - 48;
  const waitingPersonX = houseX - 12;
  const truckStopX = houseX - 82;
  const animationStyle = {
    '--qdl-drive-end': `${truckStopX}px`,
    '--qdl-handoff-start': `${truckStopX + 15}px`,
    '--qdl-handoff-end': `${waitingPersonX - 8}px`,
  } as CSSProperties;

  return <div ref={sceneRef} className="quote-delivery-logo" role="img" aria-label="عامل يحمّل ثلاث شجرات في الشاحنة؛ تصل الشاحنة إلى المنزل، وتسلّم الأشجار للشخص المنتظر واحدة تلو الأخرى، ثم تعود لتكرر الرحلة قرب زر العودة للموقع" style={animationStyle}>
    <svg viewBox={`0 0 ${viewBoxWidth} 90`} aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="qdl-sky" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#edf4e9" />
          <stop offset="1" stopColor="#f8f7ee" />
        </linearGradient>
        <linearGradient id="qdl-road" x1="0" x2="1">
          <stop offset="0" stopColor="#9eaa9c" />
          <stop offset="1" stopColor="#747f76" />
        </linearGradient>
      </defs>
      <rect x="4" y="8" width={viewBoxWidth - 8} height="68" rx="18" fill="url(#qdl-sky)" />
      <path d={`M0 65h${viewBoxWidth - 12}`} stroke="#d5dfd1" strokeWidth="1" />
      <path d={`M0 70h${viewBoxWidth - 14}`} stroke="url(#qdl-road)" strokeWidth="12" strokeLinecap="round" />
      <path d={`M8 70h${viewBoxWidth - 30}`} stroke="#f4f0d7" strokeWidth="1.3" strokeDasharray="8 8" />
      <path d="M15 80h42m17 0h26" stroke="#b9caa9" strokeWidth="1.4" strokeLinecap="round" />
      <path d={`M${houseX - 65} 80h26m17 0h34`} stroke="#b9caa9" strokeWidth="1.4" strokeLinecap="round" />
      <g className="qdl-house" transform={`translate(${houseX - 390} 0)`}>
        <path d="M390 42 408 27l19 15" fill="#bb7452" stroke="#8e5940" strokeWidth="1.4" strokeLinejoin="round" />
        <rect x="395" y="42" width="26" height="20" rx="2" fill="#f4e9cf" stroke="#9b7958" strokeWidth="1" />
        <rect x="405" y="50" width="7" height="12" rx="1" fill="#66836a" />
        <rect x="398" y="46" width="5" height="5" rx=".7" fill="#b6d1cb" />
        <path d="M391 62h35" stroke="#799879" strokeWidth="2" strokeLinecap="round" />
      </g>
      <g className="qdl-loader">
        <circle cx="38" cy="44" r="4" fill="#a96f4d" />
        <path d="M34 49q4-3 8 0l2 11H32Z" fill="#526f57" />
        <path className="qdl-loader-arm" d="m36 51 7 4" fill="none" stroke="#a96f4d" strokeWidth="2.2" strokeLinecap="round" />
        <path d="m35 60-3 7m7-7 3 7" stroke="#46534a" strokeWidth="2" strokeLinecap="round" />
      </g>
      <g className="qdl-load-sapling qdl-load-sapling-one"><Sapling /></g>
      <g className="qdl-load-sapling qdl-load-sapling-two"><Sapling /></g>
      <g className="qdl-load-sapling qdl-load-sapling-three"><Sapling /></g>
      <g className="qdl-truck" transform={`translate(${truckStopX} 0)`}>
        <animateTransform className="qdl-truck-motion" attributeName="transform" attributeType="XML" type="translate" values={`66 0;66 0;${truckStopX} 0;${truckStopX} 0;66 0;66 0`} keyTimes="0;0.44;0.52;0.70;0.95;1" dur="12s" repeatCount="indefinite" />
        <g className="qdl-truck-fallback">
          <path d="M4 38h47v20H4Z" fill="#547c5b" stroke="#365b41" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M9 42h35M9 47h35" stroke="#759477" strokeWidth="1.2" strokeLinecap="round" />
          <path d="M51 42h18l11 10v6H51Z" fill="#e4eee0" stroke="#365b41" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M56 44h11l8 7H56Z" fill="#b9d5cf" stroke="#73938a" strokeWidth=".8" />
          <path d="M52 53h27" stroke="#739477" strokeWidth="1.2" />
          <path d="M7 60h7m55 0h8" stroke="#365b41" strokeWidth="2" strokeLinecap="round" />
        </g>
        <g className="qdl-loaded-trees">
          <g transform="translate(14 18)"><Sapling /></g>
          <g transform="translate(30 15) scale(.9)"><Sapling /></g>
          <g transform="translate(45 19) scale(.82)"><Sapling /></g>
        </g>
        <circle cx="17" cy="59" r="5.5" fill="#324337" /><circle cx="17" cy="59" r="2.2" fill="#dce2d7" />
        <circle cx="67" cy="59" r="5.5" fill="#324337" /><circle cx="67" cy="59" r="2.2" fill="#dce2d7" />
        <circle cx="68" cy="45" r="3" fill="#bf8059" />
        <path d="M65 48h6v7h-6Z" fill="#365a42" />
      </g>
      <g className="qdl-waiting-person" transform={`translate(${waitingPersonX - 378} 0)`}>
        <circle cx="378" cy="46" r="4" fill="#a96f4d" />
        <path d="M375 51q3-3 6 0l2 10h-10Z" fill="#486a54" />
        <path className="qdl-greeting-arm" d="M375 53l-6-6" fill="none" stroke="#a96f4d" strokeWidth="2.3" strokeLinecap="round" />
        <path d="m375 61-3 6m7-6 3 6" stroke="#46534a" strokeWidth="2" strokeLinecap="round" />
      </g>
      <g className="qdl-handoff-sapling qdl-handoff-sapling-one"><Sapling /></g>
      <g className="qdl-handoff-sapling qdl-handoff-sapling-two"><Sapling /></g>
      <g className="qdl-handoff-sapling qdl-handoff-sapling-three"><Sapling /></g>
      <path d="M16 61q3-5 6 0m8 0q3-5 6 0" fill="none" stroke="#71956e" strokeWidth="1.4" strokeLinecap="round" />
      <circle cx="22" cy="26" r="1.4" fill="#c7d7bc" /><circle cx="213" cy="27" r="1.7" fill="#c7d7bc" />
      <circle cx={viewBoxWidth - 190} cy="26" r="1.5" fill="#c7d7bc" />
    </svg>
  </div>;
}
