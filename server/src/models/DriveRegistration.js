import mongoose from 'mongoose';

const driveRegistrationSchema = new mongoose.Schema(
  {
    institutionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Institution',
      required: true,
      index: true,
    },
    driveId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'RecruitmentDrive',
      required: true,
      index: true,
    },
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: ['REGISTERED', 'SHORTLISTED', 'SELECTED', 'REJECTED', 'WITHDRAWN'],
      default: 'REGISTERED',
    },
    eligibilitySnapshot: {
      eligible: { type: Boolean, default: true },
      cgpaAtRegistration: { type: Number, default: null },
      backlogsAtRegistration: { type: Number, default: 0 },
      department: { type: String, default: '' },
      graduationYear: { type: Number, default: null },
      reasons: { type: [String], default: [] },
    },
    registeredAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

driveRegistrationSchema.index({ driveId: 1, studentId: 1 }, { unique: true });

const DriveRegistration = mongoose.model('DriveRegistration', driveRegistrationSchema);
export default DriveRegistration;
