// modules/wallet.js
window.WalletModule = (function() {
  const { apiGetBalances, apiGetTransactions } = window.PamApi;

  function init() {
    bindWallet();
  }

  function bindWallet() {
    const btnBalances = document.getElementById('btnLoadBalances');
    const formTx = document.getElementById('formTransactions');

    if (btnBalances) {
      btnBalances.addEventListener('click', loadBalances);
    }

    if (formTx) {
      formTx.addEventListener('submit', handleTransactions);
    }
  }

  async function loadBalances() {
    try {
      const res = await apiGetBalances();
      window.UIModule.createStructuredResponse(res, 'balancesResult');
    } catch (err) {
      showError('balancesResult', err);
    }
  }

  async function handleTransactions(e) {
    e.preventDefault();
    const form = new FormData(e.target);
    const params = {
      page: form.get('page'),
      size: form.get('size'),
    };
    
    try {
      const res = await apiGetTransactions(params);
      window.UIModule.createStructuredResponse(res, 'transactionsResult');
    } catch (err) {
      showError('transactionsResult', err);
    }
  }

  function showError(containerId, err) {
    const container = document.getElementById(containerId);
    if (!container) return;
    
    const errorDiv = document.createElement('div');
    errorDiv.className = 'error-result';
    errorDiv.textContent = window.pretty(err);
    container.innerHTML = '';
    container.appendChild(errorDiv);
  }

  return {
    init,
    loadBalances,
    handleTransactions
  };
})();