import { datasets } from './topics';

export interface QueryResult {
  headers: string[];
  rows: string[][];
  error?: string;
  executionTime?: number;
}

interface Table {
  name?: string;
  headers: string[];
  rows: string[][];
}

const allTables: Record<string, Table> = {
  customers: datasets.customers,
  orders: datasets.orders,
  employees: {
    name: datasets.employees.name,
    headers: datasets.employees.headers,
    rows: datasets.employees.rows.map(r => r.map(c => c ?? 'NULL')),
  },
  departments: datasets.departments,
  enrollments: datasets.enrollments,
};

function parseSelectColumns(query: string): string[] {
  const match = query.match(/SELECT\s+(.+?)\s+FROM/i);
  if (!match) return [];
  const cols = match[1].split(',').map(c => c.trim());
  if (cols.length === 1 && cols[0] === '*') return ['*'];
  return cols.map(c => {
    const aliasMatch = c.match(/(?:\w+\.)?(.+?)\s+AS\s+(\w+)/i);
    if (aliasMatch) return aliasMatch[2];
    const dotMatch = c.match(/\w+\.(\w+)/);
    if (dotMatch) return dotMatch[1];
    return c.trim();
  });
}

function parseTableName(query: string): string | null {
  const match = query.match(/FROM\s+(\w+)/i);
  return match ? match[1] : null;
}

function parseJoinClause(query: string): { table: string; onLeft: string; onRight: string } | null {
  const joinMatch = query.match(/JOIN\s+(\w+)\s+\w*\s*ON\s+(.+?)(?:\s+(?:WHERE|GROUP|ORDER|HAVING|LIMIT|$))/i);
  if (!joinMatch) return null;
  const table = joinMatch[1];
  const onClause = joinMatch[2];
  const onParts = onClause.split('=').map(p => p.trim());
  if (onParts.length !== 2) return null;
  return { table, onLeft: onParts[0], onRight: onParts[1] };
}

function parseWhereCondition(query: string): ((row: Record<string, string>) => boolean) | null {
  const match = query.match(/WHERE\s+(.+?)(?:\s+(?:GROUP|ORDER|HAVING|LIMIT|$))/i);
  if (!match) return null;
  const condition = match[1].trim();

  return (row: Record<string, string>) => {
    // Handle AND conditions
    if (condition.includes(' AND ')) {
      const parts = condition.split(/\s+AND\s+/i);
      return parts.every(part => evalCondition(part.trim(), row));
    }
    return evalCondition(condition, row);
  };
}

function evalCondition(condition: string, row: Record<string, string>): boolean {
  // Handle IS NULL / IS NOT NULL
  const nullMatch = condition.match(/(\w+)\s+IS\s+(NOT\s+)?NULL/i);
  if (nullMatch) {
    const col = nullMatch[1];
    const isNot = nullMatch[2];
    const val = row[col];
    if (isNot) return val !== null && val !== undefined && val !== '';
    return val === null || val === undefined || val === '';
  }

  // Handle IN (...)
  const inMatch = condition.match(/(\w+)\s+IN\s*\(([^)]+)\)/i);
  if (inMatch) {
    const col = inMatch[1];
    const values = inMatch[2].split(',').map(v => v.trim().replace(/['"]/g, ''));
    return values.includes(row[col] || '');
  }

  // Handle LIKE
  const likeMatch = condition.match(/(\w+)\s+LIKE\s+['"](.+?)['"]/i);
  if (likeMatch) {
    const col = likeMatch[1];
    const pattern = likeMatch[2].replace(/%/g, '.*');
    const regex = new RegExp(`^${pattern}$`, 'i');
    return regex.test(row[col] || '');
  }

  // Handle comparison operators
  const compMatch = condition.match(/(\w+)\s*([<>=!]+)\s*(.+)/);
  if (compMatch) {
    const col = compMatch[1];
    const op = compMatch[2];
    let val = compMatch[3].trim();
    if (val.startsWith("'") || val.startsWith('"')) {
      val = val.slice(1, -1);
    }
    const rowVal = row[col];
    const numRow = parseFloat(rowVal || '0');
    const numVal = parseFloat(val);

    switch (op) {
      case '=': return rowVal === val;
      case '!=': case '<>': return rowVal !== val;
      case '>': return !isNaN(numRow) && !isNaN(numVal) ? numRow > numVal : (rowVal || '') > val;
      case '<': return !isNaN(numRow) && !isNaN(numVal) ? numRow < numVal : (rowVal || '') < val;
      case '>=': return !isNaN(numRow) && !isNaN(numVal) ? numRow >= numVal : (rowVal || '') >= val;
      case '<=': return !isNaN(numRow) && !isNaN(numVal) ? numRow <= numVal : (rowVal || '') <= val;
    }
  }
  return true;
}

function parseGroupBy(query: string): string | null {
  const match = query.match(/GROUP\s+BY\s+(\w+)/i);
  return match ? match[1] : null;
}

function parseHaving(query: string): ((group: Record<string, string>, agg: Record<string, number>) => boolean) | null {
  const match = query.match(/HAVING\s+(.+?)(?:\s+(?:ORDER|LIMIT|$))/i);
  if (!match) return null;
  const condition = match[1].trim();

  return (group: Record<string, string>, agg: Record<string, number>) => {
    const compMatch = condition.match(/(\w+)\s*([<>=!]+)\s*(.+)/);
    if (!compMatch) return true;
    const col = compMatch[1];
    const op = compMatch[2];
    let val = compMatch[3].trim();

    // Check if it's an aggregate function call
    const aggMatch = col.match(/(COUNT|SUM|AVG|MIN|MAX)\((\*|\w+)\)/i);
    const compareVal = aggMatch ? (agg[col] || 0) : parseFloat(group[col] || '0');
    const numVal = parseFloat(val);

    switch (op) {
      case '>': return compareVal > numVal;
      case '<': return compareVal < numVal;
      case '>=': return compareVal >= numVal;
      case '<=': return compareVal <= numVal;
      case '=': return compareVal === numVal;
      default: return true;
    }
  };
}

function parseOrderBy(query: string): { column: string; direction: 'ASC' | 'DESC' } | null {
  const match = query.match(/ORDER\s+BY\s+(\w+)(?:\s+(ASC|DESC))?/i);
  if (!match) return null;
  return { column: match[1], direction: (match[2] || 'ASC') as 'ASC' | 'DESC' };
}

function parseAggregateSelect(cols: string[]): { isAggregate: boolean; aggFuncs: Array<{ func: string; col: string; alias: string }> } {
  const aggFuncs: Array<{ func: string; col: string; alias: string }> = [];
  let isAggregate = false;

  for (const col of cols) {
    const aggMatch = col.match(/(COUNT|SUM|AVG|MIN|MAX)\((\*|\w+)\)\s+AS\s+(\w+)/i);
    if (aggMatch) {
      isAggregate = true;
      aggFuncs.push({ func: aggMatch[1], col: aggMatch[2], alias: aggMatch[3] });
    }
  }

  return { isAggregate, aggFuncs };
}

function applyAggregate(rows: string[][], headers: string[], groupByCol: string | null, aggFuncs: Array<{ func: string; col: string; alias: string }>): { headers: string[]; rows: string[][] } {
  if (!groupByCol && aggFuncs.length > 0) {
    // No GROUP BY but aggregates present — compute over all rows
    const result: string[] = [];
    const newHeaders: string[] = [];
    for (const agg of aggFuncs) {
      newHeaders.push(agg.alias);
      const colIdx = headers.indexOf(agg.col);
      const values = colIdx >= 0 ? rows.map(r => parseFloat(r[colIdx])) : [];
      switch (agg.func.toUpperCase()) {
        case 'COUNT': result.push(String(rows.length)); break;
        case 'SUM': result.push(String(values.reduce((a, b) => a + (isNaN(b) ? 0 : b), 0))); break;
        case 'AVG': {
          const sum = values.reduce((a, b) => a + (isNaN(b) ? 0 : b), 0);
          result.push(values.length ? String(Math.round(sum / values.length * 100) / 100) : '0');
          break;
        }
        case 'MIN': result.push(String(Math.min(...values.filter(v => !isNaN(v))))); break;
        case 'MAX': result.push(String(Math.max(...values.filter(v => !isNaN(v))))); break;
        default: result.push('0');
      }
    }
    return { headers: newHeaders, rows: [result] };
  }

  if (!groupByCol) return { headers, rows };

  const groupIdx = headers.indexOf(groupByCol);
  if (groupIdx < 0) return { headers, rows };

  const groups: Record<string, string[][]> = {};
  for (const row of rows) {
    const key = row[groupIdx];
    if (!groups[key]) groups[key] = [];
    groups[key].push(row);
  }

  const resultHeaders: string[] = [groupByCol];
  for (const agg of aggFuncs) {
    resultHeaders.push(agg.alias);
  }

  const resultRows: string[][] = [];
  for (const [groupKey, groupRows] of Object.entries(groups)) {
    const resultRow: string[] = [groupKey];
    for (const agg of aggFuncs) {
      const colIdx = agg.col === '*' ? -1 : headers.indexOf(agg.col);
      switch (agg.func.toUpperCase()) {
        case 'COUNT':
          resultRow.push(String(groupRows.length));
          break;
        case 'SUM': {
          const sum = groupRows.reduce((a, r) => a + (colIdx >= 0 ? parseFloat(r[colIdx]) || 0 : 0), 0);
          resultRow.push(String(sum));
          break;
        }
        case 'AVG': {
          const values = groupRows.map(r => colIdx >= 0 ? parseFloat(r[colIdx]) || 0 : 0);
          const sum = values.reduce((a, b) => a + b, 0);
          resultRow.push(values.length ? String(Math.round(sum / values.length * 100) / 100) : '0');
          break;
        }
        case 'MIN': {
          const values = groupRows.map(r => colIdx >= 0 ? parseFloat(r[colIdx]) : NaN).filter(v => !isNaN(v));
          resultRow.push(values.length ? String(Math.min(...values)) : '0');
          break;
        }
        case 'MAX': {
          const values = groupRows.map(r => colIdx >= 0 ? parseFloat(r[colIdx]) : NaN).filter(v => !isNaN(v));
          resultRow.push(values.length ? String(Math.max(...values)) : '0');
          break;
        }
        default:
          resultRow.push('0');
      }
    }
    resultRows.push(resultRow);
  }

  return { headers: resultHeaders, rows: resultRows };
}

function handleJoin(
  leftTable: Table,
  rightTable: Table,
  joinInfo: { table: string; onLeft: string; onRight: string },
  joinType: 'INNER' | 'LEFT'
): Table {
  const leftParts = joinInfo.onLeft.split('.');
  const rightParts = joinInfo.onRight.split('.');
  const leftCol = leftParts.length > 1 ? leftParts[1] : leftParts[0];
  const rightCol = rightParts.length > 1 ? rightParts[1] : rightParts[0];

  const leftIdx = leftTable.headers.indexOf(leftCol);
  const rightIdx = rightTable.headers.indexOf(rightCol);

  if (leftIdx < 0 || rightIdx < 0) return leftTable;

  const combinedHeaders = [...leftTable.headers];
  for (const h of rightTable.headers) {
    if (!combinedHeaders.includes(h)) combinedHeaders.push(h);
  }

  const resultRows: string[][] = [];
  const matchedRight = new Set<number>();

  for (const leftRow of leftTable.rows) {
    let matched = false;
    for (let ri = 0; ri < rightTable.rows.length; ri++) {
      const rightRow = rightTable.rows[ri];
      if (leftRow[leftIdx] === rightRow[rightIdx]) {
        matched = true;
        matchedRight.add(ri);
        const combinedRow = [...leftRow];
        for (let ci = 0; ci < rightTable.headers.length; ci++) {
          const hi = combinedHeaders.indexOf(rightTable.headers[ci]);
          if (hi >= combinedRow.length) {
            combinedRow.push(rightRow[ci]);
          } else if (!leftTable.headers.includes(rightTable.headers[ci])) {
            combinedRow[hi] = rightRow[ci];
          }
        }
        resultRows.push(combinedRow);
      }
    }
    if (!matched && joinType === 'LEFT') {
      const combinedRow = [...leftRow];
      while (combinedRow.length < combinedHeaders.length) {
        combinedRow.push('NULL');
      }
      resultRows.push(combinedRow);
    }
  }

  return { headers: combinedHeaders, rows: resultRows };
}

export function executeSQL(query: string): QueryResult {
  const startTime = performance.now();
  const trimmed = query.trim();

  if (!trimmed) {
    return { headers: [], rows: [], error: 'Empty query' };
  }

  // Only support SELECT queries
  if (!/^SELECT/i.test(trimmed)) {
    return { headers: [], rows: [], error: 'Only SELECT queries are supported in the playground. DDL (CREATE, INSERT, etc.) is shown for reference only.' };
  }

  try {
    const tableName = parseTableName(trimmed);
    if (!tableName || !allTables[tableName]) {
      // Check for derived table / subquery in FROM
      const derivedMatch = trimmed.match(/FROM\s*\(/);
      if (derivedMatch) {
        return { headers: [], rows: [], error: 'Derived tables in FROM are not supported in this playground.' };
      }
      return { headers: [], rows: [], error: `Table '${tableName}' not found. Available tables: ${Object.keys(allTables).join(', ')}` };
    }

    let currentTable = { ...allTables[tableName] };

    // Handle JOINs
    const joinInfo = parseJoinClause(trimmed);
    if (joinInfo) {
      const joinType = trimmed.match(/LEFT\s+JOIN/i) ? 'LEFT' : 'INNER';
      if (allTables[joinInfo.table]) {
        currentTable = handleJoin(currentTable, allTables[joinInfo.table], joinInfo, joinType);
      }
    }

    // Parse columns
    const selectCols = parseSelectColumns(trimmed);

    // Apply WHERE
    const whereFn = parseWhereCondition(trimmed);
    let filteredRows = currentTable.rows;
    if (whereFn) {
      filteredRows = currentTable.rows.filter(row => {
        const rowObj: Record<string, string> = {};
        currentTable.headers.forEach((h, i) => rowObj[h] = row[i]);
        return whereFn(rowObj);
      });
    }

    // Handle aggregates and GROUP BY
    const { isAggregate, aggFuncs } = parseAggregateSelect(selectCols);
    const groupByCol = parseGroupBy(trimmed);

    if (isAggregate || groupByCol) {
      const aggResult = applyAggregate(filteredRows, currentTable.headers, groupByCol, aggFuncs);
      currentTable = aggResult;
      filteredRows = aggResult.rows;
    }

    // Apply HAVING
    const havingFn = parseHaving(trimmed);
    if (havingFn && (isAggregate || groupByCol)) {
      filteredRows = filteredRows.filter(row => {
        const rowObj: Record<string, string> = {};
        currentTable.headers.forEach((h, i) => rowObj[h] = row[i]);
        const agg: Record<string, number> = {};
        return havingFn(rowObj, agg);
      });
    }

    // Select specific columns (if not aggregate)
    let resultHeaders = currentTable.headers;
    let resultRows = filteredRows;

    if (selectCols[0] !== '*' && !isAggregate) {
      const colIndices = selectCols.map(c => currentTable.headers.indexOf(c)).filter(i => i >= 0);
      if (colIndices.length > 0) {
        resultHeaders = colIndices.map(i => currentTable.headers[i]);
        resultRows = filteredRows.map(row => colIndices.map(i => row[i]));
      }
    }

    // Apply ORDER BY
    const orderBy = parseOrderBy(trimmed);
    if (orderBy) {
      const colIdx = resultHeaders.indexOf(orderBy.column);
      if (colIdx >= 0) {
        resultRows = [...resultRows].sort((a, b) => {
          const aVal = a[colIdx];
          const bVal = b[colIdx];
          const aNum = parseFloat(aVal);
          const bNum = parseFloat(bVal);
          if (!isNaN(aNum) && !isNaN(bNum)) {
            return orderBy.direction === 'DESC' ? bNum - aNum : aNum - bNum;
          }
          return orderBy.direction === 'DESC'
            ? bVal.localeCompare(aVal)
            : aVal.localeCompare(bVal);
        });
      }
    }

    const executionTime = Math.round(performance.now() - startTime);
    return { headers: resultHeaders, rows: resultRows, executionTime };

  } catch (err) {
    return { headers: [], rows: [], error: `Error: ${err instanceof Error ? err.message : String(err)}` };
  }
}

// Utility: format number with Indian rupee style
export function formatINR(num: number): string {
  if (num >= 100000) {
    return `₹${(num / 100000).toFixed(1)}L`;
  }
  if (num >= 1000) {
    return `₹${(num / 1000).toFixed(0)}K`;
  }
  return `₹${num}`;
}
