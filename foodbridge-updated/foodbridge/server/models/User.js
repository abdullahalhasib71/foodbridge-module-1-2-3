import mongoose, { Schema } from 'mongoose';
import { addressSchema, pointSchema } from './shared.js';

export const ROLES = ['donor', 'partner', 'volunteer', 'operator', 'admin'];

const userSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    phone: { type: String, required: true, unique: true, trim: true },
    email: { type: String, trim: true, lowercase: true, unique: true, sparse: true },
    password: { type: String, required: true, select: false },
    role: { type: String, enum: ROLES, required: true },
    status: { type: String, enum: ['pending', 'verified', 'suspended'], default: 'pending' },
    orgName: { type: String, trim: true, maxlength: 120 },
    capacity: { type: Number, default: 50, min: 1 }, // servings per day an organization can handle
    address: addressSchema,
    location: pointSchema,
    accepted: { type: Number, default: 0 },
    completed: { type: Number, default: 0 },
  },
  { timestamps: true },
);

userSchema.index({ location: '2dsphere' });

userSchema.set('toJSON', {
  versionKey: false,
  transform: (_doc, ret) => {
    delete ret.password;
    return ret;
  },
});

export default mongoose.models.User ?? mongoose.model('User', userSchema);
