import React, { useState, useEffect } from 'react';
import {
  School,
  Users,
  UserCheck,
  GraduationCap,
  ChevronRight,
  X,
  CheckCircle2,
  PieChart as PieIcon,
  Award,
  Layers,
} from 'lucide-react';
import { Directory, distribution } from '../../hooks/useDashboard';
import { formatNumber } from '../../lib/formatters';

interface KpiCardsRowProps {
  directory?: Directory;
  schools?: number;
  students?: number;
  teachers?: number;
  universities?: number;
}

interface DetailMetric {
  label: string;
  count: string;
  percent: string;
  color: string;
}

export const KpiCardsRow: React.FC<KpiCardsRowProps> = ({
  directory, schools = 0, students = 0, teachers = 0, universities = 0,
}) => {
  const [selectedCardIdx, setSelectedCardIdx] = useState<number | null>(null);

  // Close modal on ESC key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedCardIdx(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const regions = directory?.regions ?? [];
  const cards = [
    { title: 'Total Sekolah', value: schools, icon: School, field: 'totalSchools', iconBg: 'bg-[#FEF9EE] text-[#F59E0B]' },
    { title: 'Total Siswa', value: students, icon: Users, field: 'totalStudents', iconBg: 'bg-[#EBF7FD] text-[#0284C7]' },
    { title: 'Total Guru', value: teachers, icon: UserCheck, field: 'totalTeachers', iconBg: 'bg-[#F5F3FF] text-[#7C3AED]' },
    { title: 'Total Universitas', value: universities, icon: GraduationCap, field: 'totalUniversities', iconBg: 'bg-[#E6F8F6] text-[#25A9A1]' },
  ] as const;

  const activeCard = selectedCardIdx !== null ? cards[selectedCardIdx] : null;

  return (
    <>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map((card, idx) => {
          const Icon = card.icon;
          return (
            <div
              key={idx}
              onClick={() => setSelectedCardIdx(idx)}
              className="bg-white border border-[#DCE5EF] rounded-2xl p-5 shadow-2xs hover:shadow-md hover:border-[#25A9A1] transition-all cursor-pointer flex flex-col justify-between group"
              role="button"
              tabIndex={0}
              aria-label={`Buka detail ${card.title}`}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  setSelectedCardIdx(idx);
                }
              }}
            >
              <div>
                <div className="flex items-start justify-between">
                  <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${card.iconBg}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className="p-1 rounded-lg text-[#526579] group-hover:text-[#25A9A1] group-hover:bg-[#E6F8F6] transition-colors">
                    <ChevronRight className="w-4 h-4" />
                  </span>
                </div>

                <p className="text-xs font-semibold text-[#526579] mt-3">{card.title}</p>
                <h3 className="text-[26px] font-extrabold text-[#172B4D] tracking-tight mt-0.5 font-heading">
                  {formatNumber(card.value)}
                </h3>

                <p className="text-xs text-[#526579] mt-2">{regions.length} wilayah</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Detail Modal Dialog */}
      {activeCard && (
        <div
          className="fixed inset-0 z-50 bg-[#153B66]/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setSelectedCardIdx(null)}
          role="dialog"
          aria-modal="true"
          aria-label={activeCard.title}
        >
          <div
            className="bg-white rounded-2xl border border-[#DCE5EF] shadow-2xl max-w-lg w-full p-6 relative animate-in fade-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-start justify-between pb-4 border-b border-[#F1F5F9]">
              <div className="flex items-center gap-3">
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${activeCard.iconBg}`}>
                  {React.createElement(activeCard.icon, { className: 'w-6 h-6' })}
                </div>
                <div>
                  <h3 className="text-lg font-bold text-[#153B66] font-heading">{activeCard.title}</h3>
                  <p className="text-xs text-[#526579] mt-0.5">Rincian per wilayah</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCardIdx(null)}
                aria-label="Tutup Dialog"
                className="p-1.5 rounded-lg text-[#526579] hover:bg-slate-100 hover:text-[#172B4D] transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Core Metric Banner */}
            <div className="my-5 p-4 rounded-xl bg-[#F5F8FC] border border-[#DCE5EF] flex items-center justify-between">
              <div>
                <span className="text-xs font-semibold text-[#526579]">{activeCard.title}</span>
                <div className="text-2xl font-black text-[#153B66] font-heading mt-0.5">
                  {formatNumber(activeCard.value)}
                </div>
              </div>
            </div>

            <div className="space-y-2.5 mb-6 max-h-72 overflow-y-auto">
              {distribution(regions.map(row => ({ name: row.name, value: row[activeCard.field] })))
                .sort((a, b) => b.value - a.value).map(item => (
                <div key={item.name} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span>{item.name}</span>
                    <strong>{formatNumber(item.value)} · {item.percent}</strong>
                  </div>
                  <div className="bg-[#F1F5F9] rounded-full h-1.5">
                    <div className="h-full rounded-full bg-[#25A9A1]" style={{ width: item.percent.replace(",", ".") }} />
                  </div>
                </div>
              ))}
            </div>

            {/* Footer Buttons */}
            <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#F1F5F9]">
              <button
                type="button"
                onClick={() => setSelectedCardIdx(null)}
                className="px-4 py-2 text-xs font-bold text-[#526579] hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
              >
                Tutup
              </button>
              <a
                href="/data-explorer"
                className="px-4 py-2 text-xs font-bold bg-[#153B66] hover:bg-[#1f4a7d] text-white rounded-xl shadow-xs transition-colors cursor-pointer"
              >
                Lihat di Data Explorer
              </a>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
