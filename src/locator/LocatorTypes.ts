
export type LocatorStrategy =
    | 'relative'
    | 'absolute'
    | 'css';

export type LocatorType = 'xpath' | 'css';

export type LocatorRecommendation =
    | 'Best'
    | 'Good'
    | 'Weak';

export interface LocatorValidation {
    valid: boolean;
    unique: boolean;
    matchedElement: boolean;
    count: number;
    message: string;
}

export interface LocatorCandidate {
    strategy: LocatorStrategy;
    type: LocatorType;
    value: string;
    validation: LocatorValidation;
    stabilityScore: number;
}

export interface RankedLocator extends LocatorCandidate {
    rankingScore: number;
    recommendation: LocatorRecommendation;
}
