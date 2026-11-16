export const needsPhoneCompletion = (userId: string | null | undefined, phone: string | null, role: string | null) => Boolean(userId && !phone && role !== 'admin');

export function accountDestination(role: string | null, status: string, afterAuth?: string | null) {
  if (role === 'admin') return '/admin';
  const safe = afterAuth?.startsWith('/') && !afterAuth.startsWith('//') && !afterAuth.startsWith('/auth') && !afterAuth.startsWith('/admin');
  if (safe && afterAuth && (role === 'office' || !afterAuth.startsWith('/office'))) return afterAuth;
  if (role !== 'office') return '/home';
  return status === 'approved' ? '/office/home' : status === 'none' ? '/partner' : '/office/verification';
}

export function accountRole(staff: boolean, savedRole: string | null | undefined, hasOffice: boolean, intendedRole?: string | null, explicitChoice = false, setClientByAdmin = false): 'admin' | 'office' | 'client' {
  if (staff) return 'admin';
  if (hasOffice) return 'office';
  // A choice made on the account-type screen right before signing in beats an older saved choice.
  if (explicitChoice && (intendedRole === 'office' || intendedRole === 'client')) return intendedRole;
  // An administrator switched this account to a seeker: that beats a stale device-saved "office".
  if (setClientByAdmin) return 'client';
  if (savedRole === 'office') return 'office';
  return savedRole === 'client' ? 'client' : intendedRole === 'office' ? 'office' : 'client';
}