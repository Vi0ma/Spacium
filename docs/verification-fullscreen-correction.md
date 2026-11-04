# Full Studio fullscreen correction verification

The correction is complete and SPACIUM is running at http://127.0.0.1:5173. Native fullscreen now keeps the **left library and Scene Explorer sidebar, center editor, right Object Properties sidebar, complete top toolbar and Save controls visible by default**. No edge reveal or auto-hiding is required. This supersedes the earlier viewport-only immersive behavior.

## Root cause and focused changes

The previous native target, `.studio-workspace`, already contained the two sidebars. Its `.studio-immersive` CSS explicitly hid them and most toolbar groups; the fullscreen hook also hid tools on pointer movement. The Save/header/Space Builder controls sat outside that target.

The corrected native target is the outer **`.studio` root**, containing the entire editing workspace and existing inline dialogs. Its fullscreen layout is a bounded three-column CSS grid under a permanently visible toolbar. CSS `display: contents` flattens only the existing center layout wrapper; it does not move/remount the React scene. Left tabs remain available above independently scrolling catalog/object-list content. Object Properties scrolls independently. The center canvas uses all remaining width and height. Outer application navigation remains outside native fullscreen and behind the in-page fallback.

Only four application files changed: `Studio.tsx`, `useStudioImmersion.ts`, `ImmersiveActions.tsx` and `fullscreen.css`. The pointer/edge-reveal handlers and floating-inspector gating were removed. The same ordinary right inspector follows selection. Existing header Save/Optimize, rendering quality, history, Move/Rotate, Perspective/Top/Split, Snap/Options and display tools remain accessible. Optional Clean View is initially **off** and never hides panels or the toolbar.

The existing `FullscreenSession` lifecycle controller is reused unchanged. Escape/Exit/Alt+Shift+F restore the previous layout and focus; entry/exit never saves. Body scroll locking and inert state apply only outside the complete Studio root. There is no new drag system, portal architecture, editor store or scene.

Furniture preview/import dialogs are already inline descendants of FurnitureCatalog; no application `document.body` portals needed relocation. Their containment inside the actual `document.fullscreenElement`, visibility, real GLB loading and interactive controls were checked. Drei interaction labels remain under the existing canvas DOM.

## Executed tests

| Verification | Result |
|---|---|
| Frontend unit tests | **127 passed**, including the 7 existing fullscreen lifecycle tests |
| Backend regression | **142 passed**, zero failures/errors/skips |
| TypeScript and Vite build | **Passed**; existing large Three.js chunk warning remains |
| Corrected native fullscreen browser journey | **8 grouped checks passed**, zero browser errors |
| Existing 360° rotation browser suite | **10 checks passed** |
| Existing editor browser suite | **9 checks passed** |
| Database preservation | **Zero changed/missing original rows**, 8 tables checked |
| Original asset preservation | **70 files byte-identical** to the fresh backup |

Acceptance ran in **headed installed Chrome with real native browser fullscreen**, using a duplicate of an existing furnished Custom Space. The source room was not edited. Its genuine GLB furniture includes an imported chair, another chair instance, a desk and a plant. A real bundled **Arm Chair 01** was then dragged from the fullscreen Furniture Library into the actual perspective canvas using native mouse drag events, with a valid-placement preview before release. No synthetic cube or programmatic project-state injection was used.

The complete user journey passed: both normal panels visible; native fullscreen active on the complete root; all three editor regions and permanent toolbar visible; thumbnail loading and category filtering; real furniture preview; real-file import preview and cancellation; rendering-quality and Snap/Options controls; native catalog drag/drop; real-mesh selection; the unchanged circular Y gizmo; numeric **37°** entry and existing +90° button/undo; direct mesh dragging; name/reference/description edits; Undo/Redo; authoritative Save; Top/Split/Perspective switching; Scene Explorer search/selection; Escape and re-entry retaining unsaved edits, selection and history; refresh/reopen retaining the saved object array; native entry from Top/Split; unsupported/denied fallback retaining both panels; and Viewer restrictions on dragging/edit controls, inspector fields, import, keyboard edits and saving.

The added chair is persisted as UUID `0f820297-ec28-40be-b70e-7cf6cd9033af`, source asset `20115448-1873-580c-8713-85239e139e05`, yaw **37°**, reference **FULLSCREEN-CHAIR**. Acceptance room: `/studio/ab6542e6-c63b-4ea6-876c-15605bf179e2` in the existing furniture acceptance workspace. Its local ignored credentials remain in `.local/m51/account.json`; this report does not publish them.

The main camera/renderer identities and non-default camera pose/target/zoom survive entry/exit and view changes. Pointer mapping was verified through native 3D drops, real mesh clicks and direct dragging. Entry makes zero new model requests; exiting/re-entering likewise makes zero unexpected GLB requests. Opening a different asset preview/import preview or deliberately refreshing may load those requested resources. Existing preview canvases retain their existing behavior; fullscreen creates no additional Studio renderer.

Fallback layouts at **800, 1000 and 1536 CSS pixels** were checked for both sidebars, a usable center, independent scrolling and absence of editor overflow. Sidebar resizing/collapsing was optional and is not introduced. Native high-resolution rendering retains the existing adaptive DPR, cache, worker, LOD and budget policies; no universal FPS claim is made.

[Machine-readable summary](../.local/fullscreen-correction/verification-summary.json) · [Native acceptance](../.local/fullscreen-correction/results.json) · [Rotation regression](../.local/fullscreen-correction/rotation-regression.json) · [Editor regression](../.local/fullscreen-correction/editor-regression.json)

## Genuine screenshots

- [Normal Studio](../.local/fullscreen-correction/normal-studio.png)
- [Native fullscreen showing both sidebars and the complete toolbar](../.local/fullscreen-correction/fullscreen-complete-studio.png)
- [Real chair being dragged from Furniture Library into the 3D scene](../.local/fullscreen-correction/fullscreen-real-chair-drag-drop.png)
- [Selected chair and the existing Object Properties panel](../.local/fullscreen-correction/fullscreen-selected-chair-properties.png)
- [Existing 360° rotation gizmo active in the full editor](../.local/fullscreen-correction/fullscreen-existing-rotation-gizmo.png)
- [Edited chair properties](../.local/fullscreen-correction/fullscreen-edited-chair.png)
- [Fullscreen furniture preview](../.local/fullscreen-correction/fullscreen-furniture-preview.png)
- [Fullscreen real GLB import dialog](../.local/fullscreen-correction/fullscreen-import-dialog.png)
- [Snap Options and dropdown controls](../.local/fullscreen-correction/fullscreen-dropdown-options.png)
- [Fullscreen Split workspace](../.local/fullscreen-correction/fullscreen-split-workspace.png)
- [Normal layout restored](../.local/fullscreen-correction/restored-normal-studio.png)
- [Complete fallback when unsupported](../.local/fullscreen-correction/fallback-complete-unsupported.png)
- [Complete fallback when denied](../.local/fullscreen-correction/fallback-complete-denied.png)

## Checkpoints and safety

- Pre-correction source: `.local\checkpoints\pre-m54-correction-source.zip`, **274** files read back and hash-verified. SHA-256 `4a71be998174d51628434bd1d2bd00965c28229d239242acccfbcca5544b50a0`. [Metadata](../.local/fullscreen-correction/source-checkpoint.json), [manifest](../.local/fullscreen-correction/source-manifest.json), [four-file application diff](../.local/fullscreen-correction/changes.patch).
- Fresh PostgreSQL backup: `.local/backups/post-m51-20261031230908.dump`; SHA-256 `4496AB2E9F11D715CFFB6AE4EA3ACC75EC1CC8F7D767C6BEC1958B9FEA05E217`. Successfully restored into separate database `spacium_m51_final_20261031230908`, with all **7** protected tables retaining forced RLS.
- Asset archive: `.local/backups/post-m51-assets-20261031230908.zip`; SHA-256 `0316AAE5DBC44B364637E1613D16930FD03B6AA8977E132758FEF064A2A98E23`. Restore and final byte verification passed for all **70** files. [Backup metadata](../.local/fullscreen-correction/pre-backup.json).
- Original project, library, shape-template, user, organization, membership, furniture-asset and audit rows all remain unchanged. Tests add isolated duplicate projects and Viewer fixtures. [Row comparison](../.local/fullscreen-correction/original-data-verification.json).
- **Every backend file and every frontend file outside the four listed UI files is byte-identical to the checkpoint.** This includes the rotation model/gizmo/inspector, Viewport/Top View, all pointer/drop handlers, geometry validation, optimizer-related code, editor store/history and adaptive furniture resources. No GLB bytes, transforms, geometry rules or optimization algorithms were modified.
- The protected primary `.git` was not reset or deleted; no Git write commands were used. Source files were already untracked at baseline, so checkpoints are verified archives rather than commits.
- Final source archive: `.local/checkpoints/m54-full-workspace-source.zip`. Its hash/file count are recorded in [final checkpoint metadata](../.local/fullscreen-correction/final-checkpoint.json). Secrets, caches, build outputs and `.git` are excluded.

## Exact manual test

1. Open http://127.0.0.1:5173 and open a furnished Custom Space.
2. Click **Fullscreen**. Confirm browser tabs/address bar and outer application navigation disappear. The left tabs, center canvas, right inspector, full top toolbar and Save controls must remain visible without moving to an edge.
3. Open **Furniture**, search/filter for a chair, and drag its real model card into an empty floor area. Release only when the valid placement preview appears.
4. Select the placed mesh or its Scene Explorer row. Choose **Rotate**, drag the existing circular Y gizmo, then enter **37** under Rotation Y and press Enter. Try the existing rotation buttons.
5. Choose **Direct Drag** and move the chair. Edit its name, reference and description in the same right panel. Use Undo and Redo. Save only after geometry checks pass.
6. Try the rendering-quality selector, Snap/Options, 2D and Split View. Open a furniture preview or Import 3D Model dialog; both should remain visible inside fullscreen.
7. Make an unsaved edit, press **Escape**, then re-enter fullscreen. Verify the selection, active tab, search, camera and edit remain. Save, refresh and reopen to check persistence.

Run `node scripts/validate-fullscreen.mjs --headed` or `node scripts/validate-fullscreen-workspace.mjs --headed` to repeat acceptance with the existing local fixtures. Normal regression commands remain `node scripts/validate-rotation.mjs` and `node scripts/validate-editor-4c.mjs --top --tools --history`.

Native fullscreen is subject to browser/user-activation policy. The in-page fallback cannot remove browser tabs/address bar, but it retains the complete editor. Desktop panel widths are responsive, not user-resizable. Browser-owned fullscreen safety messages may appear temporarily.
