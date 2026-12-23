export type TodoItem = { value: string; done: boolean };

export const todoSettings = {
  enabled: false,
  zoom: 100,
  name: '',
  items: [] as TodoItem[],
};
