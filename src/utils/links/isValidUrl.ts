const URL_PATTERN =
  /https?:\/\/(www\.)?[-a-zA-Z0-9@:%._~#=]{1,256}\.[a-zA-Z0-9()]{1,63}\b([-a-zA-Z0-9()!@:%_.~#?&=]*)/;

export function isValidUrl(url: string) {
  return URL_PATTERN.test(url);
}
