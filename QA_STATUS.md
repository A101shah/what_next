# WhatNext — Product quality and acceptance status

The current website includes Overview, Learning roadmap, Knowledge Graph 2.0 (interactive exploration and prerequisite route planning) with an explainable local Intelligence Engine, Skill checks, Skill studio, Learning search, Career Intelligence, Research Data Lab, World pulse and personal profile. The dedicated Career Studio resume/editor/export workspace and the experimental sequence-model research card have been removed.

## Verification

The cleanup preserves the existing **PCA → K-Means → MLP** occupational classifier and the **107-concept prerequisite graph**. The Knowledge graph workspace is a browser-only SVG visualization of that canonical graph; it adds no new prerequisite data or mastery claims. Regression tests assert retired pages, handlers, training scripts and model-metric fields are absent.

```bash
node --check knowledge-graph.js
node --test tests/*.mjs
python -m unittest discover -s tests -v
```

On the published site, use Research Data Lab → **Run deployment check**, then test navigation, learning roadmap, assessments, saved profile, search, external official-documentation links, and hybrid classifier in a real browser. These checks are not a guarantee of pixel-perfect responsive behavior or worldwide availability.

The static HTML button inventory decreased from 43 to **40** after removing one sidebar destination and two export/print buttons. The Career Intelligence prediction form, career choice within the profile, and Skill Studio remain active.

**Hosting:** Changes merged to GitHub `main` are eligible for GitHub Pages branch deployment and any Vercel GitHub-connected deployment; their live status must be verified separately.


## Knowledge Graph Intelligence Engine

The local engine ranks eligible concepts using prerequisite readiness, direct career mapping, downstream unlock potential, and profile-interest alignment. It distinguishes recorded practice checks from self-reports and labels its ranking as an editorial priority rather than an ML prediction.

New regression check: `node --test tests/test_knowledge_intelligence.mjs`. The full Node and Python suites later passed on main; live-browser visual verification remains outstanding.


## Executive experience refresh · 4 December 2026

The workspace shell is reorganized into Workspace, Discover & Analyze, and Account navigation groups. The design system uses a deep-ink palette, electric-blue accent, restrained glass surfaces, consistent component treatments, and responsive interaction states.

Accessibility and interaction additions include a skip link, explicit main landmark, labelled navigation, mobile navigation scrim, Escape-to-close behavior, and Ctrl/Cmd+K quick-search focus. Existing product views and learning/model modules remain in place.

Run `node --test tests/test_theme.mjs` for shell/design-system regression checks. Visual browser acceptance, keyboard walkthrough, and mobile device testing remain required before calling the refresh fully production-verified.


## Profile-to-graph evidence bridge

Career-topic completions saved in the profile now map through the canonical `topic_concepts` table into the knowledge graph as **self-reported** concepts. They are never upgraded to passed practice checks. Profile saves refresh the graph and intelligence panel in the same browser tab.


## Automated release verification · 4 December 2026

Verified on `main` at commit `9c5eb3f97e3d3d37a1446172a21a452d48cec41e`.

- JavaScript syntax checks: passed.
- Node.js regression suite: **68 passed, 0 failed**.
- Python unit suite: **17 passed, 0 failed**.
- GitHub Pages build and deploy workflow: **successful**.
- Product-level visual inspection across real desktop/mobile browsers, screen-reader walkthrough, and cross-browser interaction checks: still outstanding. A successful Pages deployment confirms the publish job, not full visual/browser acceptance.
