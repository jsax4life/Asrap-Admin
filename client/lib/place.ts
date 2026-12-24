/** Ville et pays d'un compte, prêts à afficher. `null` = la personne ne les a pas donnés. */
const MISSING = ['', 'unknown'];
const given = (value?: string | null) => (MISSING.includes((value ?? '').trim().toLowerCase()) ? null : value!.trim());

export function placeOf(account: { city?: string | null; country?: string | null }, language = 'fr') {
  const city = given(account.city);
  // Le serveur écrit « Chad » d'office quand rien n'a été choisi : sans ville, ce pays n'est pas une réponse.
  const country = city ? given(account.country) : null;
  const isChad = country === 'Chad' || country === 'Tchad';
  return { city, country: isChad ? (language.startsWith('fr') ? 'Tchad' : 'Chad') : country };
}
