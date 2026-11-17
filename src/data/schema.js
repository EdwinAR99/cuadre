/**
 * Formato de los datos guardados: versión de esquema, validación de estructura y migraciones.
 * Lo usan tanto la carga inicial como la restauración de respaldos.
 * Sin dependencias de plataforma, para poder probarlo en Node.
 */
import { CATEGORIAS } from './constants.js';

const ARRAYS = ['accounts', 'categories', 'transactions', 'scheduled', 'goals'];
const OBJECTS = ['settings', 'notified'];

export const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

/** Completa colecciones y ajustes que falten. Modifica y devuelve `s`. */
function fillDefaults(s) {
  s.accounts ||= [];
  s.categories ||= CATEGORIAS.map((c) => ({ ...c }));
  s.transactions ||= [];
  s.scheduled ||= [];
  s.goals ||= [];
  s.settings = { moneda: 'COP', tema: 'sistema', notificaciones: false, ...s.settings };
  s.notified ||= {};
  return s;
}

/**
 * MIGRATIONS[n] lleva los datos de la versión n a la n + 1. Cada paso recibe el estado y
 * devuelve el estado migrado. Para agregar una versión, agregar un paso al final: nunca
 * modificar ni quitar uno existente.
 */
export const MIGRATIONS = [
  // 0 → 1: datos anteriores al número de versión; misma forma, solo se completan valores por defecto.
  fillDefaults,
];

export const SCHEMA_VERSION = MIGRATIONS.length;

export class SchemaVersionError extends Error {
  constructor(version, actual) {
    super(`Los datos son de la versión de esquema ${version}; esta app conoce hasta la ${actual}`);
    this.name = 'SchemaVersionError';
    this.version = version;
  }
}

/** Versión de esquema de unos datos ya validados (ausente = 0). */
export const schemaVersionOf = (d) => d.schemaVersion ?? 0;

/** Estructura mínima: cuentas y movimientos como arreglos; el resto, si viene, con su tipo correcto. */
export function validStructure(d) {
  if (!isObject(d) || !Array.isArray(d.accounts) || !Array.isArray(d.transactions)) return false;
  if (ARRAYS.some((k) => k in d && !Array.isArray(d[k]))) return false;
  if (OBJECTS.some((k) => k in d && !isObject(d[k]))) return false;
  if ('schemaVersion' in d && !(Number.isInteger(d.schemaVersion) && d.schemaVersion >= 0)) return false;
  return true;
}

/**
 * Lleva los datos a la última versión de `migrations`, aplicando en orden los pasos desde la
 * versión guardada, completa los valores por defecto y fija `schemaVersion`.
 * Lanza SchemaVersionError si los datos son de una versión más nueva.
 */
export function upgrade(state, migrations = MIGRATIONS) {
  const target = migrations.length;
  const from = schemaVersionOf(state);
  if (from > target) throw new SchemaVersionError(from, target);
  let s = state;
  for (let v = from; v < target; v++) s = migrations[v](s);
  s = fillDefaults(s);
  s.schemaVersion = target;
  return s;
}
