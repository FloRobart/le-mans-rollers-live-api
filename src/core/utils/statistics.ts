/**
 * Computes the median of a list of numbers.
 * @param values The numbers to analyse. The array is not modified.
 * @returns The median, or null when the list is empty.
 */
export function median(values: number[]): number | null {
    if (values.length === 0) {
        return null;
    }

    const sortedValues = [...values].sort((first, second) => first - second);
    const middleIndex = Math.floor(sortedValues.length / 2);

    if (sortedValues.length % 2 === 1) {
        return sortedValues[middleIndex];
    }

    return (sortedValues[middleIndex - 1] + sortedValues[middleIndex]) / 2;
}
