
export interface SemanticAttribute {
    name: string;
    value: string;
    category: 'testing' | 'semantic' | 'form';
}

export interface SemanticAnalysis {
    tagName: string;
    role: string;
    accessibleName: string;
    accessibleNameSource: string;
    attributes: SemanticAttribute[];
    inputType?: string;
    semanticQuality: 'High' | 'Medium' | 'Low';
    reasons: string[];
}

export class SemanticAnalyzer {

    analyze(element: HTMLElement): SemanticAnalysis {
        const tagName = element.tagName.toLowerCase();
        const role = this.getRole(element);
        const nameResult = this.getAccessibleName(element);
        const attributes = this.getUsefulAttributes(element);
        const inputType = element instanceof HTMLInputElement
            ? element.type
            : undefined;

        const reasons: string[] = [];

        if (role !== 'unknown') {
            reasons.push(`Element has a recognizable semantic role: ${role}.`);
        } else {
            reasons.push('No recognizable semantic role was identified.');
        }

        if (nameResult.name) {
            reasons.push(
                `Accessible-name candidate found through ${nameResult.source}.`
            );
        } else {
            reasons.push('No accessible-name candidate was identified.');
        }

        if (attributes.some(attribute => attribute.category === 'testing')) {
            reasons.push('Stable test-related attributes are available.');
        }

        let semanticQuality: SemanticAnalysis['semanticQuality'];

        if (role !== 'unknown' && nameResult.name) {
            semanticQuality = 'High';
        } else if (role !== 'unknown' || nameResult.name) {
            semanticQuality = 'Medium';
        } else {
            semanticQuality = 'Low';
        }

        return {
            tagName,
            role,
            accessibleName: nameResult.name,
            accessibleNameSource: nameResult.source,
            attributes,
            inputType,
            semanticQuality,
            reasons
        };
    }

    private getRole(element: HTMLElement): string {
        const explicitRole = element.getAttribute('role')?.trim();

        if (explicitRole) {
            return explicitRole.split(/\s+/)[0];
        }

        const tag = element.tagName.toLowerCase();

        switch (tag) {
            case 'button':
            case 'summary':
                return 'button';

            case 'a':
            case 'area':
                return element.hasAttribute('href') ? 'link' : 'unknown';

            case 'textarea':
                return 'textbox';

            case 'select':
                return (element as HTMLSelectElement).multiple ||
                    (element as HTMLSelectElement).size > 1
                    ? 'listbox'
                    : 'combobox';

            case 'input': {
                const type = (element as HTMLInputElement).type;

                const roles: Record<string, string> = {
                    button: 'button',
                    submit: 'button',
                    reset: 'button',
                    image: 'button',
                    checkbox: 'checkbox',
                    radio: 'radio',
                    range: 'slider',
                    number: 'spinbutton',
                    search: 'searchbox',
                    email: 'textbox',
                    tel: 'textbox',
                    url: 'textbox',
                    text: 'textbox',
                    password: 'textbox'
                };

                return roles[type] || 'unknown';
            }

            case 'img':
                return 'img';

            case 'main':
                return 'main';

            case 'nav':
                return 'navigation';

            case 'aside':
                return 'complementary';

            case 'h1':
            case 'h2':
            case 'h3':
            case 'h4':
            case 'h5':
            case 'h6':
                return 'heading';

            case 'ul':
            case 'ol':
                return 'list';

            case 'li':
                return 'listitem';

            case 'table':
                return 'table';

            case 'tr':
                return 'row';

            case 'td':
                return 'cell';

            case 'th':
                return 'columnheader';

            case 'progress':
                return 'progressbar';

            case 'meter':
                return 'meter';

            case 'dialog':
                return 'dialog';

            case 'fieldset':
                return 'group';

            default:
                return 'unknown';
        }
    }

    private getAccessibleName(
        element: HTMLElement
    ): { name: string; source: string } {

        const doc = element.ownerDocument;

        // 1. aria-labelledby
        const labelledBy = element.getAttribute('aria-labelledby');

        if (labelledBy) {
            const name = labelledBy
                .split(/\s+/)
                .map(id => doc.getElementById(id)?.textContent?.trim() || '')
                .filter(Boolean)
                .join(' ')
                .trim();

            if (name) {
                return { name, source: 'aria-labelledby' };
            }
        }

        // 2. aria-label
        const ariaLabel = element.getAttribute('aria-label')?.trim();

        if (ariaLabel) {
            return { name: ariaLabel, source: 'aria-label' };
        }

        // 3. Associated label
        const labels = Array.from(doc.querySelectorAll('label'))
            .filter(label => label.control === element);

        const labelText = labels
            .map(label => label.textContent?.trim() || '')
            .filter(Boolean)
            .join(' ')
            .trim();

        if (labelText) {
            return { name: labelText, source: 'label' };
        }

        // 4. Image alt text
        if (element instanceof HTMLImageElement && element.alt.trim()) {
            return { name: element.alt.trim(), source: 'alt' };
        }

        // 5. Button-like input value
        if (
            element instanceof HTMLInputElement &&
            ['button', 'submit', 'reset'].includes(element.type) &&
            element.value.trim()
        ) {
            return { name: element.value.trim(), source: 'value' };
        }

        // 6. Title
        const title = element.getAttribute('title')?.trim();

        if (title) {
            return { name: title, source: 'title' };
        }

        // 7. Visible text candidate
        const text = element.textContent?.replace(/\s+/g, ' ').trim();

        if (
            text &&
            ['button', 'a', 'summary', 'option'].includes(
                element.tagName.toLowerCase()
            )
        ) {
            return { name: text, source: 'text content' };
        }

        return { name: '', source: 'none' };
    }

    private getUsefulAttributes(
        element: HTMLElement
    ): SemanticAttribute[] {

        const definitions: {
            name: string;
            category: SemanticAttribute['category'];
        }[] = [
            { name: 'data-testid', category: 'testing' },
            { name: 'data-test', category: 'testing' },
            { name: 'data-cy', category: 'testing' },

            { name: 'aria-label', category: 'semantic' },
            { name: 'aria-labelledby', category: 'semantic' },
            { name: 'role', category: 'semantic' },
            { name: 'alt', category: 'semantic' },
            { name: 'title', category: 'semantic' },

            { name: 'name', category: 'form' },
            { name: 'type', category: 'form' },
            { name: 'placeholder', category: 'form' }
        ];

        return definitions
            .map(definition => ({
                ...definition,
                value: element.getAttribute(definition.name) || ''
            }))
            .filter(attribute => attribute.value.trim() !== '');
    }
}
