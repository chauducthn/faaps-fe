import { useEffect, useRef, useState } from 'react';
import { Camera, SpinnerGap as Loader2, Trash } from '@phosphor-icons/react';
import { UserAvatar, initialsOf } from '@/shared/components/common/UserAvatar';
import { useAvatarUpload } from '@/shared/hooks/useAvatarUpload';
import { MENU_PANEL_CLASS, MenuItem, toolbarButtonClass } from '@/shared/components/ui/MenuParts';
import { cn } from '@/shared/lib/utils';

export { initialsOf };

const AVATAR_OVERLAY_CLASS =
  'group absolute inset-0 flex items-center justify-center rounded-full bg-black/0 text-white transition-colors ' +
  'hover:bg-black/45 focus-visible:bg-black/45 focus-visible:outline-none disabled:cursor-wait';

interface ProfileHeroProps {
  fullName?: string | null;
  subtitle: string;
  avatarUrl?: string | null;
  roleBadge?: string;
  isLoading?: boolean;
  editableAvatar?: boolean;
  action?: React.ReactNode;
  /** `centered`: large round avatar in the middle with the name and subtitle under it (profile drawer). */
  layout?: 'row' | 'centered';
}

export function ProfileHero({
  fullName,
  subtitle,
  avatarUrl,
  roleBadge,
  isLoading,
  editableAvatar = true,
  action,
  layout = 'row',
}: ProfileHeroProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const { uploadAvatar, removeAvatar, isUploading, isRemoving } = useAvatarUpload();
  const busy = isUploading || isRemoving;
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const onDown = (event: MouseEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) setMenuOpen(false);
    };
    // Capture phase + stop: Escape closes this menu first, not the drawer around it.
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.stopPropagation();
      setMenuOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey, true);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey, true);
    };
  }, [menuOpen]);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) uploadAvatar(file);
    event.target.value = '';
  };

  if (layout === 'centered') {
    return (
      <section className="flex flex-col items-center px-4 pt-3 pb-1 text-center">
        <div ref={menuRef} className="relative">
          <UserAvatar
            name={fullName}
            avatarUrl={avatarUrl}
            className="size-24 rounded-full ring-1 ring-line"
            textClassName="text-2xl font-semibold"
            fallbackIconClassName="size-10"
          />
          {editableAvatar && (
            <>
              <input
                ref={fileRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                aria-label="Upload profile photo"
                className="hidden"
                disabled={busy}
                onChange={handleFileChange}
              />
              {/* The whole avatar opens the photo menu; the camera badge is its visible hint. */}
              <button
                type="button"
                disabled={busy}
                onClick={() => setMenuOpen((v) => !v)}
                aria-haspopup="menu"
                aria-expanded={menuOpen}
                aria-label="Profile photo options"
                title="Profile photo options"
                className={AVATAR_OVERLAY_CLASS}
              >
                {busy ? (
                  <Loader2 className="size-6 animate-spin" aria-hidden />
                ) : (
                  <Camera
                    className="size-6 opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
                    aria-hidden
                  />
                )}
              </button>
              <span
                aria-hidden
                className="pointer-events-none absolute right-0 bottom-0 flex size-7 items-center justify-center rounded-full bg-white text-ink-muted ring-1 ring-line"
              >
                <Camera className="size-3.5" />
              </span>
              {menuOpen && (
                <div
                  role="menu"
                  aria-label="Profile photo"
                  className={cn(MENU_PANEL_CLASS, 'top-full right-auto left-1/2 min-w-[11rem] -translate-x-1/2 text-left')}
                >
                  <MenuItem
                    icon={<Camera aria-hidden />}
                    onClick={() => {
                      setMenuOpen(false);
                      fileRef.current?.click();
                    }}
                  >
                    {avatarUrl ? 'Change avatar' : 'Upload avatar'}
                  </MenuItem>
                  {avatarUrl && (
                    <MenuItem
                      icon={<Trash aria-hidden />}
                      onClick={() => {
                        setMenuOpen(false);
                        removeAvatar();
                      }}
                      className="hover:bg-red-50 hover:text-red-600 [&:hover_svg]:text-red-600"
                    >
                      Delete avatar
                    </MenuItem>
                  )}
                </div>
              )}
            </>
          )}
        </div>

        <div className="mt-3 flex max-w-full flex-wrap items-center justify-center gap-2">
          <h1 className="truncate text-lg font-semibold tracking-[-0.02em] text-ink-primary">
            {isLoading ? 'My Profile' : (fullName || 'My Profile')}
          </h1>
          {roleBadge && (
            <span className="inline-flex items-center rounded-sm bg-brand-soft px-1.5 py-0.5 text-[11px] font-medium text-brand-ink">
              {roleBadge}
            </span>
          )}
        </div>
        <p className="mt-0.5 max-w-full truncate text-[13px] text-ink-muted">{subtitle}</p>
        {action && <div className="mt-2">{action}</div>}
      </section>
    );
  }

  return (
    <section className="@container rounded-lg border border-line bg-white">
      <div className="flex flex-col gap-4 p-5 @[36rem]:flex-row @[36rem]:items-center @[36rem]:justify-between @[36rem]:px-6">
        <div className="flex min-w-0 items-center gap-4">
          <div className="relative shrink-0">
            <UserAvatar
              name={fullName}
              avatarUrl={avatarUrl}
              className="size-16 rounded-full ring-1 ring-line"
              textClassName="text-lg font-semibold"
              fallbackIconClassName="size-7"
            />
            {editableAvatar && (
              <>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  aria-label="Upload profile photo"
                  className="hidden"
                  disabled={busy}
                  onChange={handleFileChange}
                />
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => fileRef.current?.click()}
                  title="Change profile photo"
                  aria-label="Change profile photo"
                  className={AVATAR_OVERLAY_CLASS}
                >
                  {busy ? (
                    <Loader2 className="size-5 animate-spin" aria-hidden />
                  ) : (
                    <Camera
                      className="size-5 opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
                      aria-hidden
                    />
                  )}
                </button>
              </>
            )}
          </div>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="truncate text-xl font-semibold tracking-[-0.02em] text-ink-primary">
                {isLoading ? 'My Profile' : (fullName || 'My Profile')}
              </h1>
              {roleBadge && (
                <span className="inline-flex items-center rounded-sm bg-brand-soft px-1.5 py-0.5 text-[11px] font-medium text-brand-ink">
                  {roleBadge}
                </span>
              )}
            </div>
            <p className="mt-0.5 truncate text-[13px] text-ink-muted">{subtitle}</p>
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {editableAvatar && (
            <>
              {avatarUrl && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => removeAvatar()}
                  className={toolbarButtonClass('secondary', 'border-transparent hover:bg-red-50 hover:text-red-600')}
                >
                  <Trash className="size-4" />
                  Remove
                </button>
              )}
              <button type="button" disabled={busy} onClick={() => fileRef.current?.click()} className={toolbarButtonClass()}>
                {isUploading ? <Loader2 className="size-4 animate-spin" /> : <Camera className="size-4 text-ink-subtle" />}
                {isUploading ? 'Uploading…' : avatarUrl ? 'Change photo' : 'Upload photo'}
              </button>
            </>
          )}
          {action}
        </div>
      </div>
    </section>
  );
}
