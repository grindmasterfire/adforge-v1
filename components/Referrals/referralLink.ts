// Live Firebase Hosting domain (the Android TWA verifies this host too). The old
// adforge.win base was never registered, so every shared link and QR was dead.
// Hosting rewrites /join to the app, which stores ?ref= until signup.
export const REFERRAL_HOST = 'adforgev1.web.app';

export const referralLink = (code: string): string => `https://${REFERRAL_HOST}/join?ref=${code}`;
