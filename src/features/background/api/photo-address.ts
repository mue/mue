const UNSPLASH = /^https:\/\/images\.unsplash\.com\//;

export const sameEachTime = (address: string) => {
  return UNSPLASH.test(address) ? address.split('?')[0]! : address;
};
