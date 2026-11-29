// Student / Curriculum Courses: the course workspace. Curriculum setup (major, electives, transcript import)
// opens from the gear in the student header, so this page is only about courses.
import { useState } from 'react';
import { StudentCurriculumCoursesCard } from '../components/StudentCurriculumCoursesCard';

export default function StudentCurriculum() {
  const [rightPanel, setRightPanel] = useState<'info' | 'pool'>('info');

  return (
    <div className="flex w-full flex-col gap-3 lg:h-[calc(100vh-116px)] lg:overflow-hidden">
      <div className="min-h-0 flex-1">
        <StudentCurriculumCoursesCard rightPanelMode={rightPanel} onSwitchRightPanel={setRightPanel} />
      </div>
    </div>
  );
}
