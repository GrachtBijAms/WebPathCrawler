
import type { LocatorCandidate } from './LocatorTypes';

export interface LocatorExplanation {
    strengths: string[];
    weaknesses: string[];
    summary: string;
}

export class LocatorExplainer {

    explain(candidate: LocatorCandidate): LocatorExplanation {

        const strengths: string[] = [];
        const weaknesses: string[] = [];

        const locator = candidate.value;

        // Correctness
        if (candidate.validation.matchedElement) {
            strengths.push('Correctly identifies the selected element.');
        } else {
            weaknesses.push('Does not identify the selected element.');
        }

        // Uniqueness
        if (candidate.validation.unique) {
            strengths.push('Uniquely identifies one element on the page.');
        } else {
            weaknesses.push(
                `Matches ${candidate.validation.count} elements instead of exactly one.`
            );
        }

        // Test attributes
        if (/data-testid|data-test|data-cy/i.test(locator)) {
            strengths.push('Uses a dedicated test automation attribute.');
        }

        // Semantic attributes
        if (/aria-label|aria-labelledby|role|name/i.test(locator)) {
            strengths.push('Uses a meaningful semantic attribute.');
        }

        // Stability
        if (candidate.stabilityScore >= 80) {
            strengths.push('Has a high estimated locator stability score.');
        } else if (candidate.stabilityScore < 50) {
            weaknesses.push('Has a low estimated locator stability score.');
        }

        // XPath positional expressions
        if (
            candidate.type === 'xpath' &&
            /\[\d+\]/.test(locator)
        ) {
            weaknesses.push('Depends on positional XPath indexing.');
        }

        // Absolute XPath
        if (
            candidate.type === 'xpath' &&
            locator.startsWith('/html')
        ) {
            weaknesses.push('Uses an absolute XPath tied to DOM hierarchy.');
        }

        // CSS positional selectors
        if (
            candidate.type === 'css' &&
            /:nth-(child|of-type)/i.test(locator)
        ) {
            weaknesses.push('Depends on positional CSS selection.');
        }

        // Invalid syntax
        if (!candidate.validation.valid) {
            weaknesses.push('The locator is not a valid selector.');
        }

        const summary = weaknesses.length === 0
            ? 'This locator has strong characteristics for test automation.'
            : strengths.length > weaknesses.length
                ? 'This locator has useful characteristics, but some risks remain.'
                : 'This locator has limitations that should be reviewed.';

        return {
            strengths,
            weaknesses,
            summary
        };
    }
}
