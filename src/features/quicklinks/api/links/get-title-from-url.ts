const TITLE_TIMEOUT = 3000;

const siteName = (url: string) => {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
};

export async function getTitleFromUrl(url: string) {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(TITLE_TIMEOUT) });

    if (!response.ok) {
      return siteName(url);
    }

    const page = new DOMParser().parseFromString(await response.text(), 'text/html');

    return page.title.trim() || siteName(url);
  } catch {
    return siteName(url);
  }
}
