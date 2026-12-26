export interface CollectedAttribute {
    name: string;
    value: string;
    count: number;
    isUnique: boolean;
}

export interface ElementAttributeSnapshot {
    tagName: string;
    id: string;
    name: string;
    classes: string[];
    attributes: CollectedAttribute[];
    rootType: 'document' | 'shadow-root';
}

/**
 * Collects the selected element's attributes and checks their uniqueness
 * within the Document or ShadowRoot that actually contains the element.
 */
export class AttributeCollector {
    collect(element: Element): ElementAttributeSnapshot {
        const root = element.getRootNode();
        const queryRoot: Document | ShadowRoot =
            root instanceof ShadowRoot ? root : element.ownerDocument;

        const attributes = Array.from(element.attributes).map(attribute => {
            const value = attribute.value;
            let count = 0;

            if (value.trim()) {
                const selector = `[${CSS.escape(attribute.name)}]`;

                try {
                    count = Array.from(queryRoot.querySelectorAll(selector))
                        .filter(candidate =>
                            candidate.getAttribute(attribute.name) === value
                        ).length;
                } catch (error) {
                    console.warn(
                        `Could not check uniqueness for attribute "${attribute.name}":`,
                        error
                    );
                }
            }

            return {
                name: attribute.name,
                value,
                count,
                isUnique: count === 1
            };
        });

        return {
            tagName: element.tagName.toLowerCase(),
            id: element.getAttribute('id') || '',
            name: element.getAttribute('name') || '',
            classes: Array.from(element.classList),
            attributes,
            rootType: root instanceof ShadowRoot ? 'shadow-root' : 'document'
        };
    }
}
