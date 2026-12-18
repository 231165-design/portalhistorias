import { useEffect, useState } from 'react';
import api, { errMsg } from '../api/client.js';
import { useToast } from '../context/AppContext.jsx';
import { Loader, PageHeader, Empty, Pagination, Badge } from '../components/ui.jsx';
import { fmtDateTime } from '../utils/format.js';

const cls = { login: 'badge-blue', crear: 'badge-green', editar: 'badge-amber', eliminar: 'badge-red' };

export default function Audit() {
  const toast = useToast();
  const [res, setRes] = useState(null);
  const [accion, setAccion] = useState('');
  const [page, setPage] = useState(1);

  useEffect(() => {
    api.get('/audit', { params: { accion, page, limit: 15 } }).then((r) => setRes(r.data)).catch((e) => toast.error(errMsg(e)));
  }, [accion, page]);

  return (
    <>
      <PageHeader title="Bitácora de auditoría" subtitle="Registro de las acciones realizadas en el sistema" />
      <div className="card">
        <div className="toolbar">
          <select value={accion} onChange={(e) => { setAccion(e.target.value); setPage(1); }}>
            <option value="">Todas las acciones</option>
            {Object.keys(cls).map((a) => <option key={a} value={a}>{a}</option>)}
          </select>
        </div>
        {!res ? <Loader /> : res.data.length === 0 ? <Empty /> : (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Fecha</th><th>Usuario</th><th>Acción</th><th>Entidad</th><th>Detalle</th><th>IP</th></tr></thead>
              <tbody>
                {res.data.map((a) => (
                  <tr key={a._id}>
                    <td>{fmtDateTime(a.createdAt)}</td>
                    <td>{a.usuarioNombre || '—'}</td>
                    <td><Badge cls={cls[a.accion]}>{a.accion}</Badge></td>
                    <td>{a.entidad}</td>
                    <td>{a.detalle}</td>
                    <td><code>{a.ip}</code></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination pagination={res?.pagination} onChange={setPage} />
      </div>
    </>
  );
}
