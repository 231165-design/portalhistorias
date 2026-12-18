import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { asyncHandler, ApiError, audit, pick } from '../utils/helpers.js';

const sign = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES || '8h' });

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) throw new ApiError(400, 'Correo y contraseña son obligatorios');

  const user = await User.findOne({ email: String(email).toLowerCase().trim() });
  if (!user) throw new ApiError(401, 'Credenciales incorrectas');

  const ok = await user.matchPassword(password);
  if (!ok) throw new ApiError(401, 'Credenciales incorrectas');
  if (!user.activo) throw new ApiError(403, 'Tu cuenta está desactivada. Contacta al administrador');

  await User.update(user._id, { ultimoAcceso: new Date() });
  req.user = user;
  audit(req, 'login', 'Usuario', user._id, 'Inicio de sesión');

  const { password: _pw, ...safe } = user;
  res.json({ token: sign(user._id), user: safe });
});

export const me = asyncHandler(async (req, res) => {
  const { password: _pw, ...safe } = req.user;
  res.json({ user: safe });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const data = pick(req.body, ['nombre', 'especialidad', 'cmp']);
  const updated = await User.update(req.user._id, data);
  audit(req, 'editar', 'Usuario', updated._id, 'Actualizó su perfil');
  const { password: _pw, ...safe } = updated;
  res.json({ user: safe });
});

export const changePassword = asyncHandler(async (req, res) => {
  const { actual, nueva } = req.body;
  if (!actual || !nueva) throw new ApiError(400, 'Completa ambas contraseñas');
  if (nueva.length < 8) {
    throw new ApiError(400, 'La nueva contraseña debe tener al menos 8 caracteres');
  }

  const user = await User.findById(req.user._id);
  const ok = await user.matchPassword(actual);
  if (!ok) throw new ApiError(400, 'La contraseña actual es incorrecta');

  await User.update(user._id, { password: nueva });
  audit(req, 'editar', 'Usuario', user._id, 'Cambió su contraseña');
  res.json({ message: 'Contraseña actualizada correctamente' });
});