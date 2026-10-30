import React, { useState } from 'react';

// Keywords across common languages (Java, JS, TS, Python, C, C++, C#, Go, Rust)
const KEYWORDS = new Set([
  'abstract', 'as', 'async', 'await', 'break', 'case', 'catch', 'class', 'const', 'continue',
  'debugger', 'default', 'delete', 'do', 'else', 'enum', 'export', 'extends', 'finally',
  'for', 'from', 'function', 'get', 'if', 'implements', 'import', 'in', 'instanceof',
  'interface', 'let', 'new', 'of', 'package', 'private', 'protected', 'public', 'return',
  'set', 'static', 'super', 'switch', 'this', 'throw', 'throws', 'try', 'typeof', 'var',
  'void', 'while', 'with', 'yield', 'def', 'elif', 'lambda', 'pass', 'self', 'fn', 'mut',
  'pub', 'struct', 'impl', 'trait', 'where', 'use', 'mod', 'type'
]);

// Standard types
const TYPES = new Set([
  'boolean', 'byte', 'char', 'double', 'float', 'int', 'long', 'short', 'String', 'System',
  'Scanner', 'Integer', 'Double', 'Boolean', 'List', 'Map', 'Set', 'ArrayList', 'HashMap',
  'HashSet', 'Optional', 'Collectors', 'Stream', 'Object', 'Promise', 'Array', 'Number',
  'Record', 'i32', 'i64', 'u32', 'u64', 'f32', 'f64', 'str', 'bool', 'Vec', 'Option', 'Result',
  'Console', 'Math', 'Date', 'JSON'
]);

// Literals
const LITERALS = new Set([
  'true', 'false', 'null', 'undefined', 'None', 'True', 'False', 'nil'
]);

/**
 * Tokenizes code into syntax-highlighted spans
 */
function highlightCode(code) {
  if (!code) return null;

  const regex = /(\/\/[^\n]*|\/\*[\s\S]*?\*\/|#[^\n]*)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`)|(\b[a-zA-Z_]\w*\b)|(\b\d+(?:\.\d+)?\b)|([{}()[\];,.<>+\-*/=~!&|?:%^]+)|(\s+)|([^\s\w]+)/g;

  let match;
  const elements = [];
  let key = 0;

  while ((match = regex.exec(code)) !== null) {
    const [, comment, str, word, num, op, space, other] = match;

    if (comment) {
      elements.push(<span key={key++} className="token-comment">{comment}</span>);
    } else if (str) {
      elements.push(<span key={key++} className="token-string">{str}</span>);
    } else if (word) {
      if (KEYWORDS.has(word)) {
        elements.push(<span key={key++} className="token-keyword">{word}</span>);
      } else if (TYPES.has(word)) {
        elements.push(<span key={key++} className="token-type">{word}</span>);
      } else if (LITERALS.has(word)) {
        elements.push(<span key={key++} className="token-literal">{word}</span>);
      } else {
        elements.push(<span key={key++} className="token-ident">{word}</span>);
      }
    } else if (num) {
      elements.push(<span key={key++} className="token-number">{num}</span>);
    } else if (op) {
      elements.push(<span key={key++} className="token-operator">{op}</span>);
    } else if (space) {
      elements.push(space);
    } else if (other) {
      elements.push(other);
    }
  }

  return elements;
}

/**
 * Auto-expands code into multiple lines if squashed into a single line
 */
function autoFormatSquashedCode(code) {
  if (!code || code.includes('\n')) return code;

  if (code.includes(';') || code.includes('{') || code.includes('}')) {
    let formatted = '';
    let indentLevel = 0;
    const indentStr = '    ';
    let inString = false;
    let stringChar = '';

    for (let i = 0; i < code.length; i++) {
      const ch = code[i];
      const prev = code[i - 1];

      if ((ch === '"' || ch === "'" || ch === '`') && prev !== '\\') {
        if (!inString) {
          inString = true;
          stringChar = ch;
        } else if (stringChar === ch) {
          inString = false;
        }
      }

      if (inString) {
        formatted += ch;
        continue;
      }

      if (ch === '{') {
        indentLevel++;
        formatted += ' {\n' + indentStr.repeat(indentLevel);
        if (code[i + 1] === ' ') i++;
      } else if (ch === '}') {
        indentLevel = Math.max(0, indentLevel - 1);
        formatted += '\n' + indentStr.repeat(indentLevel) + '}\n' + indentStr.repeat(indentLevel);
        if (code[i + 1] === ' ') i++;
      } else if (ch === ';') {
        formatted += ';\n' + indentStr.repeat(indentLevel);
        if (code[i + 1] === ' ') i++;
      } else {
        formatted += ch;
      }
    }
    return formatted.replace(/\n\s*\n\s*\n/g, '\n\n').trim();
  }

  return code;
}

/**
 * CodeBlock component with language badge & copy button
 */
function CodeBlock({ language, code }) {
  const [copied, setCopied] = useState(false);
  const formattedCode = autoFormatSquashedCode(code);

  const handleCopy = () => {
    navigator.clipboard.writeText(formattedCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="code-block-container">
      <div className="code-block-header">
        <span className="code-lang-badge">{language || 'code'}</span>
        <button className="code-copy-btn" onClick={handleCopy} title="Copy code to clipboard">
          {copied ? (
            <>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#3cff9b" strokeWidth="2.5">
                <polyline points="20 6 9 17 4 12" />
              </svg>
              <span style={{ color: '#3cff9b', fontWeight: 600 }}>Copied!</span>
            </>
          ) : (
            <>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
              </svg>
              <span>Copy code</span>
            </>
          )}
        </button>
      </div>
      <div className="code-block-body">
        <pre><code>{highlightCode(formattedCode)}</code></pre>
      </div>
    </div>
  );
}

/**
 * Formats inline elements (bold, italic, inline code)
 */
function formatInline(text) {
  if (!text) return null;

  // Split by inline code: `...`
  const codeParts = text.split(/(`[^`]+`)/g);

  return codeParts.map((part, i) => {
    if (part.startsWith('`') && part.endsWith('`') && part.length >= 2) {
      return (
        <code key={`c-${i}`} className="inline-code">
          {part.slice(1, -1)}
        </code>
      );
    }

    // Process bold (**...**)
    const boldParts = part.split(/(\*\*[^*]+\*\*)/g);
    return boldParts.map((bPart, j) => {
      if (bPart.startsWith('**') && bPart.endsWith('**') && bPart.length >= 4) {
        return <strong key={`b-${i}-${j}`}>{bPart.slice(2, -2)}</strong>;
      }

      // Process italic (*...*)
      const italicParts = bPart.split(/(\*[^*]+\*)/g);
      return italicParts.map((itPart, k) => {
        if (itPart.startsWith('*') && itPart.endsWith('*') && itPart.length >= 2) {
          return <em key={`it-${i}-${j}-${k}`}>{itPart.slice(1, -1)}</em>;
        }
        return itPart;
      });
    });
  });
}

/**
 * Renders prose text, lists, and headings
 */
function renderTextBlock(textBlock, blockIndex) {
  const lines = textBlock.split('\n');
  const elements = [];
  let currentList = [];
  let listType = null; // 'ul' or 'ol'

  const flushList = () => {
    if (currentList.length > 0) {
      if (listType === 'ol') {
        elements.push(
          <ol key={`ol-${elements.length}`} className="md-ol">
            {currentList.map((item, idx) => (
              <li key={idx}>{formatInline(item)}</li>
            ))}
          </ol>
        );
      } else {
        elements.push(
          <ul key={`ul-${elements.length}`} className="md-ul">
            {currentList.map((item, idx) => (
              <li key={idx}>{formatInline(item)}</li>
            ))}
          </ul>
        );
      }
      currentList = [];
      listType = null;
    }
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      flushList();
      continue;
    }

    // Headings
    if (trimmed.startsWith('### ')) {
      flushList();
      elements.push(<h4 key={`h3-${i}`} className="md-h3">{formatInline(trimmed.slice(4))}</h4>);
    } else if (trimmed.startsWith('## ')) {
      flushList();
      elements.push(<h3 key={`h2-${i}`} className="md-h2">{formatInline(trimmed.slice(3))}</h3>);
    } else if (trimmed.startsWith('# ')) {
      flushList();
      elements.push(<h2 key={`h1-${i}`} className="md-h1">{formatInline(trimmed.slice(2))}</h2>);
    }
    // Unordered lists (- or * or •)
    else if (/^[-*•]\s+/.test(trimmed)) {
      if (listType === 'ol') flushList();
      listType = 'ul';
      currentList.push(trimmed.replace(/^[-*•]\s+/, ''));
    }
    // Ordered lists (1. , 2. )
    else if (/^\d+\.\s+/.test(trimmed)) {
      if (listType === 'ul') flushList();
      listType = 'ol';
      currentList.push(trimmed.replace(/^\d+\.\s+/, ''));
    }
    // Regular paragraph
    else {
      flushList();
      elements.push(
        <p key={`p-${i}`} className="md-p">
          {formatInline(line)}
        </p>
      );
    }
  }

  flushList();
  return <div key={`block-${blockIndex}`} className="md-text-block">{elements}</div>;
}

/**
 * Main MarkdownRenderer Component
 */
export default function MarkdownRenderer({ content }) {
  if (!content) return null;

  const parts = [];
  // Match standard ```lang\ncode``` or squashed ```lang code```
  const codeBlockRegex = /```([a-zA-Z0-9_#+-]*)\s*([\s\S]*?)```/g;
  let lastIndex = 0;
  let match;

  while ((match = codeBlockRegex.exec(content)) !== null) {
    if (match.index > lastIndex) {
      parts.push({
        type: 'text',
        content: content.slice(lastIndex, match.index)
      });
    }
    parts.push({
      type: 'code',
      language: (match[1] || 'code').trim().toLowerCase(),
      content: match[2].trim()
    });
    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < content.length) {
    parts.push({
      type: 'text',
      content: content.slice(lastIndex)
    });
  }

  return (
    <div className="markdown-body">
      {parts.map((part, idx) => {
        if (part.type === 'code') {
          return (
            <CodeBlock
              key={idx}
              language={part.language}
              code={part.content}
            />
          );
        }
        return renderTextBlock(part.content, idx);
      })}
    </div>
  );
}
