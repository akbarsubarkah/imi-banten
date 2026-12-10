import React from "react";

function renderInline(text: string, key: number) {
  // **bold** sederhana
  const parts = text.split(/(\*\*[^*]+\*\*)/g).filter(Boolean);
  return (
    <React.Fragment key={key}>
      {parts.map((part, i) =>
        part.startsWith("**") && part.endsWith("**") ? (
          <strong key={i}>{part.slice(2, -2)}</strong>
        ) : (
          <React.Fragment key={i}>{part}</React.Fragment>
        )
      )}
    </React.Fragment>
  );
}

export function RichText({ content, className = "prose-imi" }: { content: string; className?: string }) {
  const blocks = content.split(/\n{2,}/).map((b) => b.trim()).filter(Boolean);
  const nodes: React.ReactNode[] = [];
  let listBuffer: string[] = [];

  const flushList = (key: string) => {
    if (!listBuffer.length) return;
    nodes.push(
      <ul key={key}>
        {listBuffer.map((li, i) => (
          <li key={i}>{renderInline(li, i)}</li>
        ))}
      </ul>
    );
    listBuffer = [];
  };

  blocks.forEach((block, index) => {
    if (block.startsWith("- ")) {
      listBuffer.push(block.slice(2));
      return;
    }
    flushList(`list-${index}`);
    if (block.startsWith("## ")) {
      nodes.push(<h2 key={index}>{block.slice(3)}</h2>);
    } else if (block.startsWith("### ")) {
      nodes.push(<h3 key={index}>{block.slice(4)}</h3>);
    } else if (block.startsWith("> ")) {
      nodes.push(<blockquote key={index}>{block.slice(2)}</blockquote>);
    } else {
      nodes.push(<p key={index}>{renderInline(block, index)}</p>);
    }
  });
  flushList("list-end");

  return <div className={className}>{nodes}</div>;
}
