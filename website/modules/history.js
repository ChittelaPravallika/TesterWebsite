// modules/history.js
window.HistoryModule = (function() {
  const { 
    apiGetSessions, 
    apiGetSessionDetails, 
    apiGetSessionRounds, 
    apiGetGameHistory, 
    apiGetRecentGames 
  } = window.PamApi;
  
  function init() {
    bindHistoryForms();
  }

  function bindHistoryForms() {
    // Recent Sessions
    const formRecent = document.getElementById('formRecentSessions');
    if (formRecent) formRecent.addEventListener('submit', handleRecentSessions);

    // All Sessions
    const formAllSessions = document.getElementById('formAllSessions');
    if (formAllSessions) formAllSessions.addEventListener('submit', handleAllSessions);

    // Session Details
    const formSessionDetails = document.getElementById('formSessionDetails');
    if (formSessionDetails) formSessionDetails.addEventListener('submit', handleSessionDetails);

    // Session Rounds
    const formSessionRounds = document.getElementById('formSessionRounds');
    if (formSessionRounds) formSessionRounds.addEventListener('submit', handleSessionRounds);

    // Game History
    const formGame = document.getElementById('formGameHistory');
    if (formGame) formGame.addEventListener('submit', handleGameHistory);
  }

  async function handleRecentSessions(e) {
    e.preventDefault();
    const formData = new FormData(e.target);
    const limit = Number(formData.get('limit') || 10);
    
    try {
      const res = await apiGetRecentGames(limit);
      renderRecentSessions(res);
    } catch (err) {
      showError('recentSessionsResult', err);
    }
  }

  async function handleAllSessions(e) {
    e.preventDefault();
    const formData = new FormData(e.target);
    const page = Number(formData.get('page') || 0);
    const size = Number(formData.get('size') || 20);
    const gameType = formData.get('gameType');
    
    try {
      const res = await apiGetSessions({ page, size, gameType });
      renderAllSessions(res);
    } catch (err) {
      showError('allSessionsResult', err);
    }
  }

  async function handleSessionDetails(e) {
    e.preventDefault();
    const formData = new FormData(e.target);
    const sessionId = formData.get('sessionId');
    
    try {
      const res = await apiGetSessionDetails(sessionId);
      renderSessionDetails(res);
    } catch (err) {
      showError('sessionDetailsResult', err);
    }
  }

  async function handleSessionRounds(e) {
    e.preventDefault();
    const formData = new FormData(e.target);
    const sessionId = formData.get('sessionId');
    const page = Number(formData.get('page') || 0);
    const size = Number(formData.get('size') || 20);
    
    try {
      const res = await apiGetSessionRounds(sessionId, page, size);
      renderSessionRounds(res);
    } catch (err) {
      showError('sessionRoundsResult', err);
    }
  }

  async function handleGameHistory(e) {
    e.preventDefault();
    const fd = new FormData(e.target);
    const gameCode = fd.get('gameCode');
    const page = fd.get('page');
    const size = fd.get('size');

    if (!gameCode) {
      const errorDiv = document.createElement('div');
      errorDiv.className = 'error-result';
      errorDiv.textContent = 'Please enter a Game Code.';
      document.getElementById('gameHistoryResult').innerHTML = '';
      document.getElementById('gameHistoryResult').appendChild(errorDiv);
      return;
    }

    const params = {
      page: page,
      size: size,
    };
    
    try {
      const res = await apiGetGameHistory(gameCode, params);
      renderGameHistory(res);
    } catch (err) {
      showError('gameHistoryResult', err);
    }
  }

  // Render functions (keep your original render functions here)
  function renderRecentSessions(data) {
    const container = document.getElementById('recentSessionsResult');
    if (!container) return;
    
    container.innerHTML = '';
    
    if (!data || !data.content || !data.content.length) {
      container.textContent = 'No recent sessions found.';
      return;
    }
    
    // Create a card for the summary
    const summaryCard = document.createElement('div');
    summaryCard.className = 'history-summary-card';
    summaryCard.innerHTML = `
      <div class="summary-stats">
        <div class="stat-item">
          <div class="stat-label">Total Sessions</div>
          <div class="stat-value">${data.totalElements || data.content.length}</div>
        </div>
        <div class="stat-item">
          <div class="stat-label">Current Page</div>
          <div class="stat-value">${data.number + 1}/${data.totalPages || 1}</div>
        </div>
        <div class="stat-item">
          <div class="stat-label">Page Size</div>
          <div class="stat-value">${data.size || data.content.length}</div>
        </div>
      </div>
    `;
    container.appendChild(summaryCard);
    
    // Create sessions grid
    const sessionsGrid = document.createElement('div');
    sessionsGrid.className = 'sessions-grid';
    
    data.content.forEach(session => {
      const sessionCard = document.createElement('div');
      sessionCard.className = 'session-card';
      
      const profit = session.winTotal - session.betTotal;
      const isProfit = profit > 0;
      const isLoss = profit < 0;
      const startedAt = formatUnixTimestamp(session.startedAt);
      const endedAt = session.endedAt ? formatUnixTimestamp(session.endedAt) : 'Active';
      
      let statusClass = 'status-neutral';
      if (isProfit) statusClass = 'status-profit';
      if (isLoss) statusClass = 'status-loss';
      if (!session.endedAt) statusClass = 'status-active';
      
      sessionCard.innerHTML = `
        <div class="session-header">
          <div class="session-id">${session.sessionId.substring(0, 8)}...</div>
          <div class="session-status ${statusClass}">
            ${!session.endedAt ? ' Active' : isProfit ? '💰 Profit' : isLoss ? '📉 Loss' : '➖ Even'}
          </div>
        </div>
        <div class="session-body">
          <div class="session-info-row">
            <span class="info-label">Game:</span>
            <span class="info-value">
              <span class="game-badge ${session.gameType.toLowerCase()}">${session.gameType}</span>
              #${session.gameCode}
            </span>
          </div>
          <div class="session-info-row">
            <span class="info-label">Rounds:</span>
            <span class="info-value">${session.roundsPlayed}</span>
          </div>
          <div class="session-info-row">
            <span class="info-label">Started:</span>
            <span class="info-value">${startedAt}</span>
          </div>
          <div class="session-info-row">
            <span class="info-label">Ended:</span>
            <span class="info-value">${endedAt}</span>
          </div>
          <div class="session-stats">
            <div class="stat-box">
              <div class="stat-label">Bet</div>
              <div class="stat-value">€${(session.betTotal / 100).toFixed(2)}</div>
            </div>
            <div class="stat-box">
              <div class="stat-label">Win</div>
              <div class="stat-value ${isProfit ? 'profit' : isLoss ? 'loss' : ''}">
                €${(session.winTotal / 100).toFixed(2)}
              </div>
            </div>
            <div class="stat-box">
              <div class="stat-label">P/L</div>
              <div class="stat-value ${isProfit ? 'profit' : isLoss ? 'loss' : ''}">
                €${(profit / 100).toFixed(2)}
              </div>
            </div>
          </div>
        </div>
        <div class="session-actions">
          <button class="btn-view-details" data-session-id="${session.sessionId}">
            View Details
          </button>
        </div>
      `;
      
      sessionsGrid.appendChild(sessionCard);
    });
    
    container.appendChild(sessionsGrid);
    
    // Add pagination info if available
    if (data.pageable) {
      const paginationInfo = document.createElement('div');
      paginationInfo.className = 'pagination-info';
      paginationInfo.innerHTML = `
        <div class="pagination-stats">
          Showing ${data.numberOfElements} of ${data.totalElements} sessions
          ${!data.last ? '(more pages available)' : ''}
        </div>
      `;
      container.appendChild(paginationInfo);
    }
    
    // Add event listeners to detail buttons
    container.querySelectorAll('.btn-view-details').forEach(btn => {
      btn.addEventListener('click', async () => {
        const sessionId = btn.getAttribute('data-session-id');
        document.getElementById('formSessionDetails').querySelector('input[name="sessionId"]').value = sessionId;
        document.getElementById('formSessionDetails').dispatchEvent(new Event('submit'));
      });
    });
    
    // Add copy button and raw JSON toggle
    addCopyButton(container, data);
  }

  function renderAllSessions(data) {
    const container = document.getElementById('allSessionsResult');
    if (!container) return;
    
    container.innerHTML = '';
    
    if (!data || !data.content || !data.content.length) {
      container.textContent = 'No sessions found.';
      return;
    }
    
    // Create summary card
    const summaryCard = document.createElement('div');
    summaryCard.className = 'history-summary-card';
    summaryCard.innerHTML = `
      <div class="summary-stats">
        <div class="stat-item">
          <div class="stat-label">Total Sessions</div>
          <div class="stat-value">${data.totalElements}</div>
        </div>
        <div class="stat-item">
          <div class="stat-label">Open Sessions</div>
          <div class="stat-value">${data.content.filter(s => s.status === 'OPEN').length}</div>
        </div>
        <div class="stat-item">
          <div class="stat-label">Page</div>
          <div class="stat-value">${data.number + 1}/${data.totalPages}</div>
        </div>
      </div>
    `;
    container.appendChild(summaryCard);
    
    // Create table for all sessions
    const sessionsTable = document.createElement('div');
    sessionsTable.className = 'sessions-table-container';
    
    const table = document.createElement('table');
    table.className = 'sessions-table';
    table.innerHTML = `
      <thead>
        <tr>
          <th>Session ID</th>
          <th>Game</th>
          <th>Status</th>
          <th>Currency</th>
          <th>Rounds</th>
          <th>Bet Total</th>
          <th>Win Total</th>
          <th>Started</th>
          <th>Actions</th>
        </tr>
      </thead>
      <tbody>
        ${data.content.map(session => {
          const profit = session.winTotal - session.betTotal;
          const isProfit = profit > 0;
          const isLoss = profit < 0;
          const statusClass = session.status === 'OPEN' ? 'status-active' : 
                            isProfit ? 'status-profit' : 
                            isLoss ? 'status-loss' : 'status-neutral';
          
          return `
            <tr>
              <td class="session-id-cell">
                <div class="session-id-truncate">${session.sessionId.substring(0, 12)}...</div>
              </td>
              <td>
                <div class="game-info">
                  <span class="game-type-badge ${session.gameType.toLowerCase()}">${session.gameType}</span>
                  <span class="game-code">#${session.gameCode}</span>
                </div>
              </td>
              <td>
                <span class="status-badge ${statusClass}">
                  ${session.status === 'OPEN' ? ' Active' : ' Ended'}
                </span>
              </td>
              <td>${session.currency || 'EUR'}</td>
              <td>${session.roundsPlayed}</td>
              <td class="${isLoss ? 'text-loss' : ''}">€${(session.betTotal / 100).toFixed(2)}</td>
              <td class="${isProfit ? 'text-profit' : ''}">€${(session.winTotal / 100).toFixed(2)}</td>
              <td>${formatUnixTimestamp(session.startedAt, 'short')}</td>
              <td>
                <button class="btn-table-action" data-session-id="${session.sessionId}">
                  View
                </button>
              </td>
            </tr>
          `;
        }).join('')}
      </tbody>
    `;
    
    sessionsTable.appendChild(table);
    container.appendChild(sessionsTable);
    
    // Add pagination controls
    if (data.pageable) {
      const pagination = document.createElement('div');
      pagination.className = 'table-pagination';
      pagination.innerHTML = `
        <div class="pagination-info">
          Showing ${data.numberOfElements} of ${data.totalElements} sessions
        </div>
        <div class="pagination-controls">
          ${data.first ? '' : '<button class="btn-pagination prev">← Previous</button>'}
          <span class="page-info">Page ${data.number + 1} of ${data.totalPages}</span>
          ${data.last ? '' : '<button class="btn-pagination next">Next →</button>'}
        </div>
      `;
      container.appendChild(pagination);
    }
    
    // Add event listeners
    container.querySelectorAll('.btn-table-action').forEach(btn => {
      btn.addEventListener('click', async () => {
        const sessionId = btn.getAttribute('data-session-id');
        document.getElementById('formSessionDetails').querySelector('input[name="sessionId"]').value = sessionId;
        document.getElementById('formSessionDetails').dispatchEvent(new Event('submit'));
      });
    });
    
    // Add copy button
    addCopyButton(container, data);
  }

  function renderSessionDetails(data) {
    const container = document.getElementById('sessionDetailsResult');
    if (!container) return;
    
    container.innerHTML = '';
    
    if (!data || !data.sessionId) {
      container.textContent = 'No session details available.';
      return;
    }
    
    const profit = data.winTotal - data.betTotal;
    const isProfit = profit > 0;
    const isLoss = profit < 0;
    const duration = data.endedAt ? 
      `${Math.round((data.endedAt - data.startedAt) / 60)} minutes` : 
      'Active';
    
    const sessionCard = document.createElement('div');
    sessionCard.className = 'session-details-card';
    sessionCard.innerHTML = `
      <div class="session-details-header">
        <h4>Session Details</h4>
        <div class="session-id-display">${data.sessionId}</div>
      </div>
      
      <div class="details-grid">
        <div class="detail-section">
          <h5>Basic Info</h5>
          <div class="detail-row">
            <span class="detail-label">Game Type:</span>
            <span class="detail-value">
              <span class="game-badge ${data.gameType.toLowerCase()}">${data.gameType}</span>
              #${data.gameCode}
            </span>
          </div>
          <div class="detail-row">
            <span class="detail-label">Status:</span>
            <span class="detail-value">
              <span class="status-badge ${data.status === 'OPEN' ? 'status-active' : 'status-ended'}">
                ${data.status}
              </span>
            </span>
          </div>
          <div class="detail-row">
            <span class="detail-label">Currency:</span>
            <span class="detail-value">${data.currency || 'EUR'}</span>
          </div>
        </div>
        
        <div class="detail-section">
          <h5>Time Information</h5>
          <div class="detail-row">
            <span class="detail-label">Started:</span>
            <span class="detail-value">${formatUnixTimestamp(data.startedAt)}</span>
          </div>
          <div class="detail-row">
            <span class="detail-label">Ended:</span>
            <span class="detail-value">${data.endedAt ? formatUnixTimestamp(data.endedAt) : 'Still active'}</span>
          </div>
          <div class="detail-row">
            <span class="detail-label">Duration:</span>
            <span class="detail-value">${duration}</span>
          </div>
        </div>
        
        <div class="detail-section">
          <h5>Session Statistics</h5>
          <div class="detail-row">
            <span class="detail-label">Rounds Played:</span>
            <span class="detail-value">${data.roundsPlayed}</span>
          </div>
          <div class="detail-row">
            <span class="detail-label">Bet Total:</span>
            <span class="detail-value">€${(data.betTotal / 100).toFixed(2)}</span>
          </div>
          <div class="detail-row">
            <span class="detail-label">Win Total:</span>
            <span class="detail-value ${isProfit ? 'text-profit' : isLoss ? 'text-loss' : ''}">
              €${(data.winTotal / 100).toFixed(2)}
            </span>
          </div>
        </div>
        
        <div class="detail-section">
          <h5>Profit & Loss</h5>
          <div class="profit-loss-display ${isProfit ? 'profit' : isLoss ? 'loss' : 'neutral'}">
            <div class="pl-label">Total P/L</div>
            <div class="pl-amount">€${(profit / 100).toFixed(2)}</div>
            <div class="pl-percentage">
              ${data.betTotal > 0 ? 
                `${((profit / data.betTotal) * 100).toFixed(1)}%` : 
                'N/A'}
            </div>
          </div>
        </div>
      </div>
      
      <div class="session-actions">
        <button class="btn-load-rounds" data-session-id="${data.sessionId}">
          View Session Rounds
        </button>
      </div>
    `;
    
    container.appendChild(sessionCard);
    
    // Add event listeners
    container.querySelector('.btn-load-rounds').addEventListener('click', () => {
      document.getElementById('formSessionRounds').querySelector('input[name="sessionId"]').value = data.sessionId;
      document.getElementById('formSessionRounds').dispatchEvent(new Event('submit'));
    });
    
    // Add copy button
    addCopyButton(container, data, false);
  }

  function renderSessionRounds(data) {
    const container = document.getElementById('sessionRoundsResult');
    if (!container) return;
    
    container.innerHTML = '';
    
    if (!data || !data.content || !data.content.length) {
      container.textContent = 'No rounds found for this session.';
      return;
    }
    
    // Summary card
    const summaryCard = document.createElement('div');
    summaryCard.className = 'history-summary-card';
    summaryCard.innerHTML = `
      <div class="summary-stats">
        <div class="stat-item">
          <div class="stat-label">Total Rounds</div>
          <div class="stat-value">${data.totalElements || data.content.length}</div>
        </div>
        <div class="stat-item">
          <div class="stat-label">Winning Rounds</div>
          <div class="stat-value">${data.content.filter(r => r.winAmount > 0).length}</div>
        </div>
        <div class="stat-item">
          <div class="stat-label">Total Bet</div>
          <div class="stat-value">€${(data.content.reduce((sum, r) => sum + r.betAmount, 0) / 100).toFixed(2)}</div>
        </div>
        <div class="stat-item">
          <div class="stat-label">Total Win</div>
          <div class="stat-value">€${(data.content.reduce((sum, r) => sum + r.winAmount, 0) / 100).toFixed(2)}</div>
        </div>
      </div>
    `;
    container.appendChild(summaryCard);
    
    // Rounds table
    const roundsTable = document.createElement('div');
    roundsTable.className = 'rounds-table-container';
    
    const table = document.createElement('table');
    table.className = 'rounds-table';
    table.innerHTML = `
      <thead>
        <tr>
          <th>Round ID</th>
          <th>Time</th>
          <th>Sub Game</th>
          <th>Bet Amount</th>
          <th>Win Amount</th>
          <th>Result</th>
          <th>Spin Type</th>
          <th>Details</th>
        </tr>
      </thead>
      <tbody>
        ${data.content.map(round => {
          const isWin = round.winAmount > 0;
          const profit = round.winAmount - round.betAmount;
          
          return `
            <tr>
              <td class="round-id">${round.roundId}</td>
              <td>${formatUnixTimestamp(round.playedAt, 'time')}</td>
              <td>#${round.subGameId}</td>
              <td class="text-loss">-€${(round.betAmount / 100).toFixed(2)}</td>
              <td class="${isWin ? 'text-profit' : ''}">
                ${isWin ? '+' : ''}€${(round.winAmount / 100).toFixed(2)}
              </td>
              <td>
                <span class="round-result ${isWin ? 'win' : 'loss'}">
                  ${isWin ? `+€${(profit / 100).toFixed(2)}` : `-€${(Math.abs(profit) / 100).toFixed(2)}`}
                </span>
              </td>
              <td>${round.spinType || 'Normal'}</td>
              <td>
                <button class="btn-round-details" data-round-id="${round.roundId}">
                  <span class="toggle-icon">▶</span>
                </button>
              </td>
            </tr>
            <tr class="round-details-row" id="details-${round.roundId}" style="display: none;">
              <td colspan="8">
                <div class="round-details">
                  <div class="details-grid">
                    <div class="detail-group">
                      <div class="detail-item">
                        <span class="detail-label">Coin Value:</span>
                        <span class="detail-value">${round.coinValue}</span>
                      </div>
                      <div class="detail-item">
                        <span class="detail-label">Num Coins:</span>
                        <span class="detail-value">${round.numCoins}</span>
                      </div>
                      <div class="detail-item">
                        <span class="detail-label">Bet Lines:</span>
                        <span class="detail-value">${round.numBetlines}</span>
                      </div>
                    </div>
                    <div class="detail-group">
                      <div class="detail-item">
                        <span class="detail-label">Win Lines:</span>
                        <span class="detail-value">${round.winLines || 'None'}</span>
                      </div>
                      <div class="detail-item">
                        <span class="detail-label">Reel Pointers:</span>
                        <span class="detail-value code">${round.reelPointers}</span>
                      </div>
                      <div class="detail-item">
                        <span class="detail-label">Matrix:</span>
                        <span class="detail-value code">${round.matrix}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </td>
            </tr>
          `;
        }).join('')}
      </tbody>
    `;
    
    roundsTable.appendChild(table);
    container.appendChild(roundsTable);
    
    // Add event listeners for detail toggles
    container.querySelectorAll('.btn-round-details').forEach(btn => {
      btn.addEventListener('click', () => {
        const roundId = btn.getAttribute('data-round-id');
        const detailsRow = document.getElementById(`details-${roundId}`);
        const isVisible = detailsRow.style.display !== 'none';
        
        detailsRow.style.display = isVisible ? 'none' : 'table-row';
        btn.querySelector('.toggle-icon').textContent = isVisible ? '▶' : '▼';
      });
    });
    
    // Add pagination info
    if (data.pageable) {
      const paginationInfo = document.createElement('div');
      paginationInfo.className = 'pagination-info';
      paginationInfo.innerHTML = `
        <div class="pagination-stats">
          Showing ${data.numberOfElements} of ${data.totalElements} rounds
          ${!data.last ? '(more pages available)' : ''}
        </div>
      `;
      container.appendChild(paginationInfo);
    }
    
    // Add copy button
    addCopyButton(container, data);
  }

  function renderGameHistory(data) {
    const container = document.getElementById('gameHistoryResult');
    if (!container) return;
    
    container.innerHTML = '';
    
    if (!data || !data.content || !data.content.length) {
      container.textContent = 'No game history found.';
      return;
    }
    
    // Create summary
    const summaryCard = document.createElement('div');
    summaryCard.className = 'history-summary-card';
    summaryCard.innerHTML = `
      <div class="summary-stats">
        <div class="stat-item">
          <div class="stat-label">Total Sessions</div>
          <div class="stat-value">${data.totalElements}</div>
        </div>
        <div class="stat-item">
          <div class="stat-label">Open Sessions</div>
          <div class="stat-value">${data.content.filter(s => s.status === 'OPEN').length}</div>
        </div>
        <div class="stat-item">
          <div class="stat-label">Total Rounds</div>
          <div class="stat-value">${data.content.reduce((sum, s) => sum + s.roundsPlayed, 0)}</div>
        </div>
      </div>
    `;
    container.appendChild(summaryCard);
    
    // Create timeline view
    const timeline = document.createElement('div');
    timeline.className = 'game-history-timeline';
    
    data.content.forEach(session => {
      const timelineItem = document.createElement('div');
      timelineItem.className = 'timeline-item';
      
      const profit = session.winTotal - session.betTotal;
      const isActive = session.status === 'OPEN';
      const isProfit = profit > 0;
      
      timelineItem.innerHTML = `
        <div class="timeline-marker ${isActive ? 'active' : isProfit ? 'profit' : 'loss'}"></div>
        <div class="timeline-content">
          <div class="timeline-header">
            <div class="session-id">${session.sessionId.substring(0, 10)}...</div>
            <div class="session-status ${isActive ? 'status-active' : 'status-ended'}">
              ${isActive ? ' Active' : ' Ended'}
            </div>
          </div>
          <div class="timeline-body">
            <div class="timeline-stats">
              <div class="timeline-stat">
                <span class="stat-label">Rounds:</span>
                <span class="stat-value">${session.roundsPlayed}</span>
              </div>
              <div class="timeline-stat">
                <span class="stat-label">Bet:</span>
                <span class="stat-value">€${(session.betTotal / 100).toFixed(2)}</span>
              </div>
              <div class="timeline-stat">
                <span class="stat-label">Win:</span>
                <span class="stat-value ${isProfit ? 'text-profit' : 'text-loss'}">
                  €${(session.winTotal / 100).toFixed(2)}
                </span>
              </div>
              <div class="timeline-stat">
                <span class="stat-label">P/L:</span>
                <span class="stat-value ${isProfit ? 'text-profit' : 'text-loss'}">
                  ${profit >= 0 ? '+' : ''}€${(profit / 100).toFixed(2)}
                </span>
              </div>
            </div>
            <div class="timeline-time">
              <span class="time-label">Started:</span>
              <span class="time-value">${formatUnixTimestamp(session.startedAt, 'short')}</span>
              ${session.endedAt ? `
                <span class="time-label">Ended:</span>
                <span class="time-value">${formatUnixTimestamp(session.endedAt, 'short')}</span>
              ` : ''}
            </div>
          </div>
          <div class="timeline-actions">
            <button class="btn-timeline-action" data-session-id="${session.sessionId}">
              View Details
            </button>
          </div>
        </div>
      `;
      
      timeline.appendChild(timelineItem);
    });
    
    container.appendChild(timeline);
    
    // Add event listeners
    container.querySelectorAll('.btn-timeline-action').forEach(btn => {
      btn.addEventListener('click', () => {
        const sessionId = btn.getAttribute('data-session-id');
        document.getElementById('formSessionDetails').querySelector('input[name="sessionId"]').value = sessionId;
        document.getElementById('formSessionDetails').dispatchEvent(new Event('submit'));
      });
    });
    
    // Add pagination info
    if (data.pageable) {
      const paginationInfo = document.createElement('div');
      paginationInfo.className = 'pagination-info';
      paginationInfo.innerHTML = `
        <div class="pagination-stats">
          Showing ${data.numberOfElements} of ${data.totalElements} sessions
          ${!data.last ? '(more pages available)' : ''}
        </div>
      `;
      container.appendChild(paginationInfo);
    }
    
    // Add copy button
    addCopyButton(container, data);
  }

  // Helper functions
  function formatUnixTimestamp(timestamp, format = 'full') {
    if (!timestamp) return 'N/A';
    
    const date = new Date(timestamp * 1000);
    
    if (format === 'short') {
      return date.toLocaleDateString();
    } else if (format === 'time') {
      return date.toLocaleTimeString();
    } else {
      return date.toLocaleString();
    }
  }

  function addCopyButton(container, data, showInitially = false) {
    const rawJsonDiv = document.createElement('div');
    rawJsonDiv.className = 'raw-json-container';
    rawJsonDiv.style.display = showInitially ? 'block' : 'none';
    
    const rawPre = document.createElement('pre');
    rawPre.textContent = window.pretty(data);
    rawJsonDiv.appendChild(rawPre);
    
    const toggleLink = document.createElement('button');
    toggleLink.className = 'raw-json-toggle-text';
    toggleLink.textContent = showInitially ? 'Hide Raw JSON' : 'View Raw JSON';
    toggleLink.addEventListener('click', () => {
      const isVisible = rawJsonDiv.style.display !== 'none';
      rawJsonDiv.style.display = isVisible ? 'none' : 'block';
      toggleLink.textContent = isVisible ? 'View Raw JSON' : 'Hide Raw JSON';
    });
    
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
    
    container.appendChild(copyButton);
    container.appendChild(toggleLink);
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
    bindHistoryForms,
    handleRecentSessions,
    handleAllSessions,
    handleSessionDetails,
    handleSessionRounds,
    handleGameHistory
  };
})();