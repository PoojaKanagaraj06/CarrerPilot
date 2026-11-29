import mongoose from 'mongoose';

export const NOTIFICATION_TYPES = Object.freeze([
  'APPLICATION_FOLLOW_UP',
  'UPCOMING_INTERVIEW',
  'ASSESSMENT_DEADLINE',
  'DRIVE_DEADLINE',
  'PREPARATION_REMINDER',
  'JOB_DEADLINE',
]);

const notificationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    institutionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Institution',
      default: null,
    },
    type: {
      type: String,
      enum: NOTIFICATION_TYPES,
      required: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    message: {
      type: String,
      required: true,
      trim: true,
    },
    linkUrl: {
      type: String,
      default: '',
    },
    relatedKey: {
      type: String,
      default: '',
    },
    dueAt: {
      type: Date,
      default: null,
    },
    isRead: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

notificationSchema.index({ userId: 1, isRead: 1, createdAt: -1 });
notificationSchema.index({ userId: 1, relatedKey: 1 });

const Notification = mongoose.model('Notification', notificationSchema);
export default Notification;
