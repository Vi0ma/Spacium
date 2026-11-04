# Fullscreen Studio

Click **Fullscreen** in the Studio toolbar, or press **Alt+Shift+F**. SPACIUM requests native browser fullscreen on the entire Studio root. The browser's tabs/address bar and outer application navigation disappear where supported. The complete editor remains visible:

- **Left:** Objects, Library, Furniture, Shapes, Scene Explorer and search. Catalog content and object lists scroll independently; library tabs stay available.
- **Center:** the existing 3D canvas, or Top/Split View, filling the space between the sidebars.
- **Right:** the same Object Properties inspector, following the selected instance and scrolling independently.
- **Top:** the full existing editor toolbar, rendering quality, history, Move/Rotate, view controls, Snap/Options, display tools and Exit Fullscreen. Project Save and Optimize controls remain available above it.

Nothing auto-hides. Clean View is optional and initially off; it only changes grid/overlay presentation and never hides the sidebars or toolbar.

Open **Furniture**, find a real model and drag its card into the center scene. A valid placement preview must appear before releasing. Select the placed mesh or its Scene Explorer row, use the existing movement/rotation controls, edit its name, reference, description or transform in Object Properties, then click **Save project**. The existing validation and permissions apply. Ctrl+S / Cmd+S also uses the existing save path while fullscreen.

Press **Escape**, click **Exit Fullscreen**, or use **Alt+Shift+F** to return to normal Studio. Selection, unsaved edits, Undo/Redo, camera pose, active tab and library/search state remain. Entry/exit never implicitly saves. The same scene, camera and loaded GLB resources are reused.

Furniture preview and import dialogs are already rendered inline beneath the Studio root. They remain inside the native fullscreen element. Native select menus and existing Options menus stay accessible; no separate portal or second editor is introduced.

If the Fullscreen API is unsupported or denied, the same full editor expands in-page. Both panels and the toolbar remain visible, and a fallback label explains that browser chrome cannot be hidden. Desktop layouts at 800, 1000 and 1536 CSS pixels were checked for panel visibility and editor overflow. Optional panel resizing/collapsing is not part of this correction.

Run `node scripts/validate-fullscreen.mjs --headed` (or `node scripts/validate-fullscreen-workspace.mjs --headed`) for real native Chrome acceptance. Existing ignored furniture acceptance fixtures are required. Results and genuine screenshots are written to `.local/fullscreen-correction`.

See [correction verification](verification-fullscreen-correction.md) for screenshots, regression results, preservation checks and checkpoints. This behavior supersedes the earlier viewport-only immersive layout.
