import mongoose from 'mongoose';

const recruitmentDriveSchema = new mongoose.Schema(
  {
    institutionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Institution',
      required: true,
      index: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    companyName: {
      type: String,
      required: true,
      trim: true,
    },
    companyDescription: {
      type: String,
      trim: true,
      maxlength: 1200,
      default: '',
    },
    jobRole: {
      type: String,
      required: true,
      trim: true,
    },
    jobType: {
      type: String,
      enum: ['FULL_TIME', 'INTERNSHIP'],
      default: 'FULL_TIME',
    },
    packageDetails: {
      type: String,
      required: true,
      trim: true,
    },
    location: {
      type: String,
      trim: true,
      default: 'On-site / Hybrid',
    },
    eligibilityCriteria: {
      type: String,
      trim: true,
      default: '',
    },
    minCgpa: {
      type: Number,
      min: 0,
      max: 10,
      default: 0,
    },
    maxBacklogsAllowed: {
      type: Number,
      min: 0,
      default: 0,
    },
    eligibleDepartments: {
      type: [String],
      default: [],
    },
    eligibleBatches: {
      type: [Number],
      default: [],
    },
    registrationDeadline: {
      type: Date,
      required: true,
    },
    driveDate: {
      type: Date,
      required: true,
    },
    status: {
      type: String,
      enum: ['UPCOMING', 'OPEN', 'CLOSED', 'COMPLETED', 'ARCHIVED'],
      default: 'OPEN',
    },
    isArchived: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

recruitmentDriveSchema.index({ institutionId: 1, status: 1, driveDate: 1 });

const RecruitmentDrive = mongoose.model('RecruitmentDrive', recruitmentDriveSchema);
export default RecruitmentDrive;
