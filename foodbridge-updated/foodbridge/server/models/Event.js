import mongoose, { Schema } from 'mongoose';
import { addressSchema, pointSchema } from './shared.js';

const eventSchema = new Schema(
  {
    host: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    name: { type: String, required: true, trim: true, maxlength: 100 },
    type: { type: String, enum: ['wedding', 'milad', 'iftar', 'corporate', 'other'], default: 'wedding' },
    venue: { type: String, required: true, trim: true, maxlength: 120 },
    address: { type: addressSchema, required: true },
    location: { type: pointSchema, required: true },
    startsAt: { type: Date, required: true },
    expectedEnd: { type: Date, required: true },
    guests: { type: Number, min: 1 },
    volunteers: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    status: { type: String, enum: ['upcoming', 'converted', 'cancelled'], default: 'upcoming' },
    donation: { type: Schema.Types.ObjectId, ref: 'Donation' },
  },
  { timestamps: true },
);

eventSchema.index({ status: 1, expectedEnd: 1 });
eventSchema.set('toJSON', { versionKey: false });

export default mongoose.models.Event ?? mongoose.model('Event', eventSchema);
