import { ShieldCheck } from 'lucide-react';
import { GlassCard } from '@/components/ui/GlassCard';
import { getTranslations } from '@/i18n/translations';
import { useAppStore } from '@/store/useAppStore';

export function PrivacyPage() {
  const { language } = useAppStore();
  const t = getTranslations(language);

  return (
    <div className="space-y-5 max-w-3xl mx-auto">
      <div className="space-y-1.5">
        <div className="inline-flex items-center gap-2 text-xs font-medium text-[var(--color-primary-text)]">
          <ShieldCheck className="h-4 w-4 text-[#0CB8F2]" />
          <span>{t.privacy.updated}</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--color-text-main)]">
          {t.privacy.title}
        </h1>
        <p className="text-sm text-[var(--color-text-muted)] leading-relaxed">
          {t.privacy.intro}
        </p>
      </div>

      <div className="space-y-3.5">
        {t.privacy.sections.map((sec) => (
          <GlassCard key={sec.heading} padding="md" className="space-y-1.5">
            <h2 className="text-base font-semibold text-[var(--color-text-main)]">
              {sec.heading}
            </h2>
            <p className="text-xs sm:text-sm text-[var(--color-text-muted)] leading-relaxed">
              {sec.body}
            </p>
          </GlassCard>
        ))}
      </div>
    </div>
  );
}
