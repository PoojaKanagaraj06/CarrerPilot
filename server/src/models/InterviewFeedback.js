import mongoose from 'mongoose';

const interviewFeedbackSchema = new mongoose.Schema(
  {
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    interviewId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Interview',
      default: null,
      index: true,
    },
    detectedTopics: {
      type: [String],
      default: [],
    },
    repeatedWeaknesses: {
      type: [String],
      default: [],
    },
    strengths: {
      type: [String],
      default: [],
    },
    recommendations: {
      type: [String],
      default: [],
    },
    source: {
      type: String,
      enum: ['RULE_BASED', 'GEMINI_AI'],
      default: 'RULE_BASED',
    },
    structuredSummary: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  { timestamps: true }
);

const InterviewFeedback = mongoose.model('InterviewFeedback', interviewFeedbackSchema);
export default InterviewFeedback;
