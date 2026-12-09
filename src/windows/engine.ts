import {
  clampRect,
  equalRects,
  initialRect,
  type Rect,
  type Size,
} from "./geometry";

export interface WindowRecord {
  normalRect: Rect;
  minSize: Size;
  minimized: boolean;
  maximized: boolean;
}

export interface WindowSession<Id extends string> {
  windows: Partial<Record<Id, WindowRecord>>;
  /** Back to front. Each running ID appears once, including minimized windows. */
  order: Id[];
}

export type WindowAction<Id extends string> =
  | { type: "launch"; id: Id; defaultSize: Size; minSize: Size; bounds: Size }
  | { type: "focus" | "minimize" | "close"; id: Id }
  | { type: "toggleMaximize"; id: Id; bounds: Size }
  | { type: "geometry"; id: Id; rect: Rect; bounds: Size }
  | { type: "reflow"; bounds: Size };

export function emptySession<Id extends string>(): WindowSession<Id> {
  return { windows: {}, order: [] };
}

export function activeId<Id extends string>(
  session: WindowSession<Id>,
): Id | null {
  for (let i = session.order.length - 1; i >= 0; i--) {
    const id = session.order[i];
    if (!session.windows[id]?.minimized) return id;
  }
  return null;
}

function bringForward<Id extends string>(session: WindowSession<Id>, id: Id) {
  if (session.order.at(-1) === id) return session;
  return {
    ...session,
    order: [...session.order.filter((other) => other !== id), id],
  };
}

function update<Id extends string>(
  session: WindowSession<Id>,
  id: Id,
  record: WindowRecord,
) {
  return { ...session, windows: { ...session.windows, [id]: record } };
}

export function transition<Id extends string>(
  session: WindowSession<Id>,
  action: WindowAction<Id>,
): WindowSession<Id> {
  if (action.type === "reflow") {
    let windows = session.windows;
    for (const id of session.order) {
      const record = windows[id]!;
      // A maximized frame follows the workspace independently. Preserve its
      // saved floating rectangle until restore, when current bounds are known.
      if (record.maximized) continue;
      const rect = clampRect(record.normalRect, action.bounds, record.minSize);
      if (equalRects(rect, record.normalRect)) continue;
      if (windows === session.windows) windows = { ...windows };
      windows[id] = { ...record, normalRect: rect };
    }
    return windows === session.windows ? session : { ...session, windows };
  }

  const { id } = action;
  const record = session.windows[id];
  if (action.type === "launch") {
    const front = bringForward(session, id);
    if (record && !record.minimized) return front;
    return update(
      front,
      id,
      record
        ? { ...record, minimized: false }
        : {
            normalRect: initialRect(
              action.defaultSize,
              action.bounds,
              action.minSize,
              session.order.length,
            ),
            minSize: action.minSize,
            maximized: false,
            minimized: false,
          },
    );
  }
  if (!record) return session;
  switch (action.type) {
    case "focus":
      return record.minimized ? session : bringForward(session, id);
    case "minimize":
      return record.minimized
        ? session
        : update(session, id, { ...record, minimized: true });
    case "toggleMaximize":
      return record.minimized
        ? session
        : update(bringForward(session, id), id, {
            ...record,
            maximized: !record.maximized,
            normalRect: record.maximized
              ? clampRect(record.normalRect, action.bounds, record.minSize)
              : record.normalRect,
          });
    case "geometry": {
      if (record.minimized || record.maximized) return session;
      const rect = clampRect(action.rect, action.bounds, record.minSize);
      return equalRects(rect, record.normalRect)
        ? session
        : update(session, id, { ...record, normalRect: rect });
    }
    case "close": {
      const windows = { ...session.windows };
      delete windows[id];
      return { windows, order: session.order.filter((other) => other !== id) };
    }
  }
}
