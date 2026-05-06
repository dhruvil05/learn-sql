export interface Example {
  title: string;
  code: string;
  explanation?: string;
}

export interface Exercise {
  id: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  question: string;
  hint?: string;
  solution: string;
  expectedOutput?: string[][];
}

export interface Topic {
  id: string;
  title: string;
  phaseId: string;
  phaseName: string;
  phaseIndex: number;
  description: string;
  content: string;
  analogy?: string;
  goldenRule?: string;
  proTip?: string;
  warning?: string;
  table?: { headers: string[]; rows: string[][] };
  examples: Example[];
  exercises?: Exercise[];
  tags?: string[];
}

export interface Phase {
  id: string;
  title: string;
  index: number;
  description: string;
  topics: Topic[];
}

const datasets = {
  customers: {
    name: 'customers',
    headers: ['customer_id', 'name', 'city', 'email'],
    rows: [
      ['1', 'Raj Patel', 'Ahmedabad', 'raj@email.com'],
      ['2', 'Priya Sharma', 'Mumbai', 'priya@email.com'],
      ['3', 'Amit Kumar', 'Ahmedabad', 'amit@email.com'],
      ['4', 'Sneha Gupta', 'Delhi', 'sneha@email.com'],
      ['5', 'Vikram Singh', 'Mumbai', 'vikram@email.com'],
    ],
  },
  orders: {
    name: 'orders',
    headers: ['order_id', 'customer_id', 'product', 'amount', 'city'],
    rows: [
      ['101', '1', 'Laptop', '45000', 'Ahmedabad'],
      ['102', '1', 'Mouse', '800', 'Ahmedabad'],
      ['103', '2', 'Laptop', '52000', 'Mumbai'],
      ['104', '3', 'Keyboard', '1500', 'Ahmedabad'],
      ['105', '2', 'Monitor', '12000', 'Mumbai'],
      ['106', '4', 'Laptop', '48000', 'Delhi'],
      ['107', '1', 'Monitor', '11000', 'Ahmedabad'],
      ['108', '5', 'Mouse', '900', 'Mumbai'],
    ],
  },
  employees: {
    name: 'employees',
    headers: ['emp_id', 'name', 'dept', 'salary', 'manager_id', 'hire_date'],
    rows: [
      ['1', 'Alice', 'Engineering', '85000', null, '2020-01-15'],
      ['2', 'Bob', 'Engineering', '72000', '1', '2020-06-01'],
      ['3', 'Charlie', 'Sales', '65000', '5', '2021-02-10'],
      ['4', 'Diana', 'Sales', '58000', '5', '2021-08-20'],
      ['5', 'Eve', 'HR', '75000', null, '2019-11-05'],
      ['6', 'Frank', 'Engineering', '90000', '1', '2019-05-15'],
      ['7', 'Grace', 'Marketing', '62000', '8', '2022-01-10'],
      ['8', 'Henry', 'Marketing', '70000', null, '2020-03-22'],
    ],
  },
  departments: {
    name: 'departments',
    headers: ['dept_id', 'dept_name', 'location'],
    rows: [
      ['1', 'Engineering', 'Building A'],
      ['2', 'Sales', 'Building B'],
      ['3', 'HR', 'Building C'],
      ['4', 'Marketing', 'Building B'],
    ],
  },
  enrollments: {
    name: 'enrollments',
    headers: ['student_id', 'course_id', 'enrolled_at'],
    rows: [
      ['1', 'C1', '2024-01-15'],
      ['1', 'C2', '2024-02-01'],
      ['2', 'C1', '2024-01-20'],
      ['3', 'C3', '2024-03-01'],
      ['2', 'C3', '2024-03-05'],
    ],
  },
};

export { datasets };

export const phases: Phase[] = [
  {
    id: 'phase-1',
    title: 'Query Power-Ups',
    index: 1,
    description: 'Master aggregation, filtering groups, conditional logic, and more.',
    topics: [
      {
        id: 'group-by',
        title: 'GROUP BY + Aggregate Functions',
        phaseId: 'phase-1',
        phaseName: 'Query Power-Ups',
        phaseIndex: 1,
        description: 'GROUP BY groups rows that have the same value in specified columns. Aggregate functions compute a single result from a set of rows.',
        analogy: 'Think of GROUP BY like sorting candy by color — all red candies go in one pile, blue in another. Aggregate functions then count how many are in each pile.',
        content: `**Aggregate Functions:**
- COUNT(*) — Count number of rows
- SUM(col) — Add up all values
- AVG(col) — Calculate the average
- MIN(col) — Return smallest value
- MAX(col) — Return largest value`,
        goldenRule: 'Every column in SELECT must either be in GROUP BY or wrapped in an aggregate function.',
        table: {
          headers: ['Function', 'What it does'],
          rows: [
            ['COUNT(*)', 'Count number of rows'],
            ['SUM(col)', 'Add up all values'],
            ['AVG(col)', 'Calculate the average'],
            ['MIN(col)', 'Return smallest value'],
            ['MAX(col)', 'Return largest value'],
          ],
        },
        examples: [
          {
            title: 'Orders per customer',
            code: `SELECT customer_name, COUNT(*) AS total_orders
FROM orders
GROUP BY customer_name;`,
            explanation: 'Groups all orders by customer and counts how many each has.',
          },
          {
            title: 'Total spending per customer',
            code: `SELECT customer_name, SUM(amount) AS total_spent
FROM orders
GROUP BY customer_name;`,
            explanation: 'Groups by customer and sums their order amounts.',
          },
        ],
        exercises: [
          {
            id: 'p1e1',
            difficulty: 'Easy',
            question: 'Show the total number of orders placed in each city.',
            solution: `SELECT city, COUNT(*) AS total_orders
FROM orders
GROUP BY city;`,
          },
          {
            id: 'p1e2',
            difficulty: 'Easy',
            question: 'Show all unique products that were ever ordered.',
            solution: `SELECT DISTINCT product FROM orders;`,
          },
          {
            id: 'p1e3',
            difficulty: 'Easy',
            question: "Show each customer's highest single purchase amount.",
            solution: `SELECT customer_name, MAX(amount) AS highest_purchase
FROM orders
GROUP BY customer_name;`,
          },
        ],
      },
      {
        id: 'having',
        title: 'HAVING Clause',
        phaseId: 'phase-1',
        phaseName: 'Query Power-Ups',
        phaseIndex: 1,
        description: 'WHERE filters rows BEFORE grouping. HAVING filters groups AFTER grouping. Use HAVING with aggregate conditions.',
        analogy: 'WHERE is like checking IDs at the door (before grouping). HAVING is like checking the total tab at the bar (after grouping).',
        content: `**Execution Order:**
FROM → WHERE → GROUP BY → HAVING → SELECT → ORDER BY

HAVING is used when you need to filter based on aggregated values (COUNT, SUM, AVG, etc.). WHERE cannot do this.`,
        examples: [
          {
            title: 'Customers with more than 1 order',
            code: `SELECT customer_name, COUNT(*) AS total_orders
FROM orders
GROUP BY customer_name
HAVING COUNT(*) > 1;`,
            explanation: 'Only returns groups where the count exceeds 1.',
          },
        ],
        exercises: [
          {
            id: 'p1e4',
            difficulty: 'Medium',
            question: 'Show only those cities where total sales exceed 70000.',
            solution: `SELECT city, SUM(amount) AS total_sales
FROM orders
GROUP BY city
HAVING SUM(amount) > 70000;`,
          },
        ],
      },
      {
        id: 'distinct',
        title: 'DISTINCT',
        phaseId: 'phase-1',
        phaseName: 'Query Power-Ups',
        phaseIndex: 1,
        description: 'Removes duplicate values from a result set.',
        content: `Use DISTINCT when you want unique values only. You can also use COUNT(DISTINCT column) to count unique entries.`,
        examples: [
          {
            title: 'Unique cities from orders',
            code: `SELECT DISTINCT city FROM orders;`,
          },
          {
            title: 'Count unique customers',
            code: `SELECT COUNT(DISTINCT customer_name) AS unique_customers
FROM orders;`,
          },
        ],
      },
      {
        id: 'case-when',
        title: 'CASE WHEN',
        phaseId: 'phase-1',
        phaseName: 'Query Power-Ups',
        phaseIndex: 1,
        description: "Conditional logic inside SQL — works like if-else in programming. Can be used in SELECT, WHERE, GROUP BY, and ORDER BY.",
        content: `CASE WHEN evaluates conditions in order and returns the result for the first true condition. If no condition matches, the ELSE value is returned.`,
        examples: [
          {
            title: 'Categorize purchases by size',
            code: `SELECT
  order_id,
  amount,
  CASE
    WHEN amount >= 50000 THEN 'Big Purchase'
    WHEN amount >= 10000 THEN 'Medium Purchase'
    ELSE 'Small Purchase'
  END AS purchase_size
FROM orders;`,
          },
        ],
        exercises: [
          {
            id: 'p1e5',
            difficulty: 'Medium',
            question: "Add a column order_category: if amount >= 50000 → 'Premium', if >= 10000 → 'Standard', else → 'Budget'. Show order_id, customer_name, amount, order_category.",
            solution: `SELECT
  order_id,
  customer_name,
  amount,
  CASE
    WHEN amount >= 50000 THEN 'Premium'
    WHEN amount >= 10000 THEN 'Standard'
    ELSE 'Budget'
  END AS order_category
FROM orders;`,
          },
        ],
      },
      {
        id: 'aliases',
        title: 'Aliases (AS)',
        phaseId: 'phase-1',
        phaseName: 'Query Power-Ups',
        phaseIndex: 1,
        description: 'Give temporary names to columns and tables. Makes queries cleaner and readable.',
        content: `Aliases are especially useful for:
- Making column names more descriptive
- Shortening table names in JOINs
- Making aggregate results readable`,
        examples: [
          {
            title: 'Column alias',
            code: `SELECT customer_name AS customer, SUM(amount) AS revenue
FROM orders
GROUP BY customer_name;`,
          },
          {
            title: 'Table alias',
            code: `SELECT o.customer_name, o.amount
FROM orders o
WHERE o.city = 'Ahmedabad';`,
          },
        ],
      },
    ],
  },
  {
    id: 'phase-2',
    title: 'Joining Tables',
    index: 2,
    description: 'Combine rows from two or more tables based on a related column.',
    topics: [
      {
        id: 'inner-join',
        title: 'INNER JOIN',
        phaseId: 'phase-2',
        phaseName: 'Joining Tables',
        phaseIndex: 2,
        description: 'Returns only rows where there is a match in BOTH tables. This is the most common join type.',
        analogy: 'Like matching puzzle pieces — only the ones that fit together stay.',
        content: `INNER JOIN is the default join type. Only rows with matching values in both tables appear in the result.`,
        examples: [
          {
            title: 'Orders with customer details',
            code: `SELECT c.name, c.city, o.product, o.amount
FROM customers c
INNER JOIN orders o ON c.customer_id = o.customer_id;`,
          },
        ],
        exercises: [
          {
            id: 'p2e1',
            difficulty: 'Easy',
            question: 'Show all orders with the customer\'s name and city.',
            solution: `SELECT c.name, c.city, o.product, o.amount
FROM customers c
INNER JOIN orders o ON c.customer_id = o.customer_id;`,
          },
        ],
      },
      {
        id: 'left-join',
        title: 'LEFT JOIN',
        phaseId: 'phase-2',
        phaseName: 'Joining Tables',
        phaseIndex: 2,
        description: 'Returns all rows from the left table. If no match in right table, NULLs are returned for right table columns. Essential for finding missing relationships.',
        analogy: 'Like a teacher checking attendance — everyone on the roster (left table) is called, and those absent just get marked NULL.',
        content: `LEFT JOIN is perfect for finding records that exist in one table but not another.`,
        proTip: "RIGHT JOIN is rarely used — developers prefer to flip the tables and use LEFT JOIN instead. FULL OUTER JOIN is unsupported in MySQL; use UNION of LEFT and RIGHT JOIN.",
        examples: [
          {
            title: 'All customers and their orders',
            code: `SELECT c.name, o.product, o.amount
FROM customers c
LEFT JOIN orders o ON c.customer_id = o.customer_id;`,
          },
          {
            title: 'Find customers who NEVER ordered',
            code: `SELECT c.name
FROM customers c
LEFT JOIN orders o ON c.customer_id = o.customer_id
WHERE o.order_id IS NULL;`,
          },
        ],
        exercises: [
          {
            id: 'p2e2',
            difficulty: 'Easy',
            question: 'Show ALL customers and their orders. Customers with no orders should show NULL.',
            solution: `SELECT c.name, o.product, o.amount
FROM customers c
LEFT JOIN orders o ON c.customer_id = o.customer_id;`,
          },
        ],
      },
      {
        id: 'self-join',
        title: 'SELF JOIN',
        phaseId: 'phase-2',
        phaseName: 'Joining Tables',
        phaseIndex: 2,
        description: 'A table joined with itself. Useful for hierarchical data like org charts where rows reference other rows in the same table.',
        content: `SELF JOIN uses table aliases to treat the same table as two different tables.`,
        examples: [
          {
            title: 'Employee and their manager',
            code: `SELECT e.name AS employee, m.name AS manager
FROM employees e
LEFT JOIN employees m ON e.manager_id = m.emp_id;`,
          },
        ],
        exercises: [
          {
            id: 'p2e3',
            difficulty: 'Hard',
            question: "Show each employee and their manager's name. If no manager, show 'Top Boss' instead of NULL.",
            solution: `SELECT 
  e.name AS employee,
  COALESCE(m.name, 'Top Boss') AS manager
FROM employees e
LEFT JOIN employees m ON e.manager_id = m.emp_id;`,
          },
        ],
      },
    ],
  },
  {
    id: 'phase-3',
    title: 'Subqueries',
    index: 3,
    description: 'A query inside another query. The inner query runs first and its result is used by the outer query.',
    topics: [
      {
        id: 'subquery-where',
        title: 'Subquery in WHERE',
        phaseId: 'phase-3',
        phaseName: 'Subqueries',
        phaseIndex: 3,
        description: 'Filter rows using a computed list or compare against a computed single value.',
        content: `Use subqueries in WHERE to filter based on data that needs to be calculated first.`,
        examples: [
          {
            title: 'Customers who ordered a Laptop',
            code: `SELECT name FROM customers
WHERE customer_id IN (
  SELECT customer_id FROM orders WHERE product = 'Laptop'
);`,
          },
          {
            title: 'Orders above average amount',
            code: `SELECT order_id, product, amount FROM orders
WHERE amount > (SELECT AVG(amount) FROM orders);`,
          },
        ],
        exercises: [
          {
            id: 'p3e1',
            difficulty: 'Easy',
            question: "Find all customers who ordered a 'Laptop'. Use subquery in WHERE. (No JOIN allowed!)",
            solution: `SELECT name FROM customers
WHERE customer_id IN (
  SELECT customer_id FROM orders WHERE product = 'Laptop'
);`,
          },
        ],
      },
      {
        id: 'subquery-from',
        title: 'Subquery in FROM (Derived Table)',
        phaseId: 'phase-3',
        phaseName: 'Subqueries',
        phaseIndex: 3,
        description: 'Creates a temporary table in memory that the outer query can filter and query. Must always be aliased.',
        content: `Derived tables let you treat a query result as a real table. The alias is REQUIRED.`,
        examples: [
          {
            title: 'High spenders from derived table',
            code: `SELECT name, total_spent
FROM (
  SELECT c.name, SUM(o.amount) AS total_spent
  FROM customers c JOIN orders o ON c.customer_id = o.customer_id
  GROUP BY c.name
) AS spending_summary
WHERE total_spent > 30000;`,
          },
        ],
      },
      {
        id: 'subquery-select',
        title: 'Subquery in SELECT (Scalar)',
        phaseId: 'phase-3',
        phaseName: 'Subqueries',
        phaseIndex: 3,
        description: 'Returns exactly ONE value per outer row. No GROUP BY inside — the WHERE clause already scopes it to one result.',
        content: `Scalar subqueries are great for adding computed columns.`,
        examples: [
          {
            title: 'Customer with order count',
            code: `SELECT
  c.name,
  (SELECT COUNT(*) FROM orders o
   WHERE o.customer_id = c.customer_id) AS order_count
FROM customers c;`,
          },
        ],
        exercises: [
          {
            id: 'p3e2',
            difficulty: 'Easy',
            question: 'Show customers with their total spending. Use scalar subquery in SELECT.',
            solution: `SELECT
  c.name,
  (SELECT SUM(amount) FROM orders o
   WHERE o.customer_id = c.customer_id) AS total_spent
FROM customers c;`,
          },
        ],
      },
      {
        id: 'correlated-subquery',
        title: 'Correlated Subquery',
        phaseId: 'phase-3',
        phaseName: 'Subqueries',
        phaseIndex: 3,
        description: "References the outer query's table. Runs once per outer row — each time using that row's values.",
        content: `The 'wire' connecting inner to outer is what makes it correlated.`,
        examples: [
          {
            title: 'Orders above city average',
            code: `SELECT o1.order_id, o1.product, o1.amount
FROM orders o1
JOIN customers c1 ON o1.customer_id = c1.customer_id
WHERE o1.amount > (
  SELECT AVG(o2.amount)
  FROM orders o2 JOIN customers c2 ON o2.customer_id = c2.customer_id
  WHERE c2.city = c1.city
);`,
          },
        ],
      },
      {
        id: 'exists',
        title: 'EXISTS / NOT EXISTS',
        phaseId: 'phase-3',
        phaseName: 'Subqueries',
        phaseIndex: 3,
        description: 'Checks whether any matching rows exist — more efficient than IN for large tables.',
        warning: "NOT IN is dangerous when NULLs are possible in the subquery — if even one NULL exists, NOT IN returns ZERO rows. Always use NOT EXISTS instead.",
        content: `EXISTS is more efficient than IN for large tables because it stops at the first match.`,
        examples: [
          {
            title: 'Customers who placed at least one order',
            code: `SELECT name FROM customers c
WHERE EXISTS (
  SELECT 1 FROM orders o
  WHERE o.customer_id = c.customer_id
);`,
          },
          {
            title: 'Customers who NEVER ordered (safe with NULLs)',
            code: `SELECT name FROM customers c
WHERE NOT EXISTS (
  SELECT 1 FROM orders o
  WHERE o.customer_id = c.customer_id
);`,
          },
        ],
        exercises: [
          {
            id: 'p3e3',
            difficulty: 'Medium',
            question: 'Find customers who have never placed an order. Use NOT EXISTS.',
            solution: `SELECT name FROM customers c
WHERE NOT EXISTS (
  SELECT 1 FROM orders o
  WHERE o.customer_id = c.customer_id
);`,
          },
        ],
      },
    ],
  },
  {
    id: 'phase-4',
    title: 'Advanced Queries',
    index: 4,
    description: 'CTEs, Window Functions, and Set Operations for complex query building.',
    topics: [
      {
        id: 'cte',
        title: 'CTEs (WITH clause)',
        phaseId: 'phase-4',
        phaseName: 'Advanced Queries',
        phaseIndex: 4,
        description: 'Named subqueries defined at the top of a query using WITH. They make complex queries readable and can be reused.',
        content: `CTEs are the cleaner alternative to subqueries in FROM. Multiple CTEs are separated by commas and can reference previously defined CTEs.`,
        examples: [
          {
            title: 'Basic CTE',
            code: `WITH dept_totals AS (
  SELECT dept, SUM(salary) AS total_salary
  FROM employees
  GROUP BY dept
)
SELECT dept, total_salary
FROM dept_totals
WHERE total_salary > 200000;`,
          },
          {
            title: 'Multiple chained CTEs',
            code: `WITH
  dept_avg AS (
    SELECT dept, AVG(salary) AS avg_salary
    FROM employees
    GROUP BY dept
  ),
  above_avg AS (
    SELECT e.name, e.dept, e.salary
    FROM employees e
    JOIN dept_avg d ON e.dept = d.dept
    WHERE e.salary > d.avg_salary
  )
SELECT dept, COUNT(*) AS high_earners
FROM above_avg
GROUP BY dept;`,
          },
          {
            title: 'Recursive CTE for hierarchical data',
            code: `WITH RECURSIVE org_chart AS (
  SELECT emp_id, name, manager_id, 0 AS level
  FROM employees WHERE manager_id IS NULL

  UNION ALL

  SELECT e.emp_id, e.name, e.manager_id, o.level + 1
  FROM employees e
  JOIN org_chart o ON e.manager_id = o.emp_id
)
SELECT name, level FROM org_chart ORDER BY level;`,
          },
        ],
      },
      {
        id: 'window-functions',
        title: 'Window Functions',
        phaseId: 'phase-4',
        phaseName: 'Advanced Queries',
        phaseIndex: 4,
        description: 'Window functions perform calculations across a set of rows WITHOUT collapsing them. Unlike GROUP BY, every row is preserved.',
        content: `Think of window functions as looking out a "window" of related rows while keeping all your original rows intact.`,
        table: {
          headers: ['Function', 'What it does'],
          rows: [
            ['ROW_NUMBER()', 'Unique sequential number, no ties (1,2,3,4)'],
            ['RANK()', 'Rank with gaps on ties (1,2,2,4)'],
            ['DENSE_RANK()', 'Rank without gaps on ties (1,2,2,3)'],
            ['LAG(col, n)', 'Value from n rows before current'],
            ['LEAD(col, n)', 'Value from n rows ahead of current'],
            ['SUM() OVER()', 'Running total'],
            ['AVG() OVER()', 'Moving average'],
          ],
        },
        examples: [
          {
            title: 'Top earner per department',
            code: `WITH ranked AS (
  SELECT
    name, dept, salary,
    ROW_NUMBER() OVER (PARTITION BY dept ORDER BY salary DESC) AS rn
  FROM employees
)
SELECT name, dept, salary
FROM ranked
WHERE rn = 1;`,
          },
          {
            title: 'LAG and LEAD comparison',
            code: `SELECT name, hire_date, salary,
  LAG(salary) OVER (ORDER BY hire_date) AS prev_salary,
  LEAD(salary) OVER (ORDER BY hire_date) AS next_salary
FROM employees;`,
          },
          {
            title: 'Running Total',
            code: `SELECT name, hire_date, salary,
  SUM(salary) OVER (ORDER BY hire_date) AS running_total
FROM employees ORDER BY hire_date;`,
          },
        ],
        exercises: [
          {
            id: 'p4e1',
            difficulty: 'Medium',
            question: 'Show every employee with their salary rank inside their department using DENSE_RANK.',
            solution: `SELECT name, dept, salary,
  DENSE_RANK() OVER (PARTITION BY dept ORDER BY salary DESC) AS rank_in_dept
FROM employees
ORDER BY dept, rank_in_dept;`,
          },
          {
            id: 'p4e2',
            difficulty: 'Medium',
            question: 'Find the top 2 highest-paid employees in each department.',
            solution: `WITH ranked AS (
  SELECT name, dept, salary,
    ROW_NUMBER() OVER (PARTITION BY dept ORDER BY salary DESC) AS rn
  FROM employees
)
SELECT name, dept, salary FROM ranked WHERE rn <= 2;`,
          },
        ],
      },
      {
        id: 'union',
        title: 'UNION / UNION ALL / INTERSECT / EXCEPT',
        phaseId: 'phase-4',
        phaseName: 'Advanced Queries',
        phaseIndex: 4,
        description: 'Combine or compare results from multiple queries.',
        content: `**Rule:** All queries in a UNION must have the same number of columns with compatible data types.`,
        table: {
          headers: ['Operator', 'Behaviour'],
          rows: [
            ['UNION', 'Combine results, remove duplicates'],
            ['UNION ALL', 'Combine results, KEEP duplicates (faster)'],
            ['INTERSECT', 'Only rows that appear in BOTH results'],
            ['EXCEPT', 'Rows in first result but NOT in second'],
          ],
        },
        examples: [],
      },
    ],
  },
  {
    id: 'phase-5',
    title: 'DB Design & Optimization',
    index: 5,
    description: 'Normalization, keys, indexes, transactions, and performance tuning.',
    topics: [
      {
        id: 'normalization',
        title: 'Normalization',
        phaseId: 'phase-5',
        phaseName: 'DB Design & Optimization',
        phaseIndex: 5,
        description: 'Organizing tables to reduce redundancy and prevent data anomalies.',
        content: `Each Normal Form fixes a different kind of problem:

- **1NF:** Each cell has one value. No repeating groups.
- **2NF:** Must be 1NF + no partial dependency on composite PK.
- **3NF:** Must be 2NF + no transitive dependency.`,
        examples: [
          {
            title: '1NF — Fix multi-value cells',
            code: `-- BAD: violates 1NF
| order_id | products                  |
| 1        | Laptop, Mouse, Keyboard   |

-- GOOD: one value per cell
| order_id | product   |
| 1        | Laptop    |
| 1        | Mouse     |
| 1        | Keyboard  |`,
          },
          {
            title: '3NF — Fix transitive dependency',
            code: `-- BAD: dept_name depends on dept_id, not emp_id
| emp_id | name | dept_id | dept_name |

-- GOOD: split into two tables
employees: emp_id, name, dept_id
departments: dept_id, dept_name`,
          },
        ],
      },
      {
        id: 'keys-constraints',
        title: 'Keys & Constraints',
        phaseId: 'phase-5',
        phaseName: 'DB Design & Optimization',
        phaseIndex: 5,
        description: 'Rules enforced on database columns to ensure data integrity.',
        content: `Constraints protect your data quality at the database level.`,
        table: {
          headers: ['Constraint', 'Purpose'],
          rows: [
            ['PRIMARY KEY', 'Unique + NOT NULL. One per table.'],
            ['FOREIGN KEY', 'Value must exist in referenced table.'],
            ['UNIQUE', 'No duplicate values.'],
            ['NOT NULL', 'Column must always have a value.'],
            ['DEFAULT', 'Value used when none is provided.'],
            ['CHECK', 'Custom rule validation.'],
          ],
        },
        examples: [
          {
            title: 'CREATE TABLE with constraints',
            code: `CREATE TABLE employees (
  emp_id INT PRIMARY KEY,
  email VARCHAR(100) UNIQUE,
  name VARCHAR(50) NOT NULL,
  salary DECIMAL(10,2) DEFAULT 0,
  dept_id INT,
  status VARCHAR(20) CHECK (status IN ('active','inactive')),
  FOREIGN KEY (dept_id) REFERENCES departments(dept_id)
);`,
          },
        ],
      },
      {
        id: 'indexes',
        title: 'Indexes',
        phaseId: 'phase-5',
        phaseName: 'DB Design & Optimization',
        phaseIndex: 5,
        description: 'A data structure that lets SQL find rows quickly without scanning every row. Like a book index — jump straight to what you need.',
        warning: 'Too many indexes slow down INSERT/UPDATE/DELETE because every change rebuilds the index.',
        content: `Composite indexes work left-to-right.`,
        examples: [
          {
            title: 'Index examples',
            code: `-- Single column index
CREATE INDEX idx_dept ON employees(dept);

-- Composite index (works left-to-right)
CREATE INDEX idx_dept_salary ON employees(dept, salary);

-- This uses index: WHERE dept = 'Engineering'
-- This uses index: WHERE dept = 'Eng' AND salary > 80000
-- This does NOT: WHERE salary > 80000`,
          },
        ],
      },
      {
        id: 'transactions',
        title: 'Transactions',
        phaseId: 'phase-5',
        phaseName: 'DB Design & Optimization',
        phaseIndex: 5,
        description: 'A group of SQL statements that must ALL succeed or ALL fail together (atomic).',
        content: `**ACID Properties:**
- **Atomicity:** All or nothing
- **Consistency:** Valid state to valid state
- **Isolation:** Concurrent transactions don't interfere
- **Durability:** Committed changes survive crashes`,
        examples: [
          {
            title: 'Bank transfer transaction',
            code: `START TRANSACTION;

UPDATE accounts SET balance = balance - 10000 WHERE name = 'Dhruvil';
UPDATE accounts SET balance = balance + 10000 WHERE name = 'Raj';

COMMIT; -- saves all changes
-- or --
ROLLBACK; -- undoes everything`,
          },
          {
            title: 'SAVEPOINT for partial rollback',
            code: `START TRANSACTION;
INSERT INTO orders VALUES (201, 1, 'Laptop', 50000);
SAVEPOINT after_order;
INSERT INTO payments VALUES (301, 201, 50000); -- fails
ROLLBACK TO after_order; -- undo only the payment
COMMIT; -- keep the order`,
          },
        ],
      },
    ],
  },
  {
    id: 'phase-6',
    title: 'Real World Concepts',
    index: 6,
    description: 'Views, Stored Procedures, Triggers, and design patterns for production databases.',
    topics: [
      {
        id: 'views',
        title: 'Views',
        phaseId: 'phase-6',
        phaseName: 'Real World Concepts',
        phaseIndex: 6,
        description: 'A saved SELECT query stored in the database with a name. Behaves like a table but holds no data itself.',
        content: `Views run the underlying query fresh every time. Great for simplifying complex JOINs and hiding sensitive columns.`,
        table: {
          headers: ['Views are great for...', 'Views CANNOT do...'],
          rows: [
            ['Simplifying complex JOINs', 'Be updated if they have GROUP BY or JOIN'],
            ['Hiding sensitive columns', 'Improve query performance'],
            ['Consistent app interface', 'Replace indexes'],
          ],
        },
        examples: [
          {
            title: 'Create and query a view',
            code: `CREATE VIEW active_engineers AS
SELECT emp_id, name, salary
FROM employees
WHERE dept = 'Engineering' AND status = 'active';

SELECT * FROM active_engineers WHERE salary > 80000;`,
          },
        ],
        exercises: [
          {
            id: 'p6e1',
            difficulty: 'Medium',
            question: "Create a view dept_salary_overview showing each department's name, total employees, average salary, and max salary. Only include active employees.",
            solution: `CREATE VIEW dept_salary_overview AS
SELECT 
  dept,
  COUNT(*) AS total_employees,
  AVG(salary) AS avg_salary,
  MAX(salary) AS max_salary
FROM employees
WHERE status = 'active'
GROUP BY dept;`,
          },
        ],
      },
      {
        id: 'stored-procedures',
        title: 'Stored Procedures',
        phaseId: 'phase-6',
        phaseName: 'Real World Concepts',
        phaseIndex: 6,
        description: 'Named SQL code stored in the database. Like a function — call it anytime with different inputs.',
        content: `Procedures can accept IN and OUT parameters.`,
        examples: [
          {
            title: 'Procedure with IN parameter',
            code: `CREATE PROCEDURE get_dept_employees(IN dept_name VARCHAR(50))
BEGIN
  SELECT emp_id, name, salary
  FROM employees
  WHERE dept = dept_name AND status = 'active';
END;

CALL get_dept_employees('Engineering');`,
          },
        ],
      },
      {
        id: 'triggers',
        title: 'Triggers',
        phaseId: 'phase-6',
        phaseName: 'Real World Concepts',
        phaseIndex: 6,
        description: 'Automatically runs SQL code when a specific event (INSERT, UPDATE, DELETE) happens on a table.',
        content: `Triggers fire silently — you never call them manually. Use NEW.column for new values and OLD.column for old values.`,
        examples: [
          {
            title: 'Auto-timestamp trigger',
            code: `CREATE TRIGGER set_updated_at
BEFORE UPDATE ON employees
FOR EACH ROW
BEGIN
  SET NEW.updated_at = NOW();
END;`,
          },
          {
            title: 'Validation trigger — prevent negative salary',
            code: `CREATE TRIGGER validate_salary
BEFORE INSERT ON employees
FOR EACH ROW
BEGIN
  IF NEW.salary < 0 THEN
    SIGNAL SQLSTATE '45000'
    SET MESSAGE_TEXT = 'Salary cannot be negative!';
  END IF;
END;`,
          },
        ],
        exercises: [
          {
            id: 'p6e2',
            difficulty: 'Medium',
            question: "Write a trigger that automatically sets status = 'inactive' for any employee whose salary is updated to 0.",
            solution: `CREATE TRIGGER auto_deactivate
BEFORE UPDATE ON employees
FOR EACH ROW
BEGIN
  IF NEW.salary = 0 THEN
    SET NEW.status = 'inactive';
  END IF;
END;`,
          },
        ],
      },
      {
        id: 'design-patterns',
        title: 'Design Patterns',
        phaseId: 'phase-6',
        phaseName: 'Real World Concepts',
        phaseIndex: 6,
        description: 'Common patterns for production database design.',
        content: `**Soft Delete:** Never truly delete — mark as deleted.
**Audit Columns:** Track who created/modified and when.
**Junction Table:** Handle many-to-many relationships.
**Pagination:** Break large results into pages.`,
        examples: [
          {
            title: 'Soft delete pattern',
            code: `-- Add soft delete columns
ALTER TABLE employees 
  ADD COLUMN is_deleted BOOLEAN DEFAULT FALSE,
  ADD COLUMN deleted_at TIMESTAMP NULL;

-- Soft delete (don't use DELETE!)
UPDATE employees 
SET is_deleted = TRUE, deleted_at = NOW()
WHERE emp_id = 4;

-- Always filter in queries
SELECT * FROM employees WHERE is_deleted = FALSE;`,
          },
          {
            title: 'Pagination pattern',
            code: `-- Formula: OFFSET = (page_number - 1) * page_size
SELECT * FROM employees ORDER BY emp_id LIMIT 10 OFFSET 0; -- page 1
SELECT * FROM employees ORDER BY emp_id LIMIT 10 OFFSET 10; -- page 2`,
          },
        ],
      },
    ],
  },
];

export const flatTopics: Topic[] = phases.flatMap(p => p.topics);

export const getTopicById = (id: string): Topic | undefined =>
  flatTopics.find(t => t.id === id);

export const getPhaseTopics = (phaseId: string): Topic[] => {
  const phase = phases.find(p => p.id === phaseId);
  return phase?.topics || [];
};
