import mongoose, { Schema } from 'mongoose';
import { pointSchema } from './shared.js';

const hotspotSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    type: { type: String, enum: ['station', 'terminal', 'slum', 'shelter', 'street', 'other'], default: 'other' },
    district: { type: String, trim: true },
    people: { type: Number, min: 1, default: 50 },
    location: { type: pointSchema, required: true },
    addedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    lastServedAt: Date,
  },
  { timestamps: true },
);

hotspotSchema.index({ location: '2dsphere' });
hotspotSchema.set('toJSON', { versionKey: false });

export default mongoose.models.Hotspot ?? mongoose.model('Hotspot', hotspotSchema);
