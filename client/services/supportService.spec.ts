import { describe, expect, it } from 'vitest';
import { filterRequests, replyLink, SupportRequest, SupportStatus } from './supportService';

const request = (status: SupportStatus, subject: string): SupportRequest => ({
  _id: subject, ticketId: `ASRAPA-${subject}`, userEmail: 'essai+1@exemple.test', subject, message: 'Texte', status, createdAt: '2026-12-20T10:00:00Z',
});
const all = [request('open', 'Son'), request('in_progress', 'Paiement'), request('resolved', 'Compte'), request('closed', 'Autre')];

describe('demandes de support', () => {
  it('range les demandes par onglet et cherche dans le sujet', () => {
    expect(filterRequests(all, 'all', '')).toHaveLength(4);
    expect(filterRequests(all, 'pending', '').map((r) => r.subject)).toEqual(['Son', 'Paiement']);
    expect(filterRequests(all, 'answered', '').map((r) => r.subject)).toEqual(['Compte', 'Autre']);
    expect(filterRequests(all, 'all', ' paie ').map((r) => r.subject)).toEqual(['Paiement']);
  });

  it("prépare l'e-mail de réponse sans laisser le sujet ajouter un destinataire", () => {
    const link = replyLink({ ...all[0], subject: 'Son & bcc=x?' }, 'Bonjour,');
    expect(link.startsWith('mailto:essai%2B1@exemple.test?subject=')).toBe(true);
    expect(link.split('&')).toHaveLength(2);
  });
});
