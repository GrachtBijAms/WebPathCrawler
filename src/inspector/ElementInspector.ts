import { HighlightManager } from './HighlightManager';
import { XPathGenerator } from '../locator/XPathGenerator';
import { CSSSelectorGenerator } from '../locator/CSSSelectorGenerator';
import { LocatorQualityAnalyzer } from '../locator/LocatorQualityAnalyzer';
import { LocatorValidator } from '../locator/LocatorValidator';
import { LocatorRankingEngine } from '../locator/LocatorRankingEngine';
import { ShadowDOMLocator } from '../locator/ShadowDOMLocator';
import type { LocatorCandidate } from '../locator/LocatorTypes';

import { SemanticAnalyzer } from './SemanticAnalyzer';
import { DOMHierarchyAnalyzer } from './DOMHierarchyAnalyzer';
import { AttributeUniquenessAnalyzer } from './AttributeUniquenessAnalyzer';
import { AttributeCollector } from './AttributeCollector';

export class ElementInspector {
    private highlightManager: HighlightManager;
    private xpathGenerator: XPathGenerator;
    private cssSelectorGenerator: CSSSelectorGenerator;
    private qualityAnalyzer: LocatorQualityAnalyzer;
    private locatorValidator: LocatorValidator;
    private rankingEngine: LocatorRankingEngine;
    private semanticAnalyzer: SemanticAnalyzer;
    private attributeUniquenessAnalyzer: AttributeUniquenessAnalyzer;
    private attributeCollector: AttributeCollector;
    private domHierarchyAnalyzer: DOMHierarchyAnalyzer;
    private shadowDOMLocator: ShadowDOMLocator;

    private active = false;

    constructor() {
        this.highlightManager = new HighlightManager();
        this.xpathGenerator = new XPathGenerator();
        this.cssSelectorGenerator = new CSSSelectorGenerator();
        this.qualityAnalyzer = new LocatorQualityAnalyzer();
        this.locatorValidator = new LocatorValidator();
        this.rankingEngine = new LocatorRankingEngine();
        this.semanticAnalyzer = new SemanticAnalyzer();
        this.attributeUniquenessAnalyzer = new AttributeUniquenessAnalyzer();
        this.attributeCollector = new AttributeCollector();
        this.domHierarchyAnalyzer = new DOMHierarchyAnalyzer();
        this.shadowDOMLocator = new ShadowDOMLocator();
    }

    start(): void {
        if (this.active) return;

        this.active = true;

        console.log('Element inspection started');

        this.highlightManager.hide();

        document.addEventListener(
            'pointermove',
            this.handlePointerMove
        );

        document.addEventListener(
            'click',
            this.handleClick,
            true
        );

        document.addEventListener(
            'keydown',
            this.handleKeyDown
        );
    }

    private getTargetElement(event: Event): HTMLElement | null {
        const path = event.composedPath();

        console.table(
            path.map((node, index) => ({
                index,
                type: node.constructor?.name,
                tag: node instanceof Element ? node.tagName : '',
                id: node instanceof Element ? node.id : '',
                className: node instanceof HTMLElement ? node.className : '',
                text: node instanceof Node ? node.textContent?.trim().slice(0, 60) : ''
            }))
        );

        for (const node of path) {
            if (node instanceof HTMLElement) {
                console.log('Returning target:', node);
                return node;
            }
        }

        return null;
    }

    private handlePointerMove = (event: PointerEvent): void => {
        const target = this.getTargetElement(event);

        if (!target) return;

        this.highlightManager.show(target);
    };

    private handleKeyDown = (event: KeyboardEvent): void => {
        if (event.key === 'Escape') {
            this.stop();
        }
    };

    private handleClick = (event: MouseEvent): void => {
        if (!this.active) return;

        const target = this.getTargetElement(event);
        if (!target) return;

        event.preventDefault();
        event.stopPropagation();
        event.stopImmediatePropagation();

        // Generate locators.
        const relativeXPath =
            this.xpathGenerator.generateRelative(target);

        const absoluteXPath =
            this.xpathGenerator.generateAbsolute(target);

        const cssSelector =
            this.cssSelectorGenerator.generateBest(target);

        // Detect Shadow DOM boundaries and compose a host-to-target locator.
        const shadowPath = this.shadowDOMLocator.getPath(target);

        const shadowLocator = shadowPath.isInsideShadowDOM
            ? this.shadowDOMLocator.buildLocator(
                target,
                cssSelector,
                'css'
            )
            : null;

        // Analyze semantic attributes.
        const semanticAnalysis =
            this.semanticAnalyzer.analyze(target);

        // Collect all element attributes and check their uniqueness in the current root.
        const attributeSnapshot = this.attributeCollector.collect(target);

        // Analyze duplicate attributes using the existing analyzer.
        const attributeAnalysis =
            this.attributeUniquenessAnalyzer.analyze(target);

        // Validate locators.
        const relativeValidation =
            this.locatorValidator.validate(
                relativeXPath,
                'xpath',
                target
            );

        const absoluteValidation =
            this.locatorValidator.validate(
                absoluteXPath,
                'xpath',
                target
            );

        const cssValidation =
            this.locatorValidator.validate(
                cssSelector,
                'css',
                target
            );

        const shadowValidation = shadowLocator
            ? this.locatorValidator.validate(shadowLocator, 'css', target)
            : null;

        // Analyze locator stability.
        const relativeStability =
            this.qualityAnalyzer.analyze(
                relativeXPath,
                'xpath',
                target
            );

        const absoluteStability =
            this.qualityAnalyzer.analyze(
                absoluteXPath,
                'xpath',
                target
            );

        const cssStability =
            this.qualityAnalyzer.analyze(
                cssSelector,
                'css',
                target
            );

        // Build locator candidates.
        const candidates: LocatorCandidate[] = [
            {
                strategy: 'relative',
                type: 'xpath',
                value: relativeXPath,
                validation: relativeValidation,
                stabilityScore: relativeStability.score
            },
            {
                strategy: 'absolute',
                type: 'xpath',
                value: absoluteXPath,
                validation: absoluteValidation,
                stabilityScore: absoluteStability.score
            },
            {
                strategy: 'css',
                type: 'css',
                value: cssSelector,
                validation: cssValidation,
                stabilityScore: cssStability.score
            }
        ];

        // Analyze DOM hierarchy.
        const domAnalysis =
            this.domHierarchyAnalyzer.analyze(target);

        // Rank locator candidates.
        const rankedLocators =
            this.rankingEngine.rank(
                candidates,
                attributeAnalysis
            );

        console.log('Ranked locators:', rankedLocators);
        console.log('Attribute analysis:', attributeAnalysis);
        console.log('Collected element attributes:', attributeSnapshot);
        console.log('DOM analysis:', domAnalysis);
        console.log('Shadow DOM path:', shadowPath);
        console.log('Composed shadow locator:', shadowLocator);
        console.log('Shadow locator validation:', shadowValidation);

        // Complete selection payload.
        const selection = {
            tagName: target.tagName.toLowerCase(),

            relativeXPath,
            absoluteXPath,
            xpath: relativeXPath,

            semanticAnalysis,
            attributeAnalysis,
            attributeSnapshot,
            domAnalysis,

            relativeUnique: relativeValidation.unique,
            absoluteUnique: absoluteValidation.unique,
            cssUnique: cssValidation.unique,

            relativeValidation,
            absoluteValidation,
            cssValidation,
            shadowValidation,

            rankedLocators,

            relativeStability,
            absoluteStability,
            cssStability,

            cssSelector,

            shadowDOM: {
                isInsideShadowDOM: shadowPath.isInsideShadowDOM,
                hosts: shadowPath.hosts.map(host => ({
                    tagName: host.tagName.toLowerCase(),
                    id: host.id || ''
                })),
                locator: shadowLocator
            },

            text: target.textContent?.trim() || ''
        };

        console.log('Selected element:', target);
        console.log('Element selection:', selection);

        // Save selection.
        chrome.storage.local
            .set({ lastSelection: selection })
            .then(() => {
                console.log('Selection saved successfully');
            })
            .catch(error => {
                console.error(
                    'Could not save selection:',
                    error
                );
            });

        // Send selection to side panel.
        chrome.runtime
            .sendMessage({
                type: 'ELEMENT_SELECTED',
                payload: selection
            })
            .catch(error => {
                console.error(
                    'Could not send selected element:',
                    error
                );
            });

        this.stop();
    };

    stop(): void {
        if (!this.active) return;

        this.active = false;

        document.removeEventListener(
            'pointermove',
            this.handlePointerMove
        );

        document.removeEventListener(
            'click',
            this.handleClick,
            true
        );

        document.removeEventListener(
            'keydown',
            this.handleKeyDown
        );

        this.highlightManager.hide();

        console.log('Element inspection stopped');
    }
}
