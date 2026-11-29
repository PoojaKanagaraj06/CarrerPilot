import mongoose from 'mongoose';

export const JOB_CATEGORIES = Object.freeze([
  'Software Developer',
  'Full Stack Developer',
  'Java Developer',
  'Data Engineer',
  'Cloud Engineer',
  'DevOps Engineer',
  'Internships',
  'Graduate Trainee',
  'Other technology roles',
]);

export const JOB_TYPES = Object.freeze(['FULL_TIME', 'INTERNSHIP', 'GRADUATE_TRAINEE']);

const jobSchema = new mongoose.Schema(
  {
    company: {
      type: String,
      required: true,
      trim: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      required: true,
      trim: true,
    },
    skillsRequired: {
      type: [String],
      default: [],
    },
    location: {
      type: String,
      trim: true,
      default: 'Remote',
    },
    salaryOrStipend: {
      type: String,
      trim: true,
      default: 'Not disclosed',
    },
    experienceRequirement: {
      type: String,
      trim: true,
      default: '0-1 years',
    },
    eligibilityCriteria: {
      type: String,
      trim: true,
      default: 'B.E./B.Tech or equivalent CS/IT degree',
    },
    minCgpa: {
      type: Number,
      min: 0,
      max: 10,
      default: 0,
    },
    maxBacklogs: {
      type: Number,
      min: 0,
      default: 5,
    },
    applicationDeadline: {
      type: Date,
      default: null,
    },
    jobType: {
      type: String,
      enum: JOB_TYPES,
      default: 'FULL_TIME',
    },
    category: {
      type: String,
      enum: JOB_CATEGORIES,
      default: 'Software Developer',
    },
    originalSource: {
      type: String,
      required: true,
      trim: true,
    },
    sourceAdapter: {
      type: String,
      default: 'demo_catalog',
      trim: true,
    },
    originalApplicationUrl: {
      type: String,
      required: true,
      trim: true,
    },
    dedupeKey: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    isDemo: {
      type: Boolean,
      default: false,
      index: true,
    },
    datePosted: {
      type: Date,
      default: Date.now,
    },
    submittedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    savedBy: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    interestedBy: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  },
  { timestamps: true }
);

jobSchema.index({ category: 1, jobType: 1, datePosted: -1 });
jobSchema.index({ title: 'text', company: 'text', description: 'text' });

const Job = mongoose.model('Job', jobSchema);
export default Job;
