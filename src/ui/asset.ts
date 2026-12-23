/** The URL of a file in `assets/` (the public folder). */
export function assetUrl(path: string): string {
  return `${import.meta.env.BASE_URL}${path}`;
}
