export interface ReceiptRow { reference: string; amount: number }

/** Reads "TID amount" lines. The amount is the last value and may be written as 5000, 5,000, 5000.00 or Rs. 5,000. */
export function parseReceipts(text: string): { rows: ReceiptRow[]; bad: string[] } {
  const rows: ReceiptRow[] = []; const bad: string[] = [];
  for (const line of text.split('\n').map((l) => l.trim()).filter(Boolean)) {
    const m = line.match(/^(.+?)(?:\s*[,;|\t]\s*|\s+)(?:(?:Rs\.?|PKR)\s*)?(\d{1,3}(?:,\d{2,3})+(?:\.\d{1,2})?|\d+(?:\.\d{1,2})?)$/i);
    const reference = m?.[1].trim() ?? '';
    const amount = Number((m?.[2] ?? '').replace(/,/g, ''));
    if (reference.replace(/[^a-z0-9]/gi, '').length < 6 || !(amount > 0)) bad.push(line);
    else if (!rows.some((r) => r.reference === reference)) rows.push({ reference, amount });
  }
  return { rows, bad };
}
