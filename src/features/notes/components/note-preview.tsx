import Markdown from 'react-markdown';

export default function NotePreview({ text, label }: { text: string; label: string }) {
  return (
    <div
      role="document"
      aria-label={label}
      tabIndex={0}
      ref={(element) => element?.focus({ preventScroll: true })}
      className="box-border max-h-[50vh] overflow-y-auto px-4 pt-1 pb-4 text-[14px] leading-relaxed wrap-anywhere text-glass-foreground outline-none [&_a]:text-inherit [&_blockquote]:mx-0 [&_blockquote]:text-glass-muted [&_h1]:text-[20px] [&_h2]:text-[17px] [&_h3]:text-[15px] [&_img]:max-w-full [&_ol]:ps-5 [&_pre]:overflow-x-auto [&_ul]:ps-5 [&>*:first-child]:mt-0 [&>*:last-child]:mb-0"
    >
      <Markdown>{text}</Markdown>
    </div>
  );
}
