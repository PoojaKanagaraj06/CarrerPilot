export function evaluateStudentEligibility({ profile, drive }) {
  const reasons = [];

  if (!profile) {
    return {
      eligible: false,
      reasons: ['Student profile is incomplete. Please update your academic profile first.'],
    };
  }

  if (drive.isArchived || !['OPEN', 'UPCOMING'].includes(drive.status)) {
    reasons.push(`Drive is currently ${drive.status.toLowerCase()} and not accepting registrations.`);
  }

  if (drive.registrationDeadline && new Date(drive.registrationDeadline) < new Date()) {
    reasons.push('Registration deadline has passed.');
  }

  if (drive.minCgpa > 0) {
    if (profile.cgpa === null || profile.cgpa === undefined) {
      reasons.push(`Minimum CGPA ${drive.minCgpa} required (your CGPA is not set).`);
    } else if (profile.cgpa < drive.minCgpa) {
      reasons.push(`CGPA ${profile.cgpa} is below minimum required ${drive.minCgpa}.`);
    }
  }

  const studentBacklogs = profile.activeBacklogs ?? 0;
  if (studentBacklogs > (drive.maxBacklogsAllowed ?? 0)) {
    reasons.push(
      `Active backlogs (${studentBacklogs}) exceed maximum allowed (${drive.maxBacklogsAllowed}).`
    );
  }

  if (Array.isArray(drive.eligibleDepartments) && drive.eligibleDepartments.length > 0) {
    if (!profile.department || !drive.eligibleDepartments.includes(profile.department)) {
      reasons.push(
        `Department "${profile.department || 'Not set'}" is not in eligible departments (${drive.eligibleDepartments.join(', ')}).`
      );
    }
  }

  if (Array.isArray(drive.eligibleBatches) && drive.eligibleBatches.length > 0) {
    if (!profile.graduationYear || !drive.eligibleBatches.includes(profile.graduationYear)) {
      reasons.push(
        `Graduation batch "${profile.graduationYear || 'Not set'}" is not in eligible batches (${drive.eligibleBatches.join(', ')}).`
      );
    }
  }

  return {
    eligible: reasons.length === 0,
    reasons: reasons.length === 0 ? ['Meets all CGPA, backlog, department, and batch criteria.'] : reasons,
  };
}
