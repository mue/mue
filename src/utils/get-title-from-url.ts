export async function getTitleFromUrl(url: string) {
  try {
    let response = await fetch(url);

    if (response.redirected) {
      response = await fetch(response.url);
    }

    return new DOMParser().parseFromString(await response.text(), 'text/html').title;
  } catch {
    return url;
  }
}
