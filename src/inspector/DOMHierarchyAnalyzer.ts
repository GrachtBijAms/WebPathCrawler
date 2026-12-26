
export interface DOMAttribute {
    name: string;
    value: string;
}

export interface DOMNodeSummary {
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

export interface DOMHierarchyAnalysis {
    selected: DOMNodeSummary;
    ancestors: DOMNodeSummary[];
    siblings: DOMNodeSummary[];
    children: DOMNodeSummary[];
    nearestStableAncestor: DOMNodeSummary | null;
}

export class DOMHierarchyAnalyzer {
    private readonly maxAttributes = 12;
    private readonly maxTextLength = 80;
    private readonly maxAncestors = 10;
    private readonly maxRelatedNodes = 20;

    analyze(element: HTMLElement): DOMHierarchyAnalysis {
        const ancestors: DOMNodeSummary[] = [];
        const siblings: DOMNodeSummary[] = [];
        const children: DOMNodeSummary[] = [];

        // Collect ancestors, nearest first.
        let current: HTMLElement | null = element.parentElement;
        let depth = 1;

        while (current && depth <= this.maxAncestors) {
            ancestors.push(this.createSummary(current, depth, false));
            current = current.parentElement;
            depth++;
        }

        // Collect sibling elements.
        const parent: HTMLElement | null = element.parentElement;

        if (parent) {
            Array.from(parent.children)
                .filter((child: Element) => child !== element)
                .slice(0, this.maxRelatedNodes)
                .forEach((sibling: Element) => {
                    siblings.push(this.createSummary(sibling, 1, false));
                });
        }

        // Collect direct children.
        Array.from(element.children)
            .slice(0, this.maxRelatedNodes)
            .forEach((child: Element) => {
                children.push(this.createSummary(child, 1, false));
            });

        // Find nearest ancestor with potentially stable attributes.
        const nearestStableAncestor =
            ancestors.find(
                ancestor => ancestor.stableAttributes.length > 0
            ) ?? null;

        return {
            selected: this.createSummary(element, 0, true),
            ancestors,
            siblings,
            children,
            nearestStableAncestor
        };
    }

    private createSummary(
        element: Element,
        depth: number,
        isSelected: boolean
    ): DOMNodeSummary {
        const attributes = Array.from(element.attributes)
            .slice(0, this.maxAttributes)
            .map(attribute => ({
                name: attribute.name,
                value: attribute.value
            }));

        const stableAttributes = attributes.filter(
            attribute => this.isPotentiallyStable(attribute)
        );

        return {
            tagName: element.tagName.toLowerCase(),
            id: element.id,
            className:
                typeof (element as HTMLElement).className === 'string'
                    ? (element as HTMLElement).className
                    : '',
            attributes,
            textPreview: this.getTextPreview(element),
            childCount: element.children.length,
            depth,
            isSelected,
            stableAttributes
        };
    }

    private isPotentiallyStable(attribute: DOMAttribute): boolean {
        const name = attribute.name.toLowerCase();
        const value = attribute.value.trim();

        if (!value) return false;

        if (
            ['data-testid', 'data-test', 'data-cy'].includes(name)
        ) {
            return true;
        }

        if (['aria-label', 'name'].includes(name)) {
            return true;
        }

        if (name === 'id') {
            return !this.looksDynamic(value);
        }

        return false;
    }

    private looksDynamic(value: string): boolean {
        return (
            /^[0-9]+$/.test(value) ||
            /^[a-f0-9]{8,}$/i.test(value) ||
            /^[0-9a-f]{8}-[0-9a-f-]{27,}$/i.test(value) ||
            /^(react-|ember|vue-)/i.test(value)
        );
    }

    private getTextPreview(element: Element): string {
        const text = (element.textContent ?? '')
            .replace(/\s+/g, ' ')
            .trim();

        return text.length > this.maxTextLength
            ? `${text.slice(0, this.maxTextLength)}...`
            : text;
    }
}
