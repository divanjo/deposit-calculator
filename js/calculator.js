/**
 * Математика депозита. Не обращается к странице (DOM).
 * Деньги внутри расчёта хранятся в копейках.
 */
const DepositCalculator = (() => {
  const NUMBER_PATTERN = /^-?(\d+([.,]\d*)?|[.,]\d+)$/;

  /** «1 000,50» → 1000.5. Пустая строка → null, мусор → NaN. */
  function parseNumber(text) {
    const compact = String(text).replace(/\s/g, '');
    if (compact === '') return null;
    if (!NUMBER_PATTERN.test(compact)) return NaN;
    return Number(compact.replace(',', '.'));
  }

  function checkNumber(value, min, max) {
    if (value === null) return 'Заполните это поле.';
    if (!Number.isFinite(value)) return 'Введите число, например 1000 или 7,5.';
    if (value < 0) return 'Значение не может быть отрицательным.';
    if (value < min) return `Минимальное значение: ${min.toLocaleString('ru-RU')}.`;
    if (value > max) return `Максимальное значение: ${max.toLocaleString('ru-RU')}.`;
    return null;
  }

  /** Возвращает объект с ошибками по полям; пустой объект — ввод корректен. */
  function validate({ amount, rate, term, termUnit, capitalization, period }, config = CONFIG) {
    const { limits } = config;
    const maxTerm = termUnit === 'months' ? limits.maxTermMonths : limits.maxTermDays;
    const errors = {};

    const amountError = checkNumber(amount, limits.minAmount, limits.maxAmount);
    if (amountError) errors.amount = amountError;
    else if (Math.abs(amount * 100 - Math.round(amount * 100)) > 1e-4) {
      errors.amount = 'Не больше двух знаков после запятой (копейки).';
    }

    const rateError = checkNumber(rate, limits.minRate, limits.maxRate);
    if (rateError) errors.rate = rateError;

    const termError = checkNumber(term, 1, maxTerm);
    if (termError) errors.term = termError;
    else if (!Number.isInteger(term)) errors.term = 'Срок должен быть целым числом.';

    if (termUnit !== 'days' && termUnit !== 'months') {
      errors.term = 'Выберите единицу срока.';
    }
    if (capitalization && !Object.hasOwn(config.capitalizationPeriods, period)) {
      errors.period = 'Выберите периодичность капитализации.';
    }
    return errors;
  }

  /**
   * Проценты за часть года numerator / denominator:
   * остаток × ставка / 100 × numerator / denominator.
   */
  function interestFor(balanceKopecks, rate, numerator, denominator, round) {
    const interest = (balanceKopecks * rate * numerator) / (100 * denominator);
    // Поправка нужна, чтобы ровно полкопейки округлялось вверх,
    // несмотря на погрешность двоичной арифметики.
    return round ? Math.round(interest * (1 + Number.EPSILON * 4)) : interest;
  }

  /**
   * @returns {{principal:number, interest:number, total:number, effectiveYield:number|null}}
   *          Суммы в рублях, доходность в процентах годовых.
   */
  function calculate(input, config = CONFIG) {
    if (Object.keys(validate(input, config)).length > 0) {
      throw new RangeError('Некорректные входные данные.');
    }

    const { amount, rate, term, termUnit, capitalization, period } = input;
    const unitsPerYear = termUnit === 'months' ? config.monthsInYear : config.daysInYear;
    const principal = Math.round(amount * 100);
    let balance = principal;

    if (capitalization) {
      const periodsPerYear = config.capitalizationPeriods[period];
      // Целочисленно делим срок на полные периоды и остаток.
      const scaledTerm = term * periodsPerYear;
      const fullPeriods = Math.floor(scaledTerm / unitsPerYear);
      const remainder = scaledTerm % unitsPerYear;

      for (let i = 0; i < fullPeriods; i += 1) {
        balance += interestFor(balance, rate, 1, periodsPerYear, config.roundEachPeriod);
      }
      // Неполный последний период: проценты пропорционально его длине.
      if (remainder > 0) {
        balance += interestFor(
          balance, rate, remainder, unitsPerYear * periodsPerYear, config.roundEachPeriod,
        );
      }
    } else {
      balance += interestFor(balance, rate, term, unitsPerYear, config.roundEachPeriod);
    }

    const total = Math.round(balance);
    if (!Number.isSafeInteger(total)) {
      throw new RangeError('Результат слишком велик для точного расчёта.');
    }
    const interest = total - principal;

    let effectiveYield = null;
    if (capitalization) {
      const years = term / unitsPerYear;
      effectiveYield = config.effectiveYieldMethod === 'compound'
        ? (Math.pow(total / principal, 1 / years) - 1) * 100
        : (interest / principal / years) * 100;
    }

    return {
      principal: principal / 100,
      interest: interest / 100,
      total: total / 100,
      effectiveYield,
    };
  }

  return Object.freeze({ parseNumber, validate, calculate });
})();
