/** Catálogos fijos de la app. */

export const FRECUENCIAS = {
  semanal: { label: 'Semanal', perMonth: 52 / 12 },
  quincenal: { label: 'Quincenal', perMonth: 26 / 12 },
  mensual: { label: 'Mensual', perMonth: 1 },
  trimestral: { label: 'Trimestral', perMonth: 1 / 3 },
  anual: { label: 'Anual', perMonth: 1 / 12 },
};

export const TIPOS_CUENTA = {
  banco: { label: 'Cuenta bancaria', icono: '🏦' },
  ahorros: { label: 'Ahorros', icono: '🐷' },
  tarjeta: { label: 'Tarjeta de crédito', icono: '💳' },
  efectivo: { label: 'Efectivo', icono: '💵' },
  digital: { label: 'Billetera digital', icono: '📱' },
};

export const COLORES = ['#5b5bd6', '#0d9488', '#e11d48', '#d97706', '#0ea5e9', '#16a34a', '#8b5cf6', '#ec4899', '#64748b'];

export const MONEDAS = [['COP', 'Peso colombiano'], ['MXN', 'Peso mexicano'], ['USD', 'Dólar'], ['EUR', 'Euro']];

export const EMOJIS_PRESUPUESTO = ['🛒', '🏖️', '✈️', '🎄', '🍽️', '🎉', '🏠', '🚗', '🎓', '💊', '🎁', '👕'];

export const EMOJIS_META = ['🏖️', '🛟', '💻', '🚗', '🏠', '🎓', '💍', '✈️', '📱', '🎸', '🐶', '🎁'];

export const CATEGORIAS = [
  ['c-comida', 'Comida', '🍔', '#f97316', 'gasto'],
  ['c-super', 'Supermercado', '🛒', '#22c55e', 'gasto'],
  ['c-transporte', 'Transporte', '🚌', '#3b82f6', 'gasto'],
  ['c-vivienda', 'Vivienda', '🏠', '#8b5cf6', 'gasto'],
  ['c-servicios', 'Servicios', '💡', '#eab308', 'gasto'],
  ['c-subs', 'Suscripciones', '📺', '#ec4899', 'gasto'],
  ['c-salud', 'Salud', '💊', '#14b8a6', 'gasto'],
  ['c-ocio', 'Ocio', '🎮', '#6366f1', 'gasto'],
  ['c-compras', 'Compras', '🛍️', '#f43f5e', 'gasto'],
  ['c-educacion', 'Educación', '📚', '#0ea5e9', 'gasto'],
  ['c-ropa', 'Ropa', '👕', '#a855f7', 'gasto'],
  ['c-cuidado', 'Cuidado personal', '💇', '#f472b6', 'gasto'],
  ['c-mascotas', 'Mascotas', '🐶', '#b45309', 'gasto'],
  ['c-deudas', 'Deudas y créditos', '💳', '#dc2626', 'gasto'],
  ['c-hogar', 'Hogar y mantenimiento', '🛠️', '#78716c', 'gasto'],
  ['c-deporte', 'Deporte y gimnasio', '🏋️', '#0891b2', 'gasto'],
  ['c-seguros', 'Seguros', '🛡️', '#4f46e5', 'gasto'],
  ['c-regalo-g', 'Regalos', '🎁', '#db2777', 'gasto'],
  ['c-otros-g', 'Otros gastos', '📦', '#64748b', 'gasto'],
  ['c-salario', 'Salario', '💼', '#16a34a', 'ingreso'],
  ['c-freelance', 'Freelance', '💻', '#0d9488', 'ingreso'],
  ['c-inversion', 'Inversiones', '📈', '#2563eb', 'ingreso'],
  ['c-regalo', 'Regalos', '🎁', '#d946ef', 'ingreso'],
  ['c-primas', 'Primas y bonos', '🎉', '#15803d', 'ingreso'],
  ['c-ventas', 'Ventas', '🏷️', '#ea580c', 'ingreso'],
  ['c-reembolsos', 'Reembolsos', '↩️', '#0284c7', 'ingreso'],
  ['c-cesantias', 'Cesantías', '🧳', '#7c3aed', 'ingreso'],
  ['c-otros-i', 'Otros ingresos', '💰', '#65a30d', 'ingreso'],
].map(([id, nombre, icono, color, tipo]) => ({ id, nombre, icono, color, tipo }));

/** Ids de las categorías por defecto agregadas en la versión de esquema 2 (ver MIGRATIONS en schema.js). */
export const CATEGORIAS_V2 = [
  'c-ropa', 'c-cuidado', 'c-mascotas', 'c-deudas', 'c-hogar', 'c-deporte', 'c-seguros', 'c-regalo-g',
  'c-primas', 'c-ventas', 'c-reembolsos', 'c-cesantias',
];

/** "Otros" de cada tipo: las categorías nuevas se insertan antes de estas. */
export const CATEGORIA_OTROS = { gasto: 'c-otros-g', ingreso: 'c-otros-i' };
