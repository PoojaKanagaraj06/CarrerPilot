import mongoose from 'mongoose';
import { SKILL_CATEGORIES } from './Skill.js';

const preparationLogSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    skillId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Skill',
      required: true,
      index: true,
    },
    skillName: {
      type: String,
      required: true,
      trim: true,
    },
    category: {
      type: String,
      enum: SKILL_CATEGORIES,
      required: true,
    },
    date: {
      type: Date,
      default: Date.now,
    },
    durationMinutes: {
      type: Number,
      min: 1,
      max: 720,
      required: true,
    },
    questionsAttempted: {
      type: Number,
      min: 0,
      default: 0,
    },
    correctAnswers: {
      type: Number,
      min: 0,
      default: 0,
    },
    problemsSolved: {
      type: Number,
      min: 0,
      default: 0,
    },
    preparationPercentageAfter: {
      type: Number,
      min: 0,
      max: 100,
      default: null,
    },
    confidenceScoreAfter: {
      type: Number,
      min: 1,
      max: 5,
      default: null,
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 600,
      default: '',
    },
  },
  { timestamps: true }
);

preparationLogSchema.index({ userId: 1, date: -1 });

const PreparationLog = mongoose.model('PreparationLog', preparationLogSchema);
export default PreparationLog;
