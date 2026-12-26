
import { useEffect, useState, type ReactNode } from "react";
import "./App.css";
import { LocatorExplainer } from "./locator/LocatorExplainer";

interface PageInfo {
  title: string;
  url: string;
  elementCount: number;
}

interface AttributeFinding {
  attribute: string;
  value: string;
  count: number;
  severity: "error" | "warning" | "info";
  message: string;
}

interface AttributeUniquenessAnalysis {
  findings: AttributeFinding[];
  hasDuplicateId: boolean;
  hasDuplicateTestAttribute: boolean;
}


interface DOMAttribute {
  name: string;
  value: string;
}

interface DOMNodeSummary {
  tagName: string;
  id: string;
  className: string;
  attributes: DOMAttribute[];
  textPreview: string;
  childCount: number;
  depth: number;
  isSelected: boolean;
  stableAttributes: DOMAttribute[];
}

interface DOMHierarchyAnalysis {
  selected: DOMNodeSummary;
  ancestors: DOMNodeSummary[];
  siblings: DOMNodeSummary[];
  children: DOMNodeSummary[];
  nearestStableAncestor: DOMNodeSummary | null;
}

interface StabilityResult {
  score: number;
  level: "High" | "Medium" | "Low";
  reasons: string[];
}

interface LocatorValidationResult {
  valid: boolean;
  unique: boolean;
  matchedElement: boolean;
  count: number;
  message: string;
}

interface RankedLocator {
  strategy: "relative" | "absolute" | "css";
  type: "xpath" | "css";
  value: string;
  validation: LocatorValidationResult;
  stabilityScore: number;
  rankingScore: number;
  recommendation: "Best" | "Good" | "Weak";
}

interface ElementSelection {
  tagName: string;
  xpath: string;
  relativeXPath: string;
  absoluteXPath: string;
  attributeAnalysis?: AttributeUniquenessAnalysis;
  domAnalysis?: DOMHierarchyAnalysis;
  rankedLocators?: RankedLocator[];

  semanticAnalysis?: {
    tagName: string;
    role: string;
    accessibleName: string;
    accessibleNameSource: string;
    attributes: {
      name: string;
      value: string;
      category: "testing" | "semantic" | "form";
    }[];
    inputType?: string;
    semanticQuality: "High" | "Medium" | "Low";
    reasons: string[];
  };

  relativeUnique: boolean;
  absoluteUnique: boolean;

  relativeValidation?: LocatorValidationResult;
  absoluteValidation?: LocatorValidationResult;

  relativeStability?: StabilityResult;
  absoluteStability?: StabilityResult;

  cssSelector?: string;
  cssUnique?: boolean;
  cssValidation?: LocatorValidationResult;
  cssStability?: StabilityResult;

  text: string;
}

interface ExtensionMessage {
  type: string;
  payload?: ElementSelection;
}

interface LocatorExplanation {
  strengths: string[];
  weaknesses: string[];
  summary: string;
}

interface LocatorCardData {
  id: string;
  title: string;
  type: "xpath" | "css";
  value: string;
  rankingScore: number;
  recommendation: "Best" | "Good" | "Weak";
  validation?: LocatorValidationResult;
  stability?: StabilityResult;
  explanation?: LocatorExplanation;
}

function getStabilityLevel(score: number): StabilityResult["level"] {
  if (score >= 80) return "High";
  if (score >= 50) return "Medium";
  return "Low";
}

function getStabilityForLocator(
  selection: ElementSelection,
  value: string,
  fallbackScore: number,
): StabilityResult {
  if (value === selection.relativeXPath && selection.relativeStability) {
    return selection.relativeStability;
  }

  if (value === selection.absoluteXPath && selection.absoluteStability) {
    return selection.absoluteStability;
  }

  if (value === selection.cssSelector && selection.cssStability) {
    return selection.cssStability;
  }

  return {
    score: fallbackScore,
    level: getStabilityLevel(fallbackScore),
    reasons: ["Stability details are not available for this locator."],
  };
}

function getLocatorTitleFromSelection(
  selection: ElementSelection,
  locator: RankedLocator,
): string {
  if (locator.type === "css") {
    return "CSS Selector";
  }

  if (locator.value === selection.relativeXPath) {
    return "Relative XPath";
  }

  if (locator.value === selection.absoluteXPath) {
    return "Absolute XPath";
  }

  return "XPath";
}

function AttributeUniquenessDisplay({
  analysis,
}: {
  analysis: AttributeUniquenessAnalysis;
}) {
  const { findings } = analysis;

  return (
    <div className="attribute-analysis">
      <div className="attribute-analysis-header">
        <h3>Attribute Intelligence</h3>

        <span
          className={`attribute-status ${
            findings.length > 0 ? "has-findings" : "clean"
          }`}
        >
          {findings.length > 0
            ? `${findings.length} Finding(s)`
            : "No Duplicates"}
        </span>
      </div>

      {findings.length === 0 ? (
        <p className="attribute-clean-message">
          No duplicate values detected among the inspected attributes.
        </p>
      ) : (
        <div className="attribute-findings">
          {findings.map((finding, index) => (
            <div
              key={`${finding.attribute}-${index}`}
              className={`attribute-finding ${finding.severity}`}
            >
              <div className="attribute-finding-header">
                <code>{finding.attribute}</code>

                <span className={`attribute-severity ${finding.severity}`}>
                  {finding.severity.toUpperCase()}
                </span>
              </div>

              <p>{finding.message}</p>

              <div className="attribute-finding-meta">
                <span>Value: {finding.value}</span>
                <span>Matches: {finding.count}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function buildLocatorCards(selection: ElementSelection): LocatorCardData[] {
  if (selection.rankedLocators?.length) {
    const explainer = new LocatorExplainer();

    return selection.rankedLocators.map((locator, index) => ({
      id: `${locator.type}-${index}`,
      title: getLocatorTitleFromSelection(selection, locator),
      type: locator.type,
      value: locator.value,
      rankingScore: locator.rankingScore,
      recommendation: locator.recommendation,
      validation: locator.validation,
      stability: getStabilityForLocator(
        selection,
        locator.value,
        locator.stabilityScore,
      ),
      explanation: explainer.explain(locator),
    }));
  }

  // Backward compatibility for selections saved before ranking was added.
  const fallback: LocatorCardData[] = [
    {
      id: "xpath-relative",
      title: "Relative XPath",
      type: "xpath",
      value: selection.relativeXPath,
      rankingScore: 0,
      recommendation: "Weak",
      validation: selection.relativeValidation,
      stability: selection.relativeStability,
    },
    {
      id: "xpath-absolute",
      title: "Absolute XPath",
      type: "xpath",
      value: selection.absoluteXPath,
      rankingScore: 0,
      recommendation: "Weak",
      validation: selection.absoluteValidation,
      stability: selection.absoluteStability,
    },
  ];

  if (selection.cssSelector) {
    fallback.push({
      id: "css-selector",
      title: "CSS Selector",
      type: "css",
      value: selection.cssSelector,
      rankingScore: 0,
      recommendation: "Weak",
      validation: selection.cssValidation,
      stability: selection.cssStability,
    });
  }

  return fallback;
}

function StabilityDisplay({ result }: { result?: StabilityResult }) {
  if (!result) return null;

  const levelClass = result.level.toLowerCase();

  return (
    <div className="stability-container">
      <div className="stability-header">
        <span>Stability</span>
        <span className={`stability-badge stability-${levelClass}`}>
          {result.level}
        </span>
      </div>

      <div className="stability-score-row">
        <div className="score-track">
          <div
            className={`score-fill ${levelClass}`}
            style={{
              width: `${Math.max(0, Math.min(100, result.score))}%`,
            }}
          />
        </div>

        <strong className="score-value">{result.score}/100</strong>
      </div>

      {result.reasons.length > 0 && (
        <ul className="stability-reasons">
          {result.reasons.map((reason, index) => (
            <li key={index}>{reason}</li>
          ))}
        </ul>
      )}
    </div>
  );
}

function ValidationDisplay({ result }: { result?: LocatorValidationResult }) {
  if (!result) {
    return (
      <div className="validation-container">
        <span className="validation-message">
          Validation data unavailable. Select the element again.
        </span>
      </div>
    );
  }

  return (
    <div className="validation-container">
      <div className="validation-row">
        <span>Validity</span>
        <span
          className={`validation-badge ${result.valid ? "valid" : "invalid"}`}
        >
          {result.valid ? "Valid" : "Invalid"}
        </span>
      </div>

      <div className="validation-row">
        <span>Element Match</span>
        <span
          className={`validation-badge ${result.matchedElement ? "valid" : "invalid"}`}
        >
          {result.matchedElement ? "Correct element" : "Different / No element"}
        </span>
      </div>

      <div className="validation-row">
        <span>Matched Elements</span>
        <strong>{result.count}</strong>
      </div>

      <div className="validation-row">
        <span>Uniqueness</span>
        <span
          className={`validation-badge ${result.unique ? "valid" : "invalid"}`}
        >
          {result.unique ? "Unique" : "Not unique"}
        </span>
      </div>

      <p className="validation-message">{result.message}</p>
    </div>
  );
}

function LocatorExplanationDisplay({
  explanation,
}: {
  explanation?: LocatorExplanation;
}) {
  if (!explanation) return null;

  return (
    <div className="locator-explanation">
      <h4>Why this locator?</h4>

      <p>{explanation.summary}</p>

      {explanation.strengths.length > 0 && (
        <>
          <h5>Strengths</h5>
          <ul>
            {explanation.strengths.map((item, index) => (
              <li key={index}>{item}</li>
            ))}
          </ul>
        </>
      )}

      {explanation.weaknesses.length > 0 && (
        <>
          <h5>Potential weaknesses</h5>
          <ul>
            {explanation.weaknesses.map((item, index) => (
              <li key={index}>{item}</li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

function LocatorCard({
  locator,
  isExpanded,
  onToggle,
  onCopy,
}: {
  locator: LocatorCardData;
  isExpanded: boolean;
  onToggle: () => void;
  onCopy: () => void;
}) {
  const recommendationClass = locator.recommendation.toLowerCase();

  return (
    <section className={`locator-card ${isExpanded ? "expanded" : ""}`}>
      <button
        type="button"
        className="locator-accordion-header"
        onClick={onToggle}
        aria-expanded={isExpanded}
      >
        <div className="locator-header-main">
          <div className="locator-title-row">
            <span className="locator-type">{locator.type.toUpperCase()}</span>
            <h3>{locator.title}</h3>
          </div>

          <div className="locator-header-meta">
            <span className="ranking-score">
              {locator.rankingScore > 0
                ? `${locator.rankingScore}/100`
                : "Not ranked"}
            </span>

            {locator.rankingScore > 0 && (
              <span className={`recommendation-badge ${recommendationClass}`}>
                {locator.recommendation}
              </span>
            )}
          </div>
        </div>

        <span className={`accordion-chevron ${isExpanded ? "open" : ""}`}>
          ▾
        </span>
      </button>

      {isExpanded && (
        <div className="locator-accordion-content">
          <div className="expanded-locator-label">Locator value</div>

          <code className="locator-code">
            {locator.value || "No locator generated"}
          </code>

          <button type="button" className="copy-button" onClick={onCopy}>
            Copy Locator
          </button>

          <ValidationDisplay result={locator.validation} />
          <StabilityDisplay result={locator.stability} />

          <LocatorExplanationDisplay
            explanation={locator.explanation}
          />
        </div>
      )}
    </section>
  );
}


function CollapsibleSection({
  title,
  count,
  children,
  defaultOpen = false,
}: {
  title: string;
  count?: number;
  children: ReactNode;
  defaultOpen?: boolean;
}) {
  return (
    <details className="collapsible-section" open={defaultOpen}>
      <summary className="collapsible-header">
        <span>{title}</span>
        {count !== undefined && (
          <span className="section-count">{count}</span>
        )}
        <span className="collapsible-chevron" aria-hidden="true">▾</span>
      </summary>
      <div className="collapsible-content">{children}</div>
    </details>
  );
}

function DOMNodeDisplay({
  node,
  selected = false,
}: {
  node: DOMNodeSummary;
  selected?: boolean;
}) {
  const classes = node.className
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 3);

  return (
    <div className={`dom-node ${selected || node.isSelected ? "selected" : ""}`}>
      <div className="dom-node-heading">
        <code>&lt;{node.tagName}&gt;</code>
        {node.id && <span className="dom-node-id">#{node.id}</span>}
      </div>
      {classes.length > 0 && (
        <div className="dom-node-classes">
          {classes.map((className) => (
            <span key={className}>.{className}</span>
          ))}
        </div>
      )}
      {node.stableAttributes.length > 0 && (
        <div className="dom-node-attributes">
          {node.stableAttributes.map((attribute) => (
            <div key={`${attribute.name}-${attribute.value}`}>
              <code>{attribute.name}</code>: <span>{attribute.value}</span>
            </div>
          ))}
        </div>
      )}
      <div className="dom-node-meta">
        <span>{node.childCount} children</span>
        {node.textPreview && <span>{node.textPreview}</span>}
      </div>
    </div>
  );
}

function DOMHierarchyDisplay({
  analysis,
}: {
  analysis: DOMHierarchyAnalysis;
}) {
  return (
    <section className="dom-intelligence">
      <CollapsibleSection title="DOM Intelligence" count={1 + analysis.ancestors.length + analysis.siblings.length + analysis.children.length}>
        <div className="dom-intelligence-content">
          <CollapsibleSection title="Selected Element" defaultOpen>
            <DOMNodeDisplay node={analysis.selected} selected />
          </CollapsibleSection>

          <CollapsibleSection title="Ancestors" count={analysis.ancestors.length}>
            {analysis.ancestors.length > 0 ? (
              <div className="dom-node-list">
                {analysis.ancestors.map((node, index) => (
                  <DOMNodeDisplay key={`${node.tagName}-${index}`} node={node} />
                ))}
              </div>
            ) : <p>No ancestor elements found.</p>}
          </CollapsibleSection>

          <CollapsibleSection title="Nearest Stable Ancestor">
            {analysis.nearestStableAncestor ? (
              <DOMNodeDisplay node={analysis.nearestStableAncestor} />
            ) : <p>No ancestor with potentially stable attributes was identified.</p>}
          </CollapsibleSection>

          <CollapsibleSection title="Siblings" count={analysis.siblings.length}>
            {analysis.siblings.length > 0 ? (
              <div className="dom-node-list">
                {analysis.siblings.map((node, index) => (
                  <DOMNodeDisplay key={`${node.tagName}-${index}`} node={node} />
                ))}
              </div>
            ) : <p>No sibling elements found.</p>}
          </CollapsibleSection>

          <CollapsibleSection title="Children" count={analysis.children.length}>
            {analysis.children.length > 0 ? (
              <div className="dom-node-list">
                {analysis.children.map((node, index) => (
                  <DOMNodeDisplay key={`${node.tagName}-${index}`} node={node} />
                ))}
              </div>
            ) : <p>No child elements found.</p>}
          </CollapsibleSection>
        </div>
      </CollapsibleSection>
    </section>
  );
}

function SemanticAnalysisDisplay({
  analysis,
}: {
  analysis: NonNullable<ElementSelection["semanticAnalysis"]>;
}) {
  return (
    <div className="semantic-analysis">
      <div className="semantic-header">
        <h3>Semantic Intelligence</h3>
        <span
          className={`semantic-quality ${analysis.semanticQuality.toLowerCase()}`}
        >
          {analysis.semanticQuality}
        </span>
      </div>

      <div className="semantic-grid">
        <div>
          <span className="semantic-label">Element</span>
          <strong>{analysis.tagName}</strong>
        </div>

        <div>
          <span className="semantic-label">Role</span>
          <strong>{analysis.role}</strong>
        </div>

        <div>
          <span className="semantic-label">Accessible name candidate</span>
          <strong>{analysis.accessibleName || "Not identified"}</strong>
        </div>

        <div>
          <span className="semantic-label">Name source</span>
          <strong>{analysis.accessibleNameSource}</strong>
        </div>

        {analysis.inputType && (
          <div>
            <span className="semantic-label">Input type</span>
            <strong>{analysis.inputType}</strong>
          </div>
        )}
      </div>

      <h4>Useful attributes</h4>

      {analysis.attributes.length > 0 ? (
        <div className="semantic-attributes">
          {analysis.attributes.map((attribute) => (
            <div key={attribute.name} className="semantic-attribute">
              <code>{attribute.name}</code>
              <span>{attribute.value}</span>
              <small>{attribute.category}</small>
            </div>
          ))}
        </div>
      ) : (
        <p>No useful attributes identified.</p>
      )}

      <h4>Analysis</h4>

      <ul className="semantic-reasons">
        {analysis.reasons.map((reason, index) => (
          <li key={index}>{reason}</li>
        ))}
      </ul>
    </div>
  );
}

function App() {
  const [pageInfo, setPageInfo] = useState<PageInfo | null>(null);
  const [selection, setSelection] = useState<ElementSelection | null>(null);
  const [error, setError] = useState("");
  const [inspectionActive, setInspectionActive] = useState(false);
  const [copyStatus, setCopyStatus] = useState("");
  const [expandedLocatorId, setExpandedLocatorId] = useState<string | null>(
    null,
  );

  const locatorCards = selection ? buildLocatorCards(selection) : [];
  const recommendedLocator = locatorCards[0];

  useEffect(() => {
    chrome.storage.local
      .get("lastSelection")
      .then((result) => {
        const savedSelection = result.lastSelection as
          | ElementSelection
          | undefined;

        if (savedSelection) {
          setSelection(savedSelection);
        }
      })
      .catch(console.error);

    const handleMessage = (message: ExtensionMessage) => {
      if (message.type === "ELEMENT_SELECTED" && message.payload) {
        setSelection(message.payload);
        setExpandedLocatorId(null);
        setInspectionActive(false);
        setError("");
        setCopyStatus("");
      }
    };

    chrome.runtime.onMessage.addListener(handleMessage);

    return () => {
      chrome.runtime.onMessage.removeListener(handleMessage);
    };
  }, []);

  async function inspectPage() {
    setError("");
    setPageInfo(null);

    try {
      const [tab] = await chrome.tabs.query({
        active: true,
        currentWindow: true,
      });

      if (!tab.id) {
        throw new Error("No active browser tab found");
      }

      const response = await chrome.tabs.sendMessage(tab.id, {
        type: "GET_PAGE_INFO",
      });

      setPageInfo(response as PageInfo);
    } catch (err) {
      console.error(err);
      setError(
        "Could not inspect this page. Refresh the webpage and try again.",
      );
    }
  }

  async function startInspection() {
    setError("");
    setCopyStatus("");

    try {
      const [tab] = await chrome.tabs.query({
        active: true,
        currentWindow: true,
      });

      if (!tab.id) {
        throw new Error("No active browser tab found");
      }

      const response = await chrome.tabs.sendMessage(tab.id, {
        type: "START_INSPECTION",
      });

      if (response?.status === "started") {
        setInspectionActive(true);
        setExpandedLocatorId(null);
      } else {
        throw new Error("Inspection could not be started");
      }
    } catch (err) {
      console.error(err);
      setError(
        "Could not start inspection. Refresh the webpage and try again.",
      );
    }
  }

  async function copyLocator(value: string, label: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopyStatus(`${label} copied successfully!`);

      window.setTimeout(() => {
        setCopyStatus("");
      }, 2500);
    } catch (err) {
      console.error(err);
      setCopyStatus("Could not copy locator.");
    }
  }

  function toggleLocator(locatorId: string) {
    setExpandedLocatorId((current) =>
      current === locatorId ? null : locatorId,
    );
  }

  return (
    <main className="app-container">
      <header className="app-header">
        <div className="brand">
          <div>
            <h1>WebPathCrawler</h1>
            <p>Web Element Inspector</p>
          </div>
        </div>

        <span className="version-label">v1.0</span>
      </header>

      <section className="inspection-section">
        <div className="section-heading">
          <div>
            <h2>Inspector</h2>
            <p>Inspect elements and generate locators.</p>
          </div>

          <span
            className={`inspection-indicator ${inspectionActive ? "active" : ""}`}
          >
            <span className="status-dot" />
            {inspectionActive ? "Active" : "Idle"}
          </span>
        </div>

        <div className="action-buttons">
          <button className="primary-button" onClick={startInspection}>
            <span>⌖</span>
            Start Inspection
          </button>

          <button className="secondary-button" onClick={inspectPage}>
            Inspect Page
          </button>
        </div>

        {inspectionActive && (
          <div className="instruction-banner">
            Hover over an element on the webpage and click to select it. Press
            Escape to cancel.
          </div>
        )}
      </section>

      {pageInfo && (
        <section className="page-info-card">
          <h3>Page Information</h3>

          <div className="page-info-item">
            <span>Title</span>
            <strong>{pageInfo.title}</strong>
          </div>

          <div className="page-info-item">
            <span>URL</span>
            <strong>{pageInfo.url}</strong>
          </div>

          <div className="page-info-item">
            <span>DOM Elements</span>
            <strong>{pageInfo.elementCount}</strong>
          </div>
        </section>
      )}

      {error && (
        <div className="error-banner" role="alert">
          {error}
        </div>
      )}

      {selection && recommendedLocator && (
        <section className="recommended-section">
          <div className="section-heading">
            <h2>Recommended Locator</h2>
            <span
              className={`recommendation-badge ${recommendedLocator.recommendation.toLowerCase()}`}
            >
              {recommendedLocator.recommendation}
            </span>
          </div>

          <div className="recommended-card">
            <div className="recommended-card-top">
              <span className="recommended-type">
                {recommendedLocator.type.toUpperCase()}
              </span>
              <strong className="recommended-score">
                {recommendedLocator.rankingScore > 0
                  ? `${recommendedLocator.rankingScore}/100`
                  : "Not ranked"}
              </strong>
            </div>

            <code className="recommended-value">
              {recommendedLocator.value}
            </code>

            <button
              type="button"
              className="recommended-copy-button"
              onClick={() =>
                copyLocator(recommendedLocator.value, "Recommended Locator")
              }
            >
              Copy Recommended Locator
            </button>
          </div>
        </section>
      )}

      {selection && (
        <section className="results-section">
          <div className="section-heading">
            <div>
              <h2>Locator Results</h2>
              <p>Expand a locator to view its details.</p>
            </div>

            <span className="result-count">{locatorCards.length} Locators</span>
          </div>

          <div className="selected-element-card">
            <div className="element-tag">&lt;{selection.tagName}&gt;</div>

            <div className="element-details">
              <span className="metadata-label">Selected Element</span>

              <p>{selection.text || "No text content available"}</p>
            </div>
          </div>

          {selection.semanticAnalysis && (
            <SemanticAnalysisDisplay analysis={selection.semanticAnalysis} />
          )}
          {selection.attributeAnalysis && (
            <AttributeUniquenessDisplay
              analysis={selection.attributeAnalysis}
            />
          )}

          {selection.domAnalysis && (
            <DOMHierarchyDisplay analysis={selection.domAnalysis} />
          )}

          <div className="locator-list">
            {locatorCards.map((locator) => (
              <LocatorCard
                key={locator.id}
                locator={locator}
                isExpanded={expandedLocatorId === locator.id}
                onToggle={() => toggleLocator(locator.id)}
                onCopy={() => copyLocator(locator.value, locator.title)}
              />
            ))}
          </div>

          {copyStatus && (
            <div className="copy-status" role="status">
              {copyStatus}
            </div>
          )}
        </section>
      )}

      {!selection && !error && (
        <div className="empty-state">
          <div className="empty-icon">⌖</div>
          <h3>No element selected</h3>
          <p>
            Start inspection and select an element on the webpage to see its
            generated locators here.
          </p>
        </div>
      )}

      <footer className="app-footer">
        <span>WebPathCrawler</span>
        <span>Built for better test automation</span>
      </footer>
    </main>
  );
}

export default App;
