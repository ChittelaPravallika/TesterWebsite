// modules/overview.js
window.OverviewModule = (function() {
  const { apiGetOverview } = window.PamApi;

  function init() {
    bindOverview();
  }

  function bindOverview() {
    const btn = document.getElementById('btnLoadOverview');
    if (btn) {
      btn.addEventListener('click', loadOverview);
    }
  }

  async function loadOverview() {
    try {
      const res = await apiGetOverview();
      renderEnhancedOverview(res);
    } catch (err) {
      showError('overviewResult', err);
    }
  }

  function renderEnhancedOverview(data) {
    const container = document.getElementById('overviewResult');
    if (!container) return;
    
    container.innerHTML = '';
    
    if (!data || data.error) {
      const errorDiv = document.createElement('div');
      errorDiv.className = 'error-result';
      errorDiv.textContent = window.pretty(data || 'No data received');
      container.appendChild(errorDiv);
      return;
    }
    
    // Create the overview HTML structure
    const overviewHTML = `
      <div class="player-overview-grid">
        <div>
          <!-- Player Identity -->
          <div class="overview-section">
            <div class="section-title">
              <span>👤</span>
              Player Identity
            </div>
            <div class="player-identity">
              <div class="avatar-display-large">
                ${data.player?.displayName?.charAt(0) || 'P'}
              </div>
              <div class="player-name-large">${data.player?.displayName || 'Player'}</div>
              <div class="player-id">ID: ${data.player?.id || 'N/A'}</div>
              <div class="timestamp">
                Member since: ${formatDate(data.player?.createdAt)}
              </div>
            </div>
          </div>
          
          <!-- Account Status -->
          <div class="overview-section">
            <div class="section-title">
              <span>🛡️</span>
              Account Status
            </div>
            <div class="info-grid">
              <div class="info-row">
                <span class="info-label">
                  <span>✅</span>
                  KYC Status
                </span>
                <span class="badge ${getKycBadgeClass(data.player?.kycStatus)}">
                  ${data.player?.kycStatus || 'UNKNOWN'}
                </span>
              </div>
              <div class="info-row">
                <span class="info-label">
                  <span>👑</span>
                  VIP Tier
                </span>
                <span class="badge ${getVipBadgeClass(data.player?.vipTier)}">
                  ${data.player?.vipTier || 'REGULAR'}
                </span>
              </div>
              <div class="info-row">
                <span class="info-label">
                  <span>🌐</span>
                  Country
                </span>
                <span class="info-value">${getCountryFlag(data.player?.country)} ${data.player?.country || 'N/A'}</span>
              </div>
              <div class="info-row">
                <span class="info-label">
                  <span>💬</span>
                  Language
                </span>
                <span class="info-value">${data.player?.language || 'en'}</span>
              </div>
            </div>
          </div>
          
          <!-- Wallet Balances -->
          <div class="overview-section">
            <div class="section-title">
              <span>💰</span>
              Wallet Balances
            </div>
            <div class="info-grid">
              ${renderWalletBalances(data)}
            </div>
          </div>
        </div>
        
        <div>
          <!-- Loyalty Program -->
          <div class="overview-section">
            <div class="section-title">
              <span>⭐</span>
              Loyalty Program
            </div>
            <div class="info-grid">
              ${renderLoyaltyData(data)}
            </div>
          </div>
          
          <!-- Quick Stats -->
          <div class="overview-section">
            <div class="section-title">
              <span>📊</span>
              Quick Stats
            </div>
            <div class="quick-stats">
              ${renderQuickStats(data)}
            </div>
          </div>
          
          <!-- Player Limits -->
          <div class="overview-section">
            <div class="section-title">
              <span>⚡</span>
              Player Limits
            </div>
            <div class="info-grid">
              ${renderLimits(data)}
            </div>
          </div>
        </div>
      </div>
      
      <!-- Recent Game History -->
      <div class="overview-section" style="grid-column: 1 / -1;">
        <div class="section-title">
          <span>🎮</span>
          Recent Game History
        </div>
        <div style="max-height: 300px; overflow-y: auto; padding-right: 0.5rem;">
          ${renderRecentGames(data)}
        </div>
      </div>
    `;
    
    container.innerHTML = overviewHTML;
    
    // Add copy button and raw JSON toggle
    addCopyButton(container, data, false);
  }

  // Helper functions
  function formatDate(timestamp) {
    if (!timestamp) return 'N/A';
    const date = new Date(typeof timestamp === 'number' ? timestamp * 1000 : timestamp);
    if (isNaN(date.getTime())) return 'Invalid date';
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  }

  function getKycBadgeClass(status) {
    const classes = {
      'APPROVED': 'badge-success',
      'PENDING': 'badge-warning',
      'REJECTED': 'badge-purple',
      'VERIFIED': 'badge-success'
    };
    return classes[status] || 'badge-info';
  }

  function getVipBadgeClass(tier) {
    const classes = {
      'BRONZE': 'badge-warning',
      'SILVER': 'badge-info',
      'GOLD': 'badge-purple',
      'PLATINUM': 'badge-success',
      'DIAMOND': 'badge-info'
    };
    return classes[tier] || 'badge-info';
  }

  function getCountryFlag(countryCode) {
    if (!countryCode) return '🌐';
    const codePoints = countryCode.toUpperCase().split('').map(char => 127397 + char.charCodeAt());
    return String.fromCodePoint(...codePoints);
  }

  function renderWalletBalances(data) {
    if (!data.wallet || !data.wallet.balances) {
      return '<div class="info-row"><span class="info-label">No balance data</span></div>';
    }
    
    return data.wallet.balances.map(balance => {
      const amount = (balance.amount / 100).toFixed(2);
      const icon = getBalanceIcon(balance.type);
      return `
        <div class="info-row">
          <span class="info-label">
            <span>${icon}</span>
            ${balance.type}
          </span>
          <span class="info-value amount amount-positive">
            ${data.player?.currency || '€'}${amount}
          </span>
        </div>
      `;
    }).join('');
  }

  function getBalanceIcon(type) {
    const icons = {
      'CASH': '💵',
      'BONUS': '🎁',
      'TOURNAMENT': '🏆',
      'PROMO': '🎯'
    };
    return icons[type] || '💰';
  }

  function renderLoyaltyData(data) {
    const loyalty = data.loyalty || {};
    const points = loyalty.points || 0;
    const currentTier = loyalty.tier || 'BRONZE';
    const nextTier = loyalty.nextTier || 'SILVER';
    const pointsToNext = loyalty.pointsToNextTier || 1000;
    const progressPercent = pointsToNext > 0 ? Math.min((points / pointsToNext) * 100, 100) : 0;
    
    return `
      <div class="info-row">
        <span class="info-label">
          <span>✨</span>
          Current Points
        </span>
        <span class="info-value amount">${points.toLocaleString()}</span>
      </div>
      <div class="info-row">
        <span class="info-label">
          <span>📊</span>
          Current Tier
        </span>
        <span class="badge ${getVipBadgeClass(currentTier)}">${currentTier}</span>
      </div>
      <div class="info-row">
        <span class="info-label">
          <span>🎯</span>
          Next Tier
        </span>
        <span class="info-value">${nextTier}</span>
      </div>
      <div class="info-row">
        <span class="info-label">
          <span>📈</span>
          Progress to Next
        </span>
        <div style="flex: 1; margin-left: 1rem;">
          <div style="display: flex; justify-content: space-between; font-size: 0.8rem; margin-bottom: 0.25rem;">
            <span>${points} / ${pointsToNext}</span>
            <span>${progressPercent.toFixed(1)}%</span>
          </div>
          <div style="width: 100%; height: 6px; background: rgba(255,255,255,0.1); border-radius: 3px; overflow: hidden;">
            <div style="width: ${progressPercent}%; height: 100%; background: linear-gradient(90deg, var(--primary), var(--accent)); border-radius: 3px;"></div>
          </div>
        </div>
      </div>
    `;
  }

  function renderQuickStats(data) {
    const totalBet = data.recentGameHistory?.reduce((sum, session) => sum + (session.betTotal || 0), 0) || 0;
    const totalWin = data.recentGameHistory?.reduce((sum, session) => sum + (session.winTotal || 0), 0) || 0;
    const totalSessions = data.recentGameHistory?.length || 0;
    const recentTransactions = data.recentTransactions?.length || 0;
    
    return `
      <div class="stat-card">
        <div class="stat-icon">🎮</div>
        <div class="stat-value">${totalSessions}</div>
        <div class="stat-label">Recent Sessions</div>
      </div>
      <div class="stat-card">
        <div class="stat-icon">💰</div>
        <div class="stat-value">€${(totalBet / 100).toFixed(0)}</div>
        <div class="stat-label">Total Bet</div>
      </div>
      <div class="stat-card">
        <div class="stat-icon">🏆</div>
        <div class="stat-value">€${(totalWin / 100).toFixed(0)}</div>
        <div class="stat-label">Total Win</div>
      </div>
      <div class="stat-card">
        <div class="stat-icon">📋</div>
        <div class="stat-value">${recentTransactions}</div>
        <div class="stat-label">Transactions</div>
      </div>
    `;
  }

  function renderLimits(data) {
    const limits = data.limits || {};
    
    return `
      <div class="info-row">
        <span class="info-label">
          <span>💰</span>
          Daily Deposit
        </span>
        <span class="info-value">
          ${limits.dailyDepositLimit ? '€' + (limits.dailyDepositLimit / 100).toFixed(2) : 'Unlimited'}
        </span>
      </div>
      <div class="info-row">
        <span class="info-label">
          <span>📉</span>
          Daily Loss
        </span>
        <span class="info-value">
          ${limits.dailyLossLimit ? '€' + (limits.dailyLossLimit / 100).toFixed(2) : 'Unlimited'}
        </span>
      </div>
      <div class="info-row">
        <span class="info-label">
          <span>⏱️</span>
          Session Timeout
        </span>
        <span class="info-value">${limits.sessionTimeoutMinutes || 0} minutes</span>
      </div>
      ${limits.cooloffUntil ? `
        <div class="info-row">
          <span class="info-label">
            <span>❄️</span>
            Cool-off Until
          </span>
          <span class="info-value timestamp">${formatDate(limits.cooloffUntil)}</span>
        </div>
      ` : ''}
    `;
  }

  function renderRecentGames(data) {
    if (!data.recentGameHistory || !data.recentGameHistory.length) {
      return '<div class="info-row"><span class="info-label">No recent game history</span></div>';
    }
    
    return data.recentGameHistory.map(session => {
      const profit = session.winTotal - session.betTotal;
      const isProfit = profit > 0;
      const duration = session.endedAt ? 
        `${Math.round((session.endedAt - session.startedAt) / 60)}m` : 
        'Active';
      
      return `
        <div class="game-history-item">
          <div class="game-history-header">
            <div class="game-title">Game #${session.gameCode} (${session.gameType})</div>
            <div class="badge ${isProfit ? 'badge-success' : 'badge-warning'}">
              ${isProfit ? '💰 Profit' : '📉 Loss'}
            </div>
          </div>
          <div class="game-meta">
            <span>🎯 ${session.roundsPlayed} rounds</span>
            <span>⏱️ ${duration}</span>
          </div>
          <div class="game-stats">
            <div class="game-stat">
              <div class="stat-label">Bet</div>
              <div class="stat-value">€${(session.betTotal / 100).toFixed(2)}</div>
            </div>
            <div class="game-stat">
              <div class="stat-label">Win</div>
              <div class="stat-value ${isProfit ? 'amount-positive' : 'amount-negative'}">
                €${(session.winTotal / 100).toFixed(2)}
              </div>
            </div>
            <div class="game-stat">
              <div class="stat-label">P/L</div>
              <div class="stat-value ${isProfit ? 'amount-positive' : 'amount-negative'}">
                ${profit >= 0 ? '+' : ''}€${(profit / 100).toFixed(2)}
              </div>
            </div>
          </div>
        </div>
      `;
    }).join('');
  }

 function addCopyButton(container, data, showInitially = false) {
  // Raw JSON container
  const rawJsonDiv = document.createElement('div');
  rawJsonDiv.className = 'raw-json-container';
  rawJsonDiv.style.display = showInitially ? 'block' : 'none';

  const rawPre = document.createElement('pre');
  rawPre.textContent = window.pretty(data);
  rawJsonDiv.appendChild(rawPre);

  // Controls row (copy + toggle)
  const controlsRow = document.createElement('div');
  controlsRow.className = 'json-controls-row';

  const copyButton = document.createElement('button');
  copyButton.className = 'copy-json-button';
  copyButton.textContent = 'Copy JSON';
  copyButton.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(window.pretty(data));
      copyButton.textContent = '✓ Copied!';
      copyButton.classList.add('copied');

      setTimeout(() => {
        copyButton.textContent = 'Copy JSON';
        copyButton.classList.remove('copied');
      }, 2000);
    } catch (err) {
      console.error('Failed to copy:', err);
      copyButton.textContent = 'Copy Failed';
      setTimeout(() => {
        copyButton.textContent = 'Copy JSON';
      }, 2000);
    }
  });

  const toggleLink = document.createElement('button');
  toggleLink.className = 'raw-json-toggle-text';
  toggleLink.textContent = showInitially ? 'Hide Raw JSON' : 'View Raw JSON';
  toggleLink.addEventListener('click', () => {
    const isVisible = rawJsonDiv.style.display !== 'none';
    rawJsonDiv.style.display = isVisible ? 'none' : 'block';
    toggleLink.textContent = isVisible ? 'View Raw JSON' : 'Hide Raw JSON';
  });

  // Put buttons side-by-side
  controlsRow.appendChild(copyButton);
  controlsRow.appendChild(toggleLink);

  // Append to container
  container.appendChild(controlsRow);
  container.appendChild(rawJsonDiv);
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
    loadOverview
  };
})();