import { describe, it, expect } from 'vitest';
import { pushKey, evalExpr, formatExpr, formatResult, fromNumber, hasOperator } from '../src/utils/amount-expr.js';

/** Escribe una secuencia de teclas: "20000+15000" o una lista como ['000', ','] */
const type = (keys, opts) => {
  const list = Array.isArray(keys) ? keys : [...keys].map((k) => (k === '<' ? 'borrar' : k));
  return list.reduce((e, k) => pushKey(e, k, opts), '');
};
const COP = { decimales: false };
const USD = { decimales: true };

describe('pushKey y evalExpr', () => {
  it('suma y resta', () => {
    expect(evalExpr(type('20000+15000'))).toBe(35000);
    expect(evalExpr(type('45000-5000'))).toBe(40000);
    expect(evalExpr(type('20000+15000-5000'))).toBe(30000);
  });

  it('ignora un operador al final', () => {
    expect(type('20000+')).toBe('20000+');
    expect(evalExpr('20000+')).toBe(20000);
  });

  it('un operador reemplaza al anterior', () => {
    expect(type('20000+-')).toBe('20000-');
    expect(type('20000++')).toBe('20000+');
  });

  it('vacío es null; operador sin números no se escribe', () => {
    expect(evalExpr('')).toBeNull();
    expect(type('+')).toBe('');
  });

  it('- al principio solo con negativo', () => {
    expect(type('-500')).toBe('500');
    expect(type('-500000', { negativo: true })).toBe('-500000');
    expect(evalExpr(type('-500000+100000', { negativo: true }))).toBe(-400000);
    expect(type('--5', { negativo: true })).toBe('-5');
    expect(evalExpr('-')).toBeNull();
  });

  it('coma solo con decimales, una por número y máximo 2 decimales', () => {
    expect(type('12,5', COP)).toBe('125');
    expect(type('12,5', USD)).toBe('12.5');
    expect(type('12,5,3', USD)).toBe('12.53');
    expect(type('1,234', USD)).toBe('1.23');
    expect(type(',5', USD)).toBe('0.5');
    expect(type('12,5+,25', USD)).toBe('12.5+0.25');
    expect(evalExpr(type('12,5+0,25', USD))).toBe(12.75);
  });

  it('un decimal sin cifras se quita al escribir un operador', () => {
    expect(type('12,+3', USD)).toBe('12+3');
  });

  it('sin ceros a la izquierda', () => {
    expect(type('0005')).toBe('5');
    expect(type('10+05')).toBe('10+5');
    expect(type(['0', '000'])).toBe('0');
    expect(type(['5', '000'])).toBe('5000');
  });

  it('límites de longitud', () => {
    expect(type('1234567890123')).toBe('123456789012');
    const largo = type(Array(20).fill('999+').join(''));
    expect(largo.length).toBeLessThanOrEqual(60);
  });

  it('borrar', () => {
    expect(type('123<')).toBe('12');
    expect(type('12+<')).toBe('12');
    expect(type('<')).toBe('');
  });

  it('0,1 + 0,2 da 0,3', () => {
    expect(evalExpr(type('0,1+0,2', USD))).toBe(0.3);
  });

  it('resultado cero no es -0', () => {
    expect(Object.is(evalExpr('-5+5'), 0)).toBe(true);
  });
});

describe('formato', () => {
  it('miles con punto y operadores con espacios', () => {
    expect(formatExpr('20000+15000')).toBe('20.000 + 15.000');
    expect(formatExpr('-500000+100000')).toBe('-500.000 + 100.000');
    expect(formatExpr('1200')).toBe('1.200');
    expect(formatExpr('20000+')).toBe('20.000 + ');
  });

  it('decimales con coma', () => {
    expect(formatExpr('12.5+0.25')).toBe('12,5 + 0,25');
    expect(formatExpr('1234.')).toBe('1.234,');
  });

  it('resultado', () => {
    expect(formatResult(35000)).toBe('35.000');
    expect(formatResult(-400000)).toBe('-400.000');
    expect(formatResult(12.75)).toBe('12,75');
    expect(formatResult(null)).toBe('');
  });

  it('hasOperator', () => {
    expect(hasOperator('20000')).toBe(false);
    expect(hasOperator('-500')).toBe(false);
    expect(hasOperator('20000+')).toBe(true);
  });
});

describe('fromNumber', () => {
  it('enteros, decimales, negativos y vacío', () => {
    expect(fromNumber(20000)).toBe('20000');
    expect(fromNumber(12.75)).toBe('12.75');
    expect(fromNumber(-500000)).toBe('-500000');
    expect(fromNumber(0)).toBe('0');
    expect(fromNumber('')).toBe('');
    expect(fromNumber(undefined)).toBe('');
    expect(fromNumber(1.005)).toBe('1');
  });

  it('se puede seguir escribiendo a partir del valor', () => {
    const e = '+5000'.split('').reduce((x, k) => pushKey(x, k), fromNumber(20000));
    expect(evalExpr(e)).toBe(25000);
  });
});
