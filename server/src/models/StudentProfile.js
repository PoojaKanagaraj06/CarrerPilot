import mongoose from 'mongoose';
import { STUDENT_MODES } from '../utils/constants.js';

const studentProfileSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true,
    },
    institutionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Institution',
      default: null,
      index: true,
    },
    mode: {
      type: String,
      enum: Object.values(STUDENT_MODES),
      default: STUDENT_MODES.INDEPENDENT,
    },
    department: {
      type: String,
      trim: true,
      default: '',
    },
    graduationYear: {
      type: Number,
      min: 2000,
      max: 2040,
      default: null,
    },
    rollNumber: {
      type: String,
      trim: true,
      default: '',
    },
    cgpa: {
      type: Number,
      min: 0,
      max: 10,
      default: null,
    },
    activeBacklogs: {
      type: Number,
      min: 0,
      max: 50,
      default: 0,
    },
    phone: {
      type: String,
      trim: true,
      default: '',
    },
    location: {
      type: String,
      trim: true,
      default: '',
    },
    headline: {
      type: String,
      trim: true,
      maxlength: 140,
      default: '',
    },
    bio: {
      type: String,
      trim: true,
      maxlength: 800,
      default: '',
    },
    targetRoles: {
      type: [String],
      default: [],
    },
    preferredLocations: {
      type: [String],
      default: [],
    },
    links: {
      github: { type: String, trim: true, default: '' },
      linkedin: { type: String, trim: true, default: '' },
      portfolio: { type: String, trim: true, default: '' },
      leetcode: { type: String, trim: true, default: '' },
    },
    resume: {
      fileName: { type: String, trim: true, default: '' },
      fileUrl: { type: String, trim: true, default: '' },
      s3Key: { type: String, trim: true, default: '' },
      versionLabel: { type: String, trim: true, default: 'v1.0' },
      updatedAt: { type: Date, default: null },
    },
    consent: {
      shareSkillAnalyticsWithOfficer: { type: Boolean, default: true },
      shareInterviewFeedbackWithOfficer: { type: Boolean, default: false },
    },
    notificationPreferences: {
      followUpReminders: { type: Boolean, default: true },
      interviewAlerts: { type: Boolean, default: true },
      assessmentDeadlines: { type: Boolean, default: true },
      driveDeadlines: { type: Boolean, default: true },
      preparationReminders: { type: Boolean, default: true },
      jobDeadlineAlerts: { type: Boolean, default: true },
      emailNotifications: { type: Boolean, default: false },
    },
  },
  { timestamps: true }
);

studentProfileSchema.index({ institutionId: 1, department: 1, graduationYear: 1 });
studentProfileSchema.index({ institutionId: 1, cgpa: -1, activeBacklogs: 1 });

studentProfileSchema.methods.computeCompleteness = function computeCompleteness() {
  const checks = [
    { key: 'headline', label: 'Career headline', filled: Boolean(this.headline?.trim()) },
    { key: 'department', label: 'Department / Stream', filled: Boolean(this.department?.trim()) },
    { key: 'graduationYear', label: 'Graduation year', filled: Boolean(this.graduationYear) },
    { key: 'cgpa', label: 'CGPA', filled: this.cgpa !== null && this.cgpa !== undefined },
    { key: 'location', label: 'Current location', filled: Boolean(this.location?.trim()) },
    { key: 'targetRoles', label: 'Target roles', filled: Array.isArray(this.targetRoles) && this.targetRoles.length > 0 },
    { key: 'links', label: 'At least one profile link', filled: Boolean(this.links?.github || this.links?.linkedin || this.links?.portfolio || this.links?.leetcode) },
    { key: 'resume', label: 'Resume link or file', filled: Boolean(this.resume?.fileUrl || this.resume?.fileName) },
  ];

  const completed = checks.filter((c) => c.filled).length;
  const percentage = Math.round((completed / checks.length) * 100);
  const missingFields = checks.filter((c) => !c.filled).map((c) => c.label);

  return { percentage, completed, total: checks.length, missingFields };
};

const StudentProfile = mongoose.model('StudentProfile', studentProfileSchema);
export default StudentProfile;
