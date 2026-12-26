export const withProtocol = (url: string) => (/^https?:\/\//.test(url) ? url : `https://${url}`);
