import mongoose, { Schema } from 'mongoose';

const expenseSchema = new Schema(
  {
    donation: { type: Schema.Types.ObjectId, ref: 'Donation', required: true },
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    amount: { type: Number, required: true, min: 1 },
    mode: { type: String, enum: ['rickshaw', 'cng', 'bus', 'bike', 'other'], default: 'rickshaw' },
    note: { type: String, trim: true, maxlength: 200 },
    status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
  },
  { timestamps: true },
);

expenseSchema.index({ donation: 1, user: 1 }, { unique: true });
expenseSchema.set('toJSON', { versionKey: false });

export default mongoose.models.Expense ?? mongoose.model('Expense', expenseSchema);
