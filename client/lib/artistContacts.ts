import type { ArtistItem, ArtistListFilters, ArtistListResponse } from '@/services/artistService';

export type ArtistContact = Pick<ArtistItem, '_id' | 'stageName' | 'fullName' | 'email' | 'whatsappNumber'>;

/** Petites pages, l'une après l'autre : le serveur calcule des statistiques pour chaque artiste de la liste. */
const PAGE_SIZE = 20;

export async function fetchArtistContacts(
  listArtists: (filters: ArtistListFilters) => Promise<ArtistListResponse>,
  onProgress: (loaded: number, total: number) => void = () => {},
  isCancelled: () => boolean = () => false,
): Promise<ArtistContact[]> {
  const contacts = new Map<string, ArtistContact>();
  for (let page = 1, pages = 1; page <= pages && !isCancelled(); page += 1) {
    const response = await listArtists({ page, limit: PAGE_SIZE, sortBy: 'createdAt', sortOrder: 'asc', status: 'active' });
    response.data.forEach(({ _id, stageName, fullName, email, whatsappNumber }) =>
      contacts.set(_id, { _id, stageName, fullName, email, whatsappNumber }));
    pages = response.totalPages;
    onProgress(contacts.size, response.totalResults);
  }
  return [...contacts.values()];
}

const unique = (values: (string | null | undefined)[]) =>
  [...new Set(values.map((value) => value?.trim()).filter((value): value is string => Boolean(value)))];

/** Séparés par des virgules : se collent tels quels dans le champ Cci. */
export const emailsOf = (contacts: ArtistContact[]) => unique(contacts.map((c) => c.email?.toLowerCase()));
/** Un par ligne : se collent dans un tableur ou une liste de diffusion. */
export const numbersOf = (contacts: ArtistContact[]) => unique(contacts.map((c) => c.whatsappNumber));

/** Une cellule de tableur : sans tabulation ni retour à la ligne, et jamais lue comme une formule. */
const cell = (value?: string | null) => {
  const text = (value ?? '').replace(/\s+/g, ' ').trim();
  return /^[=+\-@]/.test(text) ? `'${text}` : text;
};

/** Colonnes séparées par des tabulations : se collent directement dans Excel ou Google Sheets. */
export const tableOf = (contacts: ArtistContact[], headers: string[]) =>
  [
    headers.join('\t'),
    ...contacts.map((c) => [cell(c.stageName), cell(c.fullName), cell(c.email), c.whatsappNumber?.trim() ?? ''].join('\t')),
  ].join('\n');
