import { useMemo } from "react";
import { Navigate } from "react-router";
import { AppNavbar } from "~/components/AppNavbar";
import { BloomPyramid } from "~/components/BloomPyramid";
import { useAuthMeta } from "~/lib/auth";
import { BLOOM_LEVELS } from "~/lib/bloom";
import { useI18n } from "~/lib/i18n";

export default function BloomGuidePage() {
  const { user, role, isAdmin, isTagger } = useAuthMeta();
  const { t } = useI18n();

  const items = useMemo(() => {
    const bloom = { to: "/bloom", label: t("nav.bloom"), end: true };
    if (isAdmin && role === "admin") {
      return [
        bloom,
        { to: "/admin", label: t("nav.progress") },
        { to: "/admin/analysis", label: t("nav.analysis") },
        { to: "/admin/assign", label: t("nav.assign") },
      ];
    }
    return [bloom, { to: "/tagger", label: t("nav.myQuestions") }];
  }, [isAdmin, role, t]);

  const moreItems = useMemo(() => {
    if (!(isAdmin && role === "admin")) return [];
    return [
      { to: "/admin/import", label: t("nav.import") },
      { to: "/admin/toggles", label: t("nav.toggles") },
      { to: "/admin/users", label: t("nav.users") },
      { to: "/tagger", label: t("nav.taggerView") },
    ];
  }, [isAdmin, role, t]);

  if (!user) return <Navigate to="/login" replace />;
  if (!isTagger && !isAdmin) return <Navigate to="/login" replace />;

  return (
    <div className="min-h-screen">
      <AppNavbar
        showAdminBadge={isAdmin && role === "admin"}
        userLabel={user.name || user.email}
        items={items}
        moreItems={moreItems}
      />
      <main className="page space-y-8">
        <header className="page-header max-w-3xl">
          <h1>{t("bloomGuide.title")}</h1>
          <p>{t("bloomGuide.subtitle")}</p>
        </header>

        <section className="panel overflow-hidden">
          <div className="grid gap-0 lg:grid-cols-[1.1fr_0.9fr]">
            <div className="panel-body space-y-4">
              <h2 className="text-xl font-extrabold tracking-tight">
                {t("bloomGuide.whatTitle")}
              </h2>
              <p className="text-base leading-relaxed text-base-content/75">
                {t("bloomGuide.whatBody")}
              </p>
              <p className="text-base leading-relaxed text-base-content/75">
                {t("bloomGuide.howBody")}
              </p>
            </div>
            <figure className="flex h-full flex-col border-t border-base-300/70 lg:border-l lg:border-t-0">
              <div className="flex flex-1 items-center justify-center">
                <BloomPyramid />
              </div>
              <figcaption className="border-t border-base-300/50 px-4 py-3 text-xs text-base-content/55">
                {t("bloomGuide.imageCaption")}
              </figcaption>
            </figure>
          </div>
        </section>

        <section className="space-y-3">
          <div>
            <h2 className="text-2xl font-extrabold tracking-tight">
              {t("bloomGuide.levelsTitle")}
            </h2>
            <p className="text-base-content/60">{t("bloomGuide.levelsSubtitle")}</p>
          </div>
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {BLOOM_LEVELS.map((level, index) => (
              <article key={level} className="panel h-full">
                <div className="panel-body space-y-3">
                  <div className="flex items-center gap-3">
                    <span className="bloom-num">{index + 1}</span>
                    <h3 className="text-lg font-extrabold tracking-tight">
                      {t(`bloom.${level}`)}
                    </h3>
                  </div>
                  <p className="text-sm leading-relaxed text-base-content/70">
                    {t(`bloom.${level}.desc`)}
                  </p>
                  <div className="rounded-xl border border-base-300/70 bg-base-200/40 px-3 py-2.5">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-base-content/45">
                      {t("bloomGuide.exampleLabel")}
                    </p>
                    <p className="mt-1 text-sm font-medium leading-snug">
                      {t(`bloomGuide.example.${level}`)}
                    </p>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="panel">
          <div className="panel-body space-y-3">
            <h2 className="text-xl font-extrabold tracking-tight">
              {t("bloomGuide.tipsTitle")}
            </h2>
            <ul className="list-disc space-y-2 pl-5 text-base leading-relaxed text-base-content/75">
              <li>{t("bloomGuide.tip1")}</li>
              <li>{t("bloomGuide.tip2")}</li>
              <li>{t("bloomGuide.tip3")}</li>
            </ul>
          </div>
        </section>

        <section className="panel">
          <div className="panel-body space-y-3">
            <h2 className="text-xl font-extrabold tracking-tight">
              {t("bloomGuide.refsTitle")}
            </h2>
            <ol className="list-decimal space-y-3 pl-5 text-sm leading-relaxed text-base-content/75">
              <li>
                <span className="font-medium text-base-content">
                  Bloom, B. S. (Ed.). (1956).
                </span>{" "}
                <em>
                  Taxonomy of educational objectives: The classification of
                  educational goals. Handbook I: Cognitive domain.
                </em>{" "}
                New York, NY: David McKay Company.
              </li>
              <li>
                <span className="font-medium text-base-content">
                  Anderson, L. W., &amp; Krathwohl, D. R. (Eds.). (2001).
                </span>{" "}
                <em>
                  A taxonomy for learning, teaching, and assessing: A revision of
                  Bloom&apos;s taxonomy of educational objectives.
                </em>{" "}
                New York, NY: Longman.
              </li>
              <li>
                <span className="font-medium text-base-content">
                  Krathwohl, D. R. (2002).
                </span>{" "}
                A revision of Bloom&apos;s taxonomy: An overview.{" "}
                <em>Theory Into Practice, 41</em>(4), 212–218.{" "}
                <a
                  className="link link-primary"
                  href="https://doi.org/10.1207/s15430421tip4104_2"
                  target="_blank"
                  rel="noreferrer"
                >
                  https://doi.org/10.1207/s15430421tip4104_2
                </a>
              </li>
              <li>
                <span className="font-medium text-base-content">
                  Armstrong, P. (2010).
                </span>{" "}
                Bloom&apos;s taxonomy. Vanderbilt University Center for Teaching.
                (Archived December 31, 2023; original page no longer online.){" "}
                <a
                  className="link link-primary"
                  href="https://web.archive.org/web/20231231095710/https://cft.vanderbilt.edu/guides-sub-pages/blooms-taxonomy/"
                  target="_blank"
                  rel="noreferrer"
                >
                  web.archive.org/…/blooms-taxonomy/
                </a>
              </li>
            </ol>
          </div>
        </section>
      </main>
    </div>
  );
}
