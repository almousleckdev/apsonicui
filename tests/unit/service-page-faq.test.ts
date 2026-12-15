import { describe, expect, it } from 'vitest';
import { addFaq, createEmptyFaq, moveFaq, removeFaq, resolveFaq } from '@/lib/service-page/faq';
import type { ServiceFaqItem } from '@/lib/types/service-page';

const full: ServiceFaqItem = {
  id: 'a', questionEn: 'EN Q', questionFr: 'FR Q', questionZh: 'ZH Q',
  answerEn: 'EN A', answerFr: 'FR A', answerZh: 'ZH A',
};

describe('resolveFaq', () => {
  it('shows the visitor locale', () => {
    expect(resolveFaq(full, 'fr')).toEqual({ question: 'FR Q', answer: 'FR A' });
  });
  it('falls back to English when a translation is blank or missing', () => {
    const partial = { ...full, questionFr: '  ', answerFr: undefined };
    expect(resolveFaq(partial, 'fr')).toEqual({ question: 'EN Q', answer: 'EN A' });
  });
});

describe('list edits', () => {
  it('adds, removes, and reorders by id', () => {
    const one = addFaq([], createEmptyFaq());
    expect(one).toHaveLength(1);
    const two = addFaq(one, { ...full, id: 'b' });
    expect(moveFaq(two, 'b', 'up').map((f) => f.id)).toEqual(['b', one[0].id]);
    expect(removeFaq(two, 'b').map((f) => f.id)).toEqual([one[0].id]);
  });
});
