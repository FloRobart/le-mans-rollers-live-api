import { toRaceDate, toRaceTimeOrigin } from '@/core/utils/race_date';

describe('race date', () => {
    it('starts the day at midnight in Le Mans, in summer and in winter', () => {
        expect(toRaceTimeOrigin('2027-06-26')).toEqual(new Date('2027-06-26T00:00:00+02:00'));
        expect(toRaceTimeOrigin('2027-01-15')).toEqual(new Date('2027-01-15T00:00:00+01:00'));
    });

    it('finds the day back from its midnight', () => {
        expect(toRaceDate(new Date('2026-06-27T00:00:00+02:00'))).toBe('2026-06-27');
    });
});
