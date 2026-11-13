import { toE164 } from './phone';

/** Office delivery uses its nominated number, not the owner's sign-in number. */
export function notificationRecipient(officePhone?: string | null, authPhone?: string | null) {
  return (officePhone ? toE164(officePhone) : null) ?? (authPhone ? toE164(authPhone.startsWith('+') ? authPhone : `+${authPhone}`) : null);
}