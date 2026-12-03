export const templateBaseVersion = '1.1.0';

export function isState(value: unknown): boolean {
  if (typeof value !== 'object' || value === null) return false;
  return true;
}
