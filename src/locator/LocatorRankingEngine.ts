
import type {
    LocatorCandidate,
    RankedLocator
} from './LocatorTypes';

import type {
    AttributeUniquenessAnalysis
} from '../inspector/AttributeUniquenessAnalyzer';

export class LocatorRankingEngine {

    rank(
        candidates: LocatorCandidate[],
        attributeAnalysis?: AttributeUniquenessAnalysis
    ): RankedLocator[] {

        return candidates
            .map(candidate => {

                let score = 0;

                // 1. Correctness
                if (candidate.validation.matchedElement) {
                    score += 40;
                }

                // 2. Uniqueness
                if (candidate.validation.unique) {
                    score += 25;
                }

                // 3. Valid selector syntax
                if (candidate.validation.valid) {
                    score += 10;
                }

                // 4. Stability score
                score += (candidate.stabilityScore / 100) * 20;

                const usesTestAttribute =
                    this.usesTestAttribute(candidate.value);

                const usesDuplicateAttribute =
                    this.usesDuplicateAttribute(
                        candidate.value,
                        attributeAnalysis
                    );

                // 5. Test automation attribute bonus
                if (usesTestAttribute && !usesDuplicateAttribute) {
                    score += 5;
                }

                // 6. Semantic attribute bonus
                if (this.usesSemanticAttribute(candidate.value)) {
                    score += 3;
                }

                // 7. Duplicate attribute penalty
                if (usesDuplicateAttribute) {
                    score -= 15;
                }

                score = Math.round(
                    Math.max(0, Math.min(score, 100))
                );

                let recommendation: RankedLocator['recommendation'];

                if (
                    candidate.validation.valid &&
                    candidate.validation.matchedElement &&
                    candidate.validation.unique &&
                    score >= 80
                ) {
                    recommendation = 'Best';

                } else if (
                    candidate.validation.valid &&
                    candidate.validation.matchedElement &&
                    candidate.validation.unique &&
                    score >= 60
                ) {
                    recommendation = 'Good';

                } else {
                    recommendation = 'Weak';
                }

                return {
                    ...candidate,
                    rankingScore: score,
                    recommendation
                };

            })
            .sort((a, b) => b.rankingScore - a.rankingScore);
    }

    private usesTestAttribute(locator: string): boolean {
        return /data-testid|data-test|data-cy/i.test(locator);
    }

    private usesSemanticAttribute(locator: string): boolean {
        return /aria-label|aria-labelledby|role|name/i.test(locator);
    }

    private usesDuplicateAttribute(
        locator: string,
        analysis?: AttributeUniquenessAnalysis
    ): boolean {

        if (!analysis) {
            return false;
        }

        return analysis.findings.some(finding => {
            const attribute = finding.attribute;

            return (
                locator.includes(attribute) &&
                finding.value.length > 0 &&
                locator.includes(finding.value)
            );
        });
    }
}
