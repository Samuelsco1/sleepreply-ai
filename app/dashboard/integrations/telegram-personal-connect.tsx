'use client';

import { useCallback, useEffect, useState } from 'react';

type Status = { phase: 'disconnected' | 'phone' | 'code' | 'password' | 'ready' | 'error'; profile?: { first_name?: string; last_name?: string; username?: string } | null; error?: string | null };

export default function TelegramPersonalConnect() {
  const [status, setStatus] = useState<Status>({ phase: 'disconnected' });
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const call = useCallback(async (action: string, payload?: Record<string, string>) => {
    const response = await fetch(`/api/telegram-personal/${action}`, { method: action === 'status' ? 'GET' : 'POST', headers: { 'content-type': 'application/json' }, body: action === 'status' ? undefined : JSON.stringify(payload || {}), cache: 'no-store' });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'Telegram request failed.');
    return result;
  }, []);
  const refresh = useCallback(async () => { try { setStatus(await call('status')); } catch { /* preserve UI during temporary outage */ } }, [call]);
  useEffect(() => { void refresh(); }, [refresh]);
  async function run(action: string, payload?: Record<string, string>) {
    setBusy(true); setError(''); setNotice('');
    try { const result = await call(action, payload); setStatus(result); setNotice(result.message || 'Telegram status updated.'); await refresh(); }
    catch (e) { setError(e instanceof Error ? e.message : 'Telegram connection failed.'); }
    finally { setBusy(false); }
  }
  return <section style={{ border: '1px solid #e6e8f0', borderRadius: 18, padding: 22, background: '#fff', maxWidth: 620 }}>
    <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}><div style={{ width: 44, height: 44, borderRadius: 14, background: '#e4f5fd', color: '#229ed9', display: 'grid', placeItems: 'center', fontSize: 23 }}>➤</div><div><h2 style={{ margin: 0, fontSize: 19 }}>Telegram Personal Account</h2><p style={{ margin: '4px 0 0', color: '#73778b', fontSize: 13 }}>Connect your existing Telegram account using TDLib.</p></div></div>
    <div style={{ background: '#fff7e6', border: '1px solid #f4d8a2', borderRadius: 12, padding: 12, color: '#7c4c00', fontSize: 12, lineHeight: 1.6, margin: '14px 0' }}>This is a third-party Telegram client connection. Telegram may apply account protections. Never connect an account you do not own. AI message processing is not enabled in this connection starter; Telegram's API terms currently restrict deploying Telegram-derived data to AI/ML systems without appropriate authorization.</div>
    {status.phase === 'ready' ? <div style={{ border: '1px solid #c9ebd8', background: '#f0fbf5', padding: 14, borderRadius: 12 }}><strong style={{ color: '#167344' }}>Connected</strong><p style={{ margin: '6px 0' }}>{[status.profile?.first_name, status.profile?.last_name].filter(Boolean).join(' ') || 'Telegram account'} {status.profile?.username ? `(@${status.profile.username})` : ''}</p><button type="button" disabled={busy} onClick={() => void run('disconnect')} style={buttonStyle}>Disconnect account</button></div> : <>
      {(status.phase === 'disconnected' || status.phase === 'error') && <label style={labelStyle}>Phone number (international format)<input value={phone} onChange={e => setPhone(e.target.value)} placeholder="+2348012345678" autoComplete="tel" style={inputStyle} /></label>}
      {(status.phase === 'disconnected' || status.phase === 'error') && <button type="button" disabled={busy} onClick={() => void run('start', { phone })} style={buttonStyle}>{busy ? 'Starting…' : 'Send Telegram login code'}</button>}
      {status.phase === 'code' && <label style={labelStyle}>Telegram login code<input value={code} onChange={e => setCode(e.target.value)} placeholder="Enter code from Telegram" inputMode="numeric" autoComplete="one-time-code" style={inputStyle} /><button type="button" disabled={busy} onClick={() => void run('code', { code })} style={buttonStyle}>{busy ? 'Verifying…' : 'Verify code'}</button></label>}
      {status.phase === 'password' && <label style={labelStyle}>Telegram 2-step verification password<input type="password" value={password} onChange={e => setPassword(e.target.value)} autoComplete="current-password" style={inputStyle} /><button type="button" disabled={busy} onClick={() => void run('password', { password })} style={buttonStyle}>{busy ? 'Verifying…' : 'Verify password'}</button></label>}
      {status.phase === 'phone' && <p style={{ color: '#6b7280', fontSize: 13 }}>Requesting login code… refresh status in a moment.</p>}
    </>}
    {notice && <p role="status" style={{ color: '#167344', fontSize: 13 }}>{notice}</p>}{error && <p role="alert" style={{ color: '#b42318', fontSize: 13 }}>{error}</p>}
    <button type="button" onClick={() => void refresh()} disabled={busy} style={{ ...buttonStyle, background: '#f4f5fa', color: '#34364a', marginTop: 12 }}>Refresh connection status</button>
  </section>;
}
const labelStyle: React.CSSProperties = { display: 'block', fontSize: 13, fontWeight: 600, color: '#3e4156', margin: '12px 0' };
const inputStyle: React.CSSProperties = { display: 'block', width: '100%', boxSizing: 'border-box', marginTop: 7, border: '1px solid #dfe2ed', borderRadius: 10, padding: '12px 13px', fontSize: 14, outlineColor: '#8b78e8' };
const buttonStyle: React.CSSProperties = { border: 0, borderRadius: 10, padding: '11px 15px', background: '#6554d9', color: '#fff', fontWeight: 600, cursor: 'pointer' };
