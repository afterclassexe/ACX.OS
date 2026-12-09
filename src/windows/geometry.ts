/** CSS pixels, relative to the inside of the usable workspace. */
export interface Size {
  width: number;
  height: number;
}

export interface Rect extends Size {
  x: number;
  y: number;
}

function clamp(value: number, low: number, high: number) {
  return Math.max(low, Math.min(value, high));
}

/** The workspace wins when an application's minimum cannot fit. */
export function clampRect(rect: Rect, bounds: Size, minSize: Size): Rect {
  const width = clamp(
    rect.width,
    Math.min(minSize.width, bounds.width),
    bounds.width,
  );
  const height = clamp(
    rect.height,
    Math.min(minSize.height, bounds.height),
    bounds.height,
  );
  return {
    x: clamp(rect.x, 0, bounds.width - width),
    y: clamp(rect.y, 0, bounds.height - height),
    width,
    height,
  };
}

export function initialRect(
  size: Size,
  bounds: Size,
  minSize: Size,
  index: number,
): Rect {
  const offset = (index % 5) * 24;
  return clampRect(
    {
      x: Math.round((bounds.width - size.width) / 2) + offset,
      y: Math.round((bounds.height - size.height) / 2) + offset,
      ...size,
    },
    bounds,
    minSize,
  );
}

export function moveRect(
  start: Rect,
  dx: number,
  dy: number,
  bounds: Size,
): Rect {
  return clampRect(
    { ...start, x: start.x + dx, y: start.y + dy },
    bounds,
    start,
  );
}

/** Grow from the southeast handle, keeping the opposite corner stationary. */
export function resizeRect(
  start: Rect,
  dx: number,
  dy: number,
  bounds: Size,
  minSize: Size,
): Rect {
  const fitted = clampRect(start, bounds, minSize);
  const maxWidth = bounds.width - fitted.x;
  const maxHeight = bounds.height - fitted.y;
  return {
    ...fitted,
    width: clamp(
      fitted.width + dx,
      Math.min(minSize.width, maxWidth),
      maxWidth,
    ),
    height: clamp(
      fitted.height + dy,
      Math.min(minSize.height, maxHeight),
      maxHeight,
    ),
  };
}

export function equalRects(first: Rect, second: Rect) {
  return (
    first.x === second.x &&
    first.y === second.y &&
    first.width === second.width &&
    first.height === second.height
  );
}
