import Application, { TERMINAL_STATUSES } from '../models/Application.js';
import Job from '../models/Job.js';
import Notification from '../models/Notification.js';
import PreparationLog from '../models/PreparationLog.js';
import RecruitmentDrive from '../models/RecruitmentDrive.js';
import StudentProfile from '../models/StudentProfile.js';
import { AppError, sendSuccess } from '../utils/apiResponse.js';
import { ROLES } from '../utils/constants.js';

async function upsertNotification({ userId, institutionId, type, title, message, linkUrl, relatedKey, dueAt }) {
  const existing = await Notification.findOne({ userId, relatedKey });
  if (existing) return existing;

  return Notification.create({
    userId,
    institutionId: institutionId || null,
    type,
    title,
    message,
    linkUrl,
    relatedKey,
    dueAt: dueAt || null,
  });
}

export async function listNotifications(req, res, next) {
  try {
    if (req.user.role === ROLES.STUDENT) {
      const profile = await StudentProfile.findOne({ userId: req.user._id }).lean();
      const prefs = profile?.notificationPreferences || {};
      const now = new Date();
      const threeDaysLater = new Date(now.getTime() + 3 * 86400000);
      const sevenDaysLater = new Date(now.getTime() + 7 * 86400000);

      const applications = await Application.find({ studentId: req.user._id }).lean();

      // 1. Application follow-up reminders
      if (prefs.followUpReminders !== false) {
        for (const app of applications) {
          if (
            app.nextFollowUpDate &&
            !TERMINAL_STATUSES.has(app.status) &&
            new Date(app.nextFollowUpDate) <= threeDaysLater
          ) {
            await upsertNotification({
              userId: req.user._id,
              institutionId: req.user.institutionId,
              type: 'APPLICATION_FOLLOW_UP',
              title: `Follow up with ${app.company}`,
              message: `Your follow-up for ${app.role} is scheduled for ${new Date(
                app.nextFollowUpDate
              ).toLocaleDateString()}.`,
              linkUrl: '/student/applications',
              relatedKey: `followup:${app._id}`,
              dueAt: app.nextFollowUpDate,
            });
          }
        }
      }

      // 2. Upcoming interviews & assessment deadlines
      for (const app of applications) {
        if (prefs.assessmentDeadlines !== false && app.status === 'ASSESSMENT') {
          await upsertNotification({
            userId: req.user._id,
            institutionId: req.user.institutionId,
            type: 'ASSESSMENT_DEADLINE',
            title: `Pending assessment: ${app.company}`,
            message: `Complete and mark assessment progress for ${app.role}.`,
            linkUrl: '/student/applications',
            relatedKey: `assessment:${app._id}`,
          });
        }
        if (prefs.interviewAlerts !== false) {
          for (const r of app.interviewRounds || []) {
            if (r.status === 'SCHEDULED' && r.scheduledAt && new Date(r.scheduledAt) >= now && new Date(r.scheduledAt) <= sevenDaysLater) {
              await upsertNotification({
                userId: req.user._id,
                institutionId: req.user.institutionId,
                type: 'UPCOMING_INTERVIEW',
                title: `Upcoming interview: ${app.company} (${r.roundName})`,
                message: `Scheduled on ${new Date(r.scheduledAt).toLocaleString()}.`,
                linkUrl: '/student/interviews',
                relatedKey: `interview-round:${r._id}`,
                dueAt: r.scheduledAt,
              });
            }
          }
        }
      }

      // 3. Campus drive deadlines
      if (prefs.driveDeadlines !== false && req.user.institutionId) {
        const drives = await RecruitmentDrive.find({
          institutionId: req.user.institutionId,
          isArchived: false,
          status: { $in: ['OPEN', 'UPCOMING'] },
          registrationDeadline: { $gte: now, $lte: sevenDaysLater },
        }).lean();

        for (const d of drives) {
          await upsertNotification({
            userId: req.user._id,
            institutionId: req.user.institutionId,
            type: 'DRIVE_DEADLINE',
            title: `Campus drive closing: ${d.companyName}`,
            message: `${d.jobRole} registrations close on ${new Date(
              d.registrationDeadline
            ).toLocaleDateString()}.`,
            linkUrl: '/student/drives',
            relatedKey: `drive:${d._id}`,
            dueAt: d.registrationDeadline,
          });
        }
      }

      // 4. Saved job deadlines
      if (prefs.jobDeadlineAlerts !== false) {
        const savedJobs = await Job.find({
          savedBy: req.user._id,
          applicationDeadline: { $gte: now, $lte: sevenDaysLater },
        }).lean();

        for (const j of savedJobs) {
          await upsertNotification({
            userId: req.user._id,
            institutionId: req.user.institutionId,
            type: 'JOB_DEADLINE',
            title: `Saved job deadline: ${j.company}`,
            message: `${j.title} closes on ${new Date(j.applicationDeadline).toLocaleDateString()}.`,
            linkUrl: '/student/jobs',
            relatedKey: `job:${j._id}`,
            dueAt: j.applicationDeadline,
          });
        }
      }

      // 5. Preparation reminder if inactive for 3+ days
      if (prefs.preparationReminders !== false) {
        const latestLog = await PreparationLog.findOne({ userId: req.user._id }).sort({ date: -1 }).lean();
        const threeDaysAgo = new Date(now.getTime() - 3 * 86400000);
        if (!latestLog || new Date(latestLog.date) < threeDaysAgo) {
          const dayKey = now.toISOString().slice(0, 10);
          await upsertNotification({
            userId: req.user._id,
            institutionId: req.user.institutionId,
            type: 'PREPARATION_REMINDER',
            title: 'Keep your preparation streak active',
            message: 'Log a 20-minute practice session today in your Preparation Tracker.',
            linkUrl: '/student/preparation',
            relatedKey: `prep-reminder:${dayKey}`,
          });
        }
      }
    }

    const notifications = await Notification.find({ userId: req.user._id })
      .sort({ isRead: 1, createdAt: -1 })
      .limit(30);
    const unreadCount = notifications.filter((n) => !n.isRead).length;

    return sendSuccess(res, {
      data: { notifications, unreadCount },
    });
  } catch (err) {
    return next(err);
  }
}

export async function markNotificationRead(req, res, next) {
  try {
    const notification = await Notification.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id },
      { isRead: true },
      { new: true }
    );
    if (!notification) {
      throw new AppError('Notification not found.', 404, 'NOTIFICATION_NOT_FOUND');
    }
    return sendSuccess(res, { data: { notification } });
  } catch (err) {
    return next(err);
  }
}

export async function markAllNotificationsRead(req, res, next) {
  try {
    await Notification.updateMany({ userId: req.user._id, isRead: false }, { isRead: true });
    return sendSuccess(res, { message: 'All notifications marked as read.' });
  } catch (err) {
    return next(err);
  }
}
