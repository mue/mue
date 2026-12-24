export function isValidUrl(url: string) {
  return /^https?:\/\//i.test(url) && URL.canParse(url);
}
