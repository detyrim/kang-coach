// Where each tab was scrolled to, so it comes back to the same place.
// Any other page starts at the top. Reloading forgets.
const seen = new Map([["/coach", 0], ["/dashboard", 0], ["/record", 0]]);

export const placeIn = (path: string) => seen.get(path) ?? 0;

export function keepPlace(path: string, top: number) {
  if (seen.has(path)) seen.set(path, top);
}
