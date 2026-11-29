import mongoose from 'mongoose';
import { DEFAULT_DEPARTMENTS, DEFAULT_GRADUATION_BATCHES } from '../utils/constants.js';

const institutionSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Institution name is required'],
      trim: true,
      minlength: 2,
      maxlength: 160,
    },
    code: {
      type: String,
      required: [true, 'Institution code is required'],
      unique: true,
      uppercase: true,
      trim: true,
      minlength: 2,
      maxlength: 24,
    },
    domain: {
      type: String,
      trim: true,
      lowercase: true,
      default: '',
    },
    inviteCode: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },
    website: {
      type: String,
      trim: true,
      default: '',
    },
    location: {
      type: String,
      trim: true,
      default: '',
    },
    description: {
      type: String,
      trim: true,
      maxlength: 600,
      default: '',
    },
    departments: {
      type: [String],
      default: () => [...DEFAULT_DEPARTMENTS],
    },
    graduationBatches: {
      type: [Number],
      default: () => [...DEFAULT_GRADUATION_BATCHES],
    },
    permissions: {
      allowOfficerSkillView: { type: Boolean, default: true },
      requireStudentConsentForFeedback: { type: Boolean, default: true },
      allowStudentSelfJoin: { type: Boolean, default: true },
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  { timestamps: true }
);

institutionSchema.index({ name: 'text' });

const Institution = mongoose.model('Institution', institutionSchema);
export default Institution;
