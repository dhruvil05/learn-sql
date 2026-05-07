import { datasets } from './topics';

export interface QueryResult {
  headers: string[];
  rows: string[][];
  error?: string;
  executionTime?: number;
}

interface RawTable {
  name: string;
  headers: string[];
  rows: (string | null)[][];
}

// ── Raw data ──────────────────────────────────────────────────────────────
const rawTables: Record<string, RawTable> = {
  customers: { ...datasets.customers } as RawTable,
  orders:    { ...datasets.orders } as RawTable,
  employees: { ...datasets.employees,
               rows: datasets.employees.rows.map(r => r.map(c => c ?? 'NULL')) },
  departments: { ...datasets.departments } as RawTable,
  enrollments:  { ...datasets.enrollments } as RawTable,
};

// ═══════════════════════════════════════════════════════════════════════════
//  QUERY PARSER
// ═══════════════════════════════════════════════════════════════════════════

interface ParsedQuery {
  selectItems: SelectItem[];
  fromTable: string;
  fromAlias: string;
  joins: JoinClause[];
  where: string | null;
  groupBy: string[];
  having: string | null;
  orderBy: OrderByClause | null;
  distinct: boolean;
}

interface SelectItem {
  raw: string;
  expr: string;        // e.g. "SUM(amount)" or "c.name"
  alias: string | null;
  isAggregate: boolean;
  aggFunc: string | null;   // COUNT, SUM, AVG, MIN, MAX
  aggCol: string | null;    // column inside aggregate, or '*'
}

interface JoinClause {
  type: 'INNER' | 'LEFT';
  table: string;
  alias: string;
  leftExpr: string;    // e.g. "c.customer_id"
  rightExpr: string;   // e.g. "o.customer_id"
}

interface OrderByClause {
  expr: string;
  direction: 'ASC' | 'DESC';
}

/** Tokenize a SQL SELECT statement into its major clauses */
function tokenize(query: string): Record<string, string> {
  const clauses: Record<string, string> = {};

  const find = (kw: string): number => {
    // Match word boundary for single-word keywords; literal match for multi-word
    if (kw.includes(' ')) {
      const idx = query.toUpperCase().indexOf(kw.toUpperCase());
      return idx >= 0 ? idx : -1;
    }
    const regex = new RegExp(`\\b${kw}\\b`, 'i');
    const m = query.match(regex);
    return m ? m.index! : -1;
  };

  const positions = [
    { key: 'SELECT', idx: find('SELECT') },
    { key: 'FROM',   idx: find('FROM') },
    { key: 'WHERE',  idx: find('WHERE') },
    { key: 'GROUP',  idx: find('GROUP BY') },
    { key: 'HAVING', idx: find('HAVING') },
    { key: 'ORDER',  idx: find('ORDER BY') },
    { key: 'LIMIT',  idx: find('LIMIT') },
  ];

  positions.sort((a, b) => a.idx - b.idx);
  const active = positions.filter(p => p.idx >= 0);

  for (let i = 0; i < active.length; i++) {
    const start = active[i].idx;
    const end = i + 1 < active.length ? active[i + 1].idx : query.length;
    const text = query.slice(start, end).trim();
    // Strip keyword itself
    const kwMatch = text.match(/^\S+\s+BY\b|^\S+/i);
    const keyword = kwMatch ? kwMatch[0].toUpperCase() : '';
    const rest = text.slice(keyword.length).trim();
    clauses[keyword.replace(/\s+BY/i, '')] = rest;
  }
  return clauses;
}

function parseSelectItem(raw: string): SelectItem {
  const trimmed = raw.trim();
  // Check for alias
  const aliasMatch = trimmed.match(/(.+)\s+AS\s+(\w+)$/i);
  const expr = aliasMatch ? aliasMatch[1].trim() : trimmed;
  const alias = aliasMatch ? aliasMatch[2] : null;

  // Check for aggregate
  const aggMatch = expr.match(/^(COUNT|SUM|AVG|MIN|MAX)\s*\(\s*(DISTINCT\s+)?(\*|\w+)\s*\)$/i);
  if (aggMatch) {
    return {
      raw: trimmed,
      expr,
      alias,
      isAggregate: true,
      aggFunc: aggMatch[1].toUpperCase(),
      aggCol: aggMatch[3],
    };
  }

  return {
    raw: trimmed,
    expr,
    alias,
    isAggregate: false,
    aggFunc: null,
    aggCol: null,
  };
}

function parseJoins(query: string): JoinClause[] {
  const joins: JoinClause[] = [];
  // Match LEFT JOIN / INNER JOIN / JOIN
  const joinRegex = /\b(LEFT\s+)?(?:INNER\s+)?JOIN\s+(\w+)(?:\s+(?:AS\s+)?(\w+))?\s+ON\s+(.+?)(?=\s+(?:LEFT\s+)?(?:INNER\s+)?JOIN\s+|\s+WHERE\s+|\s+GROUP\s+BY\s+|\s+HAVING\s+|\s+ORDER\s+BY\s+|\s+LIMIT\s+|$)/gi;

  let m: RegExpExecArray | null;
  while ((m = joinRegex.exec(query)) !== null) {
    const leftType = m[1] ? 'LEFT' : 'INNER';
    const table = m[2];
    const alias = m[3] || table;
    const onClause = m[4].trim();
    const onParts = onClause.split('=').map(p => p.trim());
    if (onParts.length === 2) {
      joins.push({ type: leftType as 'INNER' | 'LEFT', table, alias, leftExpr: onParts[0], rightExpr: onParts[1] });
    }
  }
  return joins;
}

function parseQuery(query: string): ParsedQuery | { error: string } {
  const clauses = tokenize(query);

  if (!clauses['SELECT'] || !clauses['FROM']) {
    return { error: 'Query must contain both SELECT and FROM clauses.' };
  }

  // DISTINCT
  let selectBody = clauses['SELECT'];
  const distinct = /^DISTINCT\b/i.test(selectBody);
  if (distinct) selectBody = selectBody.replace(/^DISTINCT\s+/i, '');

  // Parse FROM table and alias
  const fromMatch = clauses['FROM'].match(/^(\w+)(?:\s+(?:AS\s+)?(\w+))?/i);
  if (!fromMatch) return { error: 'Cannot parse FROM clause.' };
  const fromTable = fromMatch[1];
  const fromAlias = fromMatch[2] || fromTable;

  // Parse SELECT items
  const selectItems = splitColumns(selectBody).map(parseSelectItem);

  // Parse JOINs from full query
  const joins = parseJoins(query);

  // GROUP BY
  const groupBy = clauses['GROUP']
    ? splitColumns(clauses['GROUP']).map(c => c.trim())
    : [];

  // ORDER BY
  let orderBy: OrderByClause | null = null;
  if (clauses['ORDER']) {
    const obMatch = clauses['ORDER'].match(/^(.+?)(?:\s+(ASC|DESC))?$/i);
    if (obMatch) {
      orderBy = { expr: obMatch[1].trim(), direction: (obMatch[2] || 'ASC').toUpperCase() as 'ASC' | 'DESC' };
    }
  }

  return {
    selectItems,
    fromTable,
    fromAlias,
    joins,
    where: clauses['WHERE'] || null,
    groupBy,
    having: clauses['HAVING'] || null,
    orderBy,
    distinct,
  };
}

/** Split comma-separated column list respecting parens */
function splitColumns(str: string): string[] {
  const result: string[] = [];
  let depth = 0;
  let current = '';
  for (const ch of str) {
    if (ch === '(') { depth++; current += ch; }
    else if (ch === ')') { depth--; current += ch; }
    else if (ch === ',' && depth === 0) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  if (current.trim()) result.push(current.trim());
  return result;
}

// ═══════════════════════════════════════════════════════════════════════════
//  TABLE / COLUMN RESOLUTION
// ═══════════════════════════════════════════════════════════════════════════

/** A row that knows its source tables for disambiguation */
interface ResolvedRow {
  values: Record<string, string>;   // short name -> value
  sources: Record<string, string>;  // short name -> table alias
  full: Record<string, string>;     // "alias.col" -> value
  raw: string[];                    // all values in order
}

interface ResolvedTable {
  headers: string[];        // display headers
  allColumns: string[];       // every column including disambiguated
  rows: ResolvedRow[];
  aliasMap: Record<string, string>; // alias -> table name
}

function resolveTable(tableName: string, tableAlias: string): ResolvedTable {
  const raw = rawTables[tableName];
  if (!raw) throw new Error(`Table '${tableName}' not found.`);

  const rows: ResolvedRow[] = raw.rows.map(r => {
    const values: Record<string, string> = {};
    const sources: Record<string, string> = {};
    const full: Record<string, string> = {};
    const rawValues: string[] = [];

    for (let i = 0; i < raw.headers.length; i++) {
      const val = r[i] ?? 'NULL';
      values[raw.headers[i]] = val;
      sources[raw.headers[i]] = tableAlias;
      full[`${tableAlias}.${raw.headers[i]}`] = val;
      rawValues.push(val);
    }
    return { values, sources, full, raw: rawValues };
  });

  return {
    headers: [...raw.headers],
    allColumns: raw.headers.map(h => `${tableAlias}.${h}`),
    rows,
    aliasMap: { [tableAlias]: tableName },
  };
}

function resolveJoin(
  left: ResolvedTable,
  join: JoinClause,
): ResolvedTable {
  const rightRaw = rawTables[join.table];
  if (!rightRaw) throw new Error(`Table '${join.table}' not found.`);

  // Extract column names from join expressions
  const leftCol = extractColumn(join.leftExpr, left.aliasMap);
  const rightCol = extractColumn(join.rightExpr, { [join.alias]: join.table });

  // Build right rows
  const rightRows: ResolvedRow[] = rightRaw.rows.map(r => {
    const values: Record<string, string> = {};
    const sources: Record<string, string> = {};
    const full: Record<string, string> = {};
    const rawValues: string[] = [];

    for (let i = 0; i < rightRaw.headers.length; i++) {
      const val = r[i] ?? 'NULL';
      values[rightRaw.headers[i]] = val;
      sources[rightRaw.headers[i]] = join.alias;
      full[`${join.alias}.${rightRaw.headers[i]}`] = val;
      rawValues.push(val);
    }
    return { values, sources, full, raw: rawValues };
  });

  // Resolve column name conflicts: if both sides have same column name,
  // prefer the one from the expression reference
  // (leftKey and rightKey identify which columns are join keys)

  const mergedHeaders: string[] = [...left.headers];
  const mergedAllCols: string[] = [...left.allColumns];

  for (const h of rightRaw.headers) {
    const fullName = `${join.alias}.${h}`;
    if (!mergedHeaders.includes(h)) {
      mergedHeaders.push(h);
      mergedAllCols.push(fullName);
    }
  }

  const mergedRows: ResolvedRow[] = [];
  const leftKeyPlain = getPlainCol(leftCol);
  const rightKeyPlain = getPlainCol(rightCol);

  for (const lrow of left.rows) {
    let matched = false;
    for (const rrow of rightRows) {
      const lv = lrow.values[leftKeyPlain] ?? lrow.full[leftCol] ?? '';
      const rv = rrow.values[rightKeyPlain] ?? rrow.full[rightCol] ?? '';
      if (lv === rv && lv !== '') {
        matched = true;
        const merged: ResolvedRow = {
          values: { ...lrow.values },
          sources: { ...lrow.sources },
          full: { ...lrow.full },
          raw: [...lrow.raw],
        };
        // Add right-side columns
        for (let i = 0; i < rightRaw.headers.length; i++) {
          const h = rightRaw.headers[i];
          const val = rrow.values[h];
          if (!merged.values.hasOwnProperty(h)) {
            merged.values[h] = val;
            merged.sources[h] = join.alias;
          }
          merged.full[`${join.alias}.${h}`] = val;
          merged.raw.push(val);
        }
        mergedRows.push(merged);
      }
    }
    if (!matched && join.type === 'LEFT') {
      const merged: ResolvedRow = {
        values: { ...lrow.values },
        sources: { ...lrow.sources },
        full: { ...lrow.full },
        raw: [...lrow.raw],
      };
      for (let i = 0; i < rightRaw.headers.length; i++) {
        const h = rightRaw.headers[i];
        if (!merged.values.hasOwnProperty(h)) {
          merged.values[h] = 'NULL';
          merged.sources[h] = join.alias;
        }
        merged.full[`${join.alias}.${h}`] = 'NULL';
        merged.raw.push('NULL');
      }
      mergedRows.push(merged);
    }
  }

  const mergedAliasMap = { ...left.aliasMap, [join.alias]: join.table };

  return {
    headers: mergedHeaders,
    allColumns: mergedAllCols,
    rows: mergedRows,
    aliasMap: mergedAliasMap,
  };
}

function extractColumn(expr: string, aliasMap: Record<string, string>): string {
  // If expr is "c.customer_id", returns "c.customer_id"
  // If expr is just "customer_id", we need to figure out which table
  const parts = expr.split('.');
  if (parts.length === 2) return expr;
  // No alias — see if we can infer
  for (const [alias, table] of Object.entries(aliasMap)) {
    const raw = rawTables[table];
    if (raw && raw.headers.includes(expr)) {
      return `${alias}.${expr}`;
    }
  }
  return expr;
}

function getPlainCol(expr: string): string {
  const parts = expr.split('.');
  return parts[parts.length - 1];
}

function getRowValue(row: ResolvedRow, expr: string): string {
  // Try full qualified name first
  if (row.full.hasOwnProperty(expr)) return row.full[expr];
  // Try plain name
  const plain = getPlainCol(expr);
  if (row.values.hasOwnProperty(plain)) return row.values[plain];
  return 'NULL';
}

// ═══════════════════════════════════════════════════════════════════════════
//  WHERE / HAVING EVALUATOR
// ═══════════════════════════════════════════════════════════════════════════

function buildWherePredicate(condition: string): (row: ResolvedRow) => boolean {
  const cond = condition.trim();
  if (!cond) return () => true;

  // Handle top-level AND/OR
  const orParts = cond.split(/\s+OR\s+/i);
  if (orParts.length > 1) {
    const preds = orParts.map(p => buildSimplePredicate(p.trim()));
    return (row) => preds.some(p => p(row));
  }

  const andParts = cond.split(/\s+AND\s+/i);
  if (andParts.length > 1) {
    const preds = andParts.map(p => buildSimplePredicate(p.trim()));
    return (row) => preds.every(p => p(row));
  }

  return buildSimplePredicate(cond);
}

function buildSimplePredicate(condition: string): (row: ResolvedRow) => boolean {
  const cond = condition.trim();

  // IS NULL / IS NOT NULL
  const nullMatch = cond.match(/(.+?)\s+IS\s+(NOT\s+)?NULL/i);
  if (nullMatch) {
    const colExpr = nullMatch[1].trim();
    const isNot = !!nullMatch[2];
    return (row) => {
      const val = getRowValue(row, colExpr);
      const isNull = val === 'NULL' || val === '' || val == null;
      return isNot ? !isNull : isNull;
    };
  }

  // IN (...)
  const inMatch = cond.match(/(.+?)\s+IN\s*\(([^)]+)\)/i);
  if (inMatch) {
    const colExpr = inMatch[1].trim();
    const values = inMatch[2].split(',').map(v => v.trim().replace(/['"]/g, ''));
    return (row) => values.includes(getRowValue(row, colExpr));
  }

  // LIKE
  const likeMatch = cond.match(/(.+?)\s+LIKE\s+['"](.+?)['"]/i);
  if (likeMatch) {
    const colExpr = likeMatch[1].trim();
    let pattern = likeMatch[2];
    pattern = pattern.replace(/%/g, '.*').replace(/_/g, '.');
    const regex = new RegExp(`^${pattern}$`, 'i');
    return (row) => regex.test(getRowValue(row, colExpr));
  }

  // BETWEEN
  const betweenMatch = cond.match(/(.+?)\s+BETWEEN\s+(.+?)\s+AND\s+(.+)/i);
  if (betweenMatch) {
    const colExpr = betweenMatch[1].trim();
    const low = betweenMatch[2].trim().replace(/['"]/g, '');
    const high = betweenMatch[3].trim().replace(/['"]/g, '');
    return (row) => {
      const val = getRowValue(row, colExpr);
      const nVal = parseFloat(val);
      const nLow = parseFloat(low);
      const nHigh = parseFloat(high);
      if (!isNaN(nVal) && !isNaN(nLow) && !isNaN(nHigh)) {
        return nVal >= nLow && nVal <= nHigh;
      }
      return val >= low && val <= high;
    };
  }

  // Comparison operators
  const compMatch = cond.match(/(.+?)\s*([<>=!]+)\s*(.+)/);
  if (compMatch) {
    const leftExpr = compMatch[1].trim();
    const op = compMatch[2];
    let rightExpr = compMatch[3].trim();
    // Strip quotes from literal
    if ((rightExpr.startsWith("'") && rightExpr.endsWith("'")) ||
        (rightExpr.startsWith('"') && rightExpr.endsWith('"'))) {
      rightExpr = rightExpr.slice(1, -1);
    }

    return (row) => {
      const lv = getRowValue(row, leftExpr);
      // If right side is a column reference, resolve it too
      let rv = rightExpr;
      if (/\w+(\.\w+)?/.test(rightExpr) && !/^\d/.test(rightExpr) && !rightExpr.startsWith("'") && !rightExpr.startsWith('"')) {
        // Could be a column or a string literal — try resolving
        const resolved = getRowValue(row, rightExpr);
        if (resolved !== 'NULL') rv = resolved;
      }

      const nL = parseFloat(lv);
      const nR = parseFloat(rv);
      const bothNum = !isNaN(nL) && !isNaN(nR);

      switch (op) {
        case '=':  return lv === rv;
        case '!=':
        case '<>': return lv !== rv;
        case '>':  return bothNum ? nL > nR : lv > rv;
        case '<':  return bothNum ? nL < nR : lv < rv;
        case '>=': return bothNum ? nL >= nR : lv >= rv;
        case '<=': return bothNum ? nL <= nR : lv <= rv;
        default:   return true;
      }
    };
  }

  return () => true;
}

// ═══════════════════════════════════════════════════════════════════════════
//  AGGREGATE COMPUTATION
// ═══════════════════════════════════════════════════════════════════════════

function computeAggregate(
  rows: ResolvedRow[],
  groupByCols: string[],
  aggItems: SelectItem[],
  allSelectItems: SelectItem[]
): { headers: string[]; rows: ResolvedRow[] } {
  // If no GROUP BY and no aggregates, return as-is
  if (groupByCols.length === 0 && aggItems.length === 0) {
    return { headers: [], rows };
  }

  // Determine output headers
  const outHeaders: string[] = [];
  const outItemMap: Array<{ type: 'group' | 'agg' | 'other'; col?: string; item: SelectItem }> = [];

  for (const item of allSelectItems) {
    const name = item.alias || item.expr;
    outHeaders.push(name);
    if (item.isAggregate) {
      outItemMap.push({ type: 'agg', item });
    } else if (groupByCols.some(g => g.toUpperCase() === item.expr.toUpperCase() ||
                                       g.toUpperCase() === getPlainCol(item.expr).toUpperCase())) {
      outItemMap.push({ type: 'group', col: item.expr, item });
    } else {
      outItemMap.push({ type: 'other', col: item.expr, item });
    }
  }

  if (groupByCols.length === 0 && aggItems.length > 0) {
    // Global aggregate: one result row
    const aggRow: ResolvedRow = {
      values: {},
      sources: {},
      full: {},
      raw: [],
    };
    for (const entry of outItemMap) {
      if (entry.type === 'agg' && entry.item.aggFunc && entry.item.aggCol) {
        const val = evalAggregate(entry.item.aggFunc, entry.item.aggCol, rows);
        aggRow.raw.push(val);
      } else {
        aggRow.raw.push('');
      }
    }
    return { headers: outHeaders, rows: [aggRow] };
  }

  // Group rows
  const groups: Record<string, ResolvedRow[]> = {};
  for (const row of rows) {
    const key = groupByCols.map(g => getRowValue(row, g)).join('|');
    if (!groups[key]) groups[key] = [];
    groups[key].push(row);
  }

  const resultRows: ResolvedRow[] = [];
  for (const groupRows of Object.values(groups)) {
    const outRow: ResolvedRow = { values: {}, sources: {}, full: {}, raw: [] };
    for (const entry of outItemMap) {
      if (entry.type === 'group') {
        const first = groupRows[0];
        const val = entry.col ? getRowValue(first, entry.col) : '';
        outRow.raw.push(val);
      } else if (entry.type === 'agg' && entry.item.aggFunc && entry.item.aggCol) {
        const val = evalAggregate(entry.item.aggFunc, entry.item.aggCol, groupRows);
        outRow.raw.push(val);
      } else if (entry.type === 'other' && entry.col) {
        // Non-grouped non-agg: pick first row's value (SQLite-like behavior)
        const val = getRowValue(groupRows[0], entry.col);
        outRow.raw.push(val);
      } else {
        outRow.raw.push('');
      }
    }
    resultRows.push(outRow);
  }

  return { headers: outHeaders, rows: resultRows };
}

function evalAggregate(func: string, col: string, rows: ResolvedRow[]): string {
  if (func === 'COUNT') {
    if (col === '*') return String(rows.length);
    // COUNT(col) excludes NULL
    let cnt = 0;
    for (const r of rows) {
      const v = getRowValue(r, col);
      if (v !== 'NULL' && v !== '') cnt++;
    }
    return String(cnt);
  }

  const nums: number[] = [];
  for (const r of rows) {
    const v = getRowValue(r, col);
    const n = parseFloat(v);
    if (!isNaN(n)) nums.push(n);
  }

  switch (func) {
    case 'SUM': return String(nums.reduce((a, b) => a + b, 0));
    case 'AVG': {
      if (nums.length === 0) return '0';
      const sum = nums.reduce((a, b) => a + b, 0);
      return String(Math.round((sum / nums.length) * 100) / 100);
    }
    case 'MIN': return nums.length ? String(Math.min(...nums)) : '0';
    case 'MAX': return nums.length ? String(Math.max(...nums)) : '0';
    default: return '0';
  }
}

// ═══════════════════════════════════════════════════════════════════════════
//  HAVING EVALUATION (on grouped rows)
// ═══════════════════════════════════════════════════════════════════════════

function buildHavingPredicate(
  condition: string,
  _groupByCols: string[],
  aggItems: SelectItem[]
): (row: ResolvedRow, headers: string[]) => boolean {
  const cond = condition.trim();
  if (!cond) return () => true;

  // Replace aggregate expressions in condition with their computed values
  // by matching against the row's raw values and headers
  return (row: ResolvedRow, headers: string[]) => {
    // Build a value lookup: by header name
    const valByHeader: Record<string, string> = {};
    for (let i = 0; i < headers.length; i++) {
      valByHeader[headers[i]] = row.raw[i] ?? 'NULL';
    }

    // Also map aggregate expressions to aliases
    const aliasMap: Record<string, string> = {};
    for (const item of aggItems) {
      if (item.alias) aliasMap[item.expr.toUpperCase()] = item.alias;
    }

    // Try to evaluate the condition
    return evalHavingCondition(cond, valByHeader, aliasMap, row);
  };
}

function evalHavingCondition(
  cond: string,
  valByHeader: Record<string, string>,
  aliasMap: Record<string, string>,
  row: ResolvedRow
): boolean {
  // Handle AND/OR
  const orParts = cond.split(/\s+OR\s+/i);
  if (orParts.length > 1) {
    return orParts.some(p => evalHavingCondition(p.trim(), valByHeader, aliasMap, row));
  }
  const andParts = cond.split(/\s+AND\s+/i);
  if (andParts.length > 1) {
    return andParts.every(p => evalHavingCondition(p.trim(), valByHeader, aliasMap, row));
  }

  // IS NULL
  const nullMatch = cond.match(/(.+?)\s+IS\s+(NOT\s+)?NULL/i);
  if (nullMatch) {
    const expr = nullMatch[1].trim();
    const isNot = !!nullMatch[2];
    const val = resolveHavingValue(expr, valByHeader, aliasMap);
    const isNull = val === 'NULL' || val === '';
    return isNot ? !isNull : isNull;
  }

  // IN
  const inMatch = cond.match(/(.+?)\s+IN\s*\(([^)]+)\)/i);
  if (inMatch) {
    const expr = inMatch[1].trim();
    const vals = inMatch[2].split(',').map(v => v.trim().replace(/['"]/g, ''));
    const val = resolveHavingValue(expr, valByHeader, aliasMap);
    return vals.includes(val);
  }

  // LIKE
  const likeMatch = cond.match(/(.+?)\s+LIKE\s+['"](.+?)['"]/i);
  if (likeMatch) {
    const expr = likeMatch[1].trim();
    let pat = likeMatch[2].replace(/%/g, '.*').replace(/_/g, '.');
    const val = resolveHavingValue(expr, valByHeader, aliasMap);
    return new RegExp(`^${pat}$`, 'i').test(val);
  }

  // Comparison
  const compMatch = cond.match(/(.+?)\s*([<>=!]+)\s*(.+)/);
  if (compMatch) {
    const leftExpr = compMatch[1].trim();
    const op = compMatch[2];
    let rightExpr = compMatch[3].trim();
    if ((rightExpr.startsWith("'") && rightExpr.endsWith("'")) ||
        (rightExpr.startsWith('"') && rightExpr.endsWith('"'))) {
      rightExpr = rightExpr.slice(1, -1);
    }

    const lv = resolveHavingValue(leftExpr, valByHeader, aliasMap);
    let rv = rightExpr;
    // If right side looks like a reference, try to resolve
    if (/^[\w.*]+$/.test(rightExpr) && !/^\d/.test(rightExpr)) {
      const resolved = resolveHavingValue(rightExpr, valByHeader, aliasMap);
      if (resolved !== 'NULL') rv = resolved;
    }

    const nL = parseFloat(lv);
    const nR = parseFloat(rv);
    const bothNum = !isNaN(nL) && !isNaN(nR);

    switch (op) {
      case '=':  return lv === rv;
      case '!=':
      case '<>': return lv !== rv;
      case '>':  return bothNum ? nL > nR : lv > rv;
      case '<':  return bothNum ? nL < nR : lv < rv;
      case '>=': return bothNum ? nL >= nR : lv >= rv;
      case '<=': return bothNum ? nL <= nR : lv <= rv;
      default:   return true;
    }
  }
  return true;
}

function resolveHavingValue(
  expr: string,
  valByHeader: Record<string, string>,
  aliasMap: Record<string, string>
): string {
  // Try exact header match
  if (valByHeader.hasOwnProperty(expr)) return valByHeader[expr];
  // Try alias map
  const upper = expr.toUpperCase();
  if (aliasMap.hasOwnProperty(upper)) {
    const alias = aliasMap[upper];
    if (valByHeader.hasOwnProperty(alias)) return valByHeader[alias];
  }
  // Try plain column from full name
  const plain = getPlainCol(expr);
  if (valByHeader.hasOwnProperty(plain)) return valByHeader[plain];
  // Search case-insensitively
  for (const [k, v] of Object.entries(valByHeader)) {
    if (k.toUpperCase() === upper || k.toUpperCase() === plain.toUpperCase()) return v;
  }
  return 'NULL';
}



// ═══════════════════════════════════════════════════════════════════════════
//  ORDER BY
// ═══════════════════════════════════════════════════════════════════════════

function sortRows(
  rows: ResolvedRow[],
  headers: string[],
  orderBy: OrderByClause,
): ResolvedRow[] {
  const expr = orderBy.expr;
  const dir = orderBy.direction === 'DESC' ? -1 : 1;

  // Find the column index
  let colIdx = -1;
  for (let i = 0; i < headers.length; i++) {
    if (headers[i].toUpperCase() === expr.toUpperCase()) {
      colIdx = i;
      break;
    }
  }
  // Also try plain name
  if (colIdx < 0) {
    const plain = getPlainCol(expr);
    for (let i = 0; i < headers.length; i++) {
      if (headers[i].toUpperCase() === plain.toUpperCase()) {
        colIdx = i;
        break;
      }
    }
  }

  if (colIdx < 0) return rows;

  return [...rows].sort((a, b) => {
    const av = a.raw[colIdx] ?? '';
    const bv = b.raw[colIdx] ?? '';
    const an = parseFloat(av);
    const bn = parseFloat(bv);
    if (!isNaN(an) && !isNaN(bn) && av !== '' && bv !== '') {
      return (an - bn) * dir;
    }
    return av.localeCompare(bv) * dir;
  });
}

// ═══════════════════════════════════════════════════════════════════════════
//  MAIN EXECUTE
// ═══════════════════════════════════════════════════════════════════════════

export function executeSQL(query: string): QueryResult {
  const start = performance.now();
  const trimmed = query.trim();

  if (!trimmed) {
    return { headers: [], rows: [], error: 'Empty query' };
  }

  if (!/^SELECT/i.test(trimmed)) {
    return { headers: [], rows: [], error: 'Only SELECT queries are supported in the playground. DDL (CREATE, INSERT, etc.) is shown for reference only.' };
  }

  try {
    const parsed = parseQuery(trimmed);
    if ('error' in parsed) {
      return { headers: [], rows: [], error: parsed.error };
    }

    // 1. Resolve FROM table
    if (!rawTables[parsed.fromTable]) {
      return { headers: [], rows: [], error: `Table '${parsed.fromTable}' not found. Available: ${Object.keys(rawTables).join(', ')}` };
    }
    let working = resolveTable(parsed.fromTable, parsed.fromAlias);

    // 2. Apply JOINs
    for (const join of parsed.joins) {
      if (!rawTables[join.table]) {
        return { headers: [], rows: [], error: `Table '${join.table}' not found.` };
      }
      working = resolveJoin(working, join);
    }

    // 3. Apply WHERE
    let rows = working.rows;
    if (parsed.where) {
      const pred = buildWherePredicate(parsed.where);
      rows = rows.filter(r => pred(r));
    }

    // 4. Identify aggregates in SELECT
    const aggItems = parsed.selectItems.filter(s => s.isAggregate);
    const hasGroupBy = parsed.groupBy.length > 0;
    const hasAggs = aggItems.length > 0;

    // 5. GROUP BY + Aggregate computation
    let groupedRows = rows;
    let resultHeaders: string[] = [];

    if (hasAggs || hasGroupBy) {
      const aggResult = computeAggregate(rows, parsed.groupBy, aggItems, parsed.selectItems);
      resultHeaders = aggResult.headers;
      groupedRows = aggResult.rows;
    } else {
      // Non-aggregate: headers come from SELECT expressions
      for (const item of parsed.selectItems) {
        if (item.expr === '*') {
          resultHeaders = [...working.headers];
        } else {
          resultHeaders.push(item.alias || getPlainCol(item.expr));
        }
      }
    }

    // 6. Apply HAVING
    if (parsed.having) {
      const havingPred = buildHavingPredicate(parsed.having, parsed.groupBy, aggItems);
      groupedRows = groupedRows.filter(r => havingPred(r, resultHeaders));
    }

    // 7. Build final rows
    let finalRows: string[][] = [];

    if (hasAggs || hasGroupBy) {
      // Already formatted by computeAggregate
      finalRows = groupedRows.map(r => r.raw);
    } else {
      // Non-aggregate: pick columns from each row
      for (const row of groupedRows) {
        const outRow: string[] = [];
        for (const item of parsed.selectItems) {
          if (item.expr === '*') {
            for (const h of working.headers) {
              outRow.push(getRowValue(row, h));
            }
          } else {
            outRow.push(getRowValue(row, item.expr));
          }
        }
        finalRows.push(outRow);
      }
    }

    // Handle SELECT * dedup and column count mismatch
    if (!hasAggs && !hasGroupBy && parsed.selectItems.some(s => s.expr === '*')) {
      // If SELECT * was used, use working headers
      resultHeaders = [...working.headers];
    }

    // 8. DISTINCT
    if (parsed.distinct) {
      const seen = new Set<string>();
      const unique: string[][] = [];
      for (const row of finalRows) {
        const key = row.join('|');
        if (!seen.has(key)) {
          seen.add(key);
          unique.push(row);
        }
      }
      finalRows = unique;
    }

    // 9. ORDER BY
    if (parsed.orderBy) {
      // Convert finalRows back to ResolvedRow for sorting
      const wrapped = finalRows.map(r => ({
        values: {}, sources: {}, full: {}, raw: r,
      }));
      const sorted = sortRows(wrapped, resultHeaders, parsed.orderBy);
      finalRows = sorted.map(r => r.raw);
    }

    // Trim/pad rows to match header count
    const colCount = resultHeaders.length;
    finalRows = finalRows.map(r => {
      if (r.length < colCount) {
        return [...r, ...Array(colCount - r.length).fill('NULL')];
      }
      return r.slice(0, colCount);
    });

    const executionTime = Math.round(performance.now() - start);
    return { headers: resultHeaders, rows: finalRows, executionTime };

  } catch (err) {
    return { headers: [], rows: [], error: `Error: ${err instanceof Error ? err.message : String(err)}` };
  }
}
