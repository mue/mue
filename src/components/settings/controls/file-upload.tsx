type Props = { id: string; accept?: string; onLoad: (text: string) => void };

export function FileUpload({ id, accept, onLoad }: Props) {
  return (
    <input
      id={id}
      type="file"
      className="hidden"
      accept={accept}
      onChange={async (event) => {
        const file = event.target.files?.[0];
        event.target.value = '';
        if (file) onLoad(await file.text());
      }}
    />
  );
}

export default FileUpload;
