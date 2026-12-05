/** The shape of equipment.qr_token. */
export const isQrToken = (value: string) => /^[0-9a-f]{32}$/.test(value);
