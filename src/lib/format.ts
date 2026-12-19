/** Small formatting helpers shared by the request, messages and payment screens. */

export const formatNaira = (amount: number) => `₦${Math.round(amount).toLocaleString('en-US')}`;

/** "400000" -> 400000, anything that is not a digit is ignored. */
export const parseAmount = (raw: string) => {
  const digits = raw.replace(/\D/g, '');
  return digits ? Number(digits) : 0;
};

/** Adds thousands separators while the person types: "400000" -> "400,000". */
export const groupDigits = (raw: string) => {
  const digits = raw.replace(/\D/g, '').slice(0, 12);
  return digits ? Number(digits).toLocaleString('en-US') : '';
};

export const clockTime = (iso: string) =>
  new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });

export const prettyDate = (isoDate: string) => {
  const date = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(date.getTime())) return isoDate;
  return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
};

/** "Starting rate: ₦350,000" -> "₦350,000" */
export const rateAmount = (rate: string) => (rate.includes(':') ? rate.split(':').slice(1).join(':').trim() : rate);
