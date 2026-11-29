import DriveRegistration from '../models/DriveRegistration.js';
import RecruitmentDrive from '../models/RecruitmentDrive.js';
import StudentProfile from '../models/StudentProfile.js';
import { evaluateStudentEligibility } from '../services/eligibilityService.js';
import { AppError, sendSuccess } from '../utils/apiResponse.js';
import { ROLES } from '../utils/constants.js';

export async function listDrives(req, res, next) {
  try {
    if (!req.user.institutionId) {
      return sendSuccess(res, {
        data: { drives: [], requiresInstitution: true },
      });
    }

    const includeArchived = req.query.includeArchived === 'true' && req.user.role !== ROLES.STUDENT;
    const filter = { institutionId: req.user.institutionId };
    if (!includeArchived) {
      filter.isArchived = false;
    }

    const drives = await RecruitmentDrive.find(filter).sort({ driveDate: 1 }).lean();
    const driveIds = drives.map((d) => d._id);

    const regCounts = await DriveRegistration.aggregate([
      { $match: { driveId: { $in: driveIds }, institutionId: req.user.institutionId } },
      { $group: { _id: '$driveId', count: { $sum: 1 } } },
    ]);
    const countMap = new Map(regCounts.map((r) => [String(r._id), r.count]));

    if (req.user.role === ROLES.STUDENT) {
      const [profile, myRegs] = await Promise.all([
        StudentProfile.findOne({ userId: req.user._id }).lean(),
        DriveRegistration.find({
          studentId: req.user._id,
          institutionId: req.user.institutionId,
        }).lean(),
      ]);
      const regMap = new Map(myRegs.map((r) => [String(r.driveId), r]));

      const enriched = drives.map((drive) => {
        const eligibility = evaluateStudentEligibility({ profile, drive });
        const myReg = regMap.get(String(drive._id));
        return {
          ...drive,
          registrationCount: countMap.get(String(drive._id)) || 0,
          eligibility,
          myRegistration: myReg || null,
        };
      });

      return sendSuccess(res, { data: { drives: enriched, requiresInstitution: false } });
    }

    const enrichedOfficer = drives.map((d) => ({
      ...d,
      registrationCount: countMap.get(String(d._id)) || 0,
    }));

    return sendSuccess(res, { data: { drives: enrichedOfficer, requiresInstitution: false } });
  } catch (err) {
    return next(err);
  }
}

export async function createDrive(req, res, next) {
  try {
    const drive = await RecruitmentDrive.create({
      ...req.body,
      institutionId: req.user.institutionId,
      createdBy: req.user._id,
      registrationDeadline: new Date(req.body.registrationDeadline),
      driveDate: new Date(req.body.driveDate),
    });

    return sendSuccess(res, {
      statusCode: 201,
      message: 'Recruitment drive created.',
      data: { drive },
    });
  } catch (err) {
    return next(err);
  }
}

export async function updateDrive(req, res, next) {
  try {
    const drive = await RecruitmentDrive.findOne({
      _id: req.params.id,
      institutionId: req.user.institutionId,
    });

    if (!drive) {
      throw new AppError('Recruitment drive not found in your institution.', 404, 'DRIVE_NOT_FOUND');
    }

    Object.assign(drive, req.body);
    if (req.body.registrationDeadline) {
      drive.registrationDeadline = new Date(req.body.registrationDeadline);
    }
    if (req.body.driveDate) {
      drive.driveDate = new Date(req.body.driveDate);
    }
    if (drive.status === 'ARCHIVED') {
      drive.isArchived = true;
    }

    await drive.save();
    return sendSuccess(res, {
      message: 'Recruitment drive updated.',
      data: { drive },
    });
  } catch (err) {
    return next(err);
  }
}

export async function deleteOrArchiveDrive(req, res, next) {
  try {
    const drive = await RecruitmentDrive.findOne({
      _id: req.params.id,
      institutionId: req.user.institutionId,
    });

    if (!drive) {
      throw new AppError('Recruitment drive not found in your institution.', 404, 'DRIVE_NOT_FOUND');
    }

    if (req.query.hard === 'true') {
      await DriveRegistration.deleteMany({ driveId: drive._id, institutionId: req.user.institutionId });
      await drive.deleteOne();
      return sendSuccess(res, { message: 'Recruitment drive permanently deleted.' });
    }

    drive.isArchived = true;
    drive.status = 'ARCHIVED';
    await drive.save();
    return sendSuccess(res, { message: 'Recruitment drive archived.', data: { drive } });
  } catch (err) {
    return next(err);
  }
}

export async function getDriveRegistrations(req, res, next) {
  try {
    const drive = await RecruitmentDrive.findOne({
      _id: req.params.id,
      institutionId: req.user.institutionId,
    });

    if (!drive) {
      throw new AppError('Recruitment drive not found in your institution.', 404, 'DRIVE_NOT_FOUND');
    }

    const registrations = await DriveRegistration.find({
      driveId: drive._id,
      institutionId: req.user.institutionId,
    })
      .populate('studentId', 'name email')
      .sort({ registeredAt: -1 });

    return sendSuccess(res, { data: { drive, registrations } });
  } catch (err) {
    return next(err);
  }
}

export async function registerForDrive(req, res, next) {
  try {
    const drive = await RecruitmentDrive.findOne({
      _id: req.body.driveId,
      institutionId: req.user.institutionId,
    });

    if (!drive) {
      throw new AppError(
        'Recruitment drive not found in your institution.',
        404,
        'DRIVE_NOT_FOUND'
      );
    }

    const existing = await DriveRegistration.findOne({
      driveId: drive._id,
      studentId: req.user._id,
    });
    if (existing) {
      throw new AppError('You have already registered for this recruitment drive.', 409, 'DUPLICATE_REGISTRATION');
    }

    const profile = await StudentProfile.findOne({
      userId: req.user._id,
      institutionId: req.user.institutionId,
    });

    const eligibility = evaluateStudentEligibility({ profile, drive });
    if (!eligibility.eligible) {
      throw new AppError(
        `Not eligible for this drive: ${eligibility.reasons.join(' ')}`,
        400,
        'INELIGIBLE_FOR_DRIVE',
        eligibility.reasons.map((msg) => ({ field: 'eligibility', message: msg }))
      );
    }

    const registration = await DriveRegistration.create({
      institutionId: req.user.institutionId,
      driveId: drive._id,
      studentId: req.user._id,
      eligibilitySnapshot: {
        eligible: true,
        cgpaAtRegistration: profile.cgpa,
        backlogsAtRegistration: profile.activeBacklogs,
        department: profile.department,
        graduationYear: profile.graduationYear,
        reasons: eligibility.reasons,
      },
    });

    return sendSuccess(res, {
      statusCode: 201,
      message: `Successfully registered for ${drive.companyName} (${drive.jobRole}).`,
      data: { registration },
    });
  } catch (err) {
    return next(err);
  }
}

export async function getMyRegistrations(req, res, next) {
  try {
    const registrations = await DriveRegistration.find({
      studentId: req.user._id,
    })
      .populate('driveId')
      .sort({ registeredAt: -1 });

    return sendSuccess(res, { data: { registrations } });
  } catch (err) {
    return next(err);
  }
}

export async function updateRegistrationStatus(req, res, next) {
  try {
    const registration = await DriveRegistration.findOne({
      _id: req.params.id,
      institutionId: req.user.institutionId,
    });

    if (!registration) {
      throw new AppError('Registration not found in your institution.', 404, 'REGISTRATION_NOT_FOUND');
    }

    registration.status = req.body.status;
    await registration.save();

    return sendSuccess(res, {
      message: 'Registration status updated.',
      data: { registration },
    });
  } catch (err) {
    return next(err);
  }
}
