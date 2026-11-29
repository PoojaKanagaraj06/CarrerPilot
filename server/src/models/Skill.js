import mongoose from 'mongoose';

export const SKILL_CATEGORIES = Object.freeze([
  'PROGRAMMING',
  'DATA_STRUCTURES_AND_ALGORITHMS',
  'DATABASE',
  'CORE_COMPUTER_SCIENCE',
  'DEVELOPMENT',
  'CLOUD_AND_DEVOPS',
  'APTITUDE',
  'COMMUNICATION',
  'CUSTOM',
]);

export const DEFAULT_SKILL_CATALOG = [
  { category: 'PROGRAMMING', name: 'Java' },
  { category: 'PROGRAMMING', name: 'Python' },
  { category: 'PROGRAMMING', name: 'C' },
  { category: 'DATA_STRUCTURES_AND_ALGORITHMS', name: 'Arrays' },
  { category: 'DATA_STRUCTURES_AND_ALGORITHMS', name: 'Strings' },
  { category: 'DATA_STRUCTURES_AND_ALGORITHMS', name: 'Linked Lists' },
  { category: 'DATA_STRUCTURES_AND_ALGORITHMS', name: 'Stacks' },
  { category: 'DATA_STRUCTURES_AND_ALGORITHMS', name: 'Queues' },
  { category: 'DATA_STRUCTURES_AND_ALGORITHMS', name: 'Trees' },
  { category: 'DATA_STRUCTURES_AND_ALGORITHMS', name: 'Graphs' },
  { category: 'DATA_STRUCTURES_AND_ALGORITHMS', name: 'Dynamic Programming' },
  { category: 'DATA_STRUCTURES_AND_ALGORITHMS', name: 'Sorting' },
  { category: 'DATA_STRUCTURES_AND_ALGORITHMS', name: 'Searching' },
  { category: 'DATABASE', name: 'SQL' },
  { category: 'DATABASE', name: 'Joins' },
  { category: 'DATABASE', name: 'Subqueries' },
  { category: 'DATABASE', name: 'Normalization' },
  { category: 'DATABASE', name: 'MongoDB' },
  { category: 'CORE_COMPUTER_SCIENCE', name: 'OOP' },
  { category: 'CORE_COMPUTER_SCIENCE', name: 'DBMS' },
  { category: 'CORE_COMPUTER_SCIENCE', name: 'Operating Systems' },
  { category: 'CORE_COMPUTER_SCIENCE', name: 'Computer Networks' },
  { category: 'DEVELOPMENT', name: 'HTML' },
  { category: 'DEVELOPMENT', name: 'CSS' },
  { category: 'DEVELOPMENT', name: 'JavaScript' },
  { category: 'DEVELOPMENT', name: 'React' },
  { category: 'DEVELOPMENT', name: 'Node.js' },
  { category: 'DEVELOPMENT', name: 'Express.js' },
  { category: 'CLOUD_AND_DEVOPS', name: 'AWS' },
  { category: 'CLOUD_AND_DEVOPS', name: 'Azure' },
  { category: 'CLOUD_AND_DEVOPS', name: 'Docker' },
  { category: 'CLOUD_AND_DEVOPS', name: 'Kubernetes' },
  { category: 'CLOUD_AND_DEVOPS', name: 'CI/CD' },
  { category: 'APTITUDE', name: 'Quantitative' },
  { category: 'APTITUDE', name: 'Logical Reasoning' },
  { category: 'APTITUDE', name: 'Verbal Ability' },
  { category: 'COMMUNICATION', name: 'Group Discussion' },
  { category: 'COMMUNICATION', name: 'HR Interviews' },
  { category: 'COMMUNICATION', name: 'Technical Explanation' },
  { category: 'COMMUNICATION', name: 'Presentation Skills' },
];

const skillSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },
    category: {
      type: String,
      enum: SKILL_CATEGORIES,
      required: true,
    },
    isCustom: {
      type: Boolean,
      default: false,
    },
    // Independent metric 1: recorded study/curriculum completion (0-100)
    preparationPercentage: {
      type: Number,
      min: 0,
      max: 100,
      default: 0,
    },
    // Independent metric 2: self-assessed confidence (1-5)
    confidenceScore: {
      type: Number,
      min: 1,
      max: 5,
      default: 1,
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
    accuracy: {
      type: Number,
      min: 0,
      max: 100,
      default: 0,
    },
    problemsSolved: {
      type: Number,
      min: 0,
      default: 0,
    },
    practiceDurationMinutes: {
      type: Number,
      min: 0,
      default: 0,
    },
    lastPracticedAt: {
      type: Date,
      default: null,
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: '',
    },
  },
  { timestamps: true }
);

skillSchema.index({ userId: 1, category: 1, name: 1 }, { unique: true });

skillSchema.pre('save', function computeAccuracy(next) {
  if (this.questionsAttempted > 0) {
    const safeCorrect = Math.min(this.correctAnswers, this.questionsAttempted);
    this.correctAnswers = safeCorrect;
    this.accuracy = Math.round((safeCorrect / this.questionsAttempted) * 100);
  } else {
    this.accuracy = 0;
  }
  next();
});

const Skill = mongoose.model('Skill', skillSchema);
export default Skill;
