export type Note = { id: string; text: string; pinned: boolean };

export const notesSettings = {
  enabled: false,
  zoom: 100,
  name: '',
  id: '',
  text: '',
  pinned: false,
  others: [] as Note[],
};
