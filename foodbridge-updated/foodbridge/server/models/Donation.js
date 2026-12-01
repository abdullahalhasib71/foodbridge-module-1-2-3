import mongoose, { Schema } from 'mongoose';
import { CATEGORIES, addressSchema, pointSchema } from './shared.js';

export const STATUSES = ['available', 'claimed', 'assigned', 'picked_up', 'delivered', 'expired', 'cancelled'];

const historySchema = new Schema(
  {
    status: { type: String, enum: STATUSES, required: true },
    by: { type: Schema.Types.ObjectId, ref: 'User' },
    note: String,
    at: { type: Date, default: Date.now },
  },
  { _id: false },
);

const donationSchema = new Schema(
  {
    donor: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    onBehalf: { name: String, phone: String }, // filled when a hotline operator posts for a caller
    event: { type: Schema.Types.ObjectId, ref: 'Event' },
    title: { type: String, required: true, trim: true, maxlength: 100 },
    category: { type: String, enum: CATEGORIES, required: true },
    servings: { type: Number, required: true, min: 1 },
    foodType: { type: String, enum: ['veg', 'nonveg', 'mixed'], default: 'mixed' },
    notes: { type: String, trim: true, maxlength: 500 },
    imageUrl: String,
    address: { type: addressSchema, required: true },
    location: { type: pointSchema, required: true },
    cookedAt: { type: Date, required: true },
    safeUntil: { type: Date, required: true },
    checklist: [String],
    status: { type: String, enum: STATUSES, default: 'available' },
    claimedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    volunteer: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    hotspot: { type: Schema.Types.ObjectId, ref: 'Hotspot', default: null },
    pickupCode: { type: String, select: false },
    pickedUpAt: Date,
    deliveredAt: Date,
    history: [historySchema],
  },
  { timestamps: true },
);

donationSchema.index({ location: '2dsphere' });
donationSchema.index({ status: 1, safeUntil: 1 });
donationSchema.index({ donor: 1, createdAt: -1 });

donationSchema.set('toJSON', { versionKey: false });

export default mongoose.models.Donation ?? mongoose.model('Donation', donationSchema);
