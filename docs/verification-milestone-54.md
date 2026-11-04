# Milestone 5.4 verification

**Historical report:** the viewport-only immersive layout described here was superseded by the [full Studio fullscreen correction](verification-fullscreen-correction.md). The current fullscreen keeps both sidebars and the complete toolbar visible; see [current usage](fullscreen-studio.md).

SPACIUM is running at http://127.0.0.1:5173. Immersive fullscreen is a focused UI extension of the existing Studio, verified on 31 October 2026. The existing 360° rotation implementation was preserved.

## Implemented behavior

- A visible **Fullscreen** button in the normal Studio toolbar requests `requestFullscreen({navigationUI: 'hide'})` on the existing workspace. Native `fullscreenchange` and `fullscreenerror` events, Escape, rejection, unsupported browsers, delayed cancelled requests and component cleanup are handled.
- Native fullscreen shows the existing room across the screen. Navigation, breadcrumbs, project header, libraries, Scene Explorer, permanent inspector, captions and nonessential status panels are outside the fullscreen element or hidden. No second Studio scene or renderer is constructed.
- The existing toolbar becomes a temporary contextual overlay. Move to the **top 16 CSS pixels** or press **Alt+Shift+T** to reveal it. Tab also reveals keyboard-accessible tools when none are open. Moving back into the workspace hides pointer-revealed tools after 300 ms. Active drag transactions suppress reveal. Keyboard-revealed tools stay available until pointer interaction resumes.
- Move, the existing Rotate control, Undo/Redo and view switching reuse the same toolbar and handlers. Save uses the existing validation, permissions and mutation path. Ctrl+S / Cmd+S saves while immersive. Existing duplicate/delete/history shortcuts remain active for authorized users.
- **Object Inspector** opens the same existing inspector as a compact floating panel. It remains visible while typing; Close returns focus to the tools. Alt+Shift+I opens/closes it. Double-click inspection remains connected to the existing editor state.
- **Clean View** defaults on during immersion. It hides grid, axes, reference labels, measurements and nonessential alignment guides through presentation props. Original visual settings and measurement data remain intact for restoration. Furniture, structural geometry and zones keep their original visibility; the contextual toolbar explicitly reports zone visibility and any hidden object count.
- Both view panes stay mounted through view changes. The hidden 3D pane pauses its render loop in Top View. The existing canvas, camera, orbit target and loaded resources survive entry/exit and Perspective/Top/Split switching. R3F and ResizeObserver handle dimensions; stable camera options avoid a resize-triggered camera replacement.
- Escape or Exit restores normal layout and focus. Panels and local view settings remain mounted. Outside controls are inert during immersion, including fallback, and regain their previous inert/scroll-lock state on exit. Entry/exit never saves, reloads a project or edits history, geometry, UUIDs, angles or versions.
- Unsupported or denied API requests use the same workspace in a fixed in-page immersive fallback. The tools identify fallback explicitly. Viewer mode remains read-only.

## Executed verification

| Check | Result |
|---|---|
| Baseline frontend | 120 tests passed |
| Backend regression | 142 tests passed; zero failures, errors or skips |
| Final frontend | 127 tests passed, including 7 fullscreen lifecycle tests |
| TypeScript and Vite production build | Passed; existing large Three.js bundle warning remains |
| Headed Chrome fullscreen acceptance | 10 checks passed; zero browser errors |
| Existing rotation browser suite | 10 checks passed |
| Existing editor browser suite | 9 checks passed |
| Original data comparison | Zero missing or changed original rows across 8 tables |
| Original asset comparison | All 70 files byte-identical to the backup |

The real-browser run uses **headed installed Chrome**, native fullscreen, actual mouse input and a duplicate of an existing furnished Custom Space. It contains two instances of the genuine imported CC0 chair, a genuine desk and plant. The existing source project is not edited. The resulting acceptance project is `/studio/25f52177-ea08-4079-816c-2306d81c069f` in the local furniture acceptance workspace; its credentials stay in the existing ignored `.local/m51/account.json` fixture.

The journey verifies native `document.fullscreenElement`, full canvas bounds and matching aspect ratio; a previously orbited camera pose; unchanged main camera/renderer identities, orbit target and zoom; unchanged draft/selection/history; top-edge reveal and suppression during dragging; real GLB mesh selection; mouse translation and the unchanged Y rotation gizmo; undo/redo, duplicate/delete and saving; Top/Perspective round trips; a floating inspector that remains visible during input; Clean View without project mutations; Escape restoration with unsaved work; explicit save and refresh persistence; native entry from Split and Top; API rejection and unsupported fallback; and Viewer restrictions on buttons, keyboard actions, inspector fields and backend writes.

The initial three distinct furniture models load once. Entering, editing, switching views and exiting fullscreen produce **zero extra GLB requests**. Refresh intentionally reloads the page and resources; the post-refresh Split/Top fullscreen round trips again produce zero extra model requests. The native clean screenshot is **1925 × 1105 pixels**. No FPS or universal laptop speed claim is made. Existing adaptive rendering, DPR limits, variants, caches, workers and budgets remain unchanged.

[Verification summary](../.local/fullscreen/verification-summary.json) · [Fullscreen results](../.local/fullscreen/results.json) · [Rotation regression](../.local/fullscreen/rotation-regression.json) · [Editor regression](../.local/fullscreen/editor-regression.json)

## Real screenshots

- [Normal Studio before fullscreen](../.local/fullscreen/normal-studio.png)
- [Native fullscreen with only the room and furniture](../.local/fullscreen/native-fullscreen-clean.png)
- [Contextual editing tools](../.local/fullscreen/fullscreen-context-tools.png)
- [Existing rotation gizmo in fullscreen](../.local/fullscreen/fullscreen-existing-rotation.png)
- [Floating inspector during numeric input](../.local/fullscreen/fullscreen-floating-inspector.png)
- [Fullscreen Top View](../.local/fullscreen/fullscreen-top-view.png)
- [Fullscreen Split View](../.local/fullscreen/fullscreen-split-view.png)
- [Restored normal Studio](../.local/fullscreen/restored-normal-studio.png)
- [Unsupported API fallback](../.local/fullscreen/fallback-unsupported.png)
- [Denied API fallback](../.local/fullscreen/fallback-denied.png)
- [Read-only Viewer fullscreen](../.local/fullscreen/viewer-fullscreen.png)

## Preservation and checkpoints

The protected primary `.git` was not reset, deleted or changed by Git write commands. Application files were already untracked at baseline; the source checkpoints are verified archives rather than Git commits.

- Pre-change source: `.local\checkpoints\pre-m54-source.zip`. SHA-256: `29d3bc668b3a7a5874e65c0f17681c785057eb23aabe484b68290c68abb25fd5`. All **267** archived files were read back and hash-verified. [Checkpoint metadata](../.local/fullscreen/source-checkpoint.json), [source manifest](../.local/fullscreen/source-manifest.json), [existing-file review diff](../.local/fullscreen/changes.patch).
- Fresh PostgreSQL backup: `.local/backups/post-m51-20261031224711.dump`. SHA-256: `B5D7677F48CD892B86EDDE720D23D80F389DF61523790EC13D81737465705518`. Successfully restored into separate database `spacium_m51_final_20261031224711`; all **7** protected tables retained forced RLS.
- Asset archive: `.local/backups/post-m51-assets-20261031224711.zip`. SHA-256: `4751938EF07308DD12865C475009DCFF1EF2E73B08BD4F6E9E1DD5029FA8DA89`. Restore and final byte comparisons passed for **70** files. [Backup metadata](../.local/fullscreen/pre-backup.json).
- Final read-only database comparison covers projects, library items, shape templates, users, organizations, memberships, furniture assets and audit events. **Every original row is unchanged.** Test projects/accounts and audit records were added in isolated acceptance workspaces. [Data preservation](../.local/fullscreen/original-data-verification.json).
- All backend sources/assets/configuration and the protected frontend rotation, movement, history, geometry, inspector and adaptive modules listed in the summary remain byte-identical. The existing `Cargo` interaction implementation and Top View gesture implementation also match the checkpoint exactly. Changes to Viewport/Top View only concern presentation, render-loop visibility and camera configuration.
- Final source archive: `.local/checkpoints/m54-source.zip`. Its SHA-256 and verified file count are recorded in [final checkpoint metadata](../.local/fullscreen/final-checkpoint.json). Secrets, build outputs, caches and `.git` are excluded.

## Manual test

1. Open http://127.0.0.1:5173 and open a furnished Custom Space. Orbit and zoom to a convenient view. Make an unsaved edit if desired.
2. Click **Fullscreen** in the existing Studio toolbar, or press **Alt+Shift+F**. Confirm browser chrome and application panels disappear. The current camera and edits must remain intact.
3. Move to the very top edge to reveal tools, or press **Alt+Shift+T**. Move back to the scene to hide pointer-revealed tools. Tab provides keyboard access as well.
4. Select the real chair. Choose Direct Drag to move it, or Rotate to use the existing circular Y gizmo. Undo with Ctrl+Z; redo with Ctrl+Y or Ctrl+Shift+Z. Dragging near the top edge must not open the toolbar mid-gesture.
5. Open **Inspector** or press **Alt+Shift+I**. Enter an exact angle and press Enter, then close the panel. Confirm the panel stays open while typing.
6. Toggle **Clean View** off/on. Grid/overlays change, while furniture, structures, zones and physical validation remain intact. The zone button explicitly shows the existing visibility state.
7. Switch between 3D, 2D and Split. Return to 3D and confirm the camera and furniture are preserved. Click Save in the revealed tools or press Ctrl+S / Cmd+S.
8. Press Escape. Normal navigation and panels return. Unsaved work, selection and history remain. Save if needed, refresh and check the persisted positions and exact furniture angles.
9. Repeat entry from Top and Split. Viewers can navigate and inspect but cannot move, rotate, duplicate, delete or save.

To rerun browser acceptance locally: `node scripts/validate-fullscreen.mjs --headed`. It requires the existing furniture acceptance fixtures under `.local/m51` and `.local/rotation`; results/screenshots are written under `.local/fullscreen`.

## Known limitations

Native fullscreen depends on browser support, user activation and browser/embedding policies. The in-page fallback cannot remove browser tabs or the address bar; it does remove the application layout. Browsers may display their own temporary fullscreen safety message. Keyboard shortcut interception can depend on operating-system/browser bindings; the visible button, top-edge reveal and Tab remain alternatives. Fullscreen increases visible pixel area and does not guarantee a frame rate on every GPU. Ordinary camera inertia is retained rather than forcibly stopped; pose comparisons wait for it to settle.
