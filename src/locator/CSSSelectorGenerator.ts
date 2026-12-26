
export class CSSSelectorGenerator {

    private escapeIdentifier(value: string): string {
        return CSS.escape(value);
    }

    // Escape values used inside quoted CSS attribute selectors.
    private escapeAttributeValue(value: string): string {
        return value
            .replace(/\\/g, '\\\\')
            .replace(/"/g, '\\"')
            .replace(/\n/g, '\\a ')
            .replace(/\r/g, '\\d ')
            .replace(/\f/g, '\\c ');
    }

    private buildAttributeSelector(
        element: HTMLElement,
        attribute: string,
        value: string
    ): string {
        const tag = element.tagName.toLowerCase();

        return `${tag}[${attribute}="${this.escapeAttributeValue(value)}"]`;
    }

    // Generate a CSS selector using the element ID.
    generateById(element: HTMLElement): string | null {
        const id = element.id;

        if (!id) {
            return null;
        }

        const selector = `#${this.escapeIdentifier(id)}`;

        return this.validateUniqueness(element, selector)
            ? selector
            : null;
    }

    // Generate a selector using dedicated testing attributes.
    generateByTestAttribute(element: HTMLElement): string | null {

        const attributes = [
            'data-testid',
            'data-test',
            'data-cy'
        ];

        for (const attribute of attributes) {

            const value = element.getAttribute(attribute);

            if (!value) {
                continue;
            }

            const selector = this.buildAttributeSelector(
                element,
                attribute,
                value
            );

            if (this.validateUniqueness(element, selector)) {
                return selector;
            }
        }

        return null;
    }

    // Generate a selector using meaningful attributes.
    generateByAttribute(element: HTMLElement): string | null {

        const attributes = [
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

            const selector = this.buildAttributeSelector(
                element,
                attribute,
                value
            );

            if (this.validateUniqueness(element, selector)) {
                return selector;
            }
        }

        return null;
    }

    // Generate a selector using element classes.

generateByClass(element: HTMLElement): string | null {

    const classes = Array.from(element.classList);

    if (classes.length === 0) {
        return null;
    }

    // Reject classes that look automatically generated.
    const stableClasses = classes.filter(
        className => !this.isLikelyGeneratedClass(className)
    );

    if (stableClasses.length === 0) {
        return null;
    }

    // Prefer a small number of meaningful classes.
    // Avoid creating selectors containing every class.
    const candidates: string[] = [];

    for (const className of stableClasses) {

        candidates.push(
            `${element.tagName.toLowerCase()}.${this.escapeIdentifier(className)}`
        );
    }

    // Try combinations of two stable classes.
    for (let i = 0; i < stableClasses.length; i++) {
        for (let j = i + 1; j < stableClasses.length; j++) {

            candidates.push(
                `${element.tagName.toLowerCase()}.` +
                `${this.escapeIdentifier(stableClasses[i])}.` +
                `${this.escapeIdentifier(stableClasses[j])}`
            );
        }
    }

    for (const selector of candidates) {

        if (this.validateUniqueness(element, selector)) {
            return selector;
        }
    }

    return null;
}

// Identify potentially generated CSS class names.
private isLikelyGeneratedClass(className: string): boolean {

    const patterns = [

        // Common obfuscated class patterns.
        /^x[a-z0-9]{5,}$/i,

        // Long hexadecimal or hash-like values.
        /^[a-f0-9]{8,}$/i,

        // Long numeric identifiers.
        /^\d{6,}$/,

        // CSS module-style generated names.
        /__[a-z0-9_-]{5,}$/i,

        // Common generated framework prefixes.
        /^(css|sc|jsx|emotion)-[a-z0-9_-]{5,}$/i
    ];

    return patterns.some(pattern => pattern.test(className));
}


    // Generate the shortest unique DOM hierarchy selector.
    generateByHierarchy(element: HTMLElement): string {

        const path: string[] = [];
        let current: HTMLElement | null = element;

        while (current) {

            let segment = current.tagName.toLowerCase();

const parent: HTMLElement | null = current.parentElement;

if (parent) {
    const currentTagName = current.tagName;

    const siblings = Array.from(parent.children).filter(
        (sibling: Element) => sibling.tagName === currentTagName
    );

    if (siblings.length > 1) {
        const index = siblings.indexOf(current) + 1;
        segment += `:nth-of-type(${index})`;
    }
}

            path.unshift(segment);

            const selector = path.join(' > ');

            if (this.validateUniqueness(element, selector)) {
                return selector;
            }

            current = parent;
        }

        return path.join(' > ');
    }

    // Validate whether a selector uniquely identifies the element.
    validateUniqueness(
        element: HTMLElement,
        selector: string
    ): boolean {

        try {

            const doc = element.ownerDocument;

            const result = doc.querySelectorAll(selector);

            return (
                result.length === 1 &&
                result[0] === element
            );

        } catch (error) {

            console.error(
                'CSS selector validation failed:',
                error
            );

            return false;
        }
    }

    // Generate the best available CSS selector.
    generateBest(element: HTMLElement): string {

        const strategies = [
            () => this.generateById(element),
            () => this.generateByTestAttribute(element),
            () => this.generateByAttribute(element),
            () => this.generateByClass(element)
        ];

        for (const strategy of strategies) {

            const selector = strategy();

            if (selector) {
                return selector;
            }
        }

        return this.generateByHierarchy(element);
    }
}
