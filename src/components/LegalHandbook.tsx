import React, { useState, useEffect, useMemo } from 'react';
import {
  Search,
  ExternalLink,
  X,
  Bookmark,
  Download,
  Printer,
  ChevronRight,
  Clock,
  FileText,
  CheckCircle2,
  AlertTriangle,
  Copy,
  Calculator,
  GitBranch,
  Layers,
  BookOpen,
  RotateCcw,
  Loader2
} from 'lucide-react';
import { NavLegalIcon, LegalSealIcon, ForestryCompassIcon } from './ForestryIcons';
import {
  LEGAL_DOCUMENTS,
  CORE_LEGAL_METRICS,
  LEGAL_LINEAGES,
  DOSSIER_ADVISOR_DOMAINS,
  LegalDocItem,
  LegalDomain,
  LegalDocType
} from '../data/legalHandbookData';

interface KBChunk {
  page: number;
  heading: string;
  text: string;
}

interface KBDocument {
  id: string;
  name: string;
  category: string;
  ext: string;
  hasText: boolean;
  totalChunks: number;
  chunks: KBChunk[];
}

interface KBPayload {
  stats: { totalFiles: number; withText: number; totalChunks: number };
  documents: KBDocument[];
}

type SubTab = 'overview' | 'catalog' | 'fulltext' | 'lineage' | 'advisor';

const MILESTONES = [
  { id: '2026-12-22', label: '22/12/2026 (Hiện tại)' },
  { id: '2027-01-01', label: '01/01/2027 (NĐ 372 Truy xuất)' },
  { id: '2027-01-15', label: '15/01/2027 (Bộ TT 63–67/2026)' },
  { id: '2027-07-01', label: '01/07/2027 (Luật Đất đai 2026)' }
];

function normalizeVi(str: string): string {
  return str
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function formatDateVi(iso: string): string {
  if (!iso) return '—';
  const [y, m, d] = iso.split('-');
  if (!y || !m || !d) return iso;
  return `${d}/${m}/${y}`;
}

function getEffectiveStatus(doc: LegalDocItem, refDateIso: string): 'active' | 'upcoming' | 'expired' {
  if (doc.expireDate && refDateIso >= doc.expireDate) return 'expired';
  if (doc.effectiveDate && refDateIso < doc.effectiveDate) return 'upcoming';
  return 'active';
}

export default function LegalHandbook({
  onTriggerToast
}: {
  onTriggerToast?: (msg: string) => void;
}) {
  const [activeTab, setActiveTab] = useState<SubTab>('overview');
  const [milestoneDate, setMilestoneDate] = useState<string>('2026-12-22');

  // Kho 114 văn bản: tìm kiếm & lọc
  const [docSearch, setDocSearch] = useState('');
  const [domainFilter, setDomainFilter] = useState<'Tất cả' | LegalDomain>('Tất cả');
  const [typeFilter, setTypeFilter] = useState<'Tất cả' | LegalDocType>('Tất cả');
  const [statusFilter, setStatusFilter] = useState<'Tất cả' | 'active' | 'upcoming' | 'expired' | 'vbhn' | 'new2026' | 'saved'>('Tất cả');

  // Drawer chi tiết văn bản
  const [selectedDoc, setSelectedDoc] = useState<LegalDocItem | null>(null);
  const [savedIds, setSavedIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('bvr_legal_saved_ids');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const [docNotes, setDocNotes] = useState<Record<string, string>>(() => {
    try {
      const raw = localStorage.getItem('bvr_legal_doc_notes');
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });

  // Cơ sở dữ liệu toàn văn (72 file PDF/Word từ notebook-kb.json)
  const [kb, setKb] = useState<KBPayload | null>(null);
  const [kbLoading, setKbLoading] = useState(true);
  const [clauseQuery, setClauseQuery] = useState('');
  const [selectedKbDocId, setSelectedKbDocId] = useState<string>('');
  const [selectedChunkIdx, setSelectedChunkIdx] = useState<number>(0);

  // Trợ lý Hồ sơ & Bảng tính định mức tuần tra
  const [advisorDomainId, setAdvisorDomainId] = useState<string>(DOSSIER_ADVISOR_DOMAINS[0].id);
  const [patrolArea, setPatrolArea] = useState<number>(500);
  const [patrolBaseNorm, setPatrolBaseNorm] = useState<number>(7.65);
  const [patrolKi, setPatrolKi] = useState<number>(1.0);
  const [patrolKj, setPatrolKj] = useState<number>(1.0);
  const [patrolUnitPrice, setPatrolUnitPrice] = useState<number>(320000);

  useEffect(() => {
    let cancelled = false;
    const url = new URL('notebook-kb.json', document.baseURI).toString();
    fetch(url)
      .then((r) => (r.ok ? r.json() : null))
      .then((data: KBPayload | null) => {
        if (cancelled) return;
        if (data && Array.isArray(data.documents)) {
          setKb(data);
          const first = data.documents.find((x) => x.hasText);
          if (first) setSelectedKbDocId(first.id);
        }
        setKbLoading(false);
      })
      .catch(() => {
        if (!cancelled) setKbLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem('bvr_legal_saved_ids', JSON.stringify(savedIds));
    } catch {
      // ignore
    }
  }, [savedIds]);

  useEffect(() => {
    try {
      localStorage.setItem('bvr_legal_doc_notes', JSON.stringify(docNotes));
    } catch {
      // ignore
    }
  }, [docNotes]);

  // Thống kê động theo Mốc hiệu lực
  const stats = useMemo(() => {
    let active = 0;
    let upcoming = 0;
    let expired = 0;
    let vbhn = 0;
    let new2026 = 0;
    for (const item of LEGAL_DOCUMENTS) {
      const st = getEffectiveStatus(item, milestoneDate);
      if (st === 'active') active++;
      else if (st === 'upcoming') upcoming++;
      else expired++;
      if (item.docType === 'Văn bản hợp nhất (VBHN)') vbhn++;
      if (item.isNew2026) new2026++;
    }
    return { total: LEGAL_DOCUMENTS.length, active, upcoming, expired, vbhn, new2026 };
  }, [milestoneDate]);

  const filteredDocs = useMemo(() => {
    const q = normalizeVi(docSearch);
    return LEGAL_DOCUMENTS.filter((item) => {
      if (domainFilter !== 'Tất cả' && item.domain !== domainFilter) return false;
      if (typeFilter !== 'Tất cả' && item.docType !== typeFilter) return false;
      const st = getEffectiveStatus(item, milestoneDate);
      if (statusFilter === 'active' && st !== 'active') return false;
      if (statusFilter === 'upcoming' && st !== 'upcoming') return false;
      if (statusFilter === 'expired' && st !== 'expired') return false;
      if (statusFilter === 'vbhn' && item.docType !== 'Văn bản hợp nhất (VBHN)') return false;
      if (statusFilter === 'new2026' && !item.isNew2026) return false;
      if (statusFilter === 'saved' && !savedIds.includes(item.id)) return false;

      if (!q) return true;
      const hay = normalizeVi(`${item.code} ${item.title} ${item.summary} ${item.domain}`);
      return hay.includes(q);
    });
  }, [docSearch, domainFilter, typeFilter, statusFilter, milestoneDate, savedIds]);

  // Chỉ mục hóa toàn văn từ notebook-kb.json để tra cứu tức thì
  const indexedKbChunks = useMemo(() => {
    if (!kb) return [];
    const list: {
      docId: string;
      docName: string;
      category: string;
      chunkIdx: number;
      page: number;
      heading: string;
      text: string;
      normText: string;
      normDoc: string;
    }[] = [];
    for (const doc of kb.documents) {
      if (!doc.hasText) continue;
      const normDoc = normalizeVi(doc.name);
      doc.chunks.forEach((ch, idx) => {
        list.push({
          docId: doc.id,
          docName: doc.name,
          category: doc.category,
          chunkIdx: idx,
          page: ch.page,
          heading: ch.heading,
          text: ch.text,
          normText: normalizeVi(`${ch.heading || ''} ${ch.text}`),
          normDoc
        });
      });
    }
    return list;
  }, [kb]);

  const fullTextMatches = useMemo(() => {
    const q = normalizeVi(clauseQuery);
    if (!q || indexedKbChunks.length === 0) return [];
    const tokens = q.split(' ').filter((w) => w.length >= 2);
    const scored: (typeof indexedKbChunks[number] & { score: number })[] = [];

    for (const ch of indexedKbChunks) {
      let score = 0;
      if (q.length >= 3 && ch.normText.includes(q)) score += 15;
      if (q.length >= 3 && ch.normDoc.includes(q)) score += 8;
      let hit = 0;
      for (const t of tokens) {
        if (ch.normText.includes(t)) {
          hit++;
          score += 3;
        }
        if (ch.normDoc.includes(t)) score += 1.5;
      }
      if (hit > 0 || ch.normDoc.includes(q)) {
        if (hit === tokens.length && tokens.length >= 2) score += 6;
        scored.push({ ...ch, score });
      }
    }
    scored.sort((a, b) => b.score - a.score);
    return scored.slice(0, 30);
  }, [clauseQuery, indexedKbChunks]);

  const activeKbDoc = useMemo(() => {
    if (!kb || !selectedKbDocId) return null;
    return kb.documents.find((d) => d.id === selectedKbDocId) || null;
  }, [kb, selectedKbDocId]);

  const toggleSaveDoc = (id: string) => {
    setSavedIds((prev) => {
      const exists = prev.includes(id);
      const next = exists ? prev.filter((x) => x !== id) : [...prev, id];
      onTriggerToast?.(exists ? 'Đã bỏ lưu văn bản.' : 'Đã lưu văn bản vào danh sách theo dõi.');
      return next;
    });
  };

  const openDocInFullText = (doc: LegalDocItem) => {
    if (kb) {
      const hint = normalizeVi(doc.kbMatchHint || doc.code.split('/')[0]);
      const match = kb.documents.find((k) => normalizeVi(k.name).includes(hint));
      if (match) {
        setSelectedKbDocId(match.id);
        setSelectedChunkIdx(0);
        setSelectedDoc(null);
        setActiveTab('fulltext');
        onTriggerToast?.(`Đã mở toàn văn tài liệu "${match.name}"`);
        return;
      }
    }
    setClauseQuery(doc.code.split('/')[0]);
    setSelectedDoc(null);
    setActiveTab('fulltext');
  };

  const exportCatalogCsv = () => {
    const header = ['STT', 'Số hiệu', 'Tên văn bản', 'Lĩnh vực', 'Loại', 'Ngày ban hành', 'Ngày hiệu lực', 'Trạng thái'];
    const rows = filteredDocs.map((x, idx) => {
      const st = getEffectiveStatus(x, milestoneDate);
      const stLabel = st === 'active' ? 'Đang hiệu lực' : st === 'upcoming' ? 'Sắp hiệu lực' : 'Hết hiệu lực / Chuyển tiếp';
      return [
        idx + 1,
        `"${x.code}"`,
        `"${x.title.replace(/"/g, '""')}"`,
        `"${x.domain}"`,
        `"${x.docType}"`,
        formatDateVi(x.issueDate),
        formatDateVi(x.effectiveDate),
        `"${stLabel}"`
      ].join(',');
    });
    const csv = '\uFEFF' + [header.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Danh_muc_van_ban_Lam_nghiep_${milestoneDate}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    onTriggerToast?.(`Đã xuất ${filteredDocs.length} văn bản ra file Excel (CSV).`);
  };

  const selectedAdvisor = useMemo(
    () => DOSSIER_ADVISOR_DOMAINS.find((d) => d.id === advisorDomainId) || DOSSIER_ADVISOR_DOMAINS[0],
    [advisorDomainId]
  );

  // Tính định mức tuần tra (Phụ lục VII TT 67/2026)
  const patrolTotalDays = useMemo(
    () => Math.round(patrolArea * patrolBaseNorm * patrolKi * patrolKj * 100) / 100,
    [patrolArea, patrolBaseNorm, patrolKi, patrolKj]
  );
  const patrolLaborCost = useMemo(
    () => Math.round(patrolTotalDays * patrolUnitPrice),
    [patrolTotalDays, patrolUnitPrice]
  );
  const patrolMaterialCap = useMemo(() => Math.round(patrolLaborCost * 0.05), [patrolLaborCost]);

  const statusBadge = (st: 'active' | 'upcoming' | 'expired') => {
    if (st === 'active') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-[#16654c]">
          <CheckCircle2 className="w-3 h-3" /> Đang hiệu lực
        </span>
      );
    }
    if (st === 'upcoming') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-900">
          <Clock className="w-3 h-3" /> Sắp hiệu lực
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-rose-100 text-rose-800">
        <AlertTriangle className="w-3 h-3" /> Hết HL / Chuyển tiếp
      </span>
    );
  };

  return (
    <div className="bg-[#f7f4ec] min-h-screen py-6">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-5">
        {/* THANH ĐIỀU KHIỂN TRUNG TÂM & MỐC HIỆU LỰC */}
        <div className="bg-white rounded-2xl border border-[#dfd9c8] shadow-sm p-4 space-y-3">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#16654c] text-amber-300 flex items-center justify-center shrink-0">
                <NavLegalIcon className="w-5 h-5" />
              </div>
              <div>
                <h1 className="text-lg sm:text-xl font-extrabold text-slate-900 tracking-tight">
                  Sổ Tay &amp; Tra Cứu Văn Bản Pháp Luật Lâm Nghiệp
                </h1>
                <p className="text-xs text-slate-500">
                  Liên thông 3 trụ cột: Lâm nghiệp (67) • Đất đai &amp; Đất rừng (29) • PCCC &amp; Cháy rừng (18)
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1.5 bg-[#f7f4ec] border border-[#dfd9c8] rounded-xl px-2.5 py-1.5 text-xs">
                <Clock className="w-3.5 h-3.5 text-[#16654c]" />
                <span className="font-semibold text-slate-700">Mốc hiệu lực:</span>
                <select
                  value={milestoneDate}
                  onChange={(e) => {
                    setMilestoneDate(e.target.value);
                    onTriggerToast?.(`Đã chuyển mốc tra cứu hiệu lực sang ${formatDateVi(e.target.value)}`);
                  }}
                  className="bg-transparent font-bold text-[#16654c] focus:outline-none cursor-pointer"
                >
                  {MILESTONES.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.label}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                onClick={() => {
                  setStatusFilter('saved');
                  setActiveTab('catalog');
                }}
                className="px-3 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-900 text-xs font-bold flex items-center gap-1.5"
              >
                <Bookmark className="w-3.5 h-3.5" />
                Đã lưu ({savedIds.length})
              </button>

              <button
                type="button"
                onClick={() => window.print()}
                className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold flex items-center gap-1.5"
              >
                <Printer className="w-3.5 h-3.5" />
                In
              </button>
            </div>
          </div>

          {/* 5 TAB CHUYÊN ĐỀ RÕ RÀNG */}
          <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100">
            {[
              { id: 'overview' as SubTab, label: 'Tổng quan & Điểm mới', icon: ForestryCompassIcon },
              { id: 'catalog' as SubTab, label: `Kho Văn bản (${LEGAL_DOCUMENTS.length})`, icon: BookOpen },
              { id: 'fulltext' as SubTab, label: `Tra cứu Toàn văn (${kb?.stats.withText || 72} file)`, icon: Search },
              { id: 'lineage' as SubTab, label: 'Phả hệ & Hợp nhất', icon: GitBranch },
              { id: 'advisor' as SubTab, label: 'Trợ lý Hồ sơ & Định mức', icon: Calculator }
            ].map((t) => {
              const Icon = t.icon;
              const active = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTab(t.id)}
                  className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-1.5 transition ${
                    active
                      ? 'bg-[#16654c] text-white shadow-sm'
                      : 'bg-slate-50 hover:bg-emerald-50 text-slate-700 border border-slate-200'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {t.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* ============================================================ */}
        {/* TAB 1: TỔNG QUAN & ĐIỂM MỚI */}
        {/* ============================================================ */}
        {activeTab === 'overview' && (
          <div className="space-y-5">
            {/* HERO BANNER */}
            <div className="bg-gradient-to-br from-[#124e3b] via-[#16654c] to-[#1f7d5f] text-white rounded-3xl p-6 sm:p-8 shadow-lg grid lg:grid-cols-12 gap-6 items-center">
              <div className="lg:col-span-8 space-y-3">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400/20 border border-amber-300/40 text-amber-200 text-[11px] font-bold uppercase tracking-wider">
                  <LegalSealIcon className="w-3.5 h-3.5" />
                  Chuẩn hóa dữ liệu pháp lý • Cập nhật 12/2026
                </span>
                <h2 className="text-2xl sm:text-3xl font-extrabold leading-tight">
                  Hệ thống Tra cứu Pháp luật Chuyên ngành Lâm nghiệp – Đất đai – PCCCR
                </h2>
                <p className="text-xs sm:text-sm text-emerald-100 leading-relaxed max-w-2xl">
                  Tra cứu nhanh {LEGAL_DOCUMENTS.length} văn bản quy phạm pháp luật đã đối chiếu nguồn Cổng TTĐT Chính phủ, tích hợp Bộ lọc mốc hiệu lực (Time Machine), Phả hệ sửa đổi – hợp nhất và Kho toàn văn điều khoản phục vụ Kiểm lâm, Chủ rừng và Tư vấn.
                </p>
                <div className="flex flex-wrap gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => setActiveTab('catalog')}
                    className="px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs sm:text-sm shadow transition"
                  >
                    Mở Kho {LEGAL_DOCUMENTS.length} Văn bản →
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('fulltext')}
                    className="px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/25 font-semibold text-xs sm:text-sm transition"
                  >
                    Tra cứu Toàn văn Điều khoản
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('advisor')}
                    className="px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/25 font-semibold text-xs sm:text-sm transition"
                  >
                    Trợ lý Chọn căn cứ hồ sơ
                  </button>
                </div>
              </div>

              {/* MỐC HIỆU LỰC TRỌNG ĐIỂM */}
              <div className="lg:col-span-4 bg-black/25 border border-white/15 rounded-2xl p-4 space-y-2.5">
                <div className="text-[11px] font-bold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5" />
                  Mốc hiệu lực trọng điểm
                </div>
                {[
                  { date: '01/01/2027', desc: 'NĐ 372/2026 — Định danh & truy xuất nguồn gốc' },
                  { date: '15/01/2027', desc: 'Bộ 05 Thông tư 63–67/2026/TT-BNNMT có hiệu lực' },
                  { date: '01/07/2027', desc: 'Luật Đất đai 2026 (47/2026/QH16) thay Luật 2024' }
                ].map((m) => (
                  <div key={m.date} className="bg-white/10 rounded-xl px-3 py-2 text-xs">
                    <div className="font-extrabold text-amber-200">{m.date}</div>
                    <div className="text-emerald-50/90 text-[11px] mt-0.5">{m.desc}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* 6 KPI CARDS BẤM ĐƯỢC */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              {[
                { label: 'Tổng văn bản', val: stats.total, sub: 'Đã đối chiếu nguồn', filter: 'Tất cả' as const, color: 'text-[#16654c]' },
                { label: 'Đang hiệu lực', val: stats.active, sub: `Tại ${formatDateVi(milestoneDate)}`, filter: 'active' as const, color: 'text-emerald-700' },
                { label: 'Sắp hiệu lực', val: stats.upcoming, sub: 'Chờ mốc chuyển giao', filter: 'upcoming' as const, color: 'text-amber-700' },
                { label: 'Hết HL / Chuyển tiếp', val: stats.expired, sub: 'Đã bị thay thế', filter: 'expired' as const, color: 'text-rose-700' },
                { label: 'Văn bản hợp nhất', val: stats.vbhn, sub: 'VBHN-VPQH / BNNMT', filter: 'vbhn' as const, color: 'text-sky-700' },
                { label: 'Bổ sung mới 2026', val: stats.new2026, sub: 'Cập nhật đợt 12/2026', filter: 'new2026' as const, color: 'text-indigo-700' }
              ].map((kpi) => (
                <button
                  key={kpi.label}
                  type="button"
                  onClick={() => {
                    setStatusFilter(kpi.filter);
                    setDomainFilter('Tất cả');
                    setActiveTab('catalog');
                  }}
                  className="bg-white rounded-2xl border border-[#dfd9c8] hover:border-[#24a77e] p-4 text-left shadow-sm transition group"
                >
                  <div className={`text-2xl font-extrabold ${kpi.color}`}>{kpi.val}</div>
                  <div className="text-xs font-bold text-slate-900 mt-0.5 group-hover:text-[#16654c]">{kpi.label}</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">{kpi.sub}</div>
                </button>
              ))}
            </div>

            {/* 3 TRỤ CỘT PHÁP LUẬT LIÊN THÔNG */}
            <div className="grid md:grid-cols-3 gap-4">
              {[
                {
                  domain: 'Lâm nghiệp' as LegalDomain,
                  count: LEGAL_DOCUMENTS.filter((x) => x.domain === 'Lâm nghiệp').length,
                  desc: 'Luật Lâm nghiệp (68/VBHN), NĐ 156 (13/VBHN), NĐ 146/2026 XLVPHC, Bộ TT 63–67/2026, NĐ 180/2026 Các-bon rừng.'
                },
                {
                  domain: 'Đất đai & Đất rừng' as LegalDomain,
                  count: LEGAL_DOCUMENTS.filter((x) => x.domain === 'Đất đai & Đất rừng').length,
                  desc: 'Luật Đất đai 2024 (44/VBHN), Luật Đất đai 2026 (47/2026/QH16), NĐ 101–103, NĐ 281/2026 và TT 19/2026 địa chính.'
                },
                {
                  domain: 'PCCC, CNCH & Cháy rừng' as LegalDomain,
                  count: LEGAL_DOCUMENTS.filter((x) => x.domain === 'PCCC, CNCH & Cháy rừng').length,
                  desc: 'Luật PCCC & CNCH (58/VBHN), NĐ 105–106, NĐ 347/2026, Công điện 43/CĐ-TTg phòng cháy, chữa cháy rừng.'
                }
              ].map((col) => (
                <div key={col.domain} className="bg-white rounded-2xl border border-[#dfd9c8] p-5 shadow-sm flex flex-col justify-between space-y-3">
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold uppercase tracking-wider text-[#16654c]">{col.domain}</span>
                      <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-[#16654c] font-bold text-xs">
                        {col.count} văn bản
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 mt-2 leading-relaxed">{col.desc}</p>
                  </div>
                  <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => {
                        setDomainFilter(col.domain);
                        setStatusFilter('Tất cả');
                        setActiveTab('catalog');
                      }}
                      className="text-xs font-bold text-[#16654c] hover:underline"
                    >
                      Mở kho văn bản →
                    </button>
                    <span className="text-slate-300">|</span>
                    <button
                      type="button"
                      onClick={() => setActiveTab('lineage')}
                      className="text-xs font-semibold text-slate-600 hover:text-[#16654c]"
                    >
                      Xem phả hệ
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* 8 THÔNG SỐ & MỐC PHÁP LÝ CỐT LÕI */}
            <div className="bg-white rounded-2xl border border-[#dfd9c8] p-5 shadow-sm space-y-3">
              <h3 className="font-extrabold text-slate-900 text-sm sm:text-base flex items-center gap-2">
                <LegalSealIcon className="w-4 h-4 text-[#16654c]" />
                Thông số &amp; Quy định Pháp lý Cốt lõi Cần nhớ
              </h3>
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {CORE_LEGAL_METRICS.map((m) => (
                  <div key={m.id} className="p-3.5 rounded-xl bg-[#f7f4ec]/80 border border-[#dfd9c8] space-y-1">
                    <div className="text-[11px] font-bold text-[#16654c]">{m.citation}</div>
                    <div className="text-sm font-extrabold text-slate-900">{m.value}</div>
                    <div className="text-xs font-semibold text-slate-800">{m.label}</div>
                    <p className="text-[11px] text-slate-600 leading-relaxed">{m.detail}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ============================================================ */}
        {/* TAB 2: KHO VĂN BẢN (114 VĂN BẢN) */}
        {/* ============================================================ */}
        {activeTab === 'catalog' && (
          <div className="space-y-4">
            <div className="bg-white rounded-2xl border border-[#dfd9c8] p-4 shadow-sm space-y-3">
              <div className="flex flex-col md:flex-row gap-2.5">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={docSearch}
                    onChange={(e) => setDocSearch(e.target.value)}
                    placeholder="Tìm số hiệu, tên văn bản hoặc từ khóa (VD: 146/2026, trồng rừng thay thế, 63/2026)..."
                    className="w-full pl-10 pr-8 py-2.5 text-xs sm:text-sm bg-[#f7f4ec]/60 border border-[#dfd9c8] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#24a77e]"
                  />
                  {docSearch && (
                    <button
                      type="button"
                      onClick={() => setDocSearch('')}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>

                <select
                  value={typeFilter}
                  onChange={(e) => setTypeFilter(e.target.value as 'Tất cả' | LegalDocType)}
                  className="px-3 py-2 text-xs sm:text-sm bg-white border border-[#dfd9c8] rounded-xl"
                >
                  <option value="Tất cả">Tất cả loại văn bản</option>
                  <option value="Luật / Bộ luật">Luật / Bộ luật</option>
                  <option value="Văn bản hợp nhất (VBHN)">Văn bản hợp nhất (VBHN)</option>
                  <option value="Nghị định">Nghị định</option>
                  <option value="Thông tư">Thông tư</option>
                  <option value="Quyết định / NQ / CĐ">Quyết định / NQ / CĐ</option>
                </select>

                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
                  className="px-3 py-2 text-xs sm:text-sm bg-white border border-[#dfd9c8] rounded-xl"
                >
                  <option value="Tất cả">Tất cả trạng thái</option>
                  <option value="active">Đang hiệu lực</option>
                  <option value="upcoming">Sắp có hiệu lực</option>
                  <option value="expired">Hết hiệu lực / Chuyển tiếp</option>
                  <option value="vbhn">Chỉ Văn bản hợp nhất</option>
                  <option value="new2026">Mới bổ sung đợt 12/2026</option>
                  <option value="saved">Đã lưu ({savedIds.length})</option>
                </select>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  {(['Tất cả', 'Lâm nghiệp', 'Đất đai & Đất rừng', 'PCCC, CNCH & Cháy rừng'] as const).map((dom) => (
                    <button
                      key={dom}
                      type="button"
                      onClick={() => setDomainFilter(dom)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                        domainFilter === dom
                          ? 'bg-[#16654c] text-white'
                          : 'bg-[#f7f4ec] hover:bg-emerald-50 text-slate-700 border border-[#dfd9c8]'
                      }`}
                    >
                      {dom === 'Tất cả' ? 'Tất cả 3 lĩnh vực' : dom}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={exportCatalogCsv}
                    className="px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-[#16654c] border border-emerald-200 text-xs font-bold flex items-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Xuất Excel (CSV)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDocSearch('');
                      setDomainFilter('Tất cả');
                      setTypeFilter('Tất cả');
                      setStatusFilter('Tất cả');
                    }}
                    className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold flex items-center gap-1"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Đặt lại
                  </button>
                </div>
              </div>
            </div>

            <div className="text-xs text-slate-600 px-1">
              Hiển thị <strong>{filteredDocs.length}</strong> / {LEGAL_DOCUMENTS.length} văn bản tại mốc{' '}
              <strong>{formatDateVi(milestoneDate)}</strong>
            </div>

            <div className="grid md:grid-cols-2 gap-3.5">
              {filteredDocs.map((doc) => {
                const st = getEffectiveStatus(doc, milestoneDate);
                const isSaved = savedIds.includes(doc.id);
                return (
                  <div
                    key={doc.id}
                    onClick={() => setSelectedDoc(doc)}
                    className="bg-white rounded-2xl border border-[#dfd9c8] hover:border-[#24a77e] hover:shadow-md p-4 cursor-pointer transition flex flex-col justify-between gap-2.5 group"
                  >
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-extrabold text-[#16654c] bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-lg">
                          {doc.code}
                        </span>
                        <div className="flex items-center gap-1.5">
                          {doc.isNew2026 && (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
                              Mới 2026
                            </span>
                          )}
                          {statusBadge(st)}
                        </div>
                      </div>
                      <h3 className="font-bold text-sm text-slate-900 group-hover:text-[#16654c] leading-snug">
                        {doc.title}
                      </h3>
                      <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">{doc.summary}</p>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 text-[11px] text-slate-500">
                      <span>
                        {doc.domain} • HL: <strong>{formatDateVi(doc.effectiveDate)}</strong>
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleSaveDoc(doc.id);
                          }}
                          className={`font-semibold ${isSaved ? 'text-amber-600' : 'text-slate-400 hover:text-amber-600'}`}
                        >
                          {isSaved ? '★ Đã lưu' : '☆ Lưu'}
                        </button>
                        <span className="text-[#16654c] font-bold">Chi tiết →</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ============================================================ */}
        {/* TAB 3: TRA CỨU TOÀN VĂN ĐIỀU KHOẢN (72 FILE TỪ NOTEBOOK-KB) */}
        {/* ============================================================ */}
        {activeTab === 'fulltext' && (
          <div className="grid lg:grid-cols-12 gap-4 items-start">
            {/* Cột trái: Tìm kiếm điều khoản */}
            <div className="lg:col-span-5 bg-white rounded-2xl border border-[#dfd9c8] shadow-sm flex flex-col h-[660px] overflow-hidden">
              <div className="p-4 border-b border-slate-100 space-y-2.5 bg-[#f7f4ec]/50">
                <div className="text-xs font-bold text-[#16654c] uppercase tracking-wider">
                  Tra cứu Toàn văn Điều khoản ({kb?.stats.totalChunks.toLocaleString('vi-VN') || '5.814'} đoạn)
                </div>
                <div className="relative">
                  <Search className="w-4 h-4 text-[#24a77e] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={clauseQuery}
                    onChange={(e) => setClauseQuery(e.target.value)}
                    placeholder="Gõ từ khóa điều luật (VD: trồng rừng thay thế, Điều 14, TT 24)..."
                    className="w-full pl-9 pr-8 py-2 text-xs sm:text-sm bg-white border border-[#dfd9c8] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#24a77e]"
                  />
                  {clauseQuery && (
                    <button
                      type="button"
                      onClick={() => setClauseQuery('')}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
                <div className="flex flex-wrap gap-1.5 text-[11px]">
                  {['trồng rừng thay thế', 'chuyển mục đích sử dụng rừng', 'kiểm kê rừng', 'dịch vụ môi trường rừng', 'hồ sơ lâm sản'].map((kw) => (
                    <button
                      key={kw}
                      type="button"
                      onClick={() => setClauseQuery(kw)}
                      className="px-2 py-0.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-[#16654c] border border-emerald-200 font-semibold"
                    >
                      {kw}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-3 space-y-2">
                {kbLoading ? (
                  <div className="py-12 text-center text-xs text-slate-500 flex flex-col items-center gap-2">
                    <Loader2 className="w-6 h-6 animate-spin text-[#24a77e]" />
                    Đang nạp kho toàn văn điều luật...
                  </div>
                ) : !clauseQuery.trim() ? (
                  <div className="space-y-1.5">
                    <div className="text-[11px] font-bold text-slate-500 px-1">
                      Hoặc chọn trực tiếp tài liệu gốc để đọc ({kb?.documents.length || 0} file):
                    </div>
                    {kb?.documents.map((d) => (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => {
                          setSelectedKbDocId(d.id);
                          setSelectedChunkIdx(0);
                        }}
                        className={`w-full text-left p-2.5 rounded-xl border text-xs transition flex items-center justify-between gap-2 ${
                          selectedKbDocId === d.id
                            ? 'bg-emerald-50 border-emerald-300 text-[#16654c] font-bold'
                            : 'bg-slate-50/60 border-slate-200 hover:bg-emerald-50/40 text-slate-700'
                        }`}
                      >
                        <span className="truncate">{d.name}</span>
                        <span className="text-[10px] text-slate-500 shrink-0">{d.totalChunks} tr</span>
                      </button>
                    ))}
                  </div>
                ) : fullTextMatches.length === 0 ? (
                  <div className="py-10 text-center text-xs text-slate-500">
                    Không tìm thấy đoạn văn bản khớp "{clauseQuery}".
                  </div>
                ) : (
                  fullTextMatches.map((m) => (
                    <div
                      key={`${m.docId}-${m.chunkIdx}`}
                      onClick={() => {
                        setSelectedKbDocId(m.docId);
                        setSelectedChunkIdx(m.chunkIdx);
                      }}
                      className={`p-3 rounded-xl border cursor-pointer transition space-y-1 ${
                        selectedKbDocId === m.docId && selectedChunkIdx === m.chunkIdx
                          ? 'bg-emerald-50 border-emerald-400'
                          : 'bg-slate-50/70 border-slate-200 hover:border-[#24a77e]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="font-bold text-[#16654c] truncate">{m.docName}</span>
                        <span className="px-2 py-0.5 rounded bg-white border border-slate-200 text-slate-600 shrink-0">
                          Trang {m.page}
                        </span>
                      </div>
                      <p className="text-xs text-slate-700 line-clamp-3 leading-relaxed">{m.text}</p>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Cột phải: Trình đọc toàn văn tài liệu */}
            <div className="lg:col-span-7 bg-white rounded-2xl border border-[#dfd9c8] shadow-sm flex flex-col h-[660px] overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-100 bg-[#f7f4ec]/60 flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[#16654c]">
                    {activeKbDoc?.category || 'Văn bản toàn văn'}
                  </div>
                  <div className="font-bold text-sm text-slate-900 truncate">
                    {activeKbDoc?.name || 'Chọn tài liệu bên trái để đọc'}
                  </div>
                </div>
                {activeKbDoc && (
                  <div className="flex items-center gap-2 text-xs shrink-0">
                    <button
                      type="button"
                      disabled={selectedChunkIdx <= 0}
                      onClick={() => setSelectedChunkIdx((p) => Math.max(0, p - 1))}
                      className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white disabled:opacity-40"
                    >
                      ← Trang trước
                    </button>
                    <span className="font-bold text-slate-700">
                      Trang {activeKbDoc.chunks[selectedChunkIdx]?.page || 1} / {activeKbDoc.chunks.length}
                    </span>
                    <button
                      type="button"
                      disabled={selectedChunkIdx >= activeKbDoc.chunks.length - 1}
                      onClick={() => setSelectedChunkIdx((p) => Math.min(activeKbDoc.chunks.length - 1, p + 1))}
                      className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white disabled:opacity-40"
                    >
                      Trang sau →
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const txt = activeKbDoc.chunks[selectedChunkIdx]?.text || '';
                        navigator.clipboard?.writeText(`${activeKbDoc.name} (Trang ${activeKbDoc.chunks[selectedChunkIdx]?.page}):\n${txt}`);
                        onTriggerToast?.('Đã sao chép trích dẫn văn bản.');
                      }}
                      className="px-2.5 py-1 rounded-lg bg-[#16654c] text-white font-semibold flex items-center gap-1"
                    >
                      <Copy className="w-3 h-3" />
                      Chép
                    </button>
                  </div>
                )}
              </div>

              <div className="flex-1 overflow-y-auto p-6 text-sm text-slate-800 leading-relaxed whitespace-pre-line">
                {activeKbDoc?.chunks[selectedChunkIdx]?.text || 'Chưa có nội dung hiển thị.'}
              </div>
            </div>
          </div>
        )}

        {/* ============================================================ */}
        {/* TAB 4: PHẢ HỆ & HỢP NHẤT VĂN BẢN */}
        {/* ============================================================ */}
        {activeTab === 'lineage' && (
          <div className="space-y-4">
            {LEGAL_LINEAGES.map((chain) => (
              <div key={chain.id} className="bg-white rounded-2xl border border-[#dfd9c8] p-5 shadow-sm space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-extrabold text-slate-900 text-base">{chain.title}</h3>
                    <p className="text-xs text-slate-500">{chain.subtitle}</p>
                  </div>
                  <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-50 text-[#16654c]">
                    {chain.domain}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {chain.steps.map((step, idx) => {
                    const matched = LEGAL_DOCUMENTS.find((x) => x.code === step.code);
                    return (
                      <React.Fragment key={step.code}>
                        <button
                          type="button"
                          onClick={() => matched && setSelectedDoc(matched)}
                          className="p-3 rounded-xl bg-[#f7f4ec] hover:bg-emerald-50 border border-[#dfd9c8] hover:border-[#24a77e] text-left transition min-w-[175px]"
                        >
                          <div className="text-xs font-extrabold text-[#16654c]">{step.code}</div>
                          <div className="text-xs font-bold text-slate-900 mt-0.5">{step.label}</div>
                          <div className="text-[11px] text-slate-500 mt-0.5">{step.note}</div>
                        </button>
                        {idx < chain.steps.length - 1 && (
                          <ChevronRight className="w-4 h-4 text-slate-400 shrink-0 hidden sm:block" />
                        )}
                      </React.Fragment>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* ============================================================ */}
        {/* TAB 5: TRỢ LÝ HỒ SƠ & TÍNH ĐỊNH MỨC TUẦN TRA BVR */}
        {/* ============================================================ */}
        {activeTab === 'advisor' && (
          <div className="grid lg:grid-cols-12 gap-5 items-start">
            {/* Trợ lý Chọn căn cứ pháp lý hồ sơ */}
            <div className="lg:col-span-7 bg-white rounded-2xl border border-[#dfd9c8] p-5 shadow-sm space-y-4">
              <div>
                <h3 className="font-extrabold text-slate-900 text-base flex items-center gap-2">
                  <ForestryCompassIcon className="w-5 h-5 text-[#16654c]" />
                  Trợ lý Chọn Căn cứ Pháp lý Hồ sơ (Theo Mốc hiệu lực)
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Chọn lĩnh vực nghiệp vụ để xác định đúng văn bản áp dụng trước/sau mốc chuyển giao và điều khoản chuyển tiếp.
                </p>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {DOSSIER_ADVISOR_DOMAINS.map((dom) => (
                  <button
                    key={dom.id}
                    type="button"
                    onClick={() => setAdvisorDomainId(dom.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                      advisorDomainId === dom.id
                        ? 'bg-[#16654c] text-white'
                        : 'bg-[#f7f4ec] hover:bg-emerald-50 text-slate-700 border border-[#dfd9c8]'
                    }`}
                  >
                    {dom.name}
                  </button>
                ))}
              </div>

              <div className="space-y-3 pt-2">
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Trước mốc {selectedAdvisor.milestoneDate}
                  </div>
                  <p className="text-xs sm:text-sm text-slate-800">{selectedAdvisor.preMilestone}</p>
                </div>

                <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200 space-y-1">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[#16654c]">
                    Từ mốc {selectedAdvisor.milestoneDate} trở đi
                  </div>
                  <p className="text-xs sm:text-sm text-slate-900 font-medium">{selectedAdvisor.postMilestone}</p>
                </div>

                <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 space-y-1">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-amber-900">
                    Quy định chuyển tiếp hồ sơ đang xử lý
                  </div>
                  <p className="text-xs sm:text-sm text-amber-950">{selectedAdvisor.transitionRule}</p>
                </div>

                <div className="flex flex-wrap gap-2 pt-1">
                  {selectedAdvisor.relatedCodes.map((code) => {
                    const matched = LEGAL_DOCUMENTS.find((x) => x.code === code);
                    return (
                      <button
                        key={code}
                        type="button"
                        onClick={() => matched && setSelectedDoc(matched)}
                        className="px-3 py-1.5 rounded-lg bg-white hover:bg-emerald-50 border border-[#dfd9c8] text-xs font-bold text-[#16654c]"
                      >
                        {code} →
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Bảng tính định mức tuần tra BVR (Phụ lục VII TT 67/2026) */}
            <div className="lg:col-span-5 bg-white rounded-2xl border border-[#dfd9c8] p-5 shadow-sm space-y-4">
              <div>
                <h3 className="font-extrabold text-slate-900 text-base flex items-center gap-2">
                  <Calculator className="w-5 h-5 text-[#16654c]" />
                  Tính Định mức Tuần tra BVR (PL VII TT 67/2026)
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Công thức: Diện tích (ha) × Định mức cơ bản × Ki × Kj
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <label className="space-y-1">
                  <span className="font-bold text-slate-700">Diện tích rừng (ha)</span>
                  <input
                    type="number"
                    value={patrolArea}
                    onChange={(e) => setPatrolArea(Math.max(0, Number(e.target.value)))}
                    className="w-full px-3 py-2 border border-[#dfd9c8] rounded-xl"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-bold text-slate-700">Định mức cơ bản (7,28–8,03)</span>
                  <input
                    type="number"
                    step="0.01"
                    value={patrolBaseNorm}
                    onChange={(e) => setPatrolBaseNorm(Math.max(0, Number(e.target.value)))}
                    className="w-full px-3 py-2 border border-[#dfd9c8] rounded-xl"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-bold text-slate-700">Hệ số khoảng cách (Ki)</span>
                  <select
                    value={patrolKi}
                    onChange={(e) => setPatrolKi(Number(e.target.value))}
                    className="w-full px-3 py-2 border border-[#dfd9c8] rounded-xl bg-white"
                  >
                    <option value={1.0}>1,00 (Gần / Thuận lợi)</option>
                    <option value={1.05}>1,05 (Vùng xa / Khó khăn)</option>
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="font-bold text-slate-700">Hệ số nguồn gốc rừng (Kj)</span>
                  <select
                    value={patrolKj}
                    onChange={(e) => setPatrolKj(Number(e.target.value))}
                    className="w-full px-3 py-2 border border-[#dfd9c8] rounded-xl bg-white"
                  >
                    <option value={1.0}>1,00 (Rừng trồng)</option>
                    <option value={1.05}>1,05 (Rừng tự nhiên)</option>
                  </select>
                </label>
                <label className="col-span-2 space-y-1">
                  <span className="font-bold text-slate-700">Đơn giá ngày công lao động (đồng/công)</span>
                  <input
                    type="number"
                    step="10000"
                    value={patrolUnitPrice}
                    onChange={(e) => setPatrolUnitPrice(Math.max(0, Number(e.target.value)))}
                    className="w-full px-3 py-2 border border-[#dfd9c8] rounded-xl"
                  />
                </label>
              </div>

              <div className="bg-[#f7f4ec] border border-[#dfd9c8] rounded-2xl p-4 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-slate-600">Tổng định mức ngày công:</span>
                  <strong className="text-base text-[#16654c]">{patrolTotalDays.toLocaleString('vi-VN')} công</strong>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-600">Dự toán kinh phí nhân công:</span>
                  <strong className="text-base text-slate-900">{patrolLaborCost.toLocaleString('vi-VN')} đ</strong>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-600">Trần vật tư, trang bị (≤ 5%):</span>
                  <strong className="text-amber-800">{patrolMaterialCap.toLocaleString('vi-VN')} đ</strong>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* DRAWER CHI TIẾT VĂN BẢN */}
      {selectedDoc && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex justify-end">
          <div className="bg-white w-full max-w-xl h-full overflow-y-auto shadow-2xl border-l border-slate-200 p-6 space-y-4">
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-xs font-extrabold text-[#16654c]">
                    {selectedDoc.code}
                  </span>
                  {statusBadge(getEffectiveStatus(selectedDoc, milestoneDate))}
                </div>
                <h2 className="text-lg font-extrabold text-slate-900 mt-2 leading-snug">
                  {selectedDoc.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedDoc(null)}
                className="p-2 rounded-xl hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5 bg-[#f7f4ec] border border-[#dfd9c8] rounded-2xl p-3.5 text-xs">
              <div>
                <span className="text-slate-500">Lĩnh vực:</span>
                <div className="font-bold text-slate-900">{selectedDoc.domain}</div>
              </div>
              <div>
                <span className="text-slate-500">Loại văn bản:</span>
                <div className="font-bold text-slate-900">{selectedDoc.docType}</div>
              </div>
              <div>
                <span className="text-slate-500">Ngày ban hành:</span>
                <div className="font-bold text-slate-900">{formatDateVi(selectedDoc.issueDate)}</div>
              </div>
              <div>
                <span className="text-slate-500">Ngày hiệu lực:</span>
                <div className="font-bold text-[#16654c]">{formatDateVi(selectedDoc.effectiveDate)}</div>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-500">Tóm tắt nội dung cốt lõi</div>
              <p className="text-sm text-slate-700 leading-relaxed bg-slate-50 p-3.5 rounded-2xl border border-slate-200">
                {selectedDoc.summary}
              </p>
            </div>

            {selectedDoc.transitionalNote && (
              <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-950 space-y-1">
                <div className="font-bold uppercase tracking-wider text-amber-800">Lưu ý chuyển tiếp</div>
                <p>{selectedDoc.transitionalNote}</p>
              </div>
            )}

            <div className="space-y-1.5">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-500">Ghi chú cá nhân (Lưu cục bộ)</div>
              <textarea
                rows={3}
                value={docNotes[selectedDoc.id] || ''}
                onChange={(e) => setDocNotes((prev) => ({ ...prev, [selectedDoc.id]: e.target.value }))}
                placeholder="Ghi chú áp dụng tại địa phương, tiểu khu, hồ sơ..."
                className="w-full p-3 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#24a77e]"
              />
            </div>

            <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => openDocInFullText(selectedDoc)}
                className="px-4 py-2 rounded-xl bg-[#16654c] hover:bg-[#124e3b] text-white text-xs font-bold flex items-center gap-1.5"
              >
                <FileText className="w-3.5 h-3.5" />
                Đọc toàn văn trong Kho
              </button>
              <a
                href={selectedDoc.officialUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 text-xs font-bold flex items-center gap-1.5"
              >
                Cổng TTĐT Chính phủ <ExternalLink className="w-3.5 h-3.5" />
              </a>
              <button
                type="button"
                onClick={() => toggleSaveDoc(selectedDoc.id)}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold"
              >
                {savedIds.includes(selectedDoc.id) ? '★ Đã lưu' : '☆ Lưu văn bản'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
