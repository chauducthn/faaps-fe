// Create or edit a Student / Advisor account from the admin User Accounts page.
import { useEffect, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Modal } from '../../../shared/components/ui/Modal';
import { InlineAlert } from '../../../shared/components/ui/InlineAlert';
import { apiErrorMessage } from '../../../shared/lib/apiError';
import { useSemesterOptions } from '../../academic/hooks/queries/useCurriculumsQuery';
import { useMajorOptions } from '../hooks/queries/useAdminDashboard';
import { useAllActiveCurriculums } from '../hooks/queries/useAllActiveCurriculums';
import { adminService } from '../services/adminService';
import {
  emailMatchesRole,
  emailRoleErrorMessage,
  hasAllowedEmailDomain,
  sortSemesters,
} from '../utils/accountRules';
import type { AdminUserRole, AdminUserSummary } from '../types/admin';
import { createUserFormValues, createUserSchema, emptyCreateUserValues, type CreateUserValues } from './createUserSchema';
import { CreateUserProfileSection } from './CreateUserProfileSection';
import { CreateUserAccountSection, CreateUserModalFooter, CreateUserModalHeader } from './CreateUserAccountSection';
import { useStudentPlacement } from './useStudentPlacement';

interface Props {
  open: boolean;
  defaultRole: AdminUserRole;
  user?: AdminUserSummary | null;
  onClose: () => void;
  onCreated: (name: string) => void;
}

export function CreateUserModal({ open, defaultRole, user, onClose, onCreated }: Props) {
  const isEdit = !!user;
  const curriculumList = useAllActiveCurriculums(open);
  const semesters = useSemesterOptions(open);
  const majors = useMajorOptions();

  const {
    register, handleSubmit, reset, watch, setValue, setError, clearErrors,
    formState: { errors, isSubmitting },
  } = useForm<CreateUserValues>({
    resolver: zodResolver(createUserSchema),
    defaultValues: emptyCreateUserValues(defaultRole),
  });

  useEffect(() => {
    if (!open) return;
    reset(createUserFormValues(user, defaultRole));
  }, [open, defaultRole, user, reset]);

  const role = watch('role');
  const studentCode = watch('studentCode');
  const curriculumId = watch('curriculumId');
  const email = watch('email');
  const enrollmentSemesterId = watch('enrollmentSemesterId');
  const expectedGraduationSemesterId = watch('expectedGraduationSemesterId');
  const majorGroupId = watch('majorGroupId');

  const semesterList = useMemo(() => sortSemesters(semesters.data ?? []), [semesters.data]);
  const majorList = majors.data ?? [];

  const placement = useStudentPlacement({
    open, role, studentCode, curriculumId, enrollmentSemesterId, expectedGraduationSemesterId,
    curriculumList, semesterList, majorList, setValue,
  });

  const emailRoleConflict = email.trim().length > 0 && hasAllowedEmailDomain(email) && !emailMatchesRole(email, role);
  const emailError = errors.email?.message ?? (emailRoleConflict ? emailRoleErrorMessage(role) : undefined);

  const submit = handleSubmit(async (v) => {
    const isStudent = v.role === 'STUDENT';
    if (isStudent && placement.missingCohort && placement.identity) {
      setError('studentCode', { message: `No active curriculum matches cohort ${placement.identity.cohort}` });
      return;
    }
    if (isStudent && placement.cohortMismatch && placement.identity && placement.selectedCurriculum) {
      setError('curriculumId', {
        message: `Student ID cohort "${placement.identity.cohort}" must match ${placement.selectedCurriculum.version}`,
      });
      return;
    }
    // An advisor has no curriculum picker: the chosen Major + Cohort name the curriculum version
    // (cohort) the backend links through cohort_advisors.
    const advisorCohortId =
      !isStudent && placement.selectedMajor && placement.selectedCohort
        ? placement.visibleCurriculums.find(
            (c) => c.majorCode === placement.selectedMajor && c.version === placement.selectedCohort,
          )?.id
        : undefined;
    if (!isStudent && !isEdit && placement.selectedMajor && !advisorCohortId) {
      setError('root', {
        message: placement.selectedCohort
          ? `No active ${placement.selectedMajor} curriculum for cohort ${placement.selectedCohort}`
          : 'Pick a cohort for the selected major, or set the major back to "Not assigned".',
      });
      return;
    }
    if (isStudent && placement.graduationConflict) {
      setError('expectedGraduationSemesterId', { message: 'The graduation semester must come after the enrollment semester' });
      return;
    }
    try {
      if (isEdit && user) {
        await adminService.changeUserRole(user.id, {
          role: v.role,
          studentCode: isStudent ? v.studentCode.toUpperCase() : undefined,
          majorGroupId: isStudent ? undefined : v.majorGroupId || undefined,
        });
      } else {
        await adminService.createUser({
          role: v.role,
          email: v.email.trim(),
          fullName: v.fullName.trim(),
          phone: v.phone || undefined,
          ...(isStudent
            ? {
                studentCode: v.studentCode.toUpperCase(),
                curriculumVersionId: v.curriculumId,
                enrollmentSemesterId: v.enrollmentSemesterId,
                expectedGraduationSemesterId: v.expectedGraduationSemesterId || undefined,
                currentSemester: Number(v.currentSemester),
              }
            : {
                maxAdvisees: Number(v.maxAdvisees),
                curriculumVersionId: advisorCohortId,
                majorGroupId: v.majorGroupId || undefined,
              }),
        });
      }
      onCreated(v.fullName.trim());
    } catch (error) {
      setError('root', { message: apiErrorMessage(error) });
    }
  });

  const changeRole = (next: AdminUserRole) => {
    setValue('role', next, { shouldValidate: true });
    if (next === 'STUDENT') {
      setValue('maxAdvisees', '');
      setValue('majorGroupId', '');
    } else {
      setValue('studentCode', '');
      setValue('curriculumId', '');
      setValue('enrollmentSemesterId', '');
      setValue('expectedGraduationSemesterId', '');
      setValue('currentSemester', '');
    }
    clearErrors(['studentCode', 'curriculumId', 'enrollmentSemesterId', 'expectedGraduationSemesterId', 'currentSemester', 'maxAdvisees']);
  };

  return (
    <Modal open={open} onClose={onClose} title={isEdit ? 'Edit user' : 'Create user'} className="max-w-[760px]">
      <form noValidate onSubmit={submit} className="flex min-h-0 flex-col">
        <CreateUserModalHeader isEdit={isEdit} role={role} onClose={onClose} onChangeRole={changeRole} />
        <div className="min-h-0 flex-1 overflow-y-auto px-6 py-5">
          <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] md:items-stretch">
            <CreateUserAccountSection
              role={role}
              email={email}
              emailError={emailError}
              identity={placement.identity}
              register={register}
              errors={errors}
            />
            <CreateUserProfileSection
              role={role}
              register={register}
              errors={errors}
              selectedMajor={placement.selectedMajor}
              selectedCohort={placement.selectedCohort}
              majorOptions={placement.majorOptions}
              cohortOptions={placement.cohortOptions}
              onMajorChange={placement.onMajorChange}
              onCohortChange={placement.onCohortChange}
              curriculumList={placement.visibleCurriculums}
              semesterList={semesterList}
              graduationOptions={placement.graduationOptions}
              identity={placement.identity}
              graduationConflict={placement.graduationConflict}
              formOpen={open}
              majorGroupId={majorGroupId}
              onMajorGroupChange={(id) => setValue('majorGroupId', id, { shouldDirty: true })}
            />
          </div>
          {errors.root?.message && (
            <div className="mt-5">
              <InlineAlert tone="error" role="alert">
                {errors.root.message}
              </InlineAlert>
            </div>
          )}
        </div>
        <CreateUserModalFooter
          isEdit={isEdit}
          isSubmitting={isSubmitting}
          blocked={emailRoleConflict || placement.graduationConflict || placement.cohortMismatch || placement.missingCohort}
          onClose={onClose}
        />
      </form>
    </Modal>
  );
}
