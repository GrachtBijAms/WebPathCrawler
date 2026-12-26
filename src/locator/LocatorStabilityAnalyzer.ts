
export interface StabilityResult {
    score: number;
    level: 'High' | 'Medium' | 'Low';
    reasons: string[];
}

export class LocatorStabilityAnalyzer {

    analyze(xpath: string, element: HTMLElement): StabilityResult {
        let score = 100;
        const reasons: string[] = [];

        // Check for dynamic-looking IDs
        const id = element.id;

        if (id && /[0-9]{3,}|[a-f0-9]{8,}/i.test(id)) {
            score -= 30;
            reasons.push('ID may contain dynamically generated values');
        }

        // Check for generated-looking class names
        const className = element.className;

        if (
            typeof className === 'string' &&
            /[a-zA-Z]+[_-][a-zA-Z0-9]{6,}/.test(className)
        ) {
            score -= 20;
            reasons.push('Class name may be dynamically generated');
        }

        // Check positional XPath
        if (/\[\d+\]/.test(xpath)) {
            score -= 25;
            reasons.push('XPath depends on element position');
        }

        // Check text-dependent XPath
        if (/text\(\)|normalize-space/.test(xpath)) {
            score -= 10;
            reasons.push('XPath depends on visible text');
        }

        // Reward stable testing attributes
        if (
            element.hasAttribute('data-testid') ||
            element.hasAttribute('data-test') ||
            element.hasAttribute('data-cy')
        ) {
            score = Math.min(100, score + 10);
            reasons.push('Uses a dedicated testing attribute');
        }

        score = Math.max(0, Math.min(100, score));

        let level: StabilityResult['level'];

        if (score >= 80) {
            level = 'High';
        } else if (score >= 50) {
            level = 'Medium';
        } else {
            level = 'Low';
        }

        if (reasons.length === 0) {
            reasons.push('No obvious instability indicators detected');
        }

        return {
            score,
            level,
            reasons
        };
    }
}
