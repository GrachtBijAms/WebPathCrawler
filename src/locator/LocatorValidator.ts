export type LocatorValidationResult = {
    valid: boolean;
    unique: boolean;
    matchedElement: boolean;
    count: number;
    message: string;
};

export type LocatorType = 'xpath' | 'css';

export class LocatorValidator {

    validate(
        locator: string,
        type: LocatorType,
        expectedElement: HTMLElement
    ): LocatorValidationResult {

        const trimmedLocator = locator.trim();

        if (!trimmedLocator) {
            return this.createResult(false, false, false, 0, 'Locator cannot be empty.');
        }

        const root = expectedElement.getRootNode();
        const isShadowRoot = root instanceof ShadowRoot;
        const queryRoot: Document | ShadowRoot = isShadowRoot
            ? root
            : expectedElement.ownerDocument;
        const matchedElements: Element[] = [];

        // XPath cannot cross a Shadow DOM boundary.
        if (type === 'xpath' && isShadowRoot) {
            return this.createResult(
                false,
                false,
                false,
                0,
                'XPath validation is not supported for elements inside Shadow DOM. Use the composed CSS locator.'
            );
        }

        try {
            if (type === 'xpath') {
                const doc = expectedElement.ownerDocument;
                const xpathResult = doc.evaluate(
                    trimmedLocator,
                    doc,
                    null,
                    XPathResult.ORDERED_NODE_SNAPSHOT_TYPE,
                    null
                );

                for (let i = 0; i < xpathResult.snapshotLength; i++) {
                    const node = xpathResult.snapshotItem(i);
                    if (node instanceof Element) matchedElements.push(node);
                }
            } else if (type === 'css' && trimmedLocator.includes('>>>')) {
                const segments = trimmedLocator.split('>>>').map(segment => segment.trim());

                if (segments.length < 2) {
                    return this.createResult(false, false, false, 0, 'Invalid composed CSS locator.');
                }

                let currentRoot: Document | ShadowRoot = expectedElement.ownerDocument;

                for (let i = 0; i < segments.length; i++) {
                    const match = segments[i].match(/^css=(.+)$/);

                    if (!match) {
                        return this.createResult(
                            false,
                            false,
                            false,
                            0,
                            'Each composed locator segment must use the css= prefix.'
                        );
                    }

                    const selector = match[1].trim();
                    if (!selector) {
                        return this.createResult(false, false, false, 0, 'Composed CSS selector cannot be empty.');
                    }

                    const matches = Array.from(currentRoot.querySelectorAll(selector));

                    if (i < segments.length - 1) {
                        if (matches.length !== 1) {
                            return this.createResult(
                                true,
                                false,
                                false,
                                matches.length,
                                `Shadow host selector "${selector}" matched ${matches.length} elements; exactly one is required.`
                            );
                        }

                        const host = matches[0] as HTMLElement;
                        if (!host.shadowRoot) {
                            return this.createResult(
                                true,
                                false,
                                false,
                                0,
                                `Element matched by "${selector}" does not expose an open ShadowRoot.`
                            );
                        }

                        currentRoot = host.shadowRoot;
                    } else {
                        matchedElements.push(...matches);
                    }
                }
            } else if (type === 'css') {
                matchedElements.push(...Array.from(queryRoot.querySelectorAll(trimmedLocator)));
            } else {
                return this.createResult(
                    false,
                    false,
                    false,
                    0,
                    `Unsupported locator type: ${type}`
                );
            }
        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : String(error);

            return this.createResult(
                false,
                false,
                false,
                0,
                `Invalid ${type.toUpperCase()} locator: ${errorMessage}`
            );
        }

        const count = matchedElements.length;
        const unique = count === 1;
        const matchedElement = matchedElements.includes(expectedElement);

        let message: string;

        if (count === 0) {
            message = 'Locator did not match any elements.';
        } else if (!matchedElement) {
            message = 'Locator matched elements, but not the selected element.';
        } else if (!unique) {
            message = `Locator identifies the selected element but also matches ${count - 1} other element(s).`;
        } else {
            message = 'Locator uniquely identifies the selected element.';
        }

        return this.createResult(true, unique, matchedElement, count, message);
    }

    private createResult(
        valid: boolean,
        unique: boolean,
        matchedElement: boolean,
        count: number,
        message: string
    ): LocatorValidationResult {
        return { valid, unique, matchedElement, count, message };
    }
}
