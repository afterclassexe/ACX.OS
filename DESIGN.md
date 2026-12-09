# ACX.OS visual identity

Copper Ridge is an original engraved landscape. Closely spaced contour lines describe overlapping mountain folds under a horizontally cut copper sun. The sculptural folds reference the monochrome material study, the low horizon and quiet desktop draw from the landscape reference, and the fine linework borrows the visual precision of technical drawings. The orange signature and personal copy come from ACX’s supplied identity.

## Workspace composition

The status bar holds a geometric ACX mark, the current workspace, local date and time, and an Apps button. “Built After Class.” anchors the open area on the left. A narrow bank of labeled shortcuts on the right leaves the ridge visible through the center. The bottom strip gives the running app and the launcher a stable location; the open-app count reflects session state. About.exe uses the same palette and puts the supplied identity and profile link in reading order.

At 760 CSS pixels and below the app fills the usable workspace and the launcher becomes a bottom sheet. At 720 pixels and below the artwork sits lower, shortcuts become a touch row, and the dock retains its position below the workspace. Covered desktop controls are hidden during compact app use. The clock retains local time as optional date text drops away. Safe-area insets protect controls near device edges.

## Tokens

| Role                           | Value or rule                                                                                                                                            |
| ------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Desktop and secondary surfaces | #05070D and #0D1118                                                                                                                                      |
| Window and elevated chrome     | #121723 and #171D2A                                                                                                                                      |
| Dividers                       | #2A3140, usually one pixel                                                                                                                               |
| Signature and interaction      | #E85A24, hover #FF6A2B, burnt copper #B94A1E                                                                                                             |
| Complementary information      | #4A7DFF reserved for secondary information                                                                                                               |
| Text                           | #F3F5F7 primary, #9AA4B2 secondary                                                                                                                       |
| Keyboard focus                 | #FFC194, two-pixel outline with separation from the control                                                                                              |
| Type                           | Locally packaged Geist Variable for interface and headings; JetBrains Mono Variable for time, app labels and system information                          |
| Scale                          | Four-pixel spacing unit, compact control gaps, larger uninterrupted reading space; responsive display type and stable body sizes                         |
| Edges and depth                | Eight-pixel base radius, modestly larger dock and launcher corners, one dark elevated shadow                                                             |
| Layers                         | Wallpaper behind workspace, frames above shortcuts, native modal launcher on browser top layer                                                           |
| Motion                         | Semantic feedback, exit, entrance and spatial tokens. Wallpapers crossfade only on selection. Reduced motion applies the final presentation immediately. |

Active About has a filled dock item and an underline. The minimized item retains the running mark. A visible frame has a brighter edge. Planned launcher entries are plain labeled rows. Native buttons and links expose their purpose, and Escape dismisses the modal launcher. Compact window controls provide 44-pixel targets. Floating windows have a functional southeast resize handle. The title-bar Move or resize control offers numerical positioning and sizing. Compact windows fill the usable workspace.

Computed color-pair ratios are 16.39:1 for primary text on the window, 6.69:1 for muted text on the elevated surface and 10.68:1 for focus on that surface. Check text over the wallpaper visually at each composition and repeat these checks after changing artwork or palette.

The shipped WebP renders once in CSS. The source in `scripts/wallpaper.py` recreates it with Pillow; this optional art tool is independent of the frontend build.

## Portfolio windows

Project Explorer pairs a folder list with a reading pane and a real desktop preview. Optional project fields occupy space only when supplied. Skill Registry uses category navigation and definition lists to separate technologies used in projects from Agent Skills and custom agents available in the development workflow. Both layouts adapt to the width of their own window. In a narrow window the navigation moves above the content.

Terminal pairs a scrollable monospace transcript with a persistent command line. A completion button and keyboard history work alongside native form submission. Contact presents the approved profile as one clearly labeled external action. All applications inherit the desktop frame, focus indicator and reduced-motion behavior.

## System utilities

GitHub Monitor uses a compact profile header and a repository list. Language, stars, forks and update date sit beside the repository they describe. Loading, stale data and retry eligibility appear inside the window. Search and sort apply to loaded repositories.

Settings groups native radio controls by wallpaper, accent and motion. The wallpaper previews use the same local artwork as the workspace. Copper Ridge is the default, alongside the original Tidal Atlas contour study and Lunar Trace orbital engraving. The three accent palettes provide coordinated interactive and focus colors. The ACX mark and the Copper Ridge image retain their original brand colors. The supported appearance is dark. System feedback uses one dismissible, non-blocking notice above the dock.

## Motion

The desktop uses motion to identify the destination of a window or the result of an action. Feedback is localized to the affected surface. Terminal output and API responses appear immediately. Project and toolkit selections change their active-row treatment, while wallpaper and accent choices update the workspace without animating its layout.

| Token               | Duration | Use                                                                |
| ------------------- | -------- | ------------------------------------------------------------------ |
| --duration-feedback | 80 ms    | Shortcut and dock press/hover feedback                             |
| --duration-exit     | 150 ms   | Close, dismissal, focus and selection color                        |
| --duration-enter    | 250 ms   | Window and launcher entrance, notification arrival, compact switch |
| --duration-spatial  | 350 ms   | Dock travel, geometry change and wallpaper crossfade               |

Spatial and entrance effects use cubic-bezier(.22, 1, .36, 1). The launcher scales subtly from its dock edge on desktop and lifts into place as a compact sheet. The 1.73-second startup fills the viewport with obsidian and centers the existing ACX mark, wordmark, and tagline. A linear orange rule tracks the intro. At 1.48 seconds the whole surface begins its 250 ms fade to the prepared desktop and selected wallpaper. Skip and Escape dismiss it immediately. Reduced motion skips startup, travel and decorative fades. No perpetual animation runs on the idle desktop.

An interrupted surface picks up at its visible position and opacity. On desktop the launcher scales from the lower edge aligned with the launcher button. The compact sheet lifts from the bottom center. Hover lift travels two pixels and uses the same feedback duration on return. A replacement status message updates its text while the notice stays in place.

## Motion audit and reproduction

| Reproduce                                                                          | Phase 6 observation and cause                                                                                                                                                 | Phase 7 refinement and verification                                                                                                                             |
| ---------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Trigger maximize during launch, reverse it, or reveal a partially minimized window | The next animation used a committed rectangle or dock endpoint. At the launch-to-maximize handoff the painted top jumped from 148.52 to 146 pixels in the regression fixture. | Sample the painted box before the DOM commit. Compare all four rectangle coordinates and opacity across nine successive handoffs.                               |
| Press Escape during launcher entrance, then immediately reopen                     | Canceling first discarded the partial transform and opacity. The desktop launcher also scaled around its CSS center.                                                          | Sample before cancellation and retarget from the departing copy. Measure the dock origin. Check the first frame of both reversals and count accessible dialogs. |
| Open the launcher by pointer in WebKit, then press Escape                          | WebKit left the trigger inactive because the pointer click did not focus it before the modal opened.                                                                          | Focus the invoker before opening. Check native focus restoration after pointer, keyboard and simulated touch input.                                             |
| Select Tidal Atlas, then Lunar Trace before the first decode resolves              | The previous selection became the outgoing image even when it had never painted. Interrupting an active fade also replaced the existing mixture.                              | Keep painting until the latest decode succeeds. Control decode order and compare the outgoing mixture before and after retargeting.                             |
| Replace a partly visible notice, or issue the same notice twice                    | A different string restarted the entire entrance. An identical string produced no new live-region text mutation.                                                              | Animate on visibility changes and replace the message node for each announcement. Inspect opacity, text, focus and inert exit copies.                           |
| Hover a dock icon or shortcut and move away                                        | The translate transition was declared only under hover. Later color rules also displaced shortcut transform feedback.                                                         | Keep both movement properties on the resting selector. Keep the existing two-pixel lift and 80 ms feedback time.                                                |

Restoring a minimized window from the dock exposed a second WebKit focus case. After closing that window, the last clicked dock button should regain focus. Passing the button as the launch origin preserves that keyboard return path. The geometry-controls regression follows this sequence through maximize, minimize, reveal, restore and close.

When device reduction is enabled during an accent change, Chromium can keep interpolating a running CSS color transition after its motion rule stops matching. The reduced-motion selector explicitly disables transition properties on elements and pseudo-elements. The accent regression now verifies that the running transition disappears and the selected color is immediately final.
