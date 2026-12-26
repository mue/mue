export const paintOf = (style?: string) => {
  return style?.replace(/^background:\s*/, '').replace(/;$/, '');
};
