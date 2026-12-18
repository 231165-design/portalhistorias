import User from '../models/User.js';
import { asyncHandler, ApiError, audit, pick, getPagination, buildPagination } from '../utils/helpers.js';

const FIELDS = ['nombre', 'email', 'rol', 'especialidad', 'cmp', 'activo'];

export const listDoctors = asyncHandler(async (_req, res) => {
  const data = await User.find({ rol: 'medico', activo: true, _sort: 'nombre' });
  res.json(
    data.map((u) => ({
      _id: u._id,
      nombre: u.nombre,
      especialidad: u.especialidad,
    }))
  );
});

export const listUsers = asyncHandler(async (req, res) => {
  const { q, rol } = req.query;
  const { page, limit, skip } = getPagination(req.query);

  const filter = {};
  if (rol) filter.rol = rol;
  if (q) filter.q = q.trim();

  const [data, total] = await Promise.all([
    User.find(filter, { limit, skip }),
    User.countDocuments(filter),
  ]);

  const safeData = data.map(({ password: _pw, ...u }) => u);
  res.json({ data: safeData, pagination: buildPagination(page, limit, total) });
});

export const createUser = asyncHandler(async (req, res) => {
  const { nombre, email, password, rol } = req.body;
  if (!nombre || !email || !password) {
    throw new ApiError(400, 'Nombre, correo y contraseña son obligatorios');
  }
  if (password.length < 8) {
    throw new ApiError(400, 'La contraseña debe tener al menos 8 caracteres');
  }

  const exists = await User.findOne({ email: String(email).toLowerCase().trim() });
  if (exists) throw new ApiError(400, 'El correo ya está registrado');

  const user = await User.create({
    ...pick(req.body, FIELDS),
    email: String(email).toLowerCase().trim(),
    password,
    rol: rol || 'recepcion',
  });

  audit(req, 'crear', 'Usuario', user._id, `${user.nombre} (${user.rol})`);
  const { password: _pw, ...safe } = user;
  res.status(201).json(safe);
});

export const updateUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw new ApiError(404, 'Usuario no encontrado');

  const data = pick(req.body, FIELDS);
  if (data.email) data.email = String(data.email).toLowerCase().trim();

  if (String(user._id) === String(req.user._id)) {
    if (data.activo === false) {
      throw new ApiError(400, 'No puedes desactivar tu propia cuenta');
    }
    if (data.rol && data.rol !== 'admin') {
      throw new ApiError(400, 'No puedes quitarte el rol de administrador');
    }
  }

  if (req.body.password) {
    if (req.body.password.length < 8) {
      throw new ApiError(400, 'La contraseña debe tener al menos 8 caracteres');
    }
    data.password = req.body.password;
  }

  const updated = await User.update(user._id, data);
  audit(req, 'editar', 'Usuario', updated._id, `${updated.nombre} (${updated.rol})`);
  const { password: _pw, ...safe } = updated;
  res.json(safe);
});

export const deleteUser = asyncHandler(async (req, res) => {
  if (req.params.id === String(req.user._id)) {
    throw new ApiError(400, 'No puedes eliminar tu propia cuenta');
  }
  const user = await User.findById(req.params.id);
  if (!user) throw new ApiError(404, 'Usuario no encontrado');

  await User.delete(user._id);
  audit(req, 'eliminar', 'Usuario', user._id, `${user.nombre} (${user.rol})`);
  res.json({ message: 'Usuario eliminado' });
});