import { describe, expect, it } from 'vitest';
import { campaignState, chadDay, giftCost, JanvioseCampaign, settingsOf } from './janvioseService';

const campaign: JanvioseCampaign = {
  open: true, running: true, startsAt: '2027-01-05T23:00:00.000Z', endsAt: '2027-01-31T23:00:00.000Z',
  friendsNeeded: 10, maxRewards: 1000, maxWeeks: 10000, rewardsGiven: 0, weeksGiven: 0,
};

describe('La Janviose', () => {
  it("lit les jours à l'heure du Tchad, dernier jour compris", () => {
    expect(chadDay('2027-01-05T23:00:00.000Z')).toBe('2027-01-06');
    expect(settingsOf(campaign)).toMatchObject({ firstDay: '2027-01-06', lastDay: '2027-01-31' });
    expect(settingsOf({ ...campaign, startsAt: null, endsAt: null })).toMatchObject({ firstDay: '', lastDay: '' });
  });

  it("dit l'état de la campagne", () => {
    const now = new Date('2027-01-10T10:00:00Z');
    expect(campaignState(campaign, now)).toBe('open');
    expect(campaignState({ ...campaign, running: false }, now)).toBe('scheduled');
    expect(campaignState({ ...campaign, open: false, running: false }, now)).toBe('closed');
    expect(campaignState(campaign, new Date('2027-02-01T10:00:00Z'))).toBe('ended');
  });

  it('calcule le coût des cadeaux', () => {
    const cost = { month: [708.6, 1950], week: [165.34, 455] } as { month: [number, number]; week: [number, number] };
    expect(giftCost(cost, 1000, 10000)).toEqual([2362000, 6500000]);
    expect(giftCost(cost, 0, 0)).toEqual([0, 0]);
  });
});
