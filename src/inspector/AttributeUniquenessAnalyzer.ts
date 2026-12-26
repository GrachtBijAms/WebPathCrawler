
export type AttributeFindingSeverity = 'error' | 'warning' | 'info';

export interface AttributeFinding {
    attribute: string;
    value: string;
    count: number;
    severity: AttributeFindingSeverity;
    message: string;
}

export interface AttributeUniquenessAnalysis {
    findings: AttributeFinding[];
    hasDuplicateId: boolean;
    hasDuplicateTestAttribute: boolean;
}

export class AttributeUniquenessAnalyzer {
    private readonly attributes = [
        'id',
        'data-testid',
        'data-test',
        'data-cy',
        'aria-label',
        'name'
    ];

    analyze(element: Element): AttributeUniquenessAnalysis {
        const document = element.ownerDocument;
        const allElements = Array.from(
            document.getElementsByTagName('*')
        );

        const findings: AttributeFinding[] = [];

        for (const attribute of this.attributes) {
            const value = element.getAttribute(attribute);

            if (!value || !value.trim()) {
                continue;
            }

            const count = allElements.filter(
                candidate =>
                    candidate.getAttribute(attribute) === value
            ).length;

            if (count <= 1) {
                continue;
            }

            let severity: AttributeFindingSeverity = 'info';

            if (attribute === 'id') {
                severity = 'error';
            } else if (
                ['data-testid', 'data-test', 'data-cy'].includes(attribute)
            ) {
                severity = 'warning';
            }

            findings.push({
                attribute,
                value,
                count,
                severity,
                message: `${attribute}="${value}" is shared by ${count} elements.`
            });
        }

        return {
            findings,
            hasDuplicateId: findings.some(
                finding =>
                    finding.attribute === 'id'
            ),
            hasDuplicateTestAttribute: findings.some(
                finding =>
                    ['data-testid', 'data-test', 'data-cy'].includes(
                        finding.attribute
                    )
            )
        };
    }
}
