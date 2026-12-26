/** Связывает форму с DepositCalculator. Формул здесь нет. */
(() => {
  const FIELDS = ['amount', 'rate', 'term', 'period'];
  const PLACEHOLDER = '—';
  const HINT = 'Заполните параметры и нажмите «Рассчитать».';

  const byId = (id) => document.getElementById(id);
  const form = byId('deposit-form');

  const money = new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB' });
  const percent = new Intl.NumberFormat('ru-RU', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  function readInput() {
    return {
      amount: DepositCalculator.parseNumber(byId('amount').value),
      rate: DepositCalculator.parseNumber(byId('rate').value),
      term: DepositCalculator.parseNumber(byId('term').value),
      termUnit: byId('termUnit').value,
      capitalization: byId('capitalization').checked,
      period: byId('period').value,
    };
  }

  function showErrors(errors) {
    for (const name of FIELDS) {
      byId(`${name}-error`).textContent = errors[name] ?? '';
      byId(name).setAttribute('aria-invalid', String(Boolean(errors[name])));
    }
  }

  function showMessage(text, isError = false) {
    const message = byId('result-message');
    message.textContent = text;
    message.classList.toggle('results__message--error', isError);
  }

  function clearResults() {
    for (const id of ['result-total', 'result-principal', 'result-interest', 'result-yield']) {
      byId(id).textContent = PLACEHOLDER;
    }
    byId('yield-row').hidden = true;
    byId('result-note').textContent = '';
    showMessage(HINT);
  }

  function describeAssumptions(input) {
    const base = input.termUnit === 'months'
      ? `месяц = 1/${CONFIG.monthsInYear} года`
      : `год = ${CONFIG.daysInYear} дней`;
    const rounding = CONFIG.roundEachPeriod && input.capitalization
      ? 'проценты округляются до копеек при каждом начислении'
      : 'проценты округляются до копеек';
    return `Предварительный расчёт без учёта налога: ${base}, ${rounding}. Условия банка могут отличаться.`;
  }

  function showResults(result, input) {
    byId('result-total').textContent = money.format(result.total);
    byId('result-principal').textContent = money.format(result.principal);
    byId('result-interest').textContent = money.format(result.interest);
    byId('yield-row').hidden = result.effectiveYield === null;
    if (result.effectiveYield !== null) {
      byId('result-yield').textContent = `${percent.format(result.effectiveYield)} % годовых`;
    }
    byId('result-note').textContent = describeAssumptions(input);
    showMessage('');
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const input = readInput();
    const errors = DepositCalculator.validate(input);
    showErrors(errors);
    clearResults();

    const invalidField = FIELDS.find((name) => errors[name]);
    if (invalidField) {
      showMessage('Исправьте ошибки в форме.', true);
      byId(invalidField).focus();
      return;
    }

    try {
      showResults(DepositCalculator.calculate(input), input);
    } catch (error) {
      showMessage(error.message, true);
    }
  });

  // После изменения параметров старый результат больше не соответствует форме.
  form.addEventListener('input', (event) => {
    byId('period-field').hidden = !byId('capitalization').checked;
    const error = byId(`${event.target.name}-error`);
    if (error) {
      error.textContent = '';
      event.target.removeAttribute('aria-invalid');
    }
    clearResults();
  });

  // Браузер может восстановить отмеченный флажок после перезагрузки.
  byId('period-field').hidden = !byId('capitalization').checked;
})();
