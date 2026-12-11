import { Item } from '../models/Item.js';
import { Loan } from '../models/Loan.js';
import { ApiError } from '../utils/ApiError.js';

export async function borrowItem(req, res) {
  const item = await Item.findById(req.params.id);
  if (!item) throw ApiError.notFound('Item not found');
  if (item.owner.equals(req.user._id)) throw ApiError.badRequest("You can't borrow your own item");

  // Claim the item atomically: the status filter means only one of two
  // concurrent requests can flip it from available -> borrowed.
  const claimed = await Item.findOneAndUpdate(
    { _id: item._id, status: 'available' },
    { status: 'borrowed' },
    { returnDocument: 'after' }
  );
  if (!claimed) throw ApiError.conflict('Item is already borrowed');

  let loan;
  try {
    loan = await Loan.create({
      item: item._id,
      borrower: req.user._id,
      owner: item.owner,
      dueDate: req.body.dueDate,
      note: req.body.note,
    });
    claimed.currentLoan = loan._id;
    await claimed.save();
  } catch (err) {
    // roll back the claim so the item doesn't get stuck as "borrowed"
    await Item.updateOne({ _id: item._id }, { status: 'available', currentLoan: null });
    if (loan) await Loan.deleteOne({ _id: loan._id });
    throw err;
  }

  res.status(201).json({ loan });
}

export async function returnLoan(req, res) {
  const loan = await Loan.findById(req.params.id);
  if (!loan) throw ApiError.notFound('Loan not found');

  const isParty = loan.borrower.equals(req.user._id) || loan.owner.equals(req.user._id);
  if (!isParty) throw ApiError.forbidden('Only the borrower or owner can return this loan');

  const closed = await Loan.findOneAndUpdate(
    { _id: loan._id, returnedAt: null },
    { returnedAt: new Date() },
    { returnDocument: 'after' }
  );
  if (!closed) throw ApiError.conflict('This loan has already been returned');

  await Item.updateOne({ _id: loan.item }, { status: 'available', currentLoan: null });
  res.json({ loan: closed });
}

export async function listLoans(req, res) {
  const { role, active } = req.validQuery;
  const filter = { [role]: req.user._id };
  if (active === 'true') filter.returnedAt = null;
  if (active === 'false') filter.returnedAt = { $ne: null };

  const loans = await Loan.find(filter)
    .sort({ returnedAt: 1, dueDate: 1 })
    .populate('item', 'title category')
    .populate('borrower', 'name')
    .populate('owner', 'name');
  res.json({ loans });
}

export async function stats(req, res) {
  const uid = req.user._id;
  const now = new Date();
  const [myItems, lentOut, borrowing, overdueLoans] = await Promise.all([
    Item.countDocuments({ owner: uid }),
    Loan.countDocuments({ owner: uid, returnedAt: null }),
    Loan.countDocuments({ borrower: uid, returnedAt: null }),
    Loan.find({
      $or: [{ owner: uid }, { borrower: uid }],
      returnedAt: null,
      dueDate: { $lt: now },
    })
      .populate('item', 'title')
      .populate('borrower', 'name')
      .populate('owner', 'name')
      .sort({ dueDate: 1 }),
  ]);

  res.json({ myItems, lentOut, borrowing, overdue: overdueLoans.length, overdueLoans });
}
