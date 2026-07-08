export const MAX_CARD_WIDTH = 600;
export const MAX_CARD_HEIGHT = 800;

/**
 * Compute dimensions (width, height) for a node card based on its title and content length.
 */
export function getNodeDimensions(node) {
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

/**
 * Generate an SVG cubic bezier path string connecting two points.
 */
export function drawCurve(x1, y1, x2, y2) {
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
