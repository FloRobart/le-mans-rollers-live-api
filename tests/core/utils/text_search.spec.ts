import { matchesFuzzily, normalizeText } from '@/core/utils/text_search';

describe('normalizeText', () => {
    it('ignores case, accents and surrounding spaces', () => {
        expect(normalizeText("  L'ÉQUIPE THÉORIQUEMENT PRÊTE ")).toBe("l'equipe theoriquement prete");
    });
});

describe('matchesFuzzily', () => {
    it('matches a part of the text', () => {
        expect(matchesFuzzily('GROL VANNES JEUNES', 'vannes')).toBe(true);
    });

    it('matches without the accents', () => {
        expect(matchesFuzzily("L'ÉQUIPE THÉORIQUEMENT PRÊTE", 'equipe theoriquement')).toBe(true);
    });

    it('tolerates a typo on a word long enough', () => {
        expect(matchesFuzzily('ROLLERBLADE MARATHON', 'rolerblade')).toBe(true);
    });

    it('does not tolerate typos on short queries', () => {
        expect(matchesFuzzily('TEAM 45', '12')).toBe(false);
        expect(matchesFuzzily('PUMBA', 'pum')).toBe(true);
        expect(matchesFuzzily('PUMBA', 'pam')).toBe(false);
    });

    it('rejects a text that has nothing in common', () => {
        expect(matchesFuzzily('CORSICA ROLLER SOLO', 'vannes')).toBe(false);
    });
});
