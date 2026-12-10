import { parseClockToMilliseconds } from '@/core/utils/duration';

describe('parseClockToMilliseconds', () => {
    it('parses a race time without decimals', () => {
        expect(parseClockToMilliseconds('14:05:45')).toBe(50_745_000);
    });

    it('parses a lap time made of minutes and seconds', () => {
        expect(parseClockToMilliseconds('06:25.80')).toBe(385_800);
    });

    it('parses a lap time with a single digit for the hours', () => {
        expect(parseClockToMilliseconds('2:16:39.54')).toBe(8_199_540);
    });

    it('keeps counting the hours past midnight', () => {
        expect(parseClockToMilliseconds('36:05:48.21')).toBe(129_948_210);
    });

    it('ignores the spaces around the clock', () => {
        expect(parseClockToMilliseconds(' 00:01.00 ')).toBe(1_000);
    });

    it.each(['', 'abc', '12', '1:2:3:4', '--:--.--', '12:xx'])('rejects the invalid clock "%s"', (clock) => {
        expect(parseClockToMilliseconds(clock)).toBeNull();
    });
});
