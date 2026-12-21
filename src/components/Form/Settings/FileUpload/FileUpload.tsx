import type { ChangeEvent } from 'react';

type Props = {
  id: string;
  type?: string;
  accept?: string;
  multiple?: boolean;
  loadFunction: ((text: string) => void) | ((files: File[]) => void);
};

export function FileUpload({ id, type, accept, loadFunction, multiple }: Props) {
  const upload = (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    event.target.value = '';
    if (!files.length) return;

    if (type !== 'settings') {
      (loadFunction as (files: File[]) => void)(files);
      return;
    }

    const reader = new FileReader();
    reader.onload = () => (loadFunction as (text: string) => void)(reader.result as string);
    reader.readAsText(files[0]!, 'UTF-8');
  };

  return (
    <input
      id={id}
      type="file"
      className="hidden"
      accept={accept}
      multiple={multiple ?? type !== 'settings'}
      onChange={upload}
    />
  );
}

export default FileUpload;
