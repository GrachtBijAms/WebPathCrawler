
function toXPathLiteral(value: string): string {
    if (!value.includes("'")) {
        return `'${value}'`;
    }

    if (!value.includes('"')) {
        return `"${value}"`;
    }

    const parts = value.split("'");

    const argumentsList: string[] = [];

    parts.forEach((part, index) => {
        if (part.length > 0) {
            argumentsList.push(`'${part}'`);
        }

        if (index < parts.length - 1) {
            argumentsList.push(`"'"`);
        }
    });

    return `concat(${argumentsList.join(', ')})`;
}

export class XPathGenerator {

    // Generate absolute XPath.
    generateAbsolute(element: HTMLElement): string {
        const path: string[] = [];
        let current: HTMLElement | null = element;

        while (current) {
            let segment = current.tagName.toLowerCase();

            const parent: HTMLElement | null = current.parentElement;

            if (parent) {
                const currentTagName = current.tagName;

                const siblings = Array.from(parent.children).filter(
                    (sibling: Element) =>
                        sibling.tagName === currentTagName
                );

                if (siblings.length > 1) {
                    const index = siblings.indexOf(current) + 1;
                    segment += `[${index}]`;
                }
            }

            path.unshift(segment);
            current = parent;
        }

        return '/' + path.join('/');
    }

    // Generate a relative XPath.
    generateRelative(element: HTMLElement): string {

        const strategies = [
            () => this.generateById(element),
            () => this.generateByAttribute(element),
            () => this.generateByText(element)
        ];

        for (const strategy of strategies) {
            const xpath = strategy();

            if (xpath) {
                return xpath;
            }
        }

        return this.generateRelativeByHierarchy(element);
    }

    // Generate relative XPath using element ID.
    generateById(element: HTMLElement): string | null {
        const id = element.id;

        if (!id) {
            return null;
        }

        const xpath = `//*[@id=${toXPathLiteral(id)}]`;

        return this.validateUniqueness(element, xpath)
            ? xpath
            : null;
    }

    // Generate XPath using meaningful attributes.
    generateByAttribute(element: HTMLElement): string | null {

        const attributes = [
            'data-testid',
            'data-test',
            'data-cy',
            'name',
            'aria-label',
            'placeholder',
            'role',
            'type'
        ];

        for (const attribute of attributes) {
            const value = element.getAttribute(attribute);

            if (!value) {
                continue;
            }

            const xpath =
                `//${element.tagName.toLowerCase()}` +
                `[@${attribute}=${toXPathLiteral(value)}]`;

            if (this.validateUniqueness(element, xpath)) {
                return xpath;
            }
        }

        return null;
    }

    // Generate XPath using exact normalized text.
    generateByText(element: HTMLElement): string | null {

        const text = element.textContent
            ?.replace(/\s+/g, ' ')
            .trim();

        if (!text) {
            return null;
        }

        const xpath =
            `//${element.tagName.toLowerCase()}` +
            `[normalize-space(.)=${toXPathLiteral(text)}]`;

        return this.validateUniqueness(element, xpath)
            ? xpath
            : null;
    }

    // Generate a relative XPath using the nearest useful ancestor.
    generateRelativeByHierarchy(element: HTMLElement): string {

        const path: string[] = [];
        let current: HTMLElement | null = element;

        while (current) {

            let segment = current.tagName.toLowerCase();

            const parent: HTMLElement | null = current.parentElement;

            if (parent) {

                const currentTagName = current.tagName;

                const siblings = Array.from(parent.children).filter(
                    (sibling: Element) =>
                        sibling.tagName === currentTagName
                );

                if (siblings.length > 1) {
                    const index = siblings.indexOf(current) + 1;
                    segment += `[${index}]`;
                }
            }

            path.unshift(segment);

            // Try using the current hierarchy as a document-rooted XPath.
            const candidate = '//' + path.join('/');

            if (this.validateUniqueness(element, candidate)) {
                return candidate;
            }

            // Try a genuinely relative XPath from this ancestor.
            const relativeCandidate = './/' + path.join('/');

            if (this.validateUniqueness(element, relativeCandidate)) {
                return relativeCandidate;
            }

            current = parent;
        }

        // Last-resort relative XPath.
        return './/' + path.join('/');
    }

    // Generate the best available XPath.
    generateBest(element: HTMLElement): string {

        const strategies = [
            () => this.generateById(element),
            () => this.generateByAttribute(element),
            () => this.generateByText(element)
        ];

        for (const strategy of strategies) {
            const xpath = strategy();

            if (xpath) {
                return xpath;
            }
        }

        return this.generateRelative(element);
    }

    // Validate whether XPath uniquely identifies the element.
    validateUniqueness(
        element: HTMLElement,
        xpath: string
    ): boolean {

        try {
            const doc = element.ownerDocument;

            const result = doc.evaluate(
                xpath,
                doc,
                null,
                XPathResult.ORDERED_NODE_SNAPSHOT_TYPE,
                null
            );

            return (
                result.snapshotLength === 1 &&
                result.snapshotItem(0) === element
            );

        } catch (error) {
            console.error(
                'XPath validation failed:',
                error
            );

            return false;
        }
    }
}
