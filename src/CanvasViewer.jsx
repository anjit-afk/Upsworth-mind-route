import React, { useState, useRef, useCallback } from 'react';
import THEMES from './themes';
import MarkdownRenderer from './MarkdownRenderer.jsx';

const MARKDOWN_ZOOM_THRESHOLD = 0.6;
const MAX_CARD_WIDTH = 600;
const MAX_CARD_HEIGHT = 800;

// --- Node Dimensions Helper (same logic as App.jsx) ---
function getNodeDimensions(node) {
  const titleLen = (node.title || '').length;
  const content = node.content || '';
  const contentLen = content.length;
  const newlineCount = (content.match(/\n/g) || []).length;
  const totalLen = titleLen + contentLen;
  let width = 180 + Math.min(200, totalLen * 1.2);
  if (newlineCount > 0) {
    width = Math.max(width, 220 + newlineCount * 20);
  }
  width = Math.max(180, Math.min(MAX_CARD_WIDTH, width));
  let height = 60 + Math.min(740, contentLen * 0.3 + newlineCount * 18);
  height = Math.max(60, Math.min(MAX_CARD_HEIGHT, height));
  return { width, height };
}

// --- Draw curve between two points (same logic as App.jsx) ---
function drawCurve(x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const dist = Math.hypot(dx, dy);

  if (dist < 20) {
    return `M ${x1} ${y1} L ${x2} ${y2}`;
  }

  const absDx = Math.abs(dx);
  const offset = dx > 0
    ? Math.min(absDx * 0.5, Math.max(dist * 0.3, 20))
    : Math.max(50, dist * 0.4);

  if (dx > 0) {
    return `M ${x1} ${y1} C ${x1 + offset} ${y1}, ${x2 - offset} ${y2}, ${x2} ${y2}`;
  } else {
    const vertOffset = Math.max(Math.abs(dy) * 0.5, 40);
    const sign = dy >= 0 ? -1 : 1;
    return `M ${x1} ${y1} C ${x1 + offset} ${y1 + sign * vertOffset}, ${x2 - offset} ${y2 + sign * vertOffset}, ${x2} ${y2}`;
  }
}

export default function CanvasViewer({ nodes = [], edges = [], groups = [], images = [] }) {
  const [transform, setTransform] = useState({ x: 0, y: 0, scale: 1 });
  const [isPanning, setIsPanning] = useState(false);
  const panStart = useRef({ x: 0, y: 0, tx: 0, ty: 0 });
  const lastTouchDist = useRef(null);
  const canvasRef = useRef(null);

  const HEADER_CENTER_Y = 24;

  // --- Get connection point for an entity (node, group, or image) ---
  const getConnectionPoint = useCallback((entityId, isSource) => {
    const node = nodes.find(n => n.id === entityId);
    if (node) {
      const dims = getNodeDimensions(node);
      return {
        x: isSource ? node.x + dims.width : node.x,
        y: node.y + HEADER_CENTER_Y
      };
    }
    const img = images.find(i => i.id === entityId);
    if (img) {
      return {
        x: isSource ? img.x + (img.width || 280) : img.x,
        y: img.y + (img.height || 180) / 2
      };
    }
    const group = groups.find(g => g.id === entityId);
    if (group) {
      const gW = group.width || 440;
      const gH = group.height || 420;
      return {
        x: isSource ? group.x + gW : group.x,
        y: group.y + gH / 2
      };
    }
    return null;
  }, [nodes, images, groups]);

  // --- Pan handlers ---
  const handlePointerDown = useCallback((e) => {
    // Only pan on background clicks (not on nodes/groups)
    if (e.target !== e.currentTarget && !e.target.classList.contains('canvas-grid-viewer')) return;
    setIsPanning(true);
    panStart.current = { x: e.clientX, y: e.clientY, tx: transform.x, ty: transform.y };
    e.currentTarget.setPointerCapture(e.pointerId);
  }, [transform.x, transform.y]);

  const handlePointerMove = useCallback((e) => {
    if (!isPanning) return;
    const dx = e.clientX - panStart.current.x;
    const dy = e.clientY - panStart.current.y;
    setTransform(prev => ({
      ...prev,
      x: panStart.current.tx + dx,
      y: panStart.current.ty + dy
    }));
  }, [isPanning]);

  const handlePointerUp = useCallback(() => {
    setIsPanning(false);
  }, []);

  // --- Zoom handler (wheel) ---
  const handleWheel = useCallback((e) => {
    e.preventDefault();
    const rect = canvasRef.current.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    const delta = e.deltaY > 0 ? -0.1 : 0.1;
    const newScale = Math.max(0.2, Math.min(3, transform.scale + delta));
    const scaleFactor = newScale / transform.scale;

    setTransform({
      x: mouseX - (mouseX - transform.x) * scaleFactor,
      y: mouseY - (mouseY - transform.y) * scaleFactor,
      scale: newScale
    });
  }, [transform]);

  // --- Touch pinch-to-zoom ---
  const handleTouchStart = useCallback((e) => {
    if (e.touches.length === 2) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      lastTouchDist.current = Math.hypot(dx, dy);
    }
  }, []);

  const handleTouchMove = useCallback((e) => {
    if (e.touches.length === 2 && lastTouchDist.current !== null) {
      e.preventDefault();
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      const dist = Math.hypot(dx, dy);
      const scaleDelta = (dist - lastTouchDist.current) * 0.005;
      lastTouchDist.current = dist;

      setTransform(prev => ({
        ...prev,
        scale: Math.max(0.2, Math.min(3, prev.scale + scaleDelta))
      }));
    }
  }, []);

  const handleTouchEnd = useCallback(() => {
    lastTouchDist.current = null;
  }, []);

  return (
    <div
      ref={canvasRef}
      className="flex-1 relative overflow-hidden bg-[#1e2e1f] touch-none text-slate-800"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerLeave={handlePointerUp}
      onWheel={handleWheel}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      {/* Dot-grid background */}
      <div className="absolute inset-0 canvas-grid-viewer cursor-grab active:cursor-grabbing opacity-60" style={{
        backgroundImage: 'radial-gradient(#4a5568 1.5px, transparent 1.5px)',
        backgroundSize: `${24 * transform.scale}px ${24 * transform.scale}px`,
        backgroundPosition: `${transform.x}px ${transform.y}px`
      }} />

      {/* Transform Layer */}
      <div
        className="absolute top-0 left-0 w-full h-full pointer-events-none"
        style={{ transform: `translate(${transform.x}px, ${transform.y}px) scale(${transform.scale})`, transformOrigin: '0 0' }}
      >
        {/* --- Groups --- */}
        {groups.map(group => {
          const theme = THEMES[group.theme] || THEMES.blue;
          const displayX = group.x;
          const displayY = group.y;
          const displayW = group.width || 440;
          const displayH = group.height || 420;

          return (
            <div
              key={group.id}
              className={`absolute rounded-xl border-2 border-dashed pointer-events-none ${theme.groupBg}`}
              style={{
                left: displayX,
                top: displayY,
                width: displayW,
                height: displayH,
                backgroundColor: theme.cardBg + '40'
              }}
            >
              {/* Group label */}
              <div
                className="absolute left-0 pointer-events-none"
                style={{ top: '-32px' }}
              >
                <div
                  className="px-3 py-1 rounded-md font-bold text-xs tracking-wide uppercase"
                  style={{ backgroundColor: theme.cardBg, color: '#1e293b' }}
                >
                  {group.name || 'Group'}
                </div>
              </div>
            </div>
          );
        })}

        {/* --- Edges (SVG) --- */}
        <svg className="absolute overflow-visible w-full h-full" style={{ zIndex: 30 }}>
          <defs>
            {Object.entries(THEMES).map(([key, theme]) => (
              <marker key={key} id={`viewer-arrow-${key}`} markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
                <polygon points="0 0, 6 3, 0 6" fill={theme.line} />
              </marker>
            ))}
          </defs>

          {edges.map(edge => {
            const startPos = getConnectionPoint(edge.source, true);
            const endPos = getConnectionPoint(edge.target, false);

            if (!startPos || !endPos) return null;

            const sourceNode = nodes.find(n => n.id === edge.source);
            const sourceGroup = !sourceNode ? groups.find(g => g.id === edge.source) : null;
            const sourceThemeKey = sourceNode?.theme || sourceGroup?.theme || 'blue';
            const sourceTheme = THEMES[sourceThemeKey] || THEMES.blue;

            return (
              <g key={edge.id}>
                <path
                  d={drawCurve(startPos.x, startPos.y, endPos.x, endPos.y)}
                  stroke={sourceTheme.line}
                  strokeWidth={3}
                  fill="none"
                  markerEnd={`url(#viewer-arrow-${sourceThemeKey})`}
                />
              </g>
            );
          })}
        </svg>

        {/* --- Images --- */}
        {images.map(img => {
          const imgW = img.width || 280;
          const imgH = img.height || 180;

          return (
            <div
              key={img.id}
              className="absolute pointer-events-none rounded-lg border border-slate-300/60 overflow-hidden shadow-sm"
              style={{
                left: img.x,
                top: img.y,
                width: imgW,
                height: imgH,
                zIndex: 40
              }}
            >
              <img
                src={img.url || img.src}
                alt="Canvas image"
                className="w-full h-full object-cover"
                draggable={false}
              />
            </div>
          );
        })}

        {/* --- Nodes --- */}
        {nodes.map((node, index) => {
          const theme = THEMES[node.theme] || THEMES.blue;
          const nodeDims = getNodeDimensions(node);

          return (
            <div
              key={node.id}
              className="absolute rounded-lg border border-slate-200 shadow-sm pointer-events-none flex flex-col"
              style={{
                left: node.x,
                top: node.y,
                width: nodeDims.width,
                ...(nodeDims.height >= MAX_CARD_HEIGHT ? { maxHeight: nodeDims.height, overflow: 'hidden' } : {}),
                backgroundColor: theme.cardBg || '#bfdbfe',
                padding: 12,
                zIndex: 50 + index
              }}
            >
              {/* Title */}
              <div className="font-bold text-sm text-slate-800 px-1 line-clamp-2 break-words min-h-[1.25rem]">
                {node.title || 'Untitled'}
              </div>

              {/* Content */}
              {node.content && (
                <div className="mt-2 flex-1 overflow-hidden">
                  <div
                    className={`w-full bg-transparent text-slate-600 text-xs leading-relaxed break-words ${nodeDims.height >= MAX_CARD_HEIGHT ? 'overflow-y-auto' : ''}`}
                    style={{ ...(nodeDims.height >= MAX_CARD_HEIGHT ? { maxHeight: nodeDims.height - 80 } : {}), overflowWrap: 'break-word', wordBreak: 'break-word' }}
                  >
                    <MarkdownRenderer content={node.content} isZoomedIn={transform.scale >= MARKDOWN_ZOOM_THRESHOLD} />
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
