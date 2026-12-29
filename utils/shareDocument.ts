import { Share } from 'react-native';
import * as FileSystem from 'expo-file-system/legacy';
import { getCustomer } from './api';
import { getProfile } from './profileStorage';
import { documentFileName, documentHtml, documentSubject, documentText } from './documentContent';
import type { SendableDocument } from './documentContent';

/**
 * Hands an invoice or estimate to the iPhone share sheet as a PDF.
 *
 * BuildFlow has no mail server, so the contractor sends it from their own
 * Messages or Mail. Three things this has to get right:
 *
 *   1. Opening an email is not sending one. React Native's own Share reports
 *      whether the person finished. mailto: links and expo-sharing do not.
 *   2. A PDF problem must never kill the button. If the PDF cannot be made, or
 *      takes too long, the same content goes out as plain text.
 *   3. expo-print is loaded only when needed. If its native half were ever
 *      missing from a build, the app still opens and Send still works.
 */
export type SendOutcome =
  /** Handed to Mail, Messages, AirDrop and so on. */
  | 'sent'
  /** Copied, printed or saved to Files. The customer may not have it yet. */
  | 'kept'
  /** Closed the sheet. Nothing went anywhere. */
  | 'cancelled';

const KEPT = /CopyToPasteboard|SaveToFiles|\.Print$|Markup|SaveToCameraRoll/i;
const PDF_TIMEOUT_MS = 15000;

async function printPdf(doc: SendableDocument, html: string): Promise<string> {
  const Print = await import('expo-print');
  const { uri } = await Print.printToFileAsync({ html });
  // The customer sees this name: "Invoice-7F3A.pdf", not a random code.
  const named = uri.slice(0, uri.lastIndexOf('/') + 1) + documentFileName(doc);
  try {
    await FileSystem.deleteAsync(named, { idempotent: true });
    await FileSystem.moveAsync({ from: uri, to: named });
    return named;
  } catch {
    return uri;
  }
}

async function makePdf(doc: SendableDocument, html: string): Promise<string | null> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      printPdf(doc, html),
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error('PDF took too long')), PDF_TIMEOUT_MS);
      }),
    ]);
  } catch (e) {
    console.warn('[Share] No PDF, sending text instead', e);
    return null;
  } finally {
    if (timer) clearTimeout(timer);
  }
}

/** `onReady` runs just before the sheet opens, so the button never sticks. */
export async function shareDocument(doc: SendableDocument, onReady?: () => void): Promise<SendOutcome> {
  const [customer, profile] = await Promise.all([
    getCustomer(doc.customer_id).catch(() => null),
    getProfile(),
  ]);
  const pdf = await makePdf(doc, documentHtml(doc, customer, profile));
  onReady?.();
  const result = await Share.share(
    pdf ? { url: pdf } : { message: documentText(doc, customer, profile) },
    { subject: documentSubject(doc, profile) },
  );
  if (result.action !== Share.sharedAction) return 'cancelled';
  return KEPT.test(result.activityType || '') ? 'kept' : 'sent';
}
