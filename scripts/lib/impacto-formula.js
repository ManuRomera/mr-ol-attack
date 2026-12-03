/**
 * Variante «Impacto automático» (D&D 2024): fórmulas puras, sin Foundry, para poder comprobarlas
 * con `node scripts/check.mjs`. Ver docs/IMPACTO-AUTOMATICO.md.
 *
 *   M = A + 10 − CA (+5 ventaja, −5 desventaja, ± dados al ataque, −2 × Agotamiento, − cobertura)
 *   F = (11 + M) / 10, nunca negativa, sin tope.
 *   Daño = (tirada completa + extras del ataque) × F → resistencia ×½ → vulnerabilidad ×2 → redondeo abajo una vez.
 */

/** Ventaja neta como en 5e: no se acumula y ventaja + desventaja se anulan. */
export function ventajaNeta(nVentajas, nDesventajas) {
  if (nVentajas > 0 && nDesventajas === 0) return 5;
  if (nDesventajas > 0 && nVentajas === 0) return -5;
  return 0;
}

/**
 * @param {object} p
 * @param {number} p.A            Bonificador de ataque (el de la ficha).
 * @param {number} p.ca           CA del objetivo (0 si es un crítico automático).
 * @param {number} [p.ventaja]    +5, −5 o 0 (ver ventajaNeta).
 * @param {number} [p.dadoAtaque] Resultado de dados sumados (Bendición) o restados (Palabras cortantes).
 * @param {number} [p.agotamiento] Nivel de Agotamiento del atacante.
 * @param {number} [p.cobertura]  0, 2 (media) o 5 (tres cuartos).
 * @param {number} [p.ajuste]     Otros puntos de M (reacciones como Parry: −2).
 * @param {boolean} [p.roce]      Maestría Graze: F mínimo 1.
 */
export function calcularMF({ A, ca, ventaja = 0, dadoAtaque = 0, agotamiento = 0, cobertura = 0, ajuste = 0, roce = false }) {
  const M = A + 10 - ca + ventaja + dadoAtaque - 2 * agotamiento - cobertura + ajuste;
  let F = Math.max(0, (11 + M) / 10);
  if (roce) F = Math.max(1, F);
  return { M, F: Math.round(F * 100) / 100 };
}

/**
 * Daño final de un ataque contra un objetivo. Cada parte: {amount, mult} con mult 0 (inmune),
 * 0.5 (resistente), 1 o 2 (vulnerable). Redondeo hacia abajo una sola vez, al final.
 */
export function danoFinal(partes, F) {
  const bruto = partes.reduce((s, p) => s + Number(p.amount || 0) * F * (p.mult ?? 1), 0);
  return Math.floor(bruto + 1e-9);
}

/** Golpe sólido: el equivalente a «impactar» para maestrías y efectos gratuitos. */
export const esSolido = (F) => F >= 1;

/** Comprobación ejecutable (la llama scripts/check.mjs). Lanza si algo no cuadra con el informe. */
export function comprobar() {
  const eq = (a, b, msg) => { if (Math.abs(a - b) > 1e-9) throw new Error(`impacto: ${msg} (${a} ≠ ${b})`); };
  // Tabla 2.3: M → F
  for (const [M, F] of [[-11, 0], [-10, 0.1], [-6, 0.5], [-4, 0.7], [-1, 1], [0, 1.1], [2, 1.3], [5, 1.6], [9, 2]]) {
    eq(calcularMF({ A: M - 10, ca: 0 }).F, F, `F con M=${M}`);
  }
  eq(calcularMF({ A: -30, ca: 0 }).F, 0, "F nunca negativa");
  // 10.1: guerrero nivel 1 (+5) contra CA 15 → F 1,1; con ventaja 1,6
  eq(calcularMF({ A: 5, ca: 15 }).F, 1.1, "guerrero nivel 1");
  eq(calcularMF({ A: 5, ca: 15, ventaja: ventajaNeta(1, 0) }).F, 1.6, "ventaja +5");
  eq(ventajaNeta(2, 1), 0, "ventaja y desventaja se anulan");
  // 10.5: +5 y ventaja llega a CA 30 (10 %), CA 31 → 0
  eq(calcularMF({ A: 5, ca: 30, ventaja: 5 }).F, 0.1, "CA 30 con ventaja");
  eq(calcularMF({ A: 5, ca: 31, ventaja: 5 }).F, 0, "CA 31 con ventaja");
  // 10.7: crítico automático = CA 0 + ventaja → F 3,1
  eq(calcularMF({ A: 5, ca: 0, ventaja: 5 }).F, 3.1, "crítico automático");
  // Cobertura, Agotamiento y Graze
  eq(calcularMF({ A: 5, ca: 18, cobertura: 2 }).F, 0.6, "placas + cobertura media");
  eq(calcularMF({ A: 5, ca: 15, agotamiento: 1 }).F, 0.9, "Agotamiento 1");
  eq(calcularMF({ A: 0, ca: 20, roce: true }).F, 1, "Graze: F mínimo 1");
  // 2.2: resistencia y redondeo único al final (9 × 1,1 = 9,9; ½ → 4,95 → 4)
  eq(danoFinal([{ amount: 9, mult: 0.5 }], 1.1), 4, "resistencia y redondeo");
  eq(danoFinal([{ amount: 5, mult: 1 }, { amount: 5, mult: 1 }], 1.1), 11, "redondeo una vez (5,5 + 5,5)");
  return true;
}
