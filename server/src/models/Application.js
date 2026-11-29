import mongoose from 'mongoose';

export const APPLICATION_STATUSES = Object.freeze([
  'SAVED',
  'APPLIED',
  'SHORTLISTED',
  'ASSESSMENT',
  'ASSESSMENT_COMPLETED',
  'INTERVIEW',
  'OFFER_RECEIVED',
  'REJECTED',
  'ON_HOLD',
  'WITHDRAWN',
]);

export const TERMINAL_STATUSES = new Set(['REJECTED', 'WITHDRAWN']);

const interviewRoundSchema = new mongoose.Schema(
  {
    roundName: { type: String, required: true, trim: true },
    scheduledAt: { type: Date, default: null },
    status: {
      type: String,
      enum: ['SCHEDULED', 'COMPLETED', 'PASSED', 'FAILED', 'CANCELLED'],
      default: 'SCHEDULED',
    },
    notes: { type: String, trim: true, default: '' },
  },
  { _id: true }
);

const applicationSchema = new mongoose.Schema(
  {
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    institutionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Institution',
      default: null,
      index: true,
    },
    jobId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Job',
      default: null,
    },
    company: {
      type: String,
      required: true,
      trim: true,
    },
    role: {
      type: String,
      required: true,
      trim: true,
    },
    originalJobUrl: {
      type: String,
      trim: true,
      default: '',
    },
    sourcePlatform: {
      type: String,
      trim: true,
      default: 'Manual Entry',
    },
    appliedDate: {
      type: Date,
      default: null,
    },
    resumeVersion: {
      type: String,
      trim: true,
      default: 'v1.0',
    },
    status: {
      type: String,
      enum: APPLICATION_STATUSES,
      default: 'SAVED',
    },
    isActiveApplication: {
      type: Boolean,
      default: true,
    },
    salaryPackage: {
      type: String,
      trim: true,
      default: '',
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 2000,
      default: '',
    },
    nextFollowUpDate: {
      type: Date,
      default: null,
    },
    interviewRounds: {
      type: [interviewRoundSchema],
      default: [],
    },
    rejectionReason: {
      type: String,
      trim: true,
      default: '',
    },
    offerDetails: {
      ctc: { type: String, trim: true, default: '' },
      joiningDate: { type: Date, default: null },
      location: { type: String, trim: true, default: '' },
      notes: { type: String, trim: true, default: '' },
    },
    finalResult: {
      type: String,
      trim: true,
      default: '',
    },
  },
  { timestamps: true }
);

applicationSchema.index({ studentId: 1, status: 1, updatedAt: -1 });
applicationSchema.index({ studentId: 1, jobId: 1, isActiveApplication: 1 });

applicationSchema.pre('save', function syncActiveFlag(next) {
  this.isActiveApplication = !TERMINAL_STATUSES.has(this.status);
  if (this.status === 'APPLIED' && !this.appliedDate) {
    this.appliedDate = new Date();
  }
  next();
});

const Application = mongoose.model('Application', applicationSchema);
export default Application;
