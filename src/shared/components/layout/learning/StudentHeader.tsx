// src/components/layout/learning/StudentHeader.tsx
// Header riêng cho Sinh viên: logo, chuông thông báo, avatar + tên + vai trò, menu đăng xuất.
// (Phần khung header do PortalLayout dựng; component này gom các phần nội dung header vào một chỗ.)

import { useEffect } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router';
import { GearSix, Sparkle } from '@phosphor-icons/react';
import { cn } from '@/shared/lib/utils';
import { AdvisorAssistantDrawer } from '@/modules/ai/components/AdvisorAssistantDrawer';
import { useAdvisorDrawer, wantsAdvisorOpen } from '@/modules/ai/stores/useAdvisorDrawer';
import { CurriculumSetupDrawer } from '@/modules/learning/components/CurriculumSetupDrawer';
import { SETUP_DRAWER_PARAM, useSetupDrawer } from '@/modules/learning/stores/useSetupDrawer';
import { StudentNotificationBell } from './StudentNotificationBell';

const HEADER_ICON_CLASS =
  'relative cursor-pointer rounded-md p-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40';

/** Opens Curriculum setup (curriculum and electives, transcript import, Study Journey goals) from any student page. */
function CurriculumSetupButton() {
  const open = useSetupDrawer((s) => s.open);
  const openAt = useSetupDrawer((s) => s.openAt);
  const setOpen = useSetupDrawer((s) => s.setOpen);
  const [params, setParams] = useSearchParams();

  // Links such as "Upload transcript" arrive with ?drawer=import (or ?drawer=goals): open that tab, then drop the flag.
  useEffect(() => {
    const wanted = params.get(SETUP_DRAWER_PARAM);
    if (wanted !== 'import' && wanted !== 'goals' && wanted !== 'setup') return;
    openAt(wanted === 'setup' ? null : wanted);
    const next = new URLSearchParams(params);
    next.delete(SETUP_DRAWER_PARAM);
    setParams(next, { replace: true });
  }, [params, setParams, openAt]);

  return (
    <button
      type="button"
      onClick={() => (open ? setOpen(false) : openAt(null))}
      aria-label="Curriculum setup"
      aria-expanded={open}
      title="Curriculum setup"
      className={cn(
        HEADER_ICON_CLASS,
        open ? 'bg-brand-soft text-brand-ink' : 'text-ink-muted hover:bg-surface-hover hover:text-ink-primary',
      )}
    >
      <GearSix className="size-5" />
    </button>
  );
}

/** Opens the Advisor Assistant drawer from any student page. */
function AdvisorAssistantButton() {
  const open = useAdvisorDrawer((s) => s.open);
  const toggle = useAdvisorDrawer((s) => s.toggle);
  const setOpen = useAdvisorDrawer((s) => s.setOpen);
  const location = useLocation();
  const navigate = useNavigate();

  // The old /student/ai-chat URL redirects with a flag: open the drawer once, then drop the flag.
  useEffect(() => {
    if (!wantsAdvisorOpen(location.state)) return;
    setOpen(true);
    navigate(`${location.pathname}${location.search}`, { replace: true, state: null });
  }, [location.state, location.pathname, location.search, navigate, setOpen]);

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label="Advisor Assistant"
      aria-expanded={open}
      title="Advisor Assistant"
      className={cn(
        'relative cursor-pointer rounded-md p-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40',
        open ? 'bg-brand-soft text-brand-ink' : 'text-ink-muted hover:bg-surface-hover hover:text-ink-primary',
      )}
    >
      <Sparkle className="size-5" />
    </button>
  );
}

/** Các phần nội dung bên phải của header sinh viên. */
export function StudentHeaderExtra() {
  return (
    <>
      <CurriculumSetupButton />
      <AdvisorAssistantButton />
      <StudentNotificationBell />
      <AdvisorAssistantDrawer />
      <CurriculumSetupDrawer />
    </>
  );
}
