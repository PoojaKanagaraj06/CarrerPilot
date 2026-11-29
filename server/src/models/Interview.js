import mongoose from 'mongoose';

const interviewSchema = new mongoose.Schema(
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
    applicationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Application',
      required: true,
      index: true,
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
    interviewRound: {
      type: String,
      required: true,
      trim: true,
    },
    interviewDate: {
      type: Date,
      required: true,
    },
    questionsAsked: {
      type: [String],
      default: [],
    },
    questionsAnsweredCorrectly: {
      type: [String],
      default: [],
    },
    questionsAnsweredIncorrectly: {
      type: [String],
      default: [],
    },
    technicalTopics: {
      type: [String],
      default: [],
    },
    codingQuestions: {
      type: [String],
      default: [],
    },
    communicationPerformance: {
      type: Number,
      min: 1,
      max: 5,
      default: 3,
    },
    confidenceLevel: {
      type: Number,
      min: 1,
      max: 5,
      default: 3,
    },
    interviewDifficulty: {
      type: String,
      enum: ['EASY', 'MEDIUM', 'HARD'],
      default: 'MEDIUM',
    },
    result: {
      type: String,
      enum: ['PENDING', 'PASSED', 'FAILED', 'ON_HOLD'],
      default: 'PENDING',
    },
    personalReflections: {
      type: String,
      trim: true,
      maxlength: 2000,
      default: '',
    },
  },
  { timestamps: true }
);

interviewSchema.index({ studentId: 1, interviewDate: -1 });

const Interview = mongoose.model('Interview', interviewSchema);
export default Interview;
