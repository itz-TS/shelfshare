import mongoose from 'mongoose';

const loanSchema = new mongoose.Schema(
  {
    item: { type: mongoose.Schema.Types.ObjectId, ref: 'Item', required: true, index: true },
    borrower: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    borrowedAt: { type: Date, default: Date.now },
    dueDate: { type: Date, required: true },
    returnedAt: { type: Date, default: null },
    note: { type: String, trim: true, maxlength: 300, default: '' },
  },
  { timestamps: true, toJSON: { virtuals: true, versionKey: false } }
);

loanSchema.virtual('isOverdue').get(function isOverdue() {
  return !this.returnedAt && this.dueDate < new Date();
});

export const Loan = mongoose.model('Loan', loanSchema);
