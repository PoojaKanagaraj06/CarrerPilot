import mongoose from 'mongoose';

const jobSourceSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    adapterKey: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    type: {
      type: String,
      enum: ['DEMO_CATALOG', 'OFFICIAL_API', 'PARTNER_FEED', 'MANUAL'],
      required: true,
    },
    baseUrl: {
      type: String,
      trim: true,
      default: '',
    },
    attributionText: {
      type: String,
      trim: true,
      default: '',
    },
    requiresCredentials: {
      type: Boolean,
      default: false,
    },
    isConfigured: {
      type: Boolean,
      default: true,
    },
    isEnabled: {
      type: Boolean,
      default: true,
    },
    lastSyncedAt: {
      type: Date,
      default: null,
    },
    lastSyncCount: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

const JobSource = mongoose.model('JobSource', jobSourceSchema);
export default JobSource;
