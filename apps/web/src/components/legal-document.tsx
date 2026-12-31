import type { ReactElement, ReactNode } from "react";
import { LandingFooter } from "@/components/landing-footer";
import { SiteHeader } from "@/components/site-header";
import { usePageMeta } from "@/lib/use-page-meta";

type LegalTocEntry = { href: string; label: string; children?: ReadonlyArray<{ href: string; label: string }> };

const tocLinkClass = "text-caption-1-regular text-text-tertiary underline underline-offset-2 hover:text-text-secondary";
const tocHeadingClass = "text-body-regular text-accent-600 underline underline-offset-2";

export function LegalDocument({
  title,
  description,
  path,
  intro,
  tocLabel,
  toc,
  children,
}: {
  title: string;
  /** What search engines show under the title. */
  description: string;
  path: string;
  intro: ReadonlyArray<string>;
  tocLabel: string;
  toc: ReadonlyArray<LegalTocEntry>;
  children: ReactNode;
}): ReactElement {
  usePageMeta({ title: `${title} · Mesh Things`, description, path });
  return (
    <div className="flex min-h-svh flex-col bg-background-full">
      <SiteHeader />
      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-10 px-4 py-12 sm:px-6 sm:pt-16 sm:pb-20">
        <div className="flex flex-col gap-2">
          <h1 className="text-title-1-medium text-text-primary">{title}</h1>
          {intro.map((line) => (
            <p key={line} className="text-body-regular text-text-secondary">
              {line}
            </p>
          ))}
        </div>

        <nav aria-label={tocLabel}>
          <p className="text-caption-1-caps text-text-tertiary uppercase">{tocLabel}</p>
          <ol className="mt-3 flex flex-col gap-1">
            {toc.map((entry, index) => (
              <li key={entry.href} className={index > 0 ? "mt-2" : undefined}>
                <a href={entry.href} className={tocHeadingClass}>
                  {entry.label}
                </a>
                {entry.children ? (
                  <ol className="mt-1 ml-5 flex flex-col gap-1">
                    {entry.children.map((child) => (
                      <li key={child.href}>
                        <a href={child.href} className={tocLinkClass}>
                          {child.label}
                        </a>
                      </li>
                    ))}
                  </ol>
                ) : null}
              </li>
            ))}
          </ol>
        </nav>

        {children}
      </main>
      <LandingFooter />
    </div>
  );
}
