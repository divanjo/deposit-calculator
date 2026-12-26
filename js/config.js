/**
 * Настройки расчёта и ограничения ввода.
 * Методика банка неизвестна, поэтому спорные допущения вынесены сюда.
 */
const DAYS_IN_YEAR = 365;

const CONFIG = Object.freeze({
  // Временная база: срок в днях переводится в годы как дни / daysInYear,
  // срок в месяцах — как месяцы / monthsInYear.
  daysInYear: DAYS_IN_YEAR,
  monthsInYear: 12,

  // Сколько раз в год капитализируются проценты.
  capitalizationPeriods: Object.freeze({
    daily: DAYS_IN_YEAR,
    monthly: 12,
    quarterly: 4,
    semiannually: 2,
    annually: 1,
  }),

  // true — проценты округляются до копеек при каждом начислении
  // (так деньги зачисляются на счёт); false — округляется только итог.
  roundEachPeriod: true,

  // Как считать эффективную доходность:
  // 'simple'   — доход / сумма / срок в годах (эквивалентная простая ставка);
  // 'compound' — (итог / сумма) ^ (1 / срок в годах) − 1 (сложная ставка, APY).
  effectiveYieldMethod: 'simple',

  // Ограничения ввода. При их увеличении проверьте, что суммы в копейках
  // остаются в пределах Number.MAX_SAFE_INTEGER (калькулятор это тоже проверяет).
  limits: Object.freeze({
    minAmount: 1,
    maxAmount: 1000000000,
    minRate: 0,
    maxRate: 100,
    maxTermDays: 3650,
    maxTermMonths: 120,
  }),
});
