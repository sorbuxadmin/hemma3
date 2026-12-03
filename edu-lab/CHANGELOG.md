# LAB v0.7.1 – 2026-12-03

- Extract existing formula bank as EDU.formulaBank(bank,onOpen), returning dialog and button. Shell uses same API; existing lesson renderer, CSS, visuals, topics and knowledge unchanged. Browser regression pending. No LIVE changes.

# LAB v0.7 – 2026-12-02

- Anonymous in-memory Knowledge Engine, stable question and moment IDs, independent/supported/wrong/skipped evidence, provisional distinct-question levels. Header shows current moment status. No database or production changes. Syntax and aggregation tests passed; browser acceptance pending.

# LAB v0.6.1 – 2026-12-02

- Stack selector, shareable query links and history navigation. Unknown routes fall back to compare. Stack changes reset only affected panel. Syntax and route logic with test parser passed; native browser acceptance pending. No new content or database changes.

# LAB v0.6 – 2026-12-02

- Introduce Topic/Stack registry and stable IDs, with adapter to unchanged Learning Engine. Existing models identical after resolution. Multiple-stack lookup, duplicate rejection and missing-stack checks passed. LAB still displays first stack per topic; no selector, persistence or database changes. Browser acceptance pending.

# LAB v0.5.6 – 2026-12-02

- Extract algebra and geometry topic models into independent files. LAB retains composition and test harness; shared engine and visuals unchanged. All serialized topic models identical before/after; syntax checks passed. Browser loading acceptance pending. No new content or behavior.

# LAB v0.5.5 – 2026-12-02

- Cube surface area: one face, six-face planar net revealed in sequence, sum and group. Numeric net labels use actual face area. Reduced-motion static fallback. This is a staged net reveal, not continuous hinged 3D unfolding. Syntax/model checks passed; other lessons unchanged. Browser acceptance pending.

# LAB v0.5.4 – 2026-12-02

- Cube volume: base area, one-shot extrusion through height, final calculation. Static reduced-motion fallback. Remove looping water illustration. Symbolic and numeric lessons share model. Syntax/model checks passed; other lessons unchanged. Browser acceptance pending.

# LAB v0.5.3 – 2026-12-02

- Rectangle area: identify dimensions, one-shot base sweep across height, final area. Symbolic bank stays symbolic; numeric training uses actual dimensions and unit grid. Consistent blue base, orange height, green area. Reduced-motion static fallback. Syntax/model checks passed; other lessons unchanged. Browser acceptance pending. No production changes.

# LAB v0.5.2 – 2026-12-02

- Rectangle perimeter: one-shot two-second outline trace with moving point, static final outline, reduced-motion fallback. Three steps: trace, add sides, group and simplify. Shared symbolic and numeric lesson. Syntax/model checks passed; actual browser animation timing pending. Other bank lessons unchanged. No production changes.

# LAB v0.5.1.7 – 2026-12-02

- Algebra: neutral initial fraction factors, highlight applied balance operations, derive square expansion from labeled sides and four areas; include minus-square and conjugate identities as algebraic steps. Syntax and model checks passed; geometry model unchanged. Browser acceptance pending. No new animations or navigation changes.

# LAB v0.5.1.6 – 2026-12-02

- Replace incorrect fraction example with five correct steps: whole numerator, common factor, factor out, cancel, result. Semantic factor color and cancellation mark. JS syntax and model checks passed; browser acceptance pending. No layout or other lesson changes.

# LAB v0.5.1.5 – 2026-12-02

- Shared math typography; semantic instruction and fraction parts supported. Balance and square instruction color examples. Existing plain strings remain supported. Syntax checked; browser acceptance pending. iOS residual focus outline accepted in v0.5.1.4; low priority. No new lesson steps.

# LAB v0.5.1.4 – 2026-12-02

- Anchor formula dialog to top, remove redundant heading, active topic underline, constrain simulated mobile width, focus dialog on open and simplify backdrop click dismissal. Syntax checked; iPhone and keyboard acceptance pending.

# LAB v0.5.1.3 – 2026-12-02

- Formler: fokusmarkering på reglage vid tangentbordsnavigering, tryck utanför för att stänga, större tryckyta för krysset och fokus tillbaka till Formler-knappen. Gäller algebra och geometri.

# LAB v0.5.1.2 – 2026-12-02

- Formler: flat topic tabs, unframed centered example, dots/swipe/mouse/arrow navigation, no generic frame animation. Syntax checked; browser acceptance pending. Touchpad-specific gesture pending. Content unchanged.

# LAB v0.5.1.1 – 2026-12-02

- Stable white workspace and stronger step instruction. CSS subgrid aligns instruction and workspace across steps. Browser acceptance pending; no content or animation changes.

# LAB v0.5.1 – 2026-12-02

- Stable lesson height via intrinsic CSS grid sizing of all frames. Inactive frames invisible and inert; responsive sizing without fixed heights or observers. Shared by formula bank and practice. Syntax checked; browser acceptance pending.

# LAB v0.5.0 – 2026-12-02

- One balance lesson generator for symbolic formula bank and numeric training. Numeric lessons and geometry unchanged, verified by model comparison. Browser acceptance pending.

# LAB v0.4.2 – 2026-12-02

- Volume: transparent cube, blue water with subtle animated ripple, full dimensions and V label. No fill-level control. Reduced motion respected. Cube only; other solids pending.

- Shared semantic math colors: area, variable, operation. Match square expansion terms to areas; label both trapezoids A and show sum before division. Concrete unit grid in symbolic rectangle bank. Replace internal visual instructions with mathematical explanations. Browser acceptance pending; broader semantic geometry palette remains to be standardized.

# LAB v0.4.1 – 2026-12-02

- User feedback: remove balance scale, use colored equation terms and aligned fractions, shorten transitions. Rectangle area: dimension highlights, unit grid for numeric examples, calculation. Symbolic grid explanation remains schematic. Header unchanged. Browser acceptance pending.

# LAB v0.4 – 2026-12-02

- Visuals.js: shared SVG components for rectangle O/A, cube A/V and net, trapezoid derivation, balance operations and square expansion. Reused in practice and bank where applicable. Stacked fractions, clickable step dots, animated operation labels. Topic versions 0.2. Header fine tuning deferred by user; v0.3 uniformity accepted. Limited sample coverage, no continuous folding or term cancellation yet. Browser acceptance pending. No production or database changes.

# LAB v0.3 – 2026-12-02

- Gemensam EDU.shell med namngivna ytor navigation, question, visual, guidance, response, feedback. Header med Topic och separat Topic-version (testinnehåll v0.1), minnesstatus och progression. Enkelvyer och jämförelse behåller testpass vid växling; återställning är explicit. Gemensam responsiv layout inklusive första liggande enkelvy. Geometri får decimalinmatning. Ingen produktions- eller databasändring.
- v0.2: användaren godkände dubbeltryckszoom och dolda scrollister i sitt test; liggande iOS kvarstår. v0.3 webbläsaracceptans kvarstår.

# LAB v0.2 – 2026-12-02

- Hide scrollbar tracks centrally while preserving native scrolling; retain system scrollbars in forced-colors mode. Mouse, touchpad, touch and keyboard acceptance pending.

- touch-action: manipulation on controls and keypad; retain pinch zoom. iOS acceptance pending.

# LAB v0.1 – 2026-12-02

Isolerad statisk testmiljö. Gemensam header, knappsats, stegkort, formelbank och swipe. Två exempel per ämne. Rektangel O/A, balansmetod, kvadrering och förkortning. Ingen databas eller autentisering. Sex enkla kontroller körs i sidan. Full browseracceptans, verkliga termanimationer, 3D A/V, fullständigt ämnesinnehåll och integration återstår. Inga produktionsfiler ändrade.
