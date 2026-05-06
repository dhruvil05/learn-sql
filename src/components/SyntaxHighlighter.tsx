import { memo } from 'react';

interface Props {
  code: string;
  className?: string;
}

const SQL_KEYWORDS = [
  'SELECT', 'FROM', 'WHERE', 'INSERT', 'UPDATE', 'DELETE',
  'CREATE', 'TABLE', 'DROP', 'ALTER', 'INDEX', 'VIEW',
  'JOIN', 'INNER', 'LEFT', 'RIGHT', 'FULL', 'OUTER', 'ON',
  'GROUP', 'BY', 'ORDER', 'HAVING', 'LIMIT', 'OFFSET',
  'AND', 'OR', 'NOT', 'IN', 'EXISTS', 'BETWEEN', 'LIKE',
  'IS', 'NULL', 'DISTINCT', 'AS', 'UNION', 'ALL',
  'COUNT', 'SUM', 'AVG', 'MIN', 'MAX',
  'CASE', 'WHEN', 'THEN', 'ELSE', 'END',
  'WITH', 'RECURSIVE', 'OVER', 'PARTITION',
  'ASC', 'DESC', 'TRUE', 'FALSE',
  'PRIMARY', 'KEY', 'FOREIGN', 'REFERENCES',
  'UNIQUE', 'DEFAULT', 'CHECK', 'CONSTRAINT',
  'BEGIN', 'COMMIT', 'ROLLBACK', 'SAVEPOINT',
  'TRIGGER', 'PROCEDURE', 'FUNCTION', 'RETURN',
  'DECLARE', 'IF', 'SIGNAL', 'SET',
  'VALUES', 'INTO', 'COALESCE',
];

function highlightSQL(code: string): React.ReactNode[] {
  const lines = code.split('\n');
  const result: React.ReactNode[] = [];

  lines.forEach((line, lineIdx) => {
    const tokens: React.ReactNode[] = [];
    let remaining = line;
    let keyIdx = 0;

    while (remaining.length > 0) {
      let matched = false;

      // Skip whitespace at start
      const wsMatch = remaining.match(/^(\s+)/);
      if (wsMatch) {
        tokens.push(<span key={keyIdx++}>{wsMatch[1]}</span>);
        remaining = remaining.slice(wsMatch[1].length);
        continue;
      }

      // Comments -- or /* */
      const commentMatch = remaining.match(/^(\/\*[\s\S]*?\*\/|--.*$)/);
      if (commentMatch) {
        tokens.push(<span key={keyIdx++} className="syntax-comment">{commentMatch[1]}</span>);
        remaining = remaining.slice(commentMatch[1].length);
        continue;
      }

      // String literals
      const stringMatch = remaining.match(/^('(?:''|[^'])*')/);
      if (stringMatch) {
        tokens.push(<span key={keyIdx++} className="syntax-string">{stringMatch[1]}</span>);
        remaining = remaining.slice(stringMatch[1].length);
        continue;
      }

      // Numbers
      const numMatch = remaining.match(/^(\d+(?:\.\d+)?)/);
      if (numMatch) {
        tokens.push(<span key={keyIdx++} className="syntax-number">{numMatch[1]}</span>);
        remaining = remaining.slice(numMatch[1].length);
        continue;
      }

      // SQL keywords (case insensitive)
      const wordMatch = remaining.match(/^([a-zA-Z_]\w*)/);
      if (wordMatch) {
        const word = wordMatch[1];
        const upperWord = word.toUpperCase();
        if (SQL_KEYWORDS.includes(upperWord)) {
          tokens.push(<span key={keyIdx++} className="syntax-keyword">{word}</span>);
        } else {
          tokens.push(<span key={keyIdx++}>{word}</span>);
        }
        remaining = remaining.slice(word.length);
        continue;
      }

      // Operators and punctuation
      const opMatch = remaining.match(/^([=<>!]+|[-+*/(),;.%])/);
      if (opMatch) {
        tokens.push(<span key={keyIdx++}>{opMatch[1]}</span>);
        remaining = remaining.slice(opMatch[1].length);
        continue;
      }

      // Anything else (fallback)
      if (!matched) {
        tokens.push(<span key={keyIdx++}>{remaining[0]}</span>);
        remaining = remaining.slice(1);
      }
    }

    result.push(
      <div key={lineIdx} className="leading-relaxed">
        {tokens.length > 0 ? tokens : <span>&nbsp;</span>}
      </div>
    );
  });

  return result;
}

const SyntaxHighlighter = ({ code, className = '' }: Props) => {
  return (
    <div className={`font-mono text-sm ${className}`}>
      {highlightSQL(code)}
    </div>
  );
};

export default memo(SyntaxHighlighter);
