import { useEffect, useState } from 'react';
import { X, ChevronLeft, ChevronRight, Inbox, AlertTriangle, Search, Loader2 } from 'lucide-react';
import api from '../api/client.js';
import { initials, useDebounce } from '../utils/format.js';

export function Loader({ text = 'Cargando...' }) {
  return (
    <div className="loader">
      <Loader2 className="spin" size={28} />
      <span>{text}</span>
    </div>
  );
}

export function Empty({ title = 'Sin resultados', text = 'No encontramos registros para mostrar.', children }) {
  return (
    <div className="empty">
      <div className="empty-icon"><Inbox size={30} /></div>
      <h4>{title}</h4>
      <p>{text}</p>
      {children}
    </div>
  );
}

export function PageHeader({ title, subtitle, children }) {
  return (
    <div className="page-header">
      <div>
        <h1>{title}</h1>
        {subtitle && <p className="muted">{subtitle}</p>}
      </div>
      <div className="page-actions no-print">{children}</div>
    </div>
  );
}

export const Badge = ({ children, cls = 'badge-gray' }) => <span className={`badge ${cls}`}>{children}</span>;

export const Avatar = ({ name, size = 38 }) => (
  <div className="avatar" style={{ width: size, height: size, fontSize: size * 0.38 }}>{initials(name)}</div>
);

export function Modal({ open, onClose, title, subtitle, size = 'md', children, footer }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="modal-overlay no-print" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`modal modal-${size}`} role="dialog" aria-modal="true">
        <div className="modal-header">
          <div>
            <h3>{title}</h3>
            {subtitle && <p className="muted">{subtitle}</p>}
          </div>
          <button className="icon-btn" onClick={onClose} aria-label="Cerrar"><X size={20} /></button>
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-footer">{footer}</div>}
      </div>
    </div>
  );
}

export function ConfirmDialog({ open, title, message, confirmText = 'Eliminar', danger = true, loading, onConfirm, onCancel }) {
  return (
    <Modal
      open={open}
      onClose={onCancel}
      title={title}
      size="sm"
      footer={
        <>
          <button className="btn btn-ghost" onClick={onCancel}>Cancelar</button>
          <button className={`btn ${danger ? 'btn-danger' : 'btn-primary'}`} onClick={onConfirm} disabled={loading}>
            {loading ? 'Procesando...' : confirmText}
          </button>
        </>
      }
    >
      <div className="confirm">
        <div className={`confirm-icon ${danger ? 'danger' : ''}`}><AlertTriangle size={26} /></div>
        <p>{message}</p>
      </div>
    </Modal>
  );
}

export function Pagination({ pagination, onChange }) {
  if (!pagination || pagination.total === 0) return null;
  const { page, pages, total, limit } = pagination;
  const from = (page - 1) * limit + 1;
  const to = Math.min(page * limit, total);
  return (
    <div className="pagination no-print">
      <span className="muted">Mostrando {from}–{to} de {total}</span>
      <div className="pagination-btns">
        <button className="icon-btn" disabled={page <= 1} onClick={() => onChange(page - 1)}><ChevronLeft size={18} /></button>
        <span className="page-indicator">{page} / {pages}</span>
        <button className="icon-btn" disabled={page >= pages} onClick={() => onChange(page + 1)}><ChevronRight size={18} /></button>
      </div>
    </div>
  );
}

export function SearchInput({ value, onChange, placeholder = 'Buscar...' }) {
  return (
    <div className="search">
      <Search size={18} />
      <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} />
    </div>
  );
}

export function Field({ label, error, hint, children, required, className = '' }) {
  return (
    <label className={`field ${className}`}>
      {label && (
        <span className="field-label">
          {label} {required && <b className="req">*</b>}
        </span>
      )}
      {children}
      {hint && <small className="muted">{hint}</small>}
      {error && <small className="field-error">{error}</small>}
    </label>
  );
}

/* Buscador de pacientes con autocompletado */
export function PatientPicker({ value, onChange, disabled }) {
  const [q, setQ] = useState('');
  const [results, setResults] = useState([]);
  const [open, setOpen] = useState(false);
  const dq = useDebounce(q, 300);

  useEffect(() => {
    if (!open) return;
    api.get('/patients', { params: { q: dq, limit: 6 } }).then((r) => setResults(r.data.data)).catch(() => {});
  }, [dq, open]);

  if (value) {
    return (
      <div className="picked">
        <Avatar name={`${value.nombres} ${value.apellidos}`} size={34} />
        <div>
          <strong>{value.apellidos}, {value.nombres}</strong>
          <small className="muted">DNI {value.dni} · {value.numeroHC}</small>
        </div>
        {!disabled && <button type="button" className="icon-btn" onClick={() => onChange(null)}><X size={16} /></button>}
      </div>
    );
  }

  return (
    <div className="picker">
      <div className="search">
        <Search size={18} />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onFocus={() => setOpen(true)}
          placeholder="Buscar por DNI, nombre o N° de historia..."
        />
      </div>
      {open && (
        <div className="picker-list">
          {results.length === 0 && <div className="picker-empty">Sin resultados</div>}
          {results.map((p) => (
            <button type="button" key={p._id} className="picker-item" onClick={() => { onChange(p); setOpen(false); }}>
              <Avatar name={`${p.nombres} ${p.apellidos}`} size={32} />
              <span>
                <strong>{p.apellidos}, {p.nombres}</strong>
                <small className="muted">DNI {p.dni} · {p.numeroHC}</small>
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
