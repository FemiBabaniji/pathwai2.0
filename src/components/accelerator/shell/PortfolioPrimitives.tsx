import type { ReactNode } from "react";

export function PortfolioWidget({ children }: { children: ReactNode }) {
  return (
    <section className="rounded-[32px] bg-[#f4f4f4] p-5 sm:p-6">
      {children}
    </section>
  );
}

export function WidgetLabel({ children }: { children: ReactNode }) {
  return (
    <div className="text-xs font-black uppercase tracking-[0.22em] text-[#646b74]">
      {children}
    </div>
  );
}

export function WidgetHeading({
  icon,
  title,
  headingFont,
}: {
  icon?: ReactNode;
  title: string;
  headingFont?: string;
}) {
  return (
    <div className="flex items-center gap-3">
      {icon ? (
        <div className="grid h-10 w-10 place-items-center rounded-full bg-white/78 text-[#171b22]">
          {icon}
        </div>
      ) : null}

      <div className="flex items-center gap-3">
        <span className="h-px w-6 bg-[#171b22]/18" />
        <h2
          className="text-[22px] font-semibold tracking-[-0.035em] text-[#171b22] sm:text-2xl"
          style={{ fontFamily: headingFont }}
        >
          {title}
        </h2>
      </div>
    </div>
  );
}

export function PortfolioInfoRow({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="grid gap-3 py-4 md:grid-cols-[132px_1fr]">
      <div className="text-[11px] font-black uppercase tracking-[0.18em] text-[#646b74]">
        {label}
      </div>

      <div className="max-w-[820px] text-[14px] leading-6 text-[#4e5560] sm:text-[15px] sm:leading-7">
        {value}
      </div>
    </div>
  );
}

export function SocialLink({
  href,
  icon,
  label,
  onClick,
}: {
  href: string;
  icon: ReactNode;
  label: string;
  onClick?: () => void;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="flex items-center gap-2 text-sm font-semibold text-[#171b22] transition hover:text-[#000000]"
      onClick={onClick}
    >
      {icon}
      {label}
    </a>
  );
}

export function ActionLine({
  icon,
  label,
  onClick,
  disabled,
}: {
  icon: ReactNode;
  label: string;
  onClick?: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      className="flex items-center gap-4 text-left text-sm font-semibold text-[#171b22] transition hover:text-[#000000]"
      onClick={onClick}
      disabled={disabled}
    >
      <span className="text-[#5e6571]">{icon}</span>
      {label}
    </button>
  );
}
