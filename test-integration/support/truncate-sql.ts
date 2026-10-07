const TABLES = [
  'inventory_movements',
  'sale_items',
  'sales',
  'inventory',
  'products',
  'user_roles',
  'employee_information',
  'roles',
  'users',
];

export const TRUNCATE_ALL_TABLES_SQL = `TRUNCATE TABLE ${TABLES.map(
  (table) => `"${table}"`,
).join(', ')} RESTART IDENTITY CASCADE`;
