const URL_PATTERN =
  /https?:\/\/(www\.)?[-a-zA-Z0-9@:%._+~#=]{1,256}\.[a-zA-Z0-9()]{1,63}\b([-a-zA-Z0-9()!@:%_+.~#?&//=]*)/g;
const EMAIL_PATTERN = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g;

export function urlParser(input: string) {
  return input
    .replace(URL_PATTERN, (url) => `<br/><a class="link" href="${url}" target="_blank">${url}</a>`)
    .replace(EMAIL_PATTERN, (email) => `<a class="link" href="mailto:${email}">${email}</a>`);
}
