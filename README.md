# WebPathCrawler

**WebPathCrawler** is a Chromium browser extension that helps QA engineers inspect web elements and make better decisions about automation locators.

Rather than only generating a selector, WebPathCrawler analyses locator correctness, uniqueness and potential stability risks, then ranks candidate CSS and XPath locators.

The goal is to make locator selection more transparent: understand what a locator matches, why it may be fragile, and which candidate is worth using.

## Why WebPathCrawler?

Unreliable locators are a common source of flaky UI tests. A selector can work today but break when the page structure, attributes or generated identifiers change.

WebPathCrawler brings several checks together in one inspection workflow so engineers can evaluate a locator before putting it into an automation test.

## Features

- **Interactive element inspection** — hover over and select elements directly on a web page.
- **CSS and XPath generation** — generate CSS selectors, relative XPath and absolute XPath candidates.
- **Locator validation** — check selector syntax, match count, uniqueness and whether a locator identifies the selected element.
- **Locator quality analysis** — estimate stability and flag potential risks such as generated IDs, dynamic classes and positional selectors.
- **Locator ranking** — score and rank candidates using validation, stability and attribute-related signals.
- **Semantic analysis** — inspect roles, accessible-name information and semantic attributes.
- **Attribute collection** — collect element attributes and check their uniqueness within the element's Document or ShadowRoot.
- **DOM hierarchy analysis** — inspect ancestors, siblings, children and nearby attributes.
- **Open Shadow DOM locator paths (experimental)** — identify open Shadow DOM hosts and build a composed CSS locator across nested open shadow roots.

> Locator quality scores are heuristic indicators, not guarantees. A high score does not prove that a locator will remain stable as an application changes. Semantic analysis is not a complete accessibility audit.

## Shadow DOM support

WebPathCrawler can identify an element's open Shadow DOM host chain and represent a composed CSS locator using `>>>` separators. For example:

```text
css=#outer-host >>> css=#inner-host >>> css=#target-button
```

This is WebPathCrawler's composed locator representation; it is not a native CSS selector that can be passed directly to a single `querySelectorAll()` call. Each segment is evaluated in its corresponding Document or open ShadowRoot.

XPath cannot cross Shadow DOM boundaries. For elements inside Shadow DOM, use the composed CSS locator approach.

Closed Shadow DOM roots are not accessible to page scripts and are not supported. Cross-origin iframe traversal is not currently implemented.

A basic test page for normal DOM, single open Shadow DOM and nested open Shadow DOM is available at [tests/shadow-dom-test.html](tests/shadow-dom-test.html).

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
4. WebPathCrawler collects element attributes and DOM context.
5. It generates CSS and XPath candidates and validates them against the selected element.
6. It analyses locator quality, ranks candidates and reports relevant signals.
7. For elements inside open Shadow DOM, it also builds and validates a composed CSS locator path.
8. Review the results and choose the locator that best fits your automation needs.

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
    AttributeCollector.ts
    DOMHierarchyAnalyzer.ts
  locator/
    CSSSelectorGenerator.ts
    XPathGenerator.ts
    ShadowDOMLocator.ts
    LocatorValidator.ts
    LocatorQualityAnalyzer.ts
    LocatorRankingEngine.ts
    LocatorExplainer.ts
  App.tsx
tests/
  shadow-dom-test.html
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
- Locator quality, ranking and semantic checks are heuristic and should be reviewed by an engineer.
- Shadow DOM support is currently focused on open roots and composed CSS locator paths; closed roots are inaccessible.
- XPath cannot cross Shadow DOM boundaries.
- Cross-origin iframe traversal is not currently implemented.
- WebPathCrawler inspects pages and generates and evaluates locator candidates; it does not execute test suites or automatically heal broken tests.
- Framework-specific Playwright locator generation is not currently implemented.

## Contributing

Issues and pull requests are welcome. When reporting a problem, include the browser, page context and steps to reproduce it. Avoid sharing confidential page data or credentials.

## License

No license has been specified yet. Add a license before allowing others to reuse, modify or distribute the project.
