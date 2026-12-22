import { useMemo, useState } from 'react';
import { CheckCircle2, Search } from 'lucide-react';
import { EDUCATION_TOPICS } from '../data/educationTopics';

const CATEGORIES = ['All', 'Foundations', 'Authentication', 'Threats', 'Hardening', 'Privacy'];

export function EducationView() {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return EDUCATION_TOPICS.filter((topic) => {
      if (category !== 'All' && topic.category !== category) return false;
      if (!q) return true;
      return (
        topic.title.toLowerCase().includes(q) ||
        topic.summary.toLowerCase().includes(q) ||
        topic.whyItMatters.toLowerCase().includes(q)
      );
    });
  }, [search, category]);

  return (
    <div className="sk-view-enter space-y-6">
      <section className="rounded-xl border border-[#1F314D] bg-[#142238] p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-[#EEF4FC]">Security Education Center</h2>
            <p className="mt-1 text-xs text-[#8EA3C0]">
              Ten concise, beginner-friendly guides explaining modern account protection principles.
            </p>
          </div>
          <div className="relative w-full lg:w-72">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#8EA3C0]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search topics..."
              aria-label="Search security topics"
              className="min-h-[40px] w-full rounded-lg border border-[#1F314D] bg-[#080D19] py-2 pr-3 pl-9 text-sm text-[#EEF4FC] placeholder:text-[#8EA3C0]/70 focus:border-[#3987FF] focus:outline-none"
            />
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-2 border-t border-[#1F314D] pt-4">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`min-h-[34px] rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                category === cat
                  ? 'bg-[#3987FF] text-white'
                  : 'border border-[#1F314D] bg-[#101A2B] text-[#8EA3C0] hover:text-[#EEF4FC]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </section>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-[#1F314D] bg-[#142238] px-6 py-10 text-center text-sm text-[#8EA3C0]">
          No topics match your current filter.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {filtered.map((topic) => (
            <article
              key={topic.id}
              className="flex flex-col rounded-xl border border-[#1F314D] bg-[#142238] p-6"
            >
              <div className="flex items-baseline justify-between gap-3">
                <h3 className="text-base font-semibold text-[#EEF4FC]">{topic.title}</h3>
                <span className="text-xs text-[#19D7E7] shrink-0">{topic.category}</span>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-[#EEF4FC]/90">{topic.summary}</p>

              <div className="mt-4 space-y-2.5 border-t border-[#1F314D] pt-4 text-xs leading-relaxed">
                <p className="text-[#8EA3C0]">
                  <strong className="font-medium text-[#EEF4FC]">Why it matters:</strong>{' '}
                  {topic.whyItMatters}
                </p>
                <p className="text-[#8EA3C0]">
                  <strong className="font-medium text-[#EEF4FC]">Practical example:</strong>{' '}
                  {topic.example}
                </p>
              </div>

              <div className="mt-4 border-t border-[#1F314D] pt-4">
                <p className="text-xs font-medium text-[#EEF4FC]">Recommended steps</p>
                <ul className="mt-2 space-y-1.5 text-xs text-[#8EA3C0]">
                  {topic.steps.map((step, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <CheckCircle2
                        className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#32D583]"
                        aria-hidden="true"
                      />
                      <span>{step}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
