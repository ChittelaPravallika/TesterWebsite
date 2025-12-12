// modules/wallet.js
window.WalletModule = (function () {
  const { apiGetBalances, apiGetTransactions } = window.PamApi || {};
  let state;

  function init(appState) {
    state = appState;
    bindWalletControls();
  }

  function bindWalletControls() {
    const btnLoadBalances = document.getElementById('btnLoadBalances');
    if (btnLoadBalances) {
      btnLoadBalances.addEventListener('click', handleLoadBalances);
    }

    const formTransactions = document.getElementById('formTransactions');
    if (formTransactions) {
      formTransactions.addEventListener('submit', handleLoadTransactions);

      // +/- buttons on number fields
      formTransactions.querySelectorAll('.input-control').forEach((btn) => {
        btn.addEventListener('click', () => {
          const action = btn.dataset.action;
          const input = btn.parentElement.querySelector('input[type="number"]');
          if (!input) return;

          let value = Number(input.value || 0);
          const min = input.min !== '' ? Number(input.min) : -Infinity;
          const max = input.max !== '' ? Number(input.max) : Infinity;

          if (action === 'increase') value++;
          if (action === 'decrease') value--;

          value = Math.max(min, Math.min(max, value));
          input.value = value;
        });
      });
    }
  }

  // Optional: when user switches to wallet tab
  function viewActivated() {
    // You can auto-load balances here if you like:
    // handleLoadBalances();
  }

  // =======================
  //   BALANCES
  // =======================

  async function handleLoadBalances() {
    const container = document.getElementById('balancesResult');
    if (!container) return;

    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">⏳</div>
        <h3>Loading Balances...</h3>
        <p>Please wait while we fetch the latest wallet balances.</p>
      </div>
    `;

    try {
      const res = await apiGetBalances();   // ⬅️ your existing API
      updateBalancesUI(res);                // ⬅️ new pretty UI
      window.showToast?.('💰', 'Balances Loaded', 'Wallet balances updated');
    } catch (err) {
      console.error('Failed to load balances', err);
      container.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon">❌</div>
          <h3>Failed to Load</h3>
          <p>${escapeHtml(err?.message || 'Unable to load balances')}</p>
        </div>
      `;
    }
  }

  function updateBalancesUI(data) {
    const container = document.getElementById('balancesResult');
    if (!container) return;

    if (!data || !Array.isArray(data.balances) || data.balances.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon">💼</div>
          <h3>No Balances Found</h3>
          <p>This player currently has no wallet balances.</p>
        </div>
      `;
      return;
    }

    const { playerId, currency, balances } = data;

const totalAmount = balances.reduce(
  (sum, b) => sum + ((b.amount || 0) / 100),
  0
);

const formatAmount = (value) =>
  Number(value || 0).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });

container.innerHTML = `
  <div class="balances-header">
    <div class="balances-meta">
      <div><strong>Player ID:</strong> <span class="text-truncate">${escapeHtml(playerId)}</span></div>
      <div class="balances-tag">
        <span>💱</span>
        <span>Currency: <strong>${escapeHtml(currency)}</strong></span>
      </div>
    </div>
    <div class="balances-total">
      <div class="balances-total-label">Total Balance</div>
      <div class="balances-total-amount">${formatAmount(totalAmount)} ${escapeHtml(currency)}</div>
    </div>
  </div>

  <div class="balances-list">
    ${balances
      .map((b) => {
        const type = b.type || 'UNKNOWN';
        const amount = formatAmount((b.amount || 0) / 100);
        return `
          <div class="balance-pill">
            <div class="balance-type">
              <div class="balance-type-label">Type</div>
              <div class="balance-type-name">${escapeHtml(type)}</div>
            </div>
            <div class="balance-amount">${amount} ${escapeHtml(currency)}</div>
          </div>
        `;
      })
      .join('')}
  </div>
`;

  }

  // =======================
  //   TRANSACTIONS
  // =======================

  async function handleLoadTransactions(e) {
    e?.preventDefault?.();

    const container = document.getElementById('transactionsResult');
    if (!container) return;

    const form = e.target;
    const page = Number(form.page.value || 0);
    const size = Number(form.size.value || 20);

    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">⏳</div>
        <h3>Loading Transactions...</h3>
        <p>Fetching page ${page} (${size} items per page)</p>
      </div>
    `;

    try {
      const res = await apiGetTransactions({ page, size }); // ⬅️ your existing API
      updateTransactionsUI(res);                            // ⬅️ new pretty UI
      window.showToast?.('📊', 'Transactions Loaded', 'History updated');
    } catch (err) {
      console.error('Failed to load transactions', err);
      container.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon">❌</div>
          <h3>Failed to Load</h3>
          <p>${escapeHtml(err?.message || 'Unable to load transactions')}</p>
        </div>
      `;
    }
  }

  /**
   * Works with:
   *  - Array of tx: [ {...}, {...} ]
   *  - Pageable: { content: [ {...} ], page, size, totalElements, totalPages }
   */
  function updateTransactionsUI(raw) {
    const container = document.getElementById('transactionsResult');
    if (!container) return;

    const items =
      Array.isArray(raw) ? raw :
      Array.isArray(raw?.content) ? raw.content :
      Array.isArray(raw?.items) ? raw.items :
      [];

    if (!items.length) {
      container.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon">📋</div>
          <h3>No Transactions Found</h3>
          <p>Try a different page or page size.</p>
        </div>
      `;
      return;
    }

    const pageInfo = {
      page: raw?.page ?? 0,
      size: raw?.size ?? items.length,
      totalElements: raw?.totalElements ?? items.length,
      totalPages: raw?.totalPages ?? 1
    };

    const first = items[0];
    const columns = Object.keys(first || {});

    container.innerHTML = `
      <div class="transactions-header">
        <div>
          <strong>Page:</strong> ${pageInfo.page} &nbsp;|&nbsp;
          <strong>Size:</strong> ${pageInfo.size}
        </div>
        <div>
          <strong>Total:</strong> ${pageInfo.totalElements} &nbsp;|&nbsp;
          <strong>Pages:</strong> ${pageInfo.totalPages}
        </div>
      </div>
      <div class="transactions-body">
        <table class="transactions-table">
          <thead>
            <tr>
              ${columns.map((c) => `<th>${escapeHtml(c)}</th>`).join('')}
            </tr>
          </thead>
          <tbody>
            ${items
              .map((tx) => {
                return `
                  <tr>
                    ${columns
                      .map((c) => {
                        const value = tx[c];
                        const isAmount =
                          typeof value === 'number' &&
                          /amount|balance|value/i.test(c);

                        const formatted = formatCellValue(value);
                        const cls = isAmount
                          ? value < 0
                            ? 'tx-amount-negative'
                            : 'tx-amount-positive'
                          : '';

                        return `<td class="${cls}">${formatted}</td>`;
                      })
                      .join('')}
                  </tr>
                `;
              })
              .join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  // =======================
  //   Helpers
  // =======================

  function escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function formatCellValue(value) {
    if (value === null || value === undefined) return '';
    if (typeof value === 'number') {
      return value.toLocaleString('en-US');
    }
    if (typeof value === 'boolean') {
      return value ? 'Yes' : 'No';
    }
    return escapeHtml(String(value));
  }

  return {
    init,
    viewActivated,
    updateBalancesUI,
    updateTransactionsUI
  };
})();
