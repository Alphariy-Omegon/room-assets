import { seedDatabase } from './seed.js';

try {
  await seedDatabase();
} catch (error) {
  console.error('Database initialization failed.', error);
  process.exitCode = 1;
}
