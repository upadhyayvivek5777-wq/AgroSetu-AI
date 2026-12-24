import { useState } from 'react';
import { useApp } from '../context/AppContext.jsx';
export function PageTitle({ children, sub }) {
  return <div className="mb-4"><h1 className="text-2xl font-bold text-leaf-900">{children}</h1>{sub && <p className="text-sm text-gray-600 mt-1">{sub}</p>}</div>;
}
export function Loading() { const { t } = useApp(); return <p role="status" className="card">{t('loading')}</p>; }
export function ErrorBox({ msg }) { return msg ? <p role="alert" className="card error-box">⚠️ {msg}</p> : null; }
export function Empty() { const { t } = useApp(); return <p className="card text-gray-600">{t('empty')}</p>; }
export function Field({ id, label, ...props }) {
  return <div><label className="label" htmlFor={id}>{label}</label><input id={id} className="input" {...props} /></div>;
}
export function Select({ id, label, children, ...props }) {
  return <div><label className="label" htmlFor={id}>{label}</label><select id={id} className="input" {...props}>{children}</select></div>;
}
export const inr = (n) => '₹' + Number(n || 0).toLocaleString('en-IN');
export function passwordStrength(pw) {
  const p = String(pw || ''); let score = 0;
  if (p.length >= 6) score++; if (p.length >= 10) score++;
  if (/[a-z]/.test(p) && /[A-Z]/.test(p)) score++;
  if (/\d/.test(p)) score++; if (/[^A-Za-z0-9]/.test(p)) score++;
  return score;
}
export function PasswordField({ id, label, value, onChange, showStrength = false, ...props }) {
  const { lang } = useApp(); const [show, setShow] = useState(false);
  const score = passwordStrength(value);
  const labels = lang === 'hi' ? ['bahut kamzor', 'kamzor', 'theek', 'achha', 'mazboot', 'bahut mazboot'] : ['very weak', 'weak', 'fair', 'good', 'strong', 'very strong'];
  return (
    <div>
      <label className="label" htmlFor={id}>{label}</label>
      <div className="password-row">
        <input id={id} className="input" type={show ? 'text' : 'password'} value={value} onChange={onChange} {...props} />
        <button type="button" className="password-eye" aria-label={show ? 'Hide password' : 'Show password'} title={show ? 'Password chhupayein' : 'Password dekhein'} onClick={() => setShow(!show)}>{show ? '🙈' : '👁️'}</button>
      </div>
      {showStrength && value && (
        <div className="mt-1" aria-live="polite">
          <div className="strength-track"><div className="strength-bar" style={{ width: `${score * 20}%`, background: score <= 1 ? '#b3261e' : score <= 3 ? '#f2b705' : '#3d7f21' }} /></div>
          <p className="text-xs text-gray-600">{lang === 'hi' ? 'Password taqat' : 'Password strength'}: {labels[score]} · {lang === 'hi' ? 'Akshar + number dono hon' : 'Use letters + numbers'}</p>
        </div>)}
    </div>
  );
}
export function ConfirmDialog({ open, title, message, confirmLabel, cancelLabel, onConfirm, onCancel }) {
  if (!open) return null;
  return (
    <div className="modal-backdrop" role="presentation">
      <div className="modal card" role="alertdialog" aria-modal="true" aria-label={title}>
        <h2 className="font-bold text-lg">{title}</h2>
        <p className="text-sm mt-2">{message}</p>
        <div className="flex gap-2 mt-4 flex-wrap">
          <button type="button" className="btn btn-danger" onClick={onConfirm}>{confirmLabel}</button>
          <button type="button" className="btn btn-secondary" onClick={onCancel}>{cancelLabel}</button>
        </div>
      </div>
    </div>
  );
}
export function Avatar({ name, size = 44 }) {
  const initials = String(name || '?').trim().split(/\s+/).slice(0, 2).map(w => (w[0] || '').toUpperCase()).join('') || '?';
  return <span className="avatar" style={{ width: size, height: size, fontSize: size * 0.38 }} aria-hidden="true">{initials}</span>;
}
export function BarChart({ data }) {
  const max = Math.max(1, ...data.map(d => Math.abs(Number(d.value) || 0)));
  return (
    <div className="grid gap-2" role="img" aria-label={data.map(d => `${d.label}: ${d.value}`).join(', ')}>
      {data.map(d => (
        <div key={d.label} className="chart-row">
          <span className="chart-label">{d.label}</span>
          <div className="chart-track"><div className="chart-bar" style={{ width: `${Math.max(2, Math.abs(d.value) / max * 100)}%`, background: d.value < 0 ? '#b3261e' : '#3d7f21' }} /></div>
          <strong className="chart-value">{inr(d.value)}</strong>
        </div>))}
    </div>
  );
}
