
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

    // Return the document or ShadowRoot containing the element.
    private getQueryRoot(element: Element): Document | ShadowRoot {
        const root = element.getRootNode();
        return root instanceof ShadowRoot ? root : element.ownerDocument;
    }

    // Generate a CSS selector using the element ID.
    generateById(element: HTMLElement): string | null {
        const id = element.id;
        if (!id) return null;

        const selector = `#${this.escapeIdentifier(id)}`;
        return this.validateUniqueness(element, selector) ? selector : null;
    }

    // Generate a selector using dedicated testing attributes.
    generateByTestAttribute(element: HTMLElement): string | null {
        const attributes = ['data-testid', 'data-test', 'data-cy'];

        for (const attribute of attributes) {
            const value = element.getAttribute(attribute);
            if (!value) continue;

            const selector = this.buildAttributeSelector(element, attribute, value);
            if (this.validateUniqueness(element, selector)) return selector;
        }

        return null;
    }

    // Generate a selector using meaningful attributes.
    generateByAttribute(element: HTMLElement): string | null {
        const attributes = ['name', 'aria-label', 'placeholder', 'role', 'type'];

        for (const attribute of attributes) {
            const value = element.getAttribute(attribute);
            if (!value) continue;

            const selector = this.buildAttributeSelector(element, attribute, value);
            if (this.validateUniqueness(element, selector)) return selector;
        }

        return null;
    }

    // Generate a selector using stable element classes.
    generateByClass(element: HTMLElement): string | null {
        const classes = Array.from(element.classList);
        if (classes.length === 0) return null;

        const stableClasses = classes.filter(
            className => !this.isLikelyGeneratedClass(className)
        );

        if (stableClasses.length === 0) return null;

        const tag = element.tagName.toLowerCase();
        const candidates: string[] = [];

        for (const className of stableClasses) {
            candidates.push(`${tag}.${this.escapeIdentifier(className)}`);
        }

        for (let i = 0; i < stableClasses.length; i++) {
            for (let j = i + 1; j < stableClasses.length; j++) {
                candidates.push(
                    `${tag}.${this.escapeIdentifier(stableClasses[i])}.${this.escapeIdentifier(stableClasses[j])}`
                );
            }
        }

        for (const selector of candidates) {
            if (this.validateUniqueness(element, selector)) return selector;
        }

        return null;
    }

    private isLikelyGeneratedClass(className: string): boolean {
        const patterns = [
            /^x[a-z0-9]{5,}$/i,
            /^[a-f0-9]{8,}$/i,
            /^\d{6,}$/,
            /__[a-z0-9_-]{5,}$/i,
            /^(css|sc|jsx|emotion)-[a-z0-9_-]{5,}$/i
        ];

        return patterns.some(pattern => pattern.test(className));
    }

    // Generate the shortest unique DOM hierarchy selector within the same root.
    generateByHierarchy(element: HTMLElement): string {
        const path: string[] = [];
        let current: HTMLElement | null = element;

        while (current) {
            let segment = current.tagName.toLowerCase();
            const parent: ParentNode | null = current.parentNode;

            // Include the ShadowRoot itself when calculating sibling position.
            if (parent instanceof Element || parent instanceof ShadowRoot) {
                const siblings = Array.from(parent.children).filter(
                    sibling => sibling.tagName === current!.tagName
                );

                if (siblings.length > 1) {
                    segment += `:nth-of-type(${siblings.indexOf(current) + 1})`;
                }
            }

            path.unshift(segment);
            const selector = path.join(' > ');

            if (this.validateUniqueness(element, selector)) {
                return selector;
            }

            current = current.parentElement;
        }

        return path.join(' > ');
    }

    // Validate uniqueness inside the element's own Document or ShadowRoot.
    validateUniqueness(element: HTMLElement, selector: string): boolean {
        try {
            const result = this.getQueryRoot(element).querySelectorAll(selector);

            return result.length === 1 && result[0] === element;
        } catch (error) {
            console.error('CSS selector validation failed:', error);
            return false;
        }
    }

    // Generate the best available CSS selector in the element's own root.
    generateBest(element: HTMLElement): string {
        const strategies = [
            () => this.generateById(element),
            () => this.generateByTestAttribute(element),
            () => this.generateByAttribute(element),
            () => this.generateByClass(element)
        ];

        for (const strategy of strategies) {
            const selector = strategy();
            if (selector) return selector;
        }

        return this.generateByHierarchy(element);
    }
}
