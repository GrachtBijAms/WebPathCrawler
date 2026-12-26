# WebPathCrawler

**WebPathCrawler** is a Chromium browser extension for inspecting web
elements and generating, validating, and evaluating automation locators.

It helps QA engineers understand the element behind a locator and choose
selectors that are readable, unique, and more likely to remain stable.

## Features

- **Element inspection** — select elements directly from a web page.
- **Locator generation** — generate CSS selectors and XPath expressions,
  including relative and absolute XPath.
- **Locator validation** — check selector syntax, match count, uniqueness,
  and whether the locator identifies the selected element.
- **Locator quality analysis** — estimate locator stability and explain
  factors that strengthen or weaken a locator.
- **Locator ranking** — compare generated candidates and highlight the
  strongest option.
- **Semantic analysis** — inspect roles, accessible-name information,
  and semantic attributes.
- **Attribute uniqueness analysis** — identify duplicate values among
  selected locator-related attributes.
- **DOM hierarchy analysis** — inspect the selected element's ancestors,
  siblings, children, and nearby stable attributes.

> Locator stability and semantic analysis are heuristic checks. They
> support engineering judgement; they do not guarantee that a locator
> will remain valid or provide a complete accessibility audit.

## Technology

- React
- TypeScript
- Vite
- Chrome Extension Manifest V3
- CRXJS

## Requirements

- Node.js and npm
- Google Chrome or Microsoft Edge (Chromium-based)

## Getting started

```bash
git clone https://github.com/GrachtBijAms/WebPathCrawler.git
cd WebPathCrawler
npm install
```

Start the development server:

```bash
npm run dev
```

Create a production build:

```bash
npm run build
```

The production extension is generated in the `dist` directory.

## Load the extension locally

1. Run `npm run build`.
2. Open `chrome://extensions` in Chrome, or `edge://extensions` in Microsoft Edge.
3. Enable **Developer mode**.
4. Select **Load unpacked**.
5. Choose the project's `dist` directory.
6. Open a web page and launch WebPathCrawler from the browser toolbar.
7. Reload the extension and target page after rebuilding if you changed extension code.

## How it works

1. Start inspection from the extension panel.
2. Hover over elements to see the inspection highlight.
3. Select an element.
4. WebPathCrawler analyses the selected element and generates locator candidates.
5. Review validation, uniqueness, stability, semantic information, attributes, and DOM context.
6. Choose and copy the locator that best fits your test automation needs.

## Project structure

Key source areas include:

```text
src/
  background.ts
  content/
    main.ts
    pageInspector.ts
  inspector/
    ElementInspector.ts
    HighlightManager.ts
    SemanticAnalyzer.ts
    AttributeUniquenessAnalyzer.ts
    DOMHierarchyAnalyzer.ts
  locator/
    CSSSelectorGenerator.ts
    XPathGenerator.ts
    LocatorValidator.ts
    LocatorQualityAnalyzer.ts
    LocatorRankingEngine.ts
    LocatorExplainer.ts
  App.tsx
```

The exact file layout may evolve as the project is maintained.

## Browser permissions

The extension uses permissions declared in `manifest.json`, including:

- `activeTab` and `scripting` for interacting with the active page.
- `storage` for saving the most recent inspection data.
- `sidePanel` for the extension's side-panel interface.

The content script is configured to run on pages matched by the manifest.

## Current limitations

- The extension targets Chromium-based browsers (Chrome and Edge).
- Locator quality and semantic checks are heuristic, not guarantees.
- Shadow DOM and cross-origin iframe traversal are not currently covered by the DOM analysis.
- The extension inspects pages and generates locators; it does not execute test suites.

## Contributing

Issues and pull requests are welcome. When reporting a problem, include the browser, page context, and steps to reproduce it. Avoid sharing confidential page data or credentials.

## License

No license has been specified yet. Add a license before allowing others to reuse, modify, or distribute the project.
