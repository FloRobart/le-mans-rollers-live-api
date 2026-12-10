import levenshtein from "tiny-levenshtein";



/* Below this length a typo tolerance matches almost anything ("12" is one edit away from every 2-digit number) */
const MINIMUM_LENGTH_FOR_TYPO_TOLERANCE = 4;
const MINIMUM_LENGTH_FOR_TWO_TYPOS = 8;

/* Unicode range of the accents left behind once a character is decomposed ("é" -> "e" + "´") */
const COMBINING_ACCENTS_PATTERN = /[̀-ͯ]/g;



/**
 * Normalizes a text so that comparisons ignore case, accents and surrounding spaces.
 * @param value The text to normalize.
 * @returns The normalized text.
 */
export function normalizeText(value: string): string {
    return value
        .normalize("NFD")
        .replace(COMBINING_ACCENTS_PATTERN, "")
        .toLowerCase()
        .trim();
}

/**
 * Tells whether a text matches a search query, tolerating typos on queries long enough.
 * @param candidate The text searched in.
 * @param query The text typed by the user.
 * @returns true when the candidate contains the query, or one of its words is close enough to it.
 */
export function matchesFuzzily(candidate: string, query: string): boolean {
    const normalizedCandidate = normalizeText(candidate);
    const normalizedQuery = normalizeText(query);

    if (normalizedCandidate.includes(normalizedQuery)) {
        return true;
    }

    const allowedTypos = countAllowedTypos(normalizedQuery);
    if (allowedTypos === 0) {
        return false;
    }

    const comparedTexts = [normalizedCandidate, ...normalizedCandidate.split(/\s+/)];

    return comparedTexts.some((comparedText) => levenshtein(comparedText, normalizedQuery) <= allowedTypos);
}

/**
 * Computes how many typos are tolerated for a query: the longer the query, the more tolerant.
 * @param query The normalized query.
 * @returns The maximum edit distance accepted between the query and a matching word.
 */
function countAllowedTypos(query: string): number {
    if (query.length < MINIMUM_LENGTH_FOR_TYPO_TOLERANCE) {
        return 0;
    }

    return query.length < MINIMUM_LENGTH_FOR_TWO_TYPOS ? 1 : 2;
}
