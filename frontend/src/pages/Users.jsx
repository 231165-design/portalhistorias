import { useCallback, useEffect, useState } from 'react';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import api, { errMsg } from '../api/client.js';
import { useAuth, useToast } from '../context/AppContext.jsx';
import { Loader, PageHeader, Empty, Pagination, SearchInput, Badge, ConfirmDialog, Modal, Field, Avatar } from '../components/ui.jsx';
import { fmtDateTime, ROLES, useDebounce } from '../utils/format.js';

const rolCls = { admin: 'badge-red', medico: 'badge-blue', enfermeria: 'badge-green', recepcion: 'badge-amber' };
const blank = { nombre: '', email: '', password: '', rol: 'recepcion', especialidad: '', cmp: '', activo: true };

export default function Users() {
  const { user: me } = useAuth();
  const toast = useToast();
  const [res, setRes] = useState(null);
  const [q, setQ] = useState('');
  const [rol, setRol] = useState('');
  const [page, setPage] = useState(1);
  const [modal, setModal] = useState({ open: false, item: null });
  const [f, setF] = useState(blank);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [del, setDel] = useState(null);
  const dq = useDebounce(q);

  const load = useCallback(() => {
    api.get('/users', { params: { q: dq, rol, page, limit: 10 } }).then((r) => setRes(r.data)).catch((e) => toast.error(errMsg(e)));
  }, [dq, rol, page]);

  useEffect(load, [load]);
  useEffect(() => setPage(1), [dq, rol]);

  const openModal = (item = null) => {
    setError('');
    setF(item ? { ...blank, ...item, password: '' } : blank);
    setModal({ open: true, item });
  };
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const editing = !!modal.item;

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const payload = { ...f };
      if (editing && !payload.password) delete payload.password;
      if (editing) await api.put(`/users/${modal.item._id}`, payload);
      else await api.post('/users', payload);
      toast.success(editing ? 'Usuario actualizado' : 'Usuario creado');
      setModal({ open: false, item: null });
      load();
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    try {
      await api.delete(`/users/${del._id}`);
      toast.success('Usuario eliminado');
      setDel(null);
      load();
    } catch (e) {
      toast.error(errMsg(e));
      setDel(null);
    }
  };

  return (
    <>
      <PageHeader title="Usuarios" subtitle="Personal con acceso al sistema">
        <button className="btn btn-primary" onClick={() => openModal()}><Plus size={17} /> Nuevo usuario</button>
      </PageHeader>

      <div className="card">
        <div className="toolbar">
          <SearchInput value={q} onChange={setQ} placeholder="Buscar por nombre o correo..." />
          <select value={rol} onChange={(e) => setRol(e.target.value)}>
            <option value="">Todos los roles</option>
            {Object.entries(ROLES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </div>

        {!res ? <Loader /> : res.data.length === 0 ? <Empty /> : (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Usuario</th><th>Rol</th><th>Especialidad</th><th>Estado</th><th>Último acceso</th><th /></tr></thead>
              <tbody>
                {res.data.map((u) => (
                  <tr key={u._id}>
                    <td>
                      <div className="cell-user">
                        <Avatar name={u.nombre} />
                        <div><strong>{u.nombre}</strong><small className="muted block">{u.email}</small></div>
                      </div>
                    </td>
                    <td><Badge cls={rolCls[u.rol]}>{ROLES[u.rol]}</Badge></td>
                    <td>{u.especialidad || '—'} {u.cmp && <small className="muted">({u.cmp})</small>}</td>
                    <td><Badge cls={u.activo ? 'badge-green' : 'badge-gray'}>{u.activo ? 'Activo' : 'Inactivo'}</Badge></td>
                    <td>{fmtDateTime(u.ultimoAcceso)}</td>
                    <td>
                      <div className="actions">
                        <button className="icon-btn" onClick={() => openModal(u)}><Pencil size={17} /></button>
                        {u._id !== me._id && <button className="icon-btn danger" onClick={() => setDel(u)}><Trash2 size={17} /></button>}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination pagination={res?.pagination} onChange={setPage} />
      </div>

      <Modal
        open={modal.open}
        onClose={() => setModal({ open: false, item: null })}
        title={editing ? 'Editar usuario' : 'Nuevo usuario'}
        footer={
          <>
            <button className="btn btn-ghost" onClick={() => setModal({ open: false, item: null })}>Cancelar</button>
            <button form="user-form" className="btn btn-primary" disabled={saving}>{saving ? 'Guardando...' : 'Guardar'}</button>
          </>
        }
      >
        <form id="user-form" className="form-grid cols-2" onSubmit={submit}>
          {error && <div className="alert alert-error span-all">{error}</div>}
          <Field label="Nombre completo" required className="span-all"><input value={f.nombre} onChange={set('nombre')} required /></Field>
          <Field label="Correo electrónico" required><input type="email" value={f.email} onChange={set('email')} required /></Field>
          <Field label={editing ? 'Nueva contraseña' : 'Contraseña'} required={!editing} hint={editing ? 'Déjala vacía para no cambiarla' : 'Mínimo 8 caracteres'}>
            <input type="password" value={f.password} onChange={set('password')} required={!editing} minLength={8} autoComplete="new-password" />
          </Field>
          <Field label="Rol" required>
            <select value={f.rol} onChange={set('rol')}>{Object.entries(ROLES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
          </Field>
          <Field label="Especialidad"><input value={f.especialidad} onChange={set('especialidad')} /></Field>
          <Field label="N° de colegiatura"><input value={f.cmp} onChange={set('cmp')} placeholder="CMP / CEP" /></Field>
          <label className="switch span-all">
            <input type="checkbox" checked={f.activo} onChange={(e) => setF({ ...f, activo: e.target.checked })} />
            <span className="slider" /> Cuenta activa
          </label>
        </form>
      </Modal>

      <ConfirmDialog open={!!del} title="Eliminar usuario" message={del && `¿Eliminar a ${del.nombre}? Perderá el acceso al sistema.`} onConfirm={remove} onCancel={() => setDel(null)} />
    </>
  );
}
