import { describe, expect, it } from 'vitest';
import { checkForm, Promotion, PromotionForm, promotionStatus, toDay, toFormData } from './promotionService';

const now = new Date('2026-12-20T12:00:00Z').getTime();
const promotion = (change: Partial<Promotion> = {}): Promotion => ({
  _id: '1', title: 'Essai', description: 'Texte', type: 'Event Promotion', goToLink: 'https://exemple.test', startDate: '2026-12-19T00:00:00Z', endDate: '2026-12-25T00:00:00Z', ...change,
});
const form = (change: Partial<PromotionForm> = {}): PromotionForm => ({
  title: ' Essai ', description: 'Texte', type: 'Event Promotion', placement: 'banner', startDay: '2026-12-20', endDay: '2026-12-20', goToLink: 'https://exemple.test', image: new File(['x'], 'a.png', { type: 'image/png' }), ...change,
});

describe('promotions', () => {
  it("donne l'état, aussi pour les anciennes dates en millisecondes", () => {
    expect(promotionStatus(promotion(), now)).toBe('live');
    expect(promotionStatus(promotion({ startDate: String(now - 1000) }), now)).toBe('live');
    expect(promotionStatus(promotion({ startDate: '2026-12-21T00:00:00Z' }), now)).toBe('scheduled');
    expect(promotionStatus(promotion({ isActive: false }), now)).toBe('paused');
    expect(promotionStatus(promotion({ isActive: false, endDate: '2026-12-19T12:00:00Z' }), now)).toBe('ended');
  });

  it('vérifie le formulaire', () => {
    expect(checkForm(form(), false)).toBeNull();
    expect(checkForm(form({ title: ' ' }), false)).toBe('title');
    expect(checkForm(form({ endDay: '2026-12-19' }), false)).toBe('order');
    expect(checkForm(form({ goToLink: 'http://exemple.test' }), false)).toBe('link');
    expect(checkForm(form({ goToLink: 'javascript:alert(1)' }), false)).toBe('link');
    expect(checkForm(form({ image: null }), false)).toBe('image');
    expect(checkForm(form({ image: null }), true)).toBeNull();
    expect(checkForm(form({ image: new File(['x'], 'a.pdf', { type: 'application/pdf' }) }), false)).toBe('imageType');
  });

  it('couvre toute la journée et garde les mêmes jours à la modification', () => {
    const data = toFormData(form());
    const [start, end] = [String(data.get('startDate')), String(data.get('endDate'))];
    expect(new Date(end).getTime() - new Date(start).getTime()).toBe(86399000);
    expect([toDay(new Date(start)), toDay(new Date(end))]).toEqual(['2026-12-20', '2026-12-20']);
    expect(data.get('title')).toBe('Essai');
    expect(data.get('placement')).toBe('banner');
  });
});
