import { Link } from 'react-router-dom';
import { Bus, Compass, Home, MapPin } from 'lucide-react';
import { GlassButton } from '@/components/ui/GlassButton';
import { GlassCard } from '@/components/ui/GlassCard';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { getTranslations } from '@/i18n/translations';
import { useAppStore } from '@/store/useAppStore';

export function NotFoundPage() {
  const { language } = useAppStore();
  const t = getTranslations(language);

  return (
    <div className="max-w-xl mx-auto py-8 sm:py-14">
      <GlassCard variant="elevated" padding="lg" className="text-center space-y-5">
        <div className="mx-auto h-14 w-14 rounded-2xl bg-[var(--color-indigo-soft)] text-[var(--color-primary-text)] flex items-center justify-center border border-[#4E3FE0]/20">
          <Compass className="h-7 w-7" />
        </div>

        <div className="space-y-2">
          <StatusBadge tone="cyan">{t.notFound.badge}</StatusBadge>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--color-text-main)]">
            {t.notFound.title}
          </h1>
          <p className="text-sm text-[var(--color-text-muted)] leading-relaxed max-w-md mx-auto">
            {t.notFound.desc}
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
          <Link to="/">
            <GlassButton variant="primary">
              <Home className="h-4 w-4" />
              <span>{t.notFound.homeBtn}</span>
            </GlassButton>
          </Link>
          <Link to="/find/">
            <GlassButton variant="secondary">
              <Bus className="h-4 w-4" />
              <span>{t.notFound.findBtn}</span>
            </GlassButton>
          </Link>
          <Link to="/stops/">
            <GlassButton variant="secondary">
              <MapPin className="h-4 w-4" />
              <span>{t.notFound.stopsBtn}</span>
            </GlassButton>
          </Link>
        </div>
      </GlassCard>
    </div>
  );
}
