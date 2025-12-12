/** ============================================================
 *                PAM TESTER — API CLIENT
 * ============================================================ */

const cfg = window.PAM_TESTER_CONFIG || {};
const BASE_URL = cfg.baseUrl || '';
const API_PREFIX = cfg.apiPrefix || '';
const NTG_BASE_URL = 'https://be.play-studios.ai/gameengine/casino_nggs/casino.php';

const state = {
  accessToken: null,
  refreshToken: null,
  tokenType: 'Bearer',
  loginData: null,
};

/* ------------------------------------------------------------
 * Load/Save Tokens
 * ------------------------------------------------------------ */
function loadTokensFromStorage() {
  try {
    const raw = localStorage.getItem('pamTesterTokens');
    if (raw) {
      const parsed = JSON.parse(raw);
      Object.assign(state, {
        accessToken: parsed.accessToken || null,
        refreshToken: parsed.refreshToken || null,
        tokenType: parsed.tokenType || 'Bearer',
      });
    }
    const rawLogin = localStorage.getItem('pamTesterLoginData');
    if (rawLogin) {
      state.loginData = JSON.parse(rawLogin);
    }
  } catch (e) {
    console.warn('Failed to load tokens/loginData', e);
  }
}

function saveTokensToStorage() {
  localStorage.setItem('pamTesterTokens', JSON.stringify({
    accessToken: state.accessToken,
    refreshToken: state.refreshToken,
    tokenType: state.tokenType,
  }));
  if (state.loginData) {
    localStorage.setItem('pamTesterLoginData', JSON.stringify(state.loginData));
  }
}

function clearTokens() {
  state.accessToken = null;
  state.refreshToken = null;
  state.loginData = null;
  localStorage.removeItem('pamTesterTokens');
  localStorage.removeItem('pamTesterLoginData');
}

/* ------------------------------------------------------------
 * Generic API wrapper
 * ------------------------------------------------------------ */
async function apiFetch(path, options = {}, { auth = false } = {}) {
  const url = BASE_URL + API_PREFIX + path;
  const headers = new Headers(options.headers || {});
  headers.set('Content-Type', 'application/json');

  if (auth && state.accessToken) {
    headers.set('Authorization', `${state.tokenType} ${state.accessToken}`);
  }

  const res = await fetch(url, { ...options, headers });

  if (!res.ok) {
    let errorBody;
    try {
      errorBody = await res.json();
    } catch {
      errorBody = await res.text();
    }
    throw { status: res.status, body: errorBody };
  }

  const contentType = res.headers.get('content-type') || '';
  return contentType.includes('application/json')
    ? res.json()
    : res.text();
}

/* ------------------------------------------------------------
 * Auto Auth Retry Wrapper
 * ------------------------------------------------------------ */
async function apiFetchAuthed(path, options = {}) {
  try {
    return await apiFetch(path, options, { auth: true });
  } catch (err) {
    if (err.status === 401 && state.refreshToken) {
      await apiRefreshToken();
      return apiFetch(path, options, { auth: true });
    }
    throw err;
  }
}

/* ------------------------------------------------------------
 * AUTH APIs
 * ------------------------------------------------------------ */
async function apiLogin(body) {
  const data = await apiFetch('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(body),
  });
  state.accessToken = data.access_token;
  state.refreshToken = data.refresh_token;
  state.tokenType = data.token_type || 'Bearer';
  state.loginData = data;
  saveTokensToStorage();
  return data;
}

async function apiRefreshToken() {
  if (!state.refreshToken) throw new Error('No refresh token available');

  const data = await apiFetch('/api/auth/v1/refreshToken', {
    method: 'POST',
    body: JSON.stringify({ refreshToken: state.refreshToken }),
  });

  state.accessToken = data.access_token;
  state.refreshToken = data.refresh_token;
  state.tokenType = data.token_type || 'Bearer';
  saveTokensToStorage();
  return data;
}

function apiVerifyEmail(code) {
  return apiFetch('/api/auth/v1/verify-email', {
    method: 'POST',
    body: JSON.stringify({ code }),
  });
}

function apiVerifyPhone(code) {
  return apiFetch('/api/auth/v1/verify-phone', {
    method: 'POST',
    body: JSON.stringify({ code }),
  });
}

function apiForgotPassword(email) {
  return apiFetch('/api/auth/v1/forgot-password', {
    method: 'POST',
    body: JSON.stringify({ email }),
  });
}

function apiChangePassword(body) {
  return apiFetchAuthed('/api/auth/v1/reset-password', {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

/* ------------------------------------------------------------
 * Lobby / Game / Profile / Limits / Wallet
 * ------------------------------------------------------------ */
function apiGetLobbyInfo() {
  return apiFetchAuthed('/api/lobby/info', { method: 'GET' });
}

function apiLaunchGame(gameId, body) {
  return apiFetchAuthed(`/game/launch/${gameId}`, {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

function apiGetOverview() {
  return apiFetchAuthed('/api/player/v1/overview', { method: 'GET' });
}

function apiGetProfile() {
  return apiFetchAuthed('/api/player/v1/profile', { method: 'GET' });
}

function apiUpdateProfile(body) {
  return apiFetchAuthed('/api/player/v1/profile', {
    method: 'PATCH',
    body: JSON.stringify(body),
  });
}

function apiGetLimits() {
  return apiFetchAuthed('/api/player/v1/limits', { method: 'GET' });
}

function apiUpdateLimits(body) {
  return apiFetchAuthed('/api/player/v1/limits', {
    method: 'PUT',
    body: JSON.stringify(body),
  });
}

function apiGetKycStatus() {
  return apiFetchAuthed('/api/player/v1/profile/kyc/status', { method: 'GET' });
}

function apiGetBalances() {
  return apiFetchAuthed('/api/player/v1/wallet/balances', { method: 'GET' });
}

function apiGetTransactions(params = {}) {
  const qs = new URLSearchParams(params).toString();
  return apiFetchAuthed(`/api/player/v1/wallet/transactions${qs ? `?${qs}` : ''}`, {
    method: 'GET',
  });
}

/* ------------------------------------------------------------
 * History
 * ------------------------------------------------------------ */
function apiGetSessions(params = {}) {
  const qs = new URLSearchParams(params).toString();
  return apiFetchAuthed(`/api/player/v1/history/sessions${qs ? `?${qs}` : ''}`, { method: 'GET' });
}

function apiGetSessionDetails(id) {
  return apiFetchAuthed(`/api/player/v1/history/sessions/${id}`, { method: 'GET' });
}

function apiGetSessionRounds(id, page = 0, size = 50) {
  return apiFetchAuthed(`/api/player/v1/history/sessions/${id}/rounds?page=${page}&size=${size}`, {
    method: 'GET',
  });
}

function apiGetGameHistory(code, params = {}) {
  const qs = new URLSearchParams(params).toString();
  return apiFetchAuthed(`/api/player/v1/history/games/${code}${qs ? `?${qs}` : ''}`, { method: 'GET' });
}

function apiGetRecentGames(limit = 10) {
  return apiFetchAuthed(`/api/player/v1/history/recent?limit=${limit}`, { method: 'GET' });
}

/* ------------------------------------------------------------
 * Avatar
 * ------------------------------------------------------------ */
function apiGetAvatar() {
  return apiFetchAuthed('/api/player/v1/avatars', { method: 'GET' });
}

function apiSelectAvatar(payload) {
  return apiFetchAuthed('/api/player/v1/avatars/select', {
    method: 'GET',
    body: JSON.stringify(payload),
  });
}

/* ------------------------------------------------------------
 * Registration
 * ------------------------------------------------------------ */
async function apiGetRegistrationConfig() {
  return apiFetch('/auth/v1/registration', { method: 'GET' });
}

async function apiRegister(payload) {
  return apiFetch('/api/pam/register', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

/* ------------------------------------------------------------
 * NTG Game Server API
 * ------------------------------------------------------------ */
async function apiNtgFetch(pathOrBody, maybeBody) {
  let path, body;
  if (maybeBody === undefined) {
    path = '';
    body = pathOrBody;
  } else {
    path = pathOrBody || '';
    body = maybeBody;
  }

  const url = path ? NTG_BASE_URL + path : NTG_BASE_URL;

  const headers = new Headers();
  headers.set('Content-Type', 'application/json');
  if (state.accessToken) {
    headers.set('Authorization', `${state.tokenType} ${state.accessToken}`);
  }

  const res = await fetch(url, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    throw { status: res.status, body: await res.text() };
  }

  const ct = res.headers.get('content-type') || '';
  return ct.includes('application/json') ? res.json() : res.text();
}

function apiNtgGameAction(gameId, requestType, username, sessionId, actionPayload = {}) {
  const roundCode =
    actionPayload.roundCode ||
    Math.random().toString(36).substring(2) +
    Math.random().toString(36).substring(2);

  const payload = {
    game_id: String(gameId),
    request_type: String(requestType),
    amount_type: '1',
    username,
    session_id: sessionId || "",
    round_code: roundCode,
    coin_value: String(actionPayload.coinValue || '100'),
    num_coins: String(actionPayload.numCoins || '10'),
    num_betlines: String(actionPayload.numBetlines || '30'),
    misc: actionPayload.misc || '{}',
    platform_type: '1',
  };

  return apiNtgFetch(payload);
}

/* ------------------------------------------------------------
 * BONUS ADMIN — Use Localhost Base URL
 * ------------------------------------------------------------ */
async function apiUpsertBonusDefinition(body) {
  const BONUS_BASE = "http://localhost:8080/api/crm/bonus/admin/";
  const url = BONUS_BASE + "definitions";

  const token = state.accessToken;

  const res = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { "Authorization": `${state.tokenType} ${token}` } : {}),
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    throw { status: res.status, body: await res.text() };
  }

  const text = await res.text();
  try { return JSON.parse(text); } catch { return text; }
}

/* ------------------------------------------------------------
 * EXPORTS
 * ------------------------------------------------------------ */
window.PamApi = {
  state,
  loadTokensFromStorage,
  saveTokensToStorage,
  clearTokens,

  apiLogin,
  apiRefreshToken,
  apiVerifyEmail,
  apiVerifyPhone,
  apiForgotPassword,
  apiChangePassword,

  apiGetLobbyInfo,
  apiLaunchGame,

  apiGetOverview,
  apiGetProfile,
  apiUpdateProfile,
  apiGetLimits,
  apiUpdateLimits,
  apiGetKycStatus,
  apiGetBalances,
  apiGetTransactions,

  apiGetSessions,
  apiGetSessionDetails,
  apiGetSessionRounds,
  apiGetGameHistory,
  apiGetRecentGames,

  apiGetAvatar,
  apiSelectAvatar,

  apiGetRegistrationConfig,
  apiRegister,

  apiNtgFetch,
  apiNtgGameAction,

  apiUpsertBonusDefinition,
};