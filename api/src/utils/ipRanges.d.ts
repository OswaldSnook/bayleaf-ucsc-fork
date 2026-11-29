export function address(ip: string | null): { value: bigint; bits: 32 | 128 } | null;
export function campusAddressStatus(ip: string | null, rangesConfig?: string): boolean | null;
