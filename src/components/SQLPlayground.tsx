import { useState, useRef, useCallback, useEffect } from 'react';
import { executeSQL } from '@/data/sqlEngine';
import type { QueryResult } from '@/data/sqlEngine';
import { datasets } from '@/data/topics';
import { Play, RotateCcw, Copy, Check, X, Database, Table2, ChevronDown, ChevronUp } from 'lucide-react';

interface SQLPlaygroundProps {
  initialQuery?: string;
  isOpen: boolean;
  onClose: () => void;
  onMinimize: () => void;
  isMinimized: boolean;
}

const DEFAULT_QUERY = `SELECT * FROM customers;`;

const tableNames = Object.keys(datasets);

const SQLPlayground = ({
  initialQuery,
  isOpen,
  onClose,
  onMinimize,
  isMinimized,
}: SQLPlaygroundProps) => {
  const [query, setQuery] = useState(initialQuery || DEFAULT_QUERY);
  const [result, setResult] = useState<QueryResult | null>(null);
  const [copied, setCopied] = useState(false);
  const [activeTab, setActiveTab] = useState<'result' | 'tables'>('result');
  const [showTables, setShowTables] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (initialQuery) {
      setQuery(initialQuery);
    }
  }, [initialQuery]);

  const runQuery = useCallback(() => {
    const res = executeSQL(query);
    setResult(res);
    setActiveTab('result');
  }, [query]);

  const reset = useCallback(() => {
    setQuery(DEFAULT_QUERY);
    setResult(null);
  }, []);

  const copyQuery = useCallback(async () => {
    await navigator.clipboard.writeText(query);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }, [query]);

  const insertTableName = useCallback((name: string) => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const newQuery = query.substring(0, start) + name + query.substring(end);
    setQuery(newQuery);
    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(start + name.length, start + name.length);
    }, 0);
  }, [query]);

  // Auto-run on first open
  useEffect(() => {
    if (isOpen && !result && !isMinimized) {
      runQuery();
    }
  }, [isOpen, isMinimized]);

  if (!isOpen) return null;

  if (isMinimized) {
    return (
      <div
        className="fixed bottom-4 right-4 z-50 cursor-pointer"
        onClick={onMinimize}
      >
        <div className="bg-[#163e3a] text-white px-5 py-3 rounded-xl shadow-2xl flex items-center gap-3 hover:scale-[1.02] transition-transform">
          <Database size={18} />
          <span className="font-semibold text-sm">SQL Playground</span>
          <ChevronUp size={16} />
        </div>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 z-50 flex items-end justify-center pb-4 px-4 pointer-events-none"
    >
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/10 backdrop-blur-sm pointer-events-auto transition-opacity duration-300"
        onClick={onMinimize}
      />

      {/* Container */}
      <div
        className="relative w-full max-w-[1100px] h-[520px] bg-white rounded-xl shadow-2xl 
                   flex flex-col pointer-events-auto overflow-hidden
                   animate-in slide-in-from-bottom-10 duration-300"
      >
        {/* Header */}
        <div className="h-12 border-b border-[#e5e5e5] px-5 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <Database size={16} className="text-[#163e3a]" />
            <span className="font-semibold text-sm text-[#1a1a1a]">SQL Playground</span>
            <span className="text-xs text-[#737373] ml-2">{result?.executionTime ? `${result.executionTime}ms` : ''}</span>
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={onMinimize}
              className="p-1.5 rounded-lg hover:bg-[#f3f4f6] text-[#737373] transition-colors"
              title="Minimize"
            >
              <ChevronDown size={16} />
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-red-50 hover:text-red-500 text-[#737373] transition-colors"
              title="Close"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Toolbar */}
        <div className="h-10 border-b border-[#e5e5e5] px-4 flex items-center gap-2 bg-[#fafafa] shrink-0">
          <button
            onClick={runQuery}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-[#163e3a] text-white text-xs font-semibold 
                       rounded-md hover:bg-[#1f4f4a] transition-colors"
          >
            <Play size={12} fill="white" />
            Run
          </button>
          <button
            onClick={reset}
            className="flex items-center gap-1.5 px-3 py-1.5 text-[#525252] text-xs font-medium 
                       rounded-md hover:bg-[#f3f4f6] transition-colors"
          >
            <RotateCcw size={12} />
            Reset
          </button>
          <button
            onClick={copyQuery}
            className="flex items-center gap-1.5 px-3 py-1.5 text-[#525252] text-xs font-medium 
                       rounded-md hover:bg-[#f3f4f6] transition-colors"
          >
            {copied ? <Check size={12} className="text-green-500" /> : <Copy size={12} />}
            {copied ? 'Copied!' : 'Copy'}
          </button>
          <div className="w-px h-5 bg-[#e5e5e5] mx-1" />
          <button
            onClick={() => setShowTables(!showTables)}
            className="flex items-center gap-1.5 px-3 py-1.5 text-[#525252] text-xs font-medium 
                       rounded-md hover:bg-[#f3f4f6] transition-colors"
          >
            <Table2 size={12} />
            Tables
          </button>
          {showTables && (
            <div className="flex items-center gap-1">
              {tableNames.map(name => (
                <button
                  key={name}
                  onClick={() => insertTableName(name)}
                  className="px-2 py-1 text-xs font-mono text-[#163e3a] bg-[#f0fdfa] rounded
                             hover:bg-[#ccfbf1] transition-colors"
                >
                  {name}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Body */}
        <div className="flex-1 flex overflow-hidden min-h-0">
          {/* Editor */}
          <div className="w-1/2 border-r border-[#e5e5e5] flex flex-col min-w-0">
            <div className="flex items-center gap-2 px-4 py-2 bg-[#fafafa] border-b border-[#e5e5e5]">
              <div className="flex gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-red-400" />
                <span className="w-2.5 h-2.5 rounded-full bg-yellow-400" />
                <span className="w-2.5 h-2.5 rounded-full bg-green-400" />
              </div>
              <span className="text-xs text-[#737373] ml-2 font-mono">query.sql</span>
            </div>
            <div className="flex-1 relative min-h-0">
              <textarea
                ref={textareaRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
                    e.preventDefault();
                    runQuery();
                  }
                }}
                className="w-full h-full p-4 font-mono text-sm resize-none outline-none 
                           bg-[#fafafa] text-[#1a1a1a] leading-relaxed"
                spellCheck={false}
              />
            </div>
          </div>

          {/* Output */}
          <div className="w-1/2 flex flex-col min-w-0 bg-white">
            {/* Tabs */}
            <div className="flex items-center border-b border-[#e5e5e5] bg-[#fafafa]">
              <button
                onClick={() => setActiveTab('result')}
                className={`px-4 py-2 text-xs font-semibold border-b-2 transition-colors
                  ${activeTab === 'result' ? 'border-[#163e3a] text-[#163e3a]' : 'border-transparent text-[#737373]'}`}
              >
                Result
              </button>
              <button
                onClick={() => setActiveTab('tables')}
                className={`px-4 py-2 text-xs font-semibold border-b-2 transition-colors
                  ${activeTab === 'tables' ? 'border-[#163e3a] text-[#163e3a]' : 'border-transparent text-[#737373]'}`}
              >
                Schema
              </button>
            </div>

            <div className="flex-1 overflow-auto min-h-0">
              {activeTab === 'result' && (
                <>
                  {result?.error ? (
                    <div className="p-4">
                      <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
                        <p className="text-sm text-red-700 font-medium">Query Error</p>
                        <p className="text-xs text-red-600 mt-1">{result.error}</p>
                      </div>
                    </div>
                  ) : result && result.headers.length > 0 ? (
                    <div className="overflow-auto">
                      <table className="w-full text-sm">
                        <thead className="sticky top-0 bg-[#f3f4f6]">
                          <tr>
                            {result.headers.map((h, i) => (
                              <th key={i} className="px-4 py-2.5 text-left font-semibold text-[#1a1a1a] text-xs border-b border-[#e5e5e5] whitespace-nowrap">
                                {h}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {result.rows.map((row, ri) => (
                            <tr key={ri} className="hover:bg-[#fafafa] transition-colors border-b border-[#f3f4f6]">
                              {row.map((cell, ci) => (
                                <td key={ci} className="px-4 py-2 text-[#525252] font-mono text-xs whitespace-nowrap">
                                  {cell ?? 'NULL'}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                      {result.rows.length === 0 && (
                        <div className="p-8 text-center text-sm text-[#737373]">
                          No rows returned
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="p-8 text-center text-sm text-[#737373]">
                      Click "Run" to execute the query
                    </div>
                  )}
                </>
              )}

              {activeTab === 'tables' && (
                <div className="p-4 space-y-4 overflow-auto">
                  {Object.entries(datasets).map(([name, table]) => (
                    <div key={name} className="border border-[#e5e5e5] rounded-lg overflow-hidden">
                      <div className="px-3 py-2 bg-[#f3f4f6] font-mono text-xs font-semibold text-[#163e3a]">
                        {name}
                      </div>
                      <table className="w-full text-xs">
                        <thead>
                          <tr className="bg-[#fafafa]">
                            {table.headers.map((h, i) => (
                              <th key={i} className="px-3 py-1.5 text-left font-medium text-[#525252] border-b border-[#e5e5e5]">
                                {h}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {table.rows.slice(0, 5).map((row, ri) => (
                            <tr key={ri} className="border-b border-[#f3f4f6]">
                              {row.map((cell, ci) => (
                                <td key={ci} className="px-3 py-1.5 text-[#737373] font-mono">
                                  {cell ?? 'NULL'}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                      {table.rows.length > 5 && (
                        <div className="px-3 py-1.5 text-xs text-[#737373] bg-[#fafafa]">
                          ...and {table.rows.length - 5} more rows
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SQLPlayground;
