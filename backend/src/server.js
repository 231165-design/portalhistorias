import 'dotenv/config';
import app from './app.js';
import { connectDB } from './config/db.js';

const PORT = process.env.PORT || 4000;

if (!process.env.JWT_SECRET) {
  console.error('❌ Falta JWT_SECRET en el archivo .env');
  process.exit(1);
}

connectDB().then(() => {
  app.listen(PORT, () => console.log(`🚀 API lista en http://localhost:${PORT}/api`));
});
