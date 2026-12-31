export const toggled = <T>(list: T[], value: T) => {
  return list.includes(value) ? list.filter((other) => other !== value) : [...list, value];
};
