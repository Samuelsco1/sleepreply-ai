'use client';

import { useCallback, useEffect, useState } from 'react';

type TelegramStatus = {
  phase: 'disconnected' | 'phone' | 'code' | 'password' | 'ready' | 'error';
  profile?: {
    id?: number;
    first_name?: string;
    last_name?: string;
    username?: string;
  } | null;
  connectedAt?: string | null;
  error?: string | null;
  message?: string;
};

type TelegramAction = 'status' | 'start' | 'code' | 'password' | 'disconnect';

type TelegramApiResponse = TelegramStatus & {
  message?: string;
  error?: string;
};

export default function TelegramPersonalConnect() {
  const [status, setStatus] = useState<TelegramStatus>({ phase: 'disconnected' });
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  // Next.js API proxy route:
  // app/api/telegram-personal/[action]/route.ts
  // Example: /api/telegram-personal/status
  const endpoint = (action: TelegramAction) =>
    `/api/telegram-personal/${encodeURIComponent(action)}`;

  const call = useCallback(
    async (action: TelegramAction, payload?: Record<string, string>) => {
      const response = await fetch(endpoint(action), {
        method: action === 'status' ? 'GET' : 'POST',
        headers:
          action === 'status'
            ? undefined
            : { 'content-type': 'application/json' },
        body: action === 'status' ? undefined : JSON.stringify(payload ?? {}),
        cache: 'no-store',
      });

      const result = (await response.json().catch(() => ({}))) as TelegramApiResponse;

      if (!response.ok) {
        throw new Error(
          result.error || result.message || `Telegram request failed (${response.status}).`,
        );
      }

      return result;
    },
    [],
  );

  const refresh = useCallback(async () => {
    try {
      const result = await call('status');
      setStatus(result);
      setError(result.error || '');
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : 'Unable to retrieve Telegram connection status.',
      );
    }
  }, [call]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  async function run(action: Exclude<TelegramAction, 'status'>, payload?: Record<string, string>) {
    setBusy(true);
    setError('');
    setNotice('');

    try {
      const result = await call(action, payload);
      setStatus(result);
      setNotice(result.message || 'Telegram status updated.');

      // Refresh the connector's current login phase after each action.
      await refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Telegram connection failed.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section style={panelStyle}>
      <div style={headerStyle}>
        <div style={iconStyle}>➤</div>
        <div>
          <h2 style={{ margin: 0, fontSize: 19 }}>Telegram Personal Account</h2>
          <p style={{ margin: '4px 0 0', color: '#73778b', fontSize: 13 }}>
            Connect your existing Telegram account using TDLib.
          </p>
        </div>
      </div>

      <div style={warningStyle}>
        This is a third-party Telegram client connection. Telegram may apply account
        protections. Only connect an account you own. AI message processing and
        auto-replies are not enabled in this connection starter; check Telegram&apos;s
        API terms and obtain any required authorization before using Telegram
        message data with AI.
      </div>

      {status.phase === 'ready' ? (
        <div style={connectedStyle}>
          <strong style={{ color: '#167344' }}>Connected</strong>
          <p style={{ margin: '6px 0 12px' }}>
            {[status.profile?.first_name, status.profile?.last_name]
              .filter(Boolean)
              .join(' ') || 'Telegram account'}
            {status.profile?.username ? ` (@${status.profile.username})` : ''}
          </p>
          <button
            type="button"
            disabled={busy}
            onClick={() => void run('disconnect')}
            style={buttonStyle}
          >
            {busy ? 'Disconnecting…' : 'Disconnect account'}
          </button>
        </div>
      ) : (
        <>
          {(status.phase === 'disconnected' || status.phase === 'error') && (
            <>
              <label style={labelStyle}>
                Phone number (international format)
                <input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+2348012345678"
                  autoComplete="tel"
                  inputMode="tel"
                  style={inputStyle}
                />
              </label>
              <button
                type="button"
                disabled={busy || !phone.trim()}
                onClick={() => void run('start', { phone: phone.trim() })}
                style={buttonStyle}
              >
                {busy ? 'Starting…' : 'Send Telegram login code'}
              </button>
            </>
          )}

          {status.phase === 'phone' && (
            <p style={{ color: '#6b7280', fontSize: 13 }}>
              Telegram is processing the login request. Refresh the status in a moment.
            </p>
          )}

          {status.phase === 'code' && (
            <label style={labelStyle}>
              Telegram login code
              <input
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="Enter code from Telegram"
                inputMode="numeric"
                autoComplete="one-time-code"
                style={inputStyle}
              />
              <button
                type="button"
                disabled={busy || !code.trim()}
                onClick={() => void run('code', { code: code.trim() })}
                style={{ ...buttonStyle, marginTop: 10 }}
              >
                {busy ? 'Verifying…' : 'Verify code'}
              </button>
            </label>
          )}

          {status.phase === 'password' && (
            <label style={labelStyle}>
              Telegram 2-step verification password
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                style={inputStyle}
              />
              <button
                type="button"
                disabled={busy || !password}
                onClick={() => void run('password', { password })}
                style={{ ...buttonStyle, marginTop: 10 }}
              >
                {busy ? 'Verifying…' : 'Verify password'}
              </button>
            </label>
          )}
        </>
      )}

      {notice && <p role="status" style={noticeStyle}>{notice}</p>}
      {error && <p role="alert" style={errorStyle}>{error}</p>}

      <button
        type="button"
        onClick={() => void refresh()}
        disabled={busy}
        style={{ ...buttonStyle, background: '#f4f5fa', color: '#34364a', marginTop: 12 }}
      >
        Refresh connection status
      </button>
    </section>
  );
}

const panelStyle: React.CSSProperties = {
  border: '1px solid #e6e8f0',
  borderRadius: 18,
  padding: 22,
  background: '#fff',
  maxWidth: 620,
  width: '100%',
  boxSizing: 'border-box',
};

const headerStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 12,
  marginBottom: 12,
};

const iconStyle: React.CSSProperties = {
  width: 44,
  height: 44,
  flexShrink: 0,
  borderRadius: 14,
  background: '#e4f5fd',
  color: '#229ed9',
  display: 'grid',
  placeItems: 'center',
  fontSize: 23,
};

const warningStyle: React.CSSProperties = {
  background: '#fff7e6',
  border: '1px solid #f4d8a2',
  borderRadius: 12,
  padding: 12,
  color: '#7c4c00',
  fontSize: 12,
  lineHeight: 1.6,
  margin: '14px 0',
};

const connectedStyle: React.CSSProperties = {
  border: '1px solid #c9ebd8',
  background: '#f0fbf5',
  padding: 14,
  borderRadius: 12,
};

const labelStyle: React.CSSProperties = {
  display: 'block',
  fontSize: 13,
  fontWeight: 600,
  color: '#3e4156',
  margin: '12px 0',
};

const inputStyle: React.CSSProperties = {
  display: 'block',
  width: '100%',
  boxSizing: 'border-box',
  marginTop: 7,
  border: '1px solid #dfe2ed',
  borderRadius: 10,
  padding: '12px 13px',
  fontSize: 14,
  outlineColor: '#8b78e8',
};

const buttonStyle: React.CSSProperties = {
  border: 0,
  borderRadius: 10,
  padding: '11px 15px',
  background: '#6554d9',
  color: '#fff',
  fontWeight: 600,
  cursor: 'pointer',
};

const noticeStyle: React.CSSProperties = {
  color: '#167344',
  fontSize: 13,
};

const errorStyle: React.CSSProperties = {
  color: '#b42318',
  fontSize: 13,
};
