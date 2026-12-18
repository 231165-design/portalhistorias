import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Pencil, Trash2, Eye } from 'lucide-react';
import api, { errMsg } from '../api/client.js';
import { useAuth, useToast } from '../context/AppContext.jsx';
import { Loader, PageHeader, Empty, Pagination, SearchInput, Badge, ConfirmDialog } from '../components/ui.jsx';
import ConsultationFormModal from '../components/ConsultationFormModal.jsx';
import { fmtDateTime, useDebounce } from '../utils/format.js';

export default function Consultations() {
  const { can } = useAuth();
  const toast = useToast();
  const [res, setRes] = useState(null);
  const [q, setQ] = useState('');
  const [desde, setDesde] = useState('');
  const [hasta, setHasta] = useState('');
  const [page, setPage] = useState(1);
  const [modal, setModal] = useState({ open: false, item: null });
  const [del, setDel] = useState(null);
  const dq = useDebounce(q);

  const load = useCallback(() => {
    api.get('/consultations', { params: { q: dq, desde, hasta, page, limit: 10 } })
      .then((r) => setRes(r.data))
      .catch((e) => toast.error(errMsg(e)));
  }, [dq, desde, hasta, page]);

  useEffect(load, [load]);
  useEffect(() => setPage(1), [dq, desde, hasta]);

  const remove = async () => {
    try {
      await api.delete(`/consultations/${del._id}`);
      toast.success('Consulta eliminada');
      setDel(null);
      load();
    } catch (e) {
      toast.error(errMsg(e));
    }
  };

  return (
    <>
      <PageHeader title="Consultas" subtitle="Registro general de atenciones médicas">
        {can('admin', 'medico') && <button className="btn btn-primary" onClick={() => setModal({ open: true, item: null })}><Plus size={17} /> Nueva consulta</button>}
      </PageHeader>

      <div className="card">
        <div className="toolbar">
          <SearchInput value={q} onChange={setQ} placeholder="Buscar por motivo o diagnóstico (nombre o CIE-10)..." />
          <input type="date" value={desde} onChange={(e) => setDesde(e.target.value)} title="Desde" />
          <input type="date" value={hasta} onChange={(e) => setHasta(e.target.value)} title="Hasta" />
        </div>

        {!res ? <Loader /> : res.data.length === 0 ? (
          <Empty title="Sin consultas" text="No se encontraron consultas con esos filtros." />
        ) : (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Fecha</th><th>Paciente</th><th>Motivo</th><th>Diagnóstico</th><th>Médico</th><th /></tr></thead>
              <tbody>
                {res.data.map((c) => (
                  <tr key={c._id}>
                    <td>{fmtDateTime(c.fecha)}</td>
                    <td>
                      <strong>{c.paciente?.apellidos}, {c.paciente?.nombres}</strong>
                      <small className="muted block">{c.paciente?.numeroHC}</small>
                    </td>
                    <td>{c.motivo}</td>
                    <td>{c.diagnosticos?.slice(0, 2).map((d, i) => <Badge key={i} cls="badge-purple">{d.cie10 || d.descripcion}</Badge>)}</td>
                    <td>{c.medico?.nombre}</td>
                    <td>
                      <div className="actions">
                        <Link className="icon-btn" to={`/app/pacientes/${c.paciente?._id}`} title="Ver historia"><Eye size={18} /></Link>
                        {can('admin', 'medico') && <button className="icon-btn" onClick={() => setModal({ open: true, item: c })}><Pencil size={17} /></button>}
                        {can('admin') && <button className="icon-btn danger" onClick={() => setDel(c)}><Trash2 size={17} /></button>}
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

      <ConsultationFormModal open={modal.open} consultation={modal.item} onClose={() => setModal({ open: false, item: null })} onSaved={load} />
      <ConfirmDialog open={!!del} title="Eliminar consulta" message="¿Eliminar esta consulta de la historia clínica? No se puede deshacer." onConfirm={remove} onCancel={() => setDel(null)} />
    </>
  );
}
