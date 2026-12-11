import { Item } from '../models/Item.js';
import { Loan } from '../models/Loan.js';
import { ApiError } from '../utils/ApiError.js';

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export async function listItems(req, res) {
  const { search, category, status, mine, page, limit } = req.validQuery;
  const filter = {};
  if (category) filter.category = category;
  if (status) filter.status = status;
  if (mine === 'true') filter.owner = req.user._id;
  if (search) {
    // regex instead of $text so partial words ("harr" -> "Harry Potter") still match
    const rx = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ title: rx }, { description: rx }];
  }

  const [items, total] = await Promise.all([
    Item.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('owner', 'name email')
      .populate({ path: 'currentLoan', select: 'dueDate borrower', populate: { path: 'borrower', select: 'name' } }),
    Item.countDocuments(filter),
  ]);

  res.json({ items, page, limit, total, pages: Math.ceil(total / limit) || 1 });
}

export async function getItem(req, res) {
  const item = await Item.findById(req.params.id)
    .populate('owner', 'name email')
    .populate({ path: 'currentLoan', populate: { path: 'borrower', select: 'name email' } });
  if (!item) throw ApiError.notFound('Item not found');
  res.json({ item });
}

export async function createItem(req, res) {
  const item = await Item.create({ ...req.body, owner: req.user._id });
  res.status(201).json({ item });
}

async function findOwnedItem(id, user) {
  const item = await Item.findById(id);
  if (!item) throw ApiError.notFound('Item not found');
  if (!item.owner.equals(user._id)) throw ApiError.forbidden('Only the owner can modify this item');
  return item;
}

export async function updateItem(req, res) {
  const item = await findOwnedItem(req.params.id, req.user);
  item.set(req.body);
  await item.save();
  res.json({ item });
}

export async function deleteItem(req, res) {
  const item = await findOwnedItem(req.params.id, req.user);
  if (item.status === 'borrowed') {
    throw ApiError.conflict('Item is currently lent out; mark it returned before deleting');
  }
  await Promise.all([item.deleteOne(), Loan.deleteMany({ item: item._id })]);
  res.status(204).end();
}

export async function itemHistory(req, res) {
  const exists = await Item.exists({ _id: req.params.id });
  if (!exists) throw ApiError.notFound('Item not found');

  const loans = await Loan.find({ item: req.params.id })
    .sort({ borrowedAt: -1 })
    .populate('borrower', 'name');
  res.json({ loans });
}
