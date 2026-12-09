# ACX.OS architecture

ACX.OS is a static React and TypeScript portfolio. Vite packages the shell, locally hosted fonts, Tailwind and CSS custom properties. Copper Ridge and the desktop controls remain the entry point. The public catalog includes About.exe, Project Explorer, Terminal, Skill Registry, Contact, GitHub Monitor and System Settings.

## From launch to visible window

The shortcut, dock and launcher send the same typed app ID to the store’s `launch(id)` action. Terminal launch commands use the same launch path. The store resolves a runnable registry entry, supplies its default size, minimum size and the measured desktop bounds, and applies a pure transition. The workspace renders a frame with a stable app key and the registry’s module-level lazy component. Loading and module-error feedback stay inside the frame.

| Module                             | Responsibility                                                                                                                                  |
| ---------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/registry/apps.ts`             | Typed app IDs, labels, icons, availability, lazy components and window size policies.                                                           |
| `src/windows/engine.ts`            | Window records, stacking and lifecycle transitions. Takes plain data and returns a session.                                                     |
| `src/windows/geometry.ts`          | Initial placement, movement, anchored resizing and boundary calculations in workspace-relative CSS pixels.                                      |
| `src/state/desktopStore.ts`        | Adapts shell commands to the engine, retains the last wide work area and publishes state to narrow Zustand selectors.                           |
| `src/windows/WorkspaceWindows.tsx` | Observes the workspace size, hosts independent apps, tracks launch origins and transfers DOM focus after a requested launch, close or minimize. |
| `src/windows/WindowFrame.tsx`      | Presents the title bar, content, resize handle and numeric geometry controls. Pointer interaction and keyboard focus can raise the frame.       |
| `src/windows/useWindowGesture.ts`  | Captures a deliberate pointer gesture, previews updates locally and commits one final rectangle.                                                |
| `src/desktop/DockApps.tsx`         | Presents a pinned About shortcut and running apps with their current state; offers the compact app switcher.                                    |

## Session invariants

One app ID identifies one running record. Each record stores its normal rectangle, minimum size and separate minimized and maximized flags. The order array contains each running ID once, back to front. The last non-minimized ID is the active window. Z-index follows array position while the DOM stays in stable registry order. Relaunching reveals a minimized record and raises it. Closing removes its record and unmounts its content. Reload starts a fresh session.

Pure transitions allow a unit test to replay a launch, resize, maximize, minimize and restore sequence with explicit bounds. Engine and geometry modules have no dependency on React, Zustand or browser globals. Unaffected records retain their references so a frame subscribed to its own record can skip unrelated updates.

## Geometry, input and focus

The workspace excludes the status bar and dock. New windows open near its center with a small cascade offset. Width and height are fitted first, then position is clamped so the entire frame stays reachable. A workspace smaller than an app minimum takes precedence. The southeast resize handle anchors the opposite corner. Maximized frames fill current bounds, retaining their saved normal rectangle until restore. Restore clamps to the dimensions available at that time.

Only the title handle starts a move. Captured pointer events use the start rectangle and pointer displacement, so slow and fast input follow the same constraints. Each animation frame applies the latest local preview. Release commits final geometry. Pointer cancellation, capture loss, changed workspace bounds or loss of the floating presentation discards the preview. A single ResizeObserver measures the workspace independently of pointer movement.

The Move or resize control exposes position and size fields with an Apply button for pointer, touch and keyboard users. Application windows are named nonmodal regions. Launch focuses the title. Minimizing or closing hands focus to the next visible window, then to a reachable launch origin or launcher when the desktop is empty. The app launcher alone uses native modal behavior.

## Compact continuity and content lifetime

At 760 CSS pixels and below the active app fills the workspace. Other running apps remain mounted and hidden. An ordinary minimized frame uses the same hidden behavior, excluding it from tab order and the accessibility tree. The dock switches or reveals running apps. Returning to wide mode reuses the floating layout and clamps it to the available space. An app first opened in compact mode uses a 1024 × 640 virtual desktop for its initial floating placement until the first wide measurement.

The development fixture has a local controlled draft field. In development, opening `/?fixtures=1` adds it to the launcher for multi-window verification. Its lazy import is behind Vite’s development flag and is removed from the production bundle. About.exe reads only reviewed personal content.

## Portfolio applications

The app host lazy-loads each runnable registry entry into an existing window frame. Project selection, toolkit category, Terminal input, output and history live in their respective app components. Minimizing or switching compact apps retains them. Closing ends that session. The desktop store handles window lifecycle only.

Reviewed content lives in `src/content/`. The profile supplies About, Contact and Terminal identity. The project collection supplies approved descriptions, technology lists and optional decisions, screenshot metadata and links. The ACX.OS image is derived from the actual desktop browser capture. Toolkit categories separate project practice from workflow tools. Public contact entries reference the profile's GitHub URL.

The Terminal parser accepts a command name and whitespace-separated arguments. Predefined handlers return text and optional launch, clear or trusted profile-link actions. The launcher, dock and Terminal all consult the same available app catalog. Run `help` for commands or `ls` for runnable IDs. Terminal history stays in memory.

To publish a supplied resume, add the real document at `src/content/assets/resume.pdf` and rebuild. The build resolves its asset URL, enables its registry entry and loads the PDF viewer on demand. An independent open link and download link remain available alongside the embedded viewer. A missing asset leaves the entry out of every launch surface.

## GitHub Monitor

The monitor hook depends on the GitHubData interface in src/integrations/github/model.ts. The browser adapter supplies normalized profile and repository-page models. A future server adapter can implement the same two methods. The public profile request supplies identity and counts; the repository collection supplies language, description, stars, forks and update time in one response per page. Recent activity is represented by the repository update dates. Project Explorer remains an independent editorial collection.

The adapter uses public, credential-free requests. It reads the profile and then the first repository page (30 entries, sorted by update time). Each extra page requires the visitor to select Load more. The adapter follows the GitHub API next link. Sorting and filtering operate over loaded pages. A successful full refresh restarts pagination at the first page.

Successful responses are cached in memory for five minutes per resource URL. Manual refresh bypasses freshness. Concurrent consumers share pending requests. The last consumer leaving cancels an unfinished request. Minimize, close and compact app switching release the Monitor’s interest. Cached values retain their original timestamp when a refresh fails. Request-limit responses honor Retry-After and the applicable reset timestamp; a secondary-limit response without timing headers waits at least one minute. A timer enables eligible manual retries. There is no background polling.

Official references: [public profile](https://docs.github.com/en/rest/users/users#get-a-user), [public repositories](https://docs.github.com/en/rest/repos/repos#list-repositories-for-a-user), [pagination](https://docs.github.com/en/rest/using-the-rest-api/using-pagination-in-the-rest-api), [rate limits](https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api).

## Browser preferences and feedback

The typed preferences module owns wallpaper, accent and motion IDs. A dedicated Zustand store updates the current session before attempting persistence. Its storage adapter reads and writes a version-1 record under acx.os.preferences. Validation repairs invalid fields individually. An unknown version, unreadable JSON or inaccessible storage starts with defaults. Reset removes that key only.

Before the first React render, the entry module applies the wallpaper URL, accent palette and focus/motion tokens. A media-query listener tracks changes to the operating system’s reduced-motion setting. Effective reduction is the logical OR of the device setting and the visitor’s explicit reduction. Asset choices are bundled locally. The window session, Terminal input, project selection and GitHub cache remain in memory.

A single polite status region displays a dismissible system notice for manual refresh success, reset or a failed preference write. Request failures and retry controls remain inside GitHub Monitor.

## Running and verifying

Use `npm ci` and `npm run dev` for development. `npm run build` produces the static deployment in `dist/`. Run `npm run typecheck` and `npm run format:check` for static checks.

- `npm run test:unit` runs Vitest against the engine and geometry in Node.
- `npm run test:e2e` runs Chromium against the desktop at wide, tablet and compact sizes. Install its browser with `npx playwright install chromium` or supply a Chromium executable through `ACX_BROWSER_PATH`.
- `npm test` runs both suites. Browser tests also refresh the desktop, tablet, compact and About captures under `docs/previews/`.

## Motion and lifecycle

The window engine commits an intent immediately. A frame-local React presentation component samples the painted rectangle, opacity and stacking order in getSnapshotBeforeUpdate, before React hides, removes or resizes the old surface. After the commit it maps the new surface onto that snapshot. An interrupted exit can supply the snapshot for a reveal. Outer geometry remains authoritative for layout and gesture constraints. Maximize and restore map the new rectangle onto the previous one and interpolate the transform to its resting position. Minimize uses the live dock target when visible. Close immediately unmounts the app. A title-only, inert, accessibility-hidden shell can finish its exit without retaining app resources.

The shared animation runner reads semantic CSS timing tokens and owns a set of active Web Animations. Finish, cancellation and unmount release the same resources once. Resizing cancels obsolete viewport-relative motion. A pointer press on a manipulation handle cancels frame motion before pointer capture. Changing the resolved preference to reduced cancels active effects, ends startup and removes pending wallpaper layers. Compact switching reuses the mounted app and only animates its newly visible presentation.

Startup and Desktop mount as siblings in the same render. A native modal dialog covers the viewport while the desktop initializes with its saved theme. Its opaque background fades away when the intro line finishes. Native modality isolates the desktop controls until dismissal. Skip and Escape close immediately and focus Apps. Natural completion releases the dialog, and a bounded timer also releases it if animation events are suppressed. Device or stored reduced motion bypasses the intro. A sessionStorage marker suppresses same-tab replay, an initial history-entry marker distinguishes an opener-created tab with copied storage, and a memory flag covers remounts when storage is unavailable.

Wallpaper has its own last-painted image. A new selection can decode while the current fade continues. Only the current request may install a decoded image. At that handoff the overlay captures the visible proportions of the bundled artworks, then fades over the newly decoded base. A blend uses at most one temporary layer per artwork. Completion, reduced motion and unmount release those layers. The compact mask applies once to the combined scene.

Launcher and notification exits release their real interactive content immediately. A temporary inert visual copy is discarded on finish, interruption or renewed presentation. The native launcher dialog owns modality and restores the explicitly focused invoker. Desktop shortcuts and dock buttons pass their actual event target to window launch so returning focus also works in browsers that leave pointer-activated buttons unfocused. Launcher and notice exits sample transform and opacity before canceling entrance. Reopening can sample the single departing copy. A notice replacement updates the existing polite region in place. Each notification has a sequence number so an identical message also produces a fresh live-region mutation.

## Reproducing the Phase 7 checks

Run `npm test` for unit and Chromium regression coverage. To exercise Firefox and Playwright WebKit, install their Playwright browser builds, set `ACX_CROSS_BROWSER=1`, and run `npx playwright test tests/motion.spec.ts tests/motion-polish.spec.ts tests/window-motion.spec.ts tests/windows.spec.ts`. This matrix uses port 4185. The default suite uses 4173. Browser-specific executable overrides apply to Chromium.

The reversal tests pause the active Web Animation at a known time and compare its painted presentation with the first frame of the replacement. The wallpaper test controls local image decode completion order. The notification test observes both the live-region mutation and the existing surface opacity. The touch cases exercise tablet and compact viewports with Playwright touch input.

## Phase 7 production profile

Headless Chromium 149 on Windows ran the production bundle with three applications mounted. Frame intervals came from requestAnimationFrame timestamps. Chromium DevTools Protocol supplied layout and style counters and the simulated 4× CPU slowdown. Video recording was disabled during sampling. The figures describe main-thread callback intervals in these runs.

| Interaction                          | Native p95 | Simulated 4× CPU p95 | Simulated 4× CPU maximum |
| ------------------------------------ | ---------- | -------------------- | ------------------------ |
| Desktop drag and resize              | 16.7 ms    | 16.8 ms              | 133.3 ms                 |
| Four maximize/restore pairs          | 16.7 ms    | 16.8 ms              | 33.4 ms                  |
| Four rapid desktop wallpaper changes | 16.7 ms    | 50 ms                | 116.6 ms                 |
| Seven compact app switches           | 16.7 ms    | 50 ms                | 149.9 ms                 |
| Rapid compact wallpaper changes      | 16.7 ms    | 33.4 ms              | 133.3 ms                 |

The throttled compact-switch run accumulated 80.8 ms of layout and 500.8 ms of style work over 149 samples. Every run settled with zero active animations and zero remaining window exit shells. The release check should repeat compact switching and wallpaper changes on a physical lower-powered phone, verify pointer handoff in shipping Safari, and listen to repeated status messages with VoiceOver or NVDA.
