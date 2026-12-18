import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Plus, Eye, Pencil, Trash2 } from 'lucide-react';
import api, { errMsg } from '../api/client.js';
import { useAuth, useToast } from '../context/AppContext.jsx';
import { Loader, PageHeader, Empty, Pagination, SearchInput, Avatar, Badge, ConfirmDialog } from '../components/ui.jsx';
import PatientFormModal from '../components/PatientFormModal.jsx';
import { fmtDate, useDebounce } from '../utils/format.js';

const seguroCls = { SIS: 'badge-green', EsSalud: 'badge-blue', Particular: 'badge-purple', Ninguno: 'badge-gray' };

export default function Patients() {
  const { can } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const [res, setRes] = useState(null);
  const [q, setQ] = useState('');
  const [seguro, setSeguro] = useState('');
  const [page, setPage] = useState(1);
  const [modal, setModal] = useState({ open: false, item: null });
  const [del, setDel] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const dq = useDebounce(q);

  const load = useCallback(() => {
    api
      .get('/patients', { params: { q: dq, seguro, page, limit: 10 } })
      .then((r) => setRes(r.data))
      .catch((e) => toast.error(errMsg(e)));
  }, [dq, seguro, page]);

  useEffect(load, [load]);
  useEffect(() => setPage(1), [dq, seguro]);

  // /app/pacientes?nuevo=1 abre el formulario directamente
  useEffect(() => {
    if (params.get('nuevo')) {
      setModal({ open: true, item: null });
      setParams({}, { replace: true });
    }
  }, [params]);

  const confirmDelete = async () => {
    setDeleting(true);
    try {
      await api.delete(`/patients/${del._id}`);
      toast.success('Paciente eliminado');
      setDel(null);
      load();
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <PageHeader title="Pacientes" subtitle="Padrón de pacientes del establecimiento">
        <button className="btn btn-primary" onClick={() => setModal({ open: true, item: null })}><Plus size={17} /> Nuevo paciente</button>
      </PageHeader>

      <div className="card">
        <div className="toolbar">
          <SearchInput value={q} onChange={setQ} placeholder="Buscar por DNI, nombre o N° de historia..." />
          <select value={seguro} onChange={(e) => setSeguro(e.target.value)}>
            <option value="">Todos los seguros</option>
            {['SIS', 'EsSalud', 'Particular', 'Ninguno'].map((s) => <option key={s}>{s}</option>)}
          </select>
        </div>

        {!res ? (
          <Loader />
        ) : res.data.length === 0 ? (
          <Empty title="No hay pacientes" text="Registra tu primer paciente o cambia los filtros de búsqueda." />
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>Paciente</th><th>N° Historia</th><th>DNI</th><th>Edad</th><th>Seguro</th><th>Teléfono</th><th>Registro</th><th /></tr>
              </thead>
              <tbody>
                {res.data.map((p) => (
                  <tr key={p._id} className="clickable" onClick={() => navigate(`/app/pacientes/${p._id}`)}>
                    <td>
                      <div className="cell-user">
                        <Avatar name={`${p.nombres} ${p.apellidos}`} />
                        <div>
                          <strong>{p.apellidos}, {p.nombres}</strong>
                          <small className="muted">{p.sexo === 'F' ? 'Femenino' : 'Masculino'}{!p.activo && ' · Inactivo'}</small>
                        </div>
                      </div>
                    </td>
                    <td><code>{p.numeroHC}</code></td>
                    <td>{p.dni}</td>
                    <td>{p.edad} años</td>
                    <td><Badge cls={seguroCls[p.seguro]}>{p.seguro}</Badge></td>
                    <td>{p.telefono || '—'}</td>
                    <td>{fmtDate(p.createdAt)}</td>
                    <td onClick={(e) => e.stopPropagation()}>
                      <div className="actions">
                        <button className="icon-btn" title="Ver historia" onClick={() => navigate(`/app/pacientes/${p._id}`)}><Eye size={18} /></button>
                        <button className="icon-btn" title="Editar" onClick={() => setModal({ open: true, item: p })}><Pencil size={17} /></button>
                        {can('admin') && <button className="icon-btn danger" title="Eliminar" onClick={() => setDel(p)}><Trash2 size={17} /></button>}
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

      <PatientFormModal open={modal.open} patient={modal.item} onClose={() => setModal({ open: false, item: null })} onSaved={load} />
      <ConfirmDialog
        open={!!del}
        title="Eliminar paciente"
        message={del && `¿Seguro que deseas eliminar a ${del.nombres} ${del.apellidos}? Se borrarán también todas sus consultas y citas. Esta acción no se puede deshacer.`}
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setDel(null)}
      />
    </>
  );
}
