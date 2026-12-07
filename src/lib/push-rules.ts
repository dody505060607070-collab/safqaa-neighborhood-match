export const PUSH_CHANNEL = 'safqa_default';
export function notificationPath(path: unknown) {
  return typeof path === 'string' && path.startsWith('/') && !path.startsWith('//') && !/[\\\r\n]/.test(path) ? path : '/notifications';
}
export function staleFcm(status: number, body: string) {
  return status === 404 || body.includes('UNREGISTERED') || (status === 400 && body.includes('INVALID_ARGUMENT'));
}
export function staleApns(status: number, body: string) {
  return status === 410 || body.includes('BadDeviceToken') || body.includes('Unregistered');
}
export function shouldOfferPush(role: string | null, requests: number, officeStatus: string) {
  return role === 'client' ? requests > 0 : role === 'office' && officeStatus === 'approved';
}