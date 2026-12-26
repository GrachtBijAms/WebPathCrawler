
export type LocatorType = 'xpath' | 'css';

export interface StabilityResult {
    score: number;
    level: 'High' | 'Medium' | 'Low';
    reasons: string[];
}

export class LocatorQualityAnalyzer {

    analyze(
        locator: string,
        type: LocatorType,
        element: HTMLElement
    ): StabilityResult {

        let score = 100;
        const reasons: string[] = [];

        const selector = locator.trim();

        // 1. Check whether the locator uses a dynamic ID
        const usesId =
            type === 'css'
                ? /#[\w-]+|\[id\s*=/i.test(selector)
                : /@id\s*=/.test(selector);

        if (usesId && element.id && this.hasDynamicValue(element.id)) {
            score -= 30;
            reasons.push(
                'Locator uses an ID that may be dynamically generated'
            );
        }

        // 2. Check whether the locator uses dynamic classes
        const usesClass =
            type === 'css'
                ? /\.[\w-]+|\[class\s*=/i.test(selector)
                : /@class\s*=|contains\s*\([^)]*@class/i.test(selector);

        if (usesClass) {
            const hasDynamicClass = Array.from(element.classList)
                .some(className => this.hasDynamicValue(className));

            if (hasDynamicClass) {
                score -= 20;
                reasons.push(
                    'Locator uses a class that may be dynamically generated'
                );
            }
        }

        // 3. XPath-specific analysis
        if (type === 'xpath') {

            if (/\[\s*\d+\s*\]/.test(selector)) {
                score -= 25;
                reasons.push(
                    'XPath depends on element position'
                );
            }

            if (/text\(\)|normalize-space/i.test(selector)) {
                score -= 10;
                reasons.push(
                    'XPath depends on element text'
                );
            }

            if (/^\/html(?:\/|$)/i.test(selector)) {
                score -= 20;
                reasons.push(
                    'Absolute XPath depends on the page DOM hierarchy'
                );
            }
        }

        // 4. CSS-specific analysis
        if (type === 'css') {

            if (
                /:nth-child\(|:nth-of-type\(|:first-child|:last-child/i.test(
                    selector
                )
            ) {
                score -= 25;
                reasons.push(
                    'CSS selector depends on element position'
                );
            }

            if (selector.includes('>')) {
                score -= 10;
                reasons.push(
                    'CSS selector depends on direct DOM hierarchy'
                );
            }

            if (/^[a-z][a-z0-9-]*$/i.test(selector)) {
                score -= 15;
                reasons.push(
                    'CSS selector uses only the element tag'
                );
            }
        }

        // 5. Reward dedicated testing attributes
        const testAttributes = [
            'data-testid',
            'data-test',
            'data-cy'
        ];

        const usesTestAttribute = testAttributes.some(
            attribute => this.usesAttribute(selector, type, attribute)
        );

        if (usesTestAttribute) {
            score += 15;
            reasons.push(
                'Locator uses a dedicated testing attribute'
            );
        }

        // 6. Reward semantic attributes when used by the locator
        const semanticAttributes = [
            'aria-label',
            'aria-labelledby',
            'name',
            'role'
        ];

        const usesSemanticAttribute = semanticAttributes.some(
            attribute => this.usesAttribute(selector, type, attribute)
        );

        if (usesSemanticAttribute) {
            score += 10;
            reasons.push(
                'Locator uses a meaningful semantic attribute'
            );
        }

        // 7. Check for an empty or whitespace-only selector
        if (!selector) {
            score = 0;
            reasons.push('Locator is empty');
        }

        // 8. Normalize score
        score = Math.max(0, Math.min(100, Math.round(score)));

        // 9. Determine stability level
        let level: StabilityResult['level'];

        if (score >= 80) {
            level = 'High';
        } else if (score >= 50) {
            level = 'Medium';
        } else {
            level = 'Low';
        }

        if (reasons.length === 0) {
            reasons.push(
                'No obvious instability indicators detected'
            );
        }

        return {
            score,
            level,
            reasons
        };
    }

    private usesAttribute(
        locator: string,
        type: LocatorType,
        attribute: string
    ): boolean {

        if (type === 'css') {
            const escapedAttribute = attribute.replace(
                /[-]/g,
                '\\-'
            );

            return new RegExp(
                `\\[\\s*${escapedAttribute}(?:\\s*[~|^$*]?=)`,
                'i'
            ).test(locator);
        }

        return new RegExp(
            `@${attribute}(?:\\s*=|\\s*\\])`,
            'i'
        ).test(locator);
    }

    private hasDynamicValue(value: string): boolean {

        const patterns = [
            // UUID
            /^[a-f0-9]{8}-[a-f0-9]{4}-[1-8][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i,

            // Long hexadecimal identifiers
            /^[a-f0-9]{12,}$/i,

            // Long numeric identifiers
            /^\d{6,}$/,

            // Common generated suffixes
            /(?:^|[-_])[a-f0-9]{8,}$/i,

            // Common framework-generated identifiers
            /^(?:react-|ember|ng-|mui-)[a-z0-9_-]*\d{4,}/i
        ];

        return patterns.some(pattern => pattern.test(value));
    }
}
