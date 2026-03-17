// Agent Core Loop flowchart
// Vertical layout: Start → API Call → stop_reason?(diamond) → Execute Tool → Append Result
// Loop back: Append Result left side → up → back to API Call left side
//
// ViewBox: 0 0 340 395
// Key Y centers: Start=35, API Call=105, Diamond=184, Execute Tool=274, Append Result=350
// Loop back path: M90,350 L42,350 L42,105 L90,105  (length≈341px)

export default function AgentLoopDAG() {
  return (
    <div className="bg-midnight-card rounded-xl border border-midnight-border shadow-2xl shadow-teal-900/10 overflow-hidden">
      {/* Terminal title bar */}
      <div className="flex items-center gap-2 px-4 py-3 bg-slate-900/60 border-b border-midnight-border">
        <div className="w-3 h-3 rounded-full bg-rose-500/80" />
        <div className="w-3 h-3 rounded-full bg-amber-400/80" />
        <div className="w-3 h-3 rounded-full bg-emerald-500/80" />
        <span className="ml-3 text-slate-500 text-xs font-mono">agent-loop.dag</span>
        <div className="ml-auto flex items-center gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-teal-500 animate-pulse" />
          <span className="text-teal-500 text-[10px] font-mono">running</span>
        </div>
      </div>

      <div className="p-4 sm:p-5">
        <svg
          viewBox="0 0 340 395"
          className="w-full"
          role="img"
          aria-label="Agent Core Loop flowchart"
        >
          <defs>
            {/* Default gray arrowhead */}
            <marker id="fl-ah" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto">
              <path d="M0,1 L6,3.5 L0,6 Z" fill="#475569" />
            </marker>
            {/* Dim arrowhead (for inactive arrows) */}
            <marker id="fl-ah-d" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto">
              <path d="M0,1 L6,3.5 L0,6 Z" fill="#1e293b" />
            </marker>
            {/* Teal arrowhead (active) */}
            <marker id="fl-ah-t" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto">
              <path d="M0,1 L6,3.5 L0,6 Z" fill="#2dd4bf" />
            </marker>
          </defs>

          {/* ── Start ── */}
          <rect x="130" y="22" width="80" height="26" rx="13" fill="#0f172a" stroke="#334155" strokeWidth="1.5" />
          <text x="170" y="39" textAnchor="middle" fill="#64748b" fontSize="11">Start</text>

          {/* Arrow: Start → API Call */}
          <line x1="170" y1="48" x2="170" y2="85" stroke="#334155" strokeWidth="1.5" markerEnd="url(#fl-ah)" />

          {/* ── API Call ── */}
          <g className="fl-nd fl-nd-0">
            <rect x="90" y="87" width="160" height="36" rx="7" fill="#0f172a" stroke="#334155" strokeWidth="1.5" />
            <text x="170" y="109" textAnchor="middle" fill="#cbd5e1" fontSize="12" fontWeight="600">API Call</text>
          </g>

          {/* Dim bg arrow: API Call → Diamond */}
          <line x1="170" y1="123" x2="170" y2="156" stroke="#1e293b" strokeWidth="1.5" markerEnd="url(#fl-ah-d)" />
          {/* Active arrow (animated) */}
          <line className="fl-aa fl-aa-0" x1="170" y1="123" x2="170" y2="156" stroke="#0d9488" strokeWidth="1.5" markerEnd="url(#fl-ah-t)" />
          {/* Dot 0: API Call → Diamond */}
          <circle cx="170" className="fl-dot fl-dot-0" r="4.5" fill="#2dd4bf" />

          {/* ── stop_reason? diamond ── */}
          {/* points: top=(170,157) right=(202,184) bottom=(170,211) left=(138,184) */}
          <g className="fl-nd fl-nd-1">
            <polygon points="170,157 202,184 170,211 138,184" fill="#0f172a" stroke="#334155" strokeWidth="1.5" />
            <text x="170" y="187" textAnchor="middle" fill="#cbd5e1" fontSize="9.5">stop_reason?</text>
          </g>

          {/* Arrow: Diamond → Break/Done (end_turn) — always dim/static */}
          <line x1="202" y1="184" x2="239" y2="184" stroke="#1e293b" strokeWidth="1.5" strokeDasharray="4 3" markerEnd="url(#fl-ah-d)" />
          <text x="219" y="177" textAnchor="middle" fill="#374151" fontSize="7.5">end_turn</text>
          {/* Break / Done node */}
          <rect x="239" y="168" width="87" height="32" rx="7" fill="#0f172a" stroke="#1e293b" strokeWidth="1.5" opacity="0.65" />
          <text x="282" y="188" textAnchor="middle" fill="#4b5563" fontSize="10">Break / Done</text>

          {/* Dim bg arrow: Diamond → Execute Tool (tool_use) */}
          <line x1="170" y1="211" x2="170" y2="254" stroke="#1e293b" strokeWidth="1.5" markerEnd="url(#fl-ah-d)" />
          {/* Active arrow */}
          <line className="fl-aa fl-aa-1" x1="170" y1="211" x2="170" y2="254" stroke="#0d9488" strokeWidth="1.5" markerEnd="url(#fl-ah-t)" />
          <text x="178" y="236" fill="#374151" fontSize="7.5">tool_use</text>
          {/* Dot 1: Diamond → Execute Tool */}
          <circle cx="170" className="fl-dot fl-dot-1" r="4.5" fill="#2dd4bf" />

          {/* ── Execute Tool ── */}
          <g className="fl-nd fl-nd-2">
            <rect x="90" y="256" width="160" height="36" rx="7" fill="#0f172a" stroke="#334155" strokeWidth="1.5" />
            <text x="170" y="278" textAnchor="middle" fill="#cbd5e1" fontSize="12" fontWeight="600">Execute Tool</text>
          </g>

          {/* Dim bg arrow: Execute Tool → Append Result */}
          <line x1="170" y1="292" x2="170" y2="330" stroke="#1e293b" strokeWidth="1.5" markerEnd="url(#fl-ah-d)" />
          {/* Active arrow */}
          <line className="fl-aa fl-aa-2" x1="170" y1="292" x2="170" y2="330" stroke="#0d9488" strokeWidth="1.5" markerEnd="url(#fl-ah-t)" />
          {/* Dot 2: Execute Tool → Append Result */}
          <circle cx="170" className="fl-dot fl-dot-2" r="4.5" fill="#2dd4bf" />

          {/* ── Append Result ── */}
          <g className="fl-nd fl-nd-3">
            <rect x="90" y="332" width="160" height="36" rx="7" fill="#0f172a" stroke="#334155" strokeWidth="1.5" />
            <text x="170" y="354" textAnchor="middle" fill="#cbd5e1" fontSize="12" fontWeight="600">Append Result</text>
          </g>

          {/* ── Loop back: Append Result → API Call (left side) ── */}
          {/* Dim dashed background path */}
          <path d="M90,350 L42,350 L42,105 L90,105" fill="none" stroke="#1e293b" strokeWidth="1.5" strokeDasharray="5 4" />
          {/* Active animated path (stroke-dashoffset traveling effect) */}
          <path className="fl-loop" d="M90,350 L42,350 L42,105 L90,105" fill="none" stroke="#2dd4bf" strokeWidth="1.5" markerEnd="url(#fl-ah-t)" />

          <style>{`
            /* Use the project's JetBrains Mono via the CSS custom property */
            text { font-family: var(--font-mono); }

            /* ── Node group: dim at rest, full opacity when active ── */
            @keyframes fl-node {
              0%, 100% { opacity: 0.4; }
              5%        { opacity: 1;   }
              20%       { opacity: 1;   }
              25%       { opacity: 0.4; }
            }
            .fl-nd   { animation: fl-node 6s ease-in-out infinite; opacity: 0.4; }
            .fl-nd-0 { animation-delay: 0s;   }
            .fl-nd-1 { animation-delay: 1.5s; }
            .fl-nd-2 { animation-delay: 3s;   }
            .fl-nd-3 { animation-delay: 4.5s; }

            /* ── Active arrows: flash in sync with source node ── */
            @keyframes fl-arrow {
              0%, 100% { opacity: 0;   }
              6%        { opacity: 0.8; }
              22%       { opacity: 0.6; }
              25%       { opacity: 0;   }
            }
            .fl-aa   { animation: fl-arrow 6s ease-in-out infinite; opacity: 0; }
            .fl-aa-0 { animation-delay: 0s;   }
            .fl-aa-1 { animation-delay: 1.5s; }
            .fl-aa-2 { animation-delay: 3s;   }

            /* ── Traveling dots (cx=170 fixed as attribute; cy animated) ── */
            /* Dot 0: API Call → Diamond  cy: 123 → 156  (17%–25% of 6s = 1.02s–1.5s) */
            @keyframes fl-dot-0 {
              0%,    16.5% { cy: 123; opacity: 0; }
              17%           { cy: 123; opacity: 1; }
              24.5%         { cy: 156; opacity: 1; }
              25%           { cy: 156; opacity: 0; }
              100%          { cy: 123; opacity: 0; }
            }
            /* Dot 1: Diamond → Execute Tool  cy: 211 → 254  (42%–50%) */
            @keyframes fl-dot-1 {
              0%,    41.5% { cy: 211; opacity: 0; }
              42%           { cy: 211; opacity: 1; }
              49.5%         { cy: 254; opacity: 1; }
              50%           { cy: 254; opacity: 0; }
              100%          { cy: 211; opacity: 0; }
            }
            /* Dot 2: Execute Tool → Append Result  cy: 292 → 330  (67%–75%) */
            @keyframes fl-dot-2 {
              0%,    66.5% { cy: 292; opacity: 0; }
              67%           { cy: 292; opacity: 1; }
              74.5%         { cy: 330; opacity: 1; }
              75%           { cy: 330; opacity: 0; }
              100%          { cy: 292; opacity: 0; }
            }
            .fl-dot   { opacity: 0; }
            .fl-dot-0 { animation: fl-dot-0 6s linear infinite; }
            .fl-dot-1 { animation: fl-dot-1 6s linear infinite; }
            .fl-dot-2 { animation: fl-dot-2 6s linear infinite; }

            /* ── Loop back path (Append Result → API Call) ── */
            /* Path: M90,350 L42,350 L42,105 L90,105 */
            /* Total length: (90-42)+(350-105)+(90-42) = 48+245+48 = 341px */
            @keyframes fl-loop-anim {
              0%, 82%   { stroke-dashoffset: 341; opacity: 0; }
              83%        { stroke-dashoffset: 341; opacity: 0.9; }
              99%        { stroke-dashoffset: 0;   opacity: 0.9; }
              100%       { stroke-dashoffset: 0;   opacity: 0;   }
            }
            .fl-loop {
              stroke-dasharray: 341;
              stroke-dashoffset: 341;
              animation: fl-loop-anim 6s linear infinite;
            }
          `}</style>
        </svg>
      </div>
    </div>
  )
}
