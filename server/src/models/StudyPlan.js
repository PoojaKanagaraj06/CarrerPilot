import mongoose from 'mongoose';

const studyPlanSchema = new mongoose.Schema(
  {
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    targetRole: {
      type: String,
      trim: true,
      default: 'Software Developer',
    },
    focusTopics: {
      type: [String],
      default: [],
    },
    source: {
      type: String,
      enum: ['RULE_BASED', 'GEMINI_AI'],
      default: 'RULE_BASED',
    },
    evidenceSummary: {
      type: String,
      default: '',
    },
    dailyTasks: {
      type: [
        {
          day: String,
          topic: String,
          task: String,
          durationMinutes: Number,
          completed: { type: Boolean, default: false },
        },
      ],
      default: [],
    },
    practiceQuestions: {
      type: [
        {
          topic: String,
          question: String,
          difficulty: String,
        },
      ],
      default: [],
    },
  },
  { timestamps: true }
);

const StudyPlan = mongoose.model('StudyPlan', studyPlanSchema);
export default StudyPlan;
