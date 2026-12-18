import { useState } from 'react';
import api, { errMsg } from '../api/client.js';
import { useAuth, useToast } from '../context/AppContext.jsx';
import { PageHeader, Field, Avatar, Badge } from '../components/ui.jsx';
import { ROLES } from '../utils/format.js';

export default function Profile() {
  const { user, setUser } = useAuth();
  const toast = useToast();
  const [f, setF] = useState({ nombre: user.nombre, especialidad: user.especialidad || '', cmp: user.cmp || '' });
  const [pw, setPw] = useState({ actual: '', nueva: '', repetir: '' });

  const saveProfile = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.put('/auth/profile', f);
      setUser(data.user);
      toast.success('Perfil actualizado');
    } catch (err) {
      toast.error(errMsg(err));
    }
  };

  const savePw = async (e) => {
    e.preventDefault();
    if (pw.nueva.length < 8) return toast.error('La nueva contraseña debe tener al menos 8 caracteres');
    if (pw.nueva !== pw.repetir) return toast.error('Las contraseñas no coinciden');
    try {
      await api.put('/auth/password', { actual: pw.actual, nueva: pw.nueva });
      toast.success('Contraseña actualizada');
      setPw({ actual: '', nueva: '', repetir: '' });
    } catch (err) {
      toast.error(errMsg(err));
    }
  };

  return (
    <>
      <PageHeader title="Mi perfil" subtitle="Administra tu información y seguridad" />
      <div className="grid-2">
        <form className="card form-grid cols-2" onSubmit={saveProfile}>
          <div className="profile-head span-all">
            <Avatar name={user.nombre} size={64} />
            <div><h3>{user.nombre}</h3><small className="muted">{user.email}</small><br /><Badge cls="badge-blue">{ROLES[user.rol]}</Badge></div>
          </div>
          <Field label="Nombre completo" className="span-all"><input value={f.nombre} onChange={(e) => setF({ ...f, nombre: e.target.value })} required /></Field>
          <Field label="Especialidad"><input value={f.especialidad} onChange={(e) => setF({ ...f, especialidad: e.target.value })} /></Field>
          <Field label="N° de colegiatura"><input value={f.cmp} onChange={(e) => setF({ ...f, cmp: e.target.value })} /></Field>
          <div className="span-all"><button className="btn btn-primary">Guardar cambios</button></div>
        </form>

        <form className="card form-grid" onSubmit={savePw}>
          <h3 className="span-all">Cambiar contraseña</h3>
          <Field label="Contraseña actual"><input type="password" value={pw.actual} onChange={(e) => setPw({ ...pw, actual: e.target.value })} required /></Field>
          <Field label="Nueva contraseña" hint="Mínimo 8 caracteres"><input type="password" value={pw.nueva} onChange={(e) => setPw({ ...pw, nueva: e.target.value })} required /></Field>
          <Field label="Repetir nueva contraseña"><input type="password" value={pw.repetir} onChange={(e) => setPw({ ...pw, repetir: e.target.value })} required /></Field>
          <div><button className="btn btn-primary">Actualizar contraseña</button></div>
        </form>
      </div>
    </>
  );
}
