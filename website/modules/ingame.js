// modules/ingame.js - Updated version

window.GameModule = (function() {
    const { apiNtgGameAction, state } = window.PamApi || {};
    
    // --- State Variables ---
    let balance = 0.00;
    let lastWin = 0.00;
    let gameSessionId = 'N/A (Not Launched)';
    let gameId = 'N/A';
    let gameName = 'N/A';
    let username = 'N/A';
    let coinValue = 100;
    let numCoins = 10;
    let currency = 'EUR';
    let roundCode = generateRoundCode();
    let logElement = null;
    let betAmountEl = null;
    let isInitialized = false;
    let usingMockData = false;

    // --- Helper Functions ---
    
    function generateRoundCode() {
        return Math.random().toString(36).substring(2, 15) + 
               Math.random().toString(36).substring(2, 15);
    }

    function getUrlParams() {
        const params = new URLSearchParams(window.location.search);
        return {
            sessionId: params.get('session'),
            gameId: params.get('gameId') || '117',
            gameName: params.get('gameName') || 'piratesfortune',
            category: params.get('category') || 'SLOT',
            mode: params.get('mode') || 'real'
        };
    }

    function appendLog(message) {
        if (!logElement) return;
        const p = document.createElement('p');
        p.textContent = `[${new Date().toLocaleTimeString()}] ${message}`;
        logElement.prepend(p);
        while (logElement.children.length > 20) {
            logElement.removeChild(logElement.lastChild);
        }
    }

    function updateDisplay() {
        // Update balance display
        const balanceEl = document.getElementById('availableBalance');
        if (balanceEl) {
            balanceEl.textContent = formatCurrency(balance);
            if (usingMockData) {
                balanceEl.innerHTML += ' <span style="color: #f59e0b; font-size: 0.8rem;">(Mock)</span>';
            }
        }
        
        // Update last win display
        const lastWinEl = document.getElementById('lastWin');
        if (lastWinEl) {
            lastWinEl.textContent = formatCurrency(lastWin);
            if (lastWin > 0) {
                lastWinEl.closest('.stat-card').classList.add('won');
                setTimeout(() => {
                    lastWinEl.closest('.stat-card').classList.remove('won');
                }, 1500);
            }
        }
        
        // Update session ID display
        const sessionEl = document.getElementById('sessionIdDisplay');
        if (sessionEl) {
            sessionEl.textContent = `Session ID: ${gameSessionId}`;
            if (usingMockData) {
                sessionEl.innerHTML += ' <span style="opacity: 0.7;">(Mock Mode)</span>';
            }
        }
        
        // Update game name display
        const gameNameEl = document.getElementById('gameNameDisplay');
        if (gameNameEl) {
            gameNameEl.textContent = `Game: ${gameName} (ID: ${gameId})`;
        }
        
        // Update bet amount display
        if (betAmountEl) {
            const totalBet = (coinValue * numCoins) / 100;
            betAmountEl.value = totalBet.toFixed(2);
        }
    }
    
    function formatCurrency(amount) {
        // Format the amount with currency symbol
        const amountInUnits = amount / 100; // Convert cents to units
        return `${currency} ${amountInUnits.toFixed(2)}`;
    }
    
    function parseGameResponse(data) {
        console.log('Parsing game response:', data);
        
        // Check if this is a mock response
        if (data.error || data.mock) {
            usingMockData = true;
        }
        
        // Update player balance
        if (data.player && data.player.balance !== undefined) {
            balance = data.player.balance; // Store in cents
            currency = data.player.currency || 'EUR';
            
            // Log the balance update
            appendLog(`Balance updated: ${formatCurrency(balance)}`);
        }
        
        // Update win amount
        let newWin = 0;
        if (data.current_round && data.current_round.win_amount !== undefined) {
            newWin = data.current_round.win_amount;
        } else if (data.previous_round && data.previous_round.win_amount !== undefined) {
            newWin = data.previous_round.win_amount;
        }
        
        if (newWin !== lastWin) {
            lastWin = newWin;
        }
        
        // Update coin values from response
        if (data.previous_round) {
            coinValue = data.previous_round.coin_value || coinValue;
            numCoins = parseInt(data.previous_round.num_coins) || numCoins;
        }
        
        // Update game info from init response
        if (data.game && !isInitialized) {
            gameName = data.game.game_name || gameName;
            appendLog(`Game loaded: ${gameName}`);
        }
        
        updateDisplay();
        return data;
    }
    
    function setLoading(isLoading) {
        const btnSpin = document.getElementById('btnSpin');
        const btnMaxBet = document.getElementById('btnMaxBet');
        
        if (btnSpin) {
            btnSpin.disabled = isLoading;
            btnSpin.classList.toggle('loading', isLoading);
            btnSpin.innerHTML = isLoading ? 
                '<span style="font-size: 1.5rem;">⏳</span><span>SPINNING...</span>' : 
                '<span style="font-size: 1.5rem;">▶</span><span>SPIN</span>';
        }
        
        if (btnMaxBet) {
            btnMaxBet.disabled = isLoading;
        }
    }
    
    // --- Event Handlers ---
    
    async function handleSpin() {
        if (!isInitialized) {
            appendLog("Game not initialized yet. Please wait...");
            return;
        }
        
        const btnSpin = document.getElementById('btnSpin');
        if (btnSpin.disabled) return;
        
        // Calculate total bet in cents
        const totalBetCents = coinValue * numCoins;
        const totalBetUnits = totalBetCents / 100;
        
        if (totalBetUnits > (balance / 100)) {
            appendLog(`Insufficient balance! Need ${formatCurrency(totalBetCents)}, have ${formatCurrency(balance)}`);
            return;
        }

        setLoading(true);
        appendLog(`Spinning... Bet: ${formatCurrency(totalBetCents)}`);
        
        try {
            // Generate new round code for each spin
            roundCode = generateRoundCode();
            
            const response = await apiNtgGameAction(
                gameId, 
                2, // Request Type 2 for Spin
                username, 
                gameSessionId, 
                { 
                    coinValue: coinValue.toString(),
                    numCoins: numCoins.toString(),
                    roundCode: roundCode
                }
            );

            const parsedData = parseGameResponse(response);
            
            if (lastWin > 0) {
                appendLog(`🎉 WIN! ${formatCurrency(lastWin)}`);
            } else {
                appendLog(`No win this time.`);
            }
            
            // Log matrix if available
            if (parsedData.current_round && parsedData.current_round.matrix) {
                appendLog(`Matrix: ${parsedData.current_round.matrix}`);
            }
            
        } catch (err) {
            console.error('Spin error:', err);
            appendLog(`❌ Spin failed: ${err.message || 'Unknown error'}`);
            if (err.body) {
                appendLog(`Error details: ${JSON.stringify(err.body)}`);
            }
        } finally {
            setLoading(false);
        }
    }

    function handleMaxBet() {
        // Calculate max bet as 10% of balance or 50 units, whichever is smaller
        const maxBetUnits = Math.min(50, (balance / 100) * 0.1);
        const maxBetCents = maxBetUnits * 100;
        
        // Try to adjust coin value to reach max bet
        const possibleCoinValue = Math.floor(maxBetCents / numCoins);
        if (possibleCoinValue > 0) {
            coinValue = possibleCoinValue;
            appendLog(`Max bet set: ${formatCurrency(coinValue * numCoins)}`);
        } else {
            appendLog(`Cannot set max bet with current configuration`);
        }
        
        updateDisplay();
    }

    function bindEvents() {
        const btnSpin = document.getElementById('btnSpin');
        const btnMaxBet = document.getElementById('btnMaxBet');
        
        if (btnSpin) {
            btnSpin.addEventListener('click', handleSpin);
        }
        
        if (btnMaxBet) {
            btnMaxBet.addEventListener('click', handleMaxBet);
        }
        
        // Update bet display when input changes
        if (betAmountEl) {
            betAmountEl.addEventListener('change', function() {
                const inputValue = parseFloat(this.value);
                if (!isNaN(inputValue) && inputValue > 0) {
                    const inputCents = inputValue * 100;
                    const newCoinValue = Math.floor(inputCents / numCoins);
                    if (newCoinValue > 0) {
                        coinValue = newCoinValue;
                        appendLog(`Coin value adjusted to ${coinValue}`);
                        updateDisplay();
                    }
                }
            });
        }
    }
    
    // --- Initialization ---

    async function init() {
        logElement = document.getElementById('gameLog');
        betAmountEl = document.getElementById('betAmount');
        
        // Get parameters from URL
        const params = getUrlParams();
        gameSessionId = params.sessionId || 'demo-session-' + Date.now();
        gameId = params.gameId;
        gameName = params.gameName;
        
        // Get username from PAM state
        username = state?.loginData?.wallets?.[0]?.nickName || 
                  state?.loginData?.wallets?.[0]?.userName || 
                  'playai8';
        
        appendLog(`Initializing game: ${gameName} (ID: ${gameId})`);
        appendLog(`Player: ${username}`);
        appendLog(`Session: ${gameSessionId}`);
        
        // Show CORS warning
        appendLog('⚠️ Note: Server has CORS issues. Using fallback mode.');
        
        bindEvents();
        updateDisplay();
        
        // Initialize with NTG API (will use mock if CORS fails)
        if (apiNtgGameAction && typeof apiNtgGameAction === 'function') {
            await initializeGame();
        } else {
            appendLog("⚠️ NTG API not available. Using demo mode.");
            usingMockData = true;
            balance = 20008897;
            currency = 'EUR';
            isInitialized = true;
            updateDisplay();
            appendLog("✅ Demo game ready. Balance: " + formatCurrency(balance));
        }
    }

    async function initializeGame() {
        appendLog("🔄 Initializing game with NTG API...");
        appendLog("⚠️ Server CORS issue detected. Using fallback data.");
        
        // Show loading indicator
        setLoading(true);
        
        try {
            const response = await apiNtgGameAction(
                gameId, 
                1, // Request Type 1 for Init
                username, 
                gameSessionId,
                {
                    coinValue: coinValue.toString(),
                    numCoins: numCoins.toString(),
                    roundCode: roundCode
                }
            );

            console.log('Game init response:', response);
            
            if (response && (response.player || response.mock)) {
                parseGameResponse(response);
                isInitialized = true;
                
                if (usingMockData) {
                    appendLog("✅ Game initialized in MOCK mode (CORS issue)!");
                } else {
                    appendLog("✅ Game initialized successfully!");
                }
                
                appendLog(`💰 Starting balance: ${formatCurrency(balance)}`);
                
                // Display game info if available
                if (response.game) {
                    appendLog(`🎮 Game: ${response.game.game_name}`);
                    appendLog(`📊 RTP: ${response.game.rtp || 'N/A'}%`);
                    appendLog(`📈 Paylines: ${response.game.num_paylines || 'N/A'}`);
                }
            } else {
                throw new Error('Invalid response from game server');
            }
            
        } catch (err) {
            console.error('Game init error:', err);
            appendLog(`❌ Failed to initialize game: ${err.message || 'Unknown error'}`);
            
            // Use mock data as fallback
            usingMockData = true;
            balance = 20008897;
            currency = 'EUR';
            isInitialized = true;
            updateDisplay();
            appendLog("✅ Fallback to demo mode. Balance: " + formatCurrency(balance));
            
        } finally {
            setLoading(false);
        }
    }
    
    return {
        init,
        handleSpin,
        handleMaxBet
    };
})();