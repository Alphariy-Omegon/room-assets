import { seedDatabase } from '../src/seed.js'

seedDatabase().catch(error => {
  console.error('Database seed failed:', error)
  process.exitCode = 1
})
