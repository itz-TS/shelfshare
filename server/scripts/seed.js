// Fills the database with a couple of demo users and items.
// Usage: npm run seed   (WARNING: wipes users, items and loans first)
import { config } from '../src/config/env.js';
import { connectDB, disconnectDB } from '../src/config/db.js';
import { User } from '../src/models/User.js';
import { Item } from '../src/models/Item.js';
import { Loan } from '../src/models/Loan.js';

const day = 86400000;

async function seed() {
  await connectDB(config.mongoUri);
  await Promise.all([User.deleteMany({}), Item.deleteMany({}), Loan.deleteMany({})]);

  const [riya, karan] = await User.create([
    { name: 'Riya Sharma', email: 'riya@demo.dev', password: 'demo1234' },
    { name: 'Karan Mehta', email: 'karan@demo.dev', password: 'demo1234' },
  ]);

  const items = await Item.create([
    { title: 'Atomic Habits', description: 'James Clear, paperback', category: 'book', owner: riya._id },
    { title: 'Bosch cordless drill', description: 'Comes with 2 batteries', category: 'tool', condition: 'fair', owner: riya._id },
    { title: 'USB-C 65W charger', category: 'electronics', owner: riya._id },
    { title: 'Yonex badminton racket', category: 'sports', condition: 'worn', owner: karan._id },
    { title: 'Designing Data-Intensive Applications', description: 'Martin Kleppmann', category: 'book', condition: 'new', owner: karan._id },
    { title: 'Pressure cooker (3L)', category: 'kitchen', owner: karan._id },
  ]);

  // one active loan, one overdue loan, one returned loan
  const loans = await Loan.create([
    { item: items[0]._id, borrower: karan._id, owner: riya._id, dueDate: new Date(Date.now() + 5 * day) },
    { item: items[3]._id, borrower: riya._id, owner: karan._id, borrowedAt: new Date(Date.now() - 10 * day), dueDate: new Date(Date.now() - 2 * day) },
    { item: items[4]._id, borrower: riya._id, owner: karan._id, borrowedAt: new Date(Date.now() - 20 * day), dueDate: new Date(Date.now() - 12 * day), returnedAt: new Date(Date.now() - 13 * day) },
  ]);
  await Item.updateOne({ _id: items[0]._id }, { status: 'borrowed', currentLoan: loans[0]._id });
  await Item.updateOne({ _id: items[3]._id }, { status: 'borrowed', currentLoan: loans[1]._id });

  console.log('Seeded. Log in as riya@demo.dev / demo1234 or karan@demo.dev / demo1234');
  await disconnectDB();
}

seed().catch(async (err) => {
  console.error(err);
  await disconnectDB();
  process.exit(1);
});
