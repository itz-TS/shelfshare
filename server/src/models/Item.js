import mongoose from 'mongoose';

export const CATEGORIES = ['book', 'electronics', 'tool', 'sports', 'kitchen', 'other'];
export const CONDITIONS = ['new', 'good', 'fair', 'worn'];

const itemSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 100 },
    description: { type: String, trim: true, maxlength: 1000, default: '' },
    category: { type: String, enum: CATEGORIES, default: 'other' },
    condition: { type: String, enum: CONDITIONS, default: 'good' },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    status: { type: String, enum: ['available', 'borrowed'], default: 'available', index: true },
    currentLoan: { type: mongoose.Schema.Types.ObjectId, ref: 'Loan', default: null },
  },
  { timestamps: true }
);

// Powers the search box on the items page.
itemSchema.index({ title: 'text', description: 'text' });

itemSchema.set('toJSON', { versionKey: false });

export const Item = mongoose.model('Item', itemSchema);
