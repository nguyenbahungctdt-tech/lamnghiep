import React, { useState, useEffect, useMemo, useRef } from 'react';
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
  BookOpen,
  RotateCcw,
  Loader2,
  Send,
  Key,
  Trash2,
  ClipboardList,
  ShieldAlert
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

type MainSection = 'workflows' | 'ai_reader' | 'catalog_tools';

interface GroundedCitation {
  index: number;
  docId: string;
  docName: string;
  category: string;
  page: number;
  heading: string;
  text: string;
  chunkIdx: number;
}

interface LegalAIMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  mode?: 'gemini' | 'local';
  citations?: GroundedCitation[];
  matchedDocs?: LegalDocItem[];
  timestamp: string;
}

const MILESTONES = [
  { id: '2026-12-22', label: '22/12/2026 (Hiện tại)' },
  { id: '2027-01-01', label: '01/01/2027 (NĐ 372 Truy xuất)' },
  { id: '2027-01-15', label: '15/01/2027 (Bộ TT 63–67/2026)' },
  { id: '2027-07-01', label: '01/07/2027 (Luật Đất đai 2026)' }
];

const AI_QUICK_QUESTIONS = [
  'Thủ tục chuyển mục đích sử dụng rừng sang mục đích khác và trồng rừng thay thế quy định thế nào?',
  'Mức xử phạt vi phạm hành chính về phá rừng, khai thác gỗ trái phép theo NĐ 146/2026 và ngưỡng hình sự?',
  'Từ 15/01/2027, bộ Thông tư 63–67/2026/TT-BNNMT thay đổi gì về quản lý lâm sản và định mức tuần tra BVR?',
  'Quy định về chi trả dịch vụ môi trường rừng (DVMTR) và tín chỉ các-bon rừng theo NĐ 180/2026?'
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
  const [section, setSection] = useState<MainSection>('workflows');
  const [milestoneDate, setMilestoneDate] = useState<string>('2026-12-22');
  const [commandInput, setCommandInput] = useState('');

  // Hướng dẫn Nghiệp vụ ("Cần làm gì?")
  const [selectedWorkflowId, setSelectedWorkflowId] = useState<string>(DOSSIER_ADVISOR_DOMAINS[0].id);

  // Kho 114 văn bản & Công cụ
  const [docSearch, setDocSearch] = useState('');
  const [domainFilter, setDomainFilter] = useState<'Tất cả' | LegalDomain>('Tất cả');
  const [typeFilter, setTypeFilter] = useState<'Tất cả' | LegalDocType>('Tất cả');
  const [statusFilter, setStatusFilter] = useState<
    'Tất cả' | 'active' | 'upcoming' | 'expired' | 'vbhn' | 'new2026' | 'saved'
  >('Tất cả');
  const [catalogSubView, setCatalogSubView] = useState<'docs' | 'lineage' | 'patrol'>('docs');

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

  // Kho toàn văn (72 file từ notebook-kb.json)
  const [kb, setKb] = useState<KBPayload | null>(null);
  const [kbLoading, setKbLoading] = useState(true);
  const [clauseQuery, setClauseQuery] = useState('');
  const [selectedKbDocId, setSelectedKbDocId] = useState<string>('');
  const [selectedChunkIdx, setSelectedChunkIdx] = useState<number>(0);

  // Máy tính định mức tuần tra (Phụ lục VII TT 67/2026)
  const [patrolArea, setPatrolArea] = useState<number>(500);
  const [patrolBaseNorm, setPatrolBaseNorm] = useState<number>(7.65);
  const [patrolKi, setPatrolKi] = useState<number>(1.0);
  const [patrolKj, setPatrolKj] = useState<number>(1.0);
  const [patrolUnitPrice, setPatrolUnitPrice] = useState<number>(320000);

  // Hỏi đáp AI Pháp lý
  const [aiInput, setAiInput] = useState('');
  const [aiMessages, setAiMessages] = useState<LegalAIMessage[]>([]);
  const [isAnswering, setIsAnswering] = useState(false);
  const [geminiKey, setGeminiKey] = useState<string>(() => {
    try {
      return localStorage.getItem('bvr_gemini_api_key') || '';
    } catch {
      return '';
    }
  });
  const [showKeyModal, setShowKeyModal] = useState(false);
  const [tempKey, setTempKey] = useState(geminiKey);
  const aiEndRef = useRef<HTMLDivElement>(null);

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
    aiEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [aiMessages, isAnswering]);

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

  const stats = useMemo(() => {
    let active = 0;
    let upcoming = 0;
    let expired = 0;
    for (const item of LEGAL_DOCUMENTS) {
      const st = getEffectiveStatus(item, milestoneDate);
      if (st === 'active') active++;
      else if (st === 'upcoming') upcoming++;
      else expired++;
    }
    return { total: LEGAL_DOCUMENTS.length, active, upcoming, expired };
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
      return normalizeVi(`${item.code} ${item.title} ${item.summary} ${item.domain}`).includes(q);
    });
  }, [docSearch, domainFilter, typeFilter, statusFilter, milestoneDate, savedIds]);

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
    return scored.slice(0, 24);
  }, [clauseQuery, indexedKbChunks]);

  const activeKbDoc = useMemo(() => {
    if (!kb || !selectedKbDocId) return null;
    return kb.documents.find((d) => d.id === selectedKbDocId) || null;
  }, [kb, selectedKbDocId]);

  const selectedWorkflow = useMemo(
    () => DOSSIER_ADVISOR_DOMAINS.find((d) => d.id === selectedWorkflowId) || DOSSIER_ADVISOR_DOMAINS[0],
    [selectedWorkflowId]
  );

  const patrolTotalDays = useMemo(
    () => Math.round(patrolArea * patrolBaseNorm * patrolKi * patrolKj * 100) / 100,
    [patrolArea, patrolBaseNorm, patrolKi, patrolKj]
  );
  const patrolLaborCost = useMemo(
    () => Math.round(patrolTotalDays * patrolUnitPrice),
    [patrolTotalDays, patrolUnitPrice]
  );
  const patrolMaterialCap = useMemo(() => Math.round(patrolLaborCost * 0.05), [patrolLaborCost]);

  const toggleSaveDoc = (id: string) => {
    setSavedIds((prev) => {
      const exists = prev.includes(id);
      const next = exists ? prev.filter((x) => x !== id) : [...prev, id];
      onTriggerToast?.(exists ? 'Đã bỏ lưu văn bản.' : 'Đã lưu văn bản vào danh sách theo dõi.');
      return next;
    });
  };

  const openDocInReader = (doc: LegalDocItem) => {
    if (kb) {
      const hint = normalizeVi(doc.kbMatchHint || doc.code.split('/')[0]);
      const match = kb.documents.find((k) => normalizeVi(k.name).includes(hint));
      if (match) {
        setSelectedKbDocId(match.id);
        setSelectedChunkIdx(0);
        setSelectedDoc(null);
        setSection('ai_reader');
        onTriggerToast?.(`Đã mở toàn văn "${match.name}" ở trình đọc bên phải`);
        return;
      }
    }
    setClauseQuery(doc.code.split('/')[0]);
    setSelectedDoc(null);
    setSection('ai_reader');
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

  // Truy xuất nguồn cho Hỏi đáp AI
  const retrieveGroundedContext = (question: string) => {
    const normQ = normalizeVi(question);
    const stop = new Set(['la', 'va', 'cua', 'cho', 'trong', 'theo', 'voi', 'cac', 'nhung', 'duoc', 'co', 'khong', 'khi', 'nao', 'nhu', 'the', 'tai', 'tu', 'den', 'de', 'gi', 'sao', 'bao', 'nhieu', 'hay', 'hoac', 've']);
    const tokens = Array.from(new Set(normQ.split(' ').filter((w) => w.length >= 2 && !stop.has(w))));

    const matchedDocs = LEGAL_DOCUMENTS.map((doc) => {
      const hay = normalizeVi(`${doc.code} ${doc.title} ${doc.summary} ${doc.domain} ${doc.transitionalNote || ''}`);
      let sc = 0;
      if (normQ.includes(normalizeVi(doc.code.split('/')[0]))) sc += 14;
      for (const t of tokens) {
        if (hay.includes(t)) sc += 3;
      }
      if (getEffectiveStatus(doc, milestoneDate) === 'active') sc += 1;
      return { doc, sc };
    })
      .filter((x) => x.sc >= 3)
      .sort((a, b) => b.sc - a.sc)
      .slice(0, 5)
      .map((x) => x.doc);

    const scoredChunks: (typeof indexedKbChunks[number] & { sc: number })[] = [];
    for (const ch of indexedKbChunks) {
      let sc = 0;
      let hits = 0;
      if (normQ.length >= 4 && ch.normText.includes(normQ)) sc += 14;
      for (const t of tokens) {
        if (ch.normText.includes(t)) {
          hits++;
          sc += 2.5;
        }
        if (ch.normDoc.includes(t)) sc += 2;
      }
      if (hits >= 2) sc += hits * 1.5;
      if (hits > 0 && sc > 2) scoredChunks.push({ ...ch, sc });
    }
    scoredChunks.sort((a, b) => b.sc - a.sc);

    const citations: GroundedCitation[] = [];
    const perDoc: Record<string, number> = {};
    for (const ch of scoredChunks) {
      if ((perDoc[ch.docId] || 0) >= 2) continue;
      perDoc[ch.docId] = (perDoc[ch.docId] || 0) + 1;
      citations.push({
        index: citations.length + 1,
        docId: ch.docId,
        docName: ch.docName,
        category: ch.category,
        page: ch.page,
        heading: ch.heading,
        text: ch.text,
        chunkIdx: ch.chunkIdx
      });
      if (citations.length >= 6) break;
    }
    return { matchedDocs, citations };
  };

  const buildLocalExpertAnswer = (
    question: string,
    matchedDocs: LegalDocItem[],
    citations: GroundedCitation[]
  ): string => {
    if (matchedDocs.length === 0 && citations.length === 0) {
      return `I. KẾT QUẢ TRA CỨU\nChưa tìm thấy điều khoản khớp trực tiếp cho câu hỏi: "${question}" tại mốc ${formatDateVi(milestoneDate)}.\n\nII. GỢI Ý\n• Dùng từ khóa chuyên ngành rõ hơn (VD: "trồng rừng thay thế", "NĐ 146/2026", "tuần tra bảo vệ rừng", "chuyển mục đích sử dụng rừng").\n• Hoặc gắn Gemini API Key miễn phí để AI tổng hợp và giải đáp rộng hơn kèm nguồn tham chiếu.`;
    }
    const lines: string[] = [`I. CĂN CỨ PHÁP LÝ ÁP DỤNG (TẠI MỐC ${formatDateVi(milestoneDate)})`];
    matchedDocs.forEach((doc) => {
      const st = getEffectiveStatus(doc, milestoneDate);
      const stText = st === 'active' ? 'Đang hiệu lực' : st === 'upcoming' ? 'Sắp hiệu lực' : 'Hết HL / Chuyển tiếp';
      lines.push(`• ${doc.code} — ${doc.title} [${stText}]`);
    });
    lines.push(`\nII. NỘI DUNG QUY ĐỊNH & CẦN LÀM GÌ`);
    if (citations.length > 0) {
      citations.slice(0, 4).forEach((c) => {
        lines.push(`• [${c.index}] ${c.docName} (Trang ${c.page}): ${c.text.replace(/\s+/g, ' ').slice(0, 260).trim()}...`);
      });
    } else {
      matchedDocs.forEach((doc) => lines.push(`• ${doc.code}: ${doc.summary}`));
    }
    lines.push(`\nIII. NGUỒN TIN CẬY ĐỐI CHIẾU\n• Bấm các thẻ trích dẫn [1]..[${citations.length}] bên dưới để mở thẳng trang gốc bên phải, hoặc kiểm tra trên vanban.chinhphu.vn / vbpl.vn / vnforest.gov.vn.`);
    return lines.join('\n');
  };

  const callGeminiLegalAI = async (
    question: string,
    matchedDocs: LegalDocItem[],
    citations: GroundedCitation[],
    apiKey: string
  ): Promise<string> => {
    const docContext = matchedDocs
      .map((doc) => `- ${doc.code} | ${doc.title} | Tóm tắt: ${doc.summary} ${doc.transitionalNote || ''}`)
      .join('\n');
    const chunkContext = citations
      .map((c) => `[${c.index}] ${c.docName} (Trang ${c.page}):\n${c.text}`)
      .join('\n\n---\n\n');

    const prompt = `Bạn là Chuyên gia Pháp chế & Nghiệp vụ Lâm nghiệp Việt Nam.
Hãy trả lời câu hỏi sau tại mốc hiệu lực ${formatDateVi(milestoneDate)} theo cấu trúc rõ ràng:
1. CĂN CỨ PHÁP LÝ (trích rõ [1], [2]... và số hiệu văn bản từ nguồn dưới đây).
2. CẦN LÀM GÌ? (hướng dẫn từng bước cụ thể, hồ sơ cần chuẩn bị, thẩm quyền giải quyết).
3. LƯU Ý THỰC TẾ & NGUỒN TIN CẬY THAM CHIẾU (vanban.chinhphu.vn, vbpl.vn, vnforest.gov.vn, mae.gov.vn).
Không bịa đặt số hiệu văn bản ngoài thực tế.

CÂU HỎI: ${question}

VĂN BẢN LIÊN QUAN:
${docContext || '(Không có)'}

TRÍCH ĐOẠN TÀI LIỆU GỐC:
${chunkContext || '(Không có)'}`;

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.2 }
        })
      }
    );
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    const txt = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!txt) throw new Error('Không có phản hồi từ Gemini.');
    return txt;
  };

  const handleAskAI = async (customQ?: string) => {
    const q = (customQ ?? aiInput).trim();
    if (!q || isAnswering) return;
    if (!customQ) setAiInput('');
    setSection('ai_reader');

    const userMsg: LegalAIMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: q,
      timestamp: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
    };
    setAiMessages((prev) => [...prev, userMsg]);
    setIsAnswering(true);

    const { matchedDocs, citations } = retrieveGroundedContext(q);
    if (citations.length > 0) {
      setSelectedKbDocId(citations[0].docId);
      setSelectedChunkIdx(citations[0].chunkIdx);
    }

    let content = '';
    let mode: 'gemini' | 'local' = 'local';
    if (geminiKey.trim()) {
      try {
        content = await callGeminiLegalAI(q, matchedDocs, citations, geminiKey.trim());
        mode = 'gemini';
      } catch {
        content = buildLocalExpertAnswer(q, matchedDocs, citations);
        onTriggerToast?.('Gemini tạm gián đoạn, hệ thống đã đối chiếu trực tiếp từ nguồn cục bộ.');
      }
    } else {
      content = buildLocalExpertAnswer(q, matchedDocs, citations);
    }

    setAiMessages((prev) => [
      ...prev,
      {
        id: `a-${Date.now()}`,
        role: 'assistant',
        content,
        mode,
        citations,
        matchedDocs,
        timestamp: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
      }
    ]);
    setIsAnswering(false);
  };

  const statusBadge = (st: 'active' | 'upcoming' | 'expired') => {
    if (st === 'active') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-[#0d3b2e]">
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
    <div className="bg-[#f2f5f3] min-h-screen py-6">
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 space-y-5">
        {/* 1. BÀN LÀM VIỆC PHÁP CHẾ ĐẶC TRƯNG GIS.VN (COMMAND DESK HEADER) */}
        <div className="bg-gradient-to-r from-[#0b2e24] via-[#124838] to-[#19644d] text-white rounded-3xl p-5 sm:p-6 shadow-xl border border-[#24a77e]/30 space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-white/10 border border-white/20 text-amber-300 flex items-center justify-center shrink-0">
                <NavLegalIcon className="w-6 h-6" />
              </div>
              <div>
                <div className="text-[11px] font-bold uppercase tracking-widest text-emerald-300">
                  Bàn làm việc Pháp chế Lâm nghiệp • Gis.vn
                </div>
                <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight">
                  Tra Cứu Quy Định &amp; Hướng Dẫn Thực Hiện Nghiệp Vụ
                </h1>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1.5 bg-black/25 border border-white/20 rounded-xl px-3 py-1.5 text-xs">
                <Clock className="w-3.5 h-3.5 text-amber-300" />
                <span className="text-emerald-100">Mốc:</span>
                <select
                  value={milestoneDate}
                  onChange={(e) => {
                    setMilestoneDate(e.target.value);
                    onTriggerToast?.(`Đã chuyển mốc hiệu lực sang ${formatDateVi(e.target.value)}`);
                  }}
                  className="bg-transparent font-bold text-amber-300 focus:outline-none cursor-pointer"
                >
                  {MILESTONES.map((m) => (
                    <option key={m.id} value={m.id} className="text-slate-900">
                      {m.label}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                onClick={() => {
                  setTempKey(geminiKey);
                  setShowKeyModal(true);
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 border transition ${
                  geminiKey
                    ? 'bg-amber-400 text-slate-950 border-amber-300'
                    : 'bg-white/10 hover:bg-white/20 text-white border-white/25'
                }`}
              >
                <Key className="w-3.5 h-3.5" />
                {geminiKey ? 'Gemini AI: Đang bật' : 'Gắn Gemini AI'}
              </button>

              <button
                type="button"
                onClick={() => window.print()}
                className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/20 text-xs font-semibold flex items-center gap-1.5"
              >
                <Printer className="w-3.5 h-3.5" />
                In
              </button>
            </div>
          </div>

          {/* THANH TÌM KIẾM & HỎI NHANH THỐNG NHẤT */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!commandInput.trim()) return;
              handleAskAI(commandInput.trim());
            }}
            className="flex flex-col sm:flex-row gap-2"
          >
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-emerald-700 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={commandInput}
                onChange={(e) => setCommandInput(e.target.value)}
                placeholder="Bạn đang cần làm thủ tục gì hoặc hỏi quy định nào? (VD: trồng rừng thay thế, khai thác gỗ, xử phạt NĐ 146...)"
                className="w-full pl-10 pr-4 py-3 text-xs sm:text-sm bg-white text-slate-900 rounded-xl border-0 focus:outline-none focus:ring-2 focus:ring-amber-400 shadow-inner"
              />
            </div>
            <button
              type="submit"
              className="px-5 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs sm:text-sm flex items-center justify-center gap-1.5 shrink-0 shadow"
            >
              <LegalSealIcon className="w-4 h-4" />
              Hỏi AI Pháp lý
            </button>
            <button
              type="button"
              onClick={() => {
                setDocSearch(commandInput);
                setSection('catalog_tools');
                setCatalogSubView('docs');
              }}
              className="px-4 py-3 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/25 font-bold text-xs sm:text-sm shrink-0"
            >
              Tìm trong {stats.total} VB
            </button>
          </form>
        </div>

        {/* 2. BỐ CỤC 2 CỘT ĐẶC TRƯNG: THANH ĐIỀU HƯỚNG TRÁI + KHÔNG GIAN LÀM VIỆC PHẢI */}
        <div className="grid lg:grid-cols-12 gap-5 items-start">
          {/* CỘT TRÁI: 3 PHÂN HỆ CHÍNH + THỐNG KÊ NHANH */}
          <aside className="lg:col-span-3 space-y-4">
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-2.5 space-y-1.5">
              {[
                {
                  id: 'workflows' as MainSection,
                  title: '1. Hướng dẫn: Cần làm gì?',
                  sub: '8 quy trình thủ tục từng bước',
                  icon: ClipboardList
                },
                {
                  id: 'ai_reader' as MainSection,
                  title: '2. Hỏi đáp AI & Đọc Toàn văn',
                  sub: `Đối chiếu ${kb?.stats.withText || 72} file + Gemini`,
                  icon: LegalSealIcon
                },
                {
                  id: 'catalog_tools' as MainSection,
                  title: `3. Kho ${stats.total} Văn bản & Định mức`,
                  sub: 'Danh mục, Phả hệ, Tính tuần tra',
                  icon: BookOpen
                }
              ].map((nav) => {
                const Icon = nav.icon;
                const active = section === nav.id;
                return (
                  <button
                    key={nav.id}
                    type="button"
                    onClick={() => setSection(nav.id)}
                    className={`w-full text-left p-3 rounded-xl transition flex items-start gap-3 ${
                      active
                        ? 'bg-[#0d3b2e] text-white shadow-sm'
                        : 'hover:bg-emerald-50/70 text-slate-800'
                    }`}
                  >
                    <div
                      className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                        active ? 'bg-amber-400 text-slate-950' : 'bg-emerald-50 text-[#0d3b2e]'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="font-bold text-xs sm:text-sm leading-snug">{nav.title}</div>
                      <div className={`text-[11px] mt-0.5 ${active ? 'text-emerald-200' : 'text-slate-500'}`}>
                        {nav.sub}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Trạng thái hiệu lực tại mốc */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 space-y-2.5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Hiệu lực tại {formatDateVi(milestoneDate)}
              </div>
              <div className="grid grid-cols-3 gap-2 text-center">
                <button
                  type="button"
                  onClick={() => {
                    setStatusFilter('active');
                    setSection('catalog_tools');
                    setCatalogSubView('docs');
                  }}
                  className="p-2 rounded-xl bg-emerald-50 border border-emerald-200 hover:border-emerald-400"
                >
                  <div className="text-base font-extrabold text-[#0d3b2e]">{stats.active}</div>
                  <div className="text-[10px] font-semibold text-emerald-800">Hiệu lực</div>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setStatusFilter('upcoming');
                    setSection('catalog_tools');
                    setCatalogSubView('docs');
                  }}
                  className="p-2 rounded-xl bg-amber-50 border border-amber-200 hover:border-amber-400"
                >
                  <div className="text-base font-extrabold text-amber-900">{stats.upcoming}</div>
                  <div className="text-[10px] font-semibold text-amber-800">Sắp HL</div>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setStatusFilter('expired');
                    setSection('catalog_tools');
                    setCatalogSubView('docs');
                  }}
                  className="p-2 rounded-xl bg-rose-50 border border-rose-200 hover:border-rose-400"
                >
                  <div className="text-base font-extrabold text-rose-800">{stats.expired}</div>
                  <div className="text-[10px] font-semibold text-rose-700">Hết HL</div>
                </button>
              </div>
              <button
                type="button"
                onClick={() => {
                  setStatusFilter('saved');
                  setSection('catalog_tools');
                  setCatalogSubView('docs');
                }}
                className="w-full py-2 rounded-xl bg-slate-50 hover:bg-amber-50 border border-slate-200 text-xs font-bold text-slate-700 flex items-center justify-center gap-1.5"
              >
                <Bookmark className="w-3.5 h-3.5 text-amber-600" />
                Văn bản đã lưu ({savedIds.length})
              </button>
            </div>

            {/* 4 Thông số cốt lõi nhanh */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 space-y-2">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Thông số cốt lõi nhanh
              </div>
              {CORE_LEGAL_METRICS.slice(0, 4).map((m) => (
                <div key={m.id} className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-bold text-[#0d3b2e]">{m.citation}</span>
                    <span className="font-extrabold text-slate-900">{m.value}</span>
                  </div>
                  <div className="text-[11px] text-slate-600 mt-0.5">{m.label}</div>
                </div>
              ))}
            </div>
          </aside>

          {/* CỘT PHẢI: KHÔNG GIAN LÀM VIỆC CHÍNH */}
          <main className="lg:col-span-9 space-y-5">
            {/* ============================================================ */}
            {/* MỤC 1: HƯỚNG DẪN NGHIỆP VỤ CỤ THỂ ("CẦN LÀM GÌ?") */}
            {/* ============================================================ */}
            {section === 'workflows' && (
              <div className="space-y-4">
                <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
                        Chọn tình huống / nghiệp vụ để xem hướng dẫn: Cần làm gì?
                      </h2>
                      <p className="text-xs text-slate-500">
                        Trình bày rõ quy trình từng bước, hồ sơ cần chuẩn bị, thẩm quyền giải quyết và căn cứ pháp lý tại mốc {formatDateVi(milestoneDate)}.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleAskAI(`Hướng dẫn chi tiết và lưu ý thực tế về: ${selectedWorkflow.name}`)}
                      className="px-3.5 py-2 rounded-xl bg-[#0d3b2e] hover:bg-[#145543] text-white text-xs font-bold flex items-center gap-1.5"
                    >
                      <LegalSealIcon className="w-3.5 h-3.5 text-amber-300" />
                      Hỏi sâu hơn bằng AI
                    </button>
                  </div>

                  <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-2">
                    {DOSSIER_ADVISOR_DOMAINS.map((wf) => {
                      const active = wf.id === selectedWorkflow.id;
                      return (
                        <button
                          key={wf.id}
                          type="button"
                          onClick={() => setSelectedWorkflowId(wf.id)}
                          className={`p-3 rounded-xl border text-left transition ${
                            active
                              ? 'bg-[#0d3b2e] text-white border-[#0d3b2e] shadow-sm'
                              : 'bg-slate-50/80 hover:bg-emerald-50/60 text-slate-800 border-slate-200'
                          }`}
                        >
                          <div className={`text-[10px] font-bold uppercase ${active ? 'text-amber-300' : 'text-[#16654c]'}`}>
                            {wf.domain}
                          </div>
                          <div className="font-bold text-xs mt-0.5 leading-snug">{wf.name}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* PHIẾU HƯỚNG DẪN CHI TIẾT */}
                <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6 space-y-5">
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
                    <div>
                      <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-100 text-[#0d3b2e]">
                        {selectedWorkflow.domain} • Mốc chuyển giao {selectedWorkflow.milestoneDate}
                      </span>
                      <h3 className="text-xl font-extrabold text-slate-900 mt-2">
                        {selectedWorkflow.name}
                      </h3>
                    </div>
                  </div>

                  {/* 1. CẦN LÀM GÌ? (4 BƯỚC CỤ THỂ) */}
                  <div className="space-y-2.5">
                    <div className="text-xs font-extrabold uppercase tracking-wider text-[#0d3b2e] flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-[#24a77e]" />
                      1. Cần làm gì? (Quy trình thực hiện từng bước)
                    </div>
                    <div className="grid sm:grid-cols-2 gap-3">
                      {selectedWorkflow.steps.map((st, idx) => (
                        <div key={idx} className="p-3.5 rounded-xl bg-emerald-50/60 border border-emerald-200 text-xs sm:text-sm text-slate-800 leading-relaxed">
                          {st}
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* 2. HỒ SƠ CẦN CHUẨN BỊ & THẨM QUYỀN */}
                  <div className="grid md:grid-cols-2 gap-4">
                    <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                      <div className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
                        2. Hồ sơ &amp; Biểu mẫu cần chuẩn bị
                      </div>
                      <ul className="space-y-1.5 text-xs text-slate-700 list-disc pl-4 leading-relaxed">
                        {selectedWorkflow.dossiers.map((docItem, idx) => (
                          <li key={idx}>{docItem}</li>
                        ))}
                      </ul>
                    </div>

                    <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                      <div className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
                        3. Thẩm quyền &amp; Thời hạn giải quyết
                      </div>
                      <p className="text-xs text-slate-700 leading-relaxed">{selectedWorkflow.authority}</p>
                    </div>
                  </div>

                  {/* 3. CĂN CỨ PHÁP LÝ TRƯỚC / SAU MỐC */}
                  <div className="grid md:grid-cols-2 gap-4">
                    <div className="p-3.5 rounded-xl bg-white border border-slate-200 space-y-1">
                      <div className="text-[11px] font-bold uppercase text-slate-500">
                        Áp dụng trước mốc {selectedWorkflow.milestoneDate}
                      </div>
                      <p className="text-xs text-slate-800 leading-relaxed">{selectedWorkflow.preMilestone}</p>
                    </div>
                    <div className="p-3.5 rounded-xl bg-emerald-50/40 border border-emerald-200 space-y-1">
                      <div className="text-[11px] font-bold uppercase text-[#0d3b2e]">
                        Áp dụng từ mốc {selectedWorkflow.milestoneDate}
                      </div>
                      <p className="text-xs text-slate-900 font-medium leading-relaxed">{selectedWorkflow.postMilestone}</p>
                    </div>
                  </div>

                  {/* 4. CẢNH BÁO RỦI RO & CHUYỂN TIẾP */}
                  <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 space-y-1.5 text-xs text-amber-950">
                    <div className="font-extrabold uppercase tracking-wider text-amber-900 flex items-center gap-1.5">
                      <ShieldAlert className="w-4 h-4" />
                      4. Lưu ý rủi ro thực địa &amp; Quy định chuyển tiếp
                    </div>
                    <p className="leading-relaxed"><strong>Lưu ý thực tế:</strong> {selectedWorkflow.riskNote}</p>
                    <p className="leading-relaxed"><strong>Chuyển tiếp hồ sơ:</strong> {selectedWorkflow.transitionRule}</p>
                  </div>

                  {/* 5. VĂN BẢN GỐC LIÊN QUAN */}
                  <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold text-slate-600">Văn bản căn cứ:</span>
                    {selectedWorkflow.relatedCodes.map((code) => {
                      const matched = LEGAL_DOCUMENTS.find((x) => x.code === code);
                      return (
                        <button
                          key={code}
                          type="button"
                          onClick={() => matched && setSelectedDoc(matched)}
                          className="px-3 py-1.5 rounded-xl bg-white hover:bg-emerald-50 border border-slate-200 hover:border-[#24a77e] text-xs font-bold text-[#0d3b2e]"
                        >
                          {code} →
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* ============================================================ */}
            {/* MỤC 2: HỎI ĐÁP AI & TRÌNH ĐỌC TOÀN VĂN SONG SONG */}
            {/* ============================================================ */}
            {section === 'ai_reader' && (
              <div className="grid xl:grid-cols-12 gap-4 items-start">
                {/* Cột trái: Hỏi đáp AI & Tìm điều khoản */}
                <div className="xl:col-span-6 bg-white rounded-2xl border border-slate-200 shadow-sm flex flex-col h-[700px] overflow-hidden">
                  <div className="px-4 py-3 border-b border-slate-100 bg-slate-50 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <LegalSealIcon className="w-4 h-4 text-[#0d3b2e]" />
                      <span className="font-extrabold text-xs sm:text-sm text-slate-900">
                        Hỏi đáp AI Pháp lý ({geminiKey ? 'Gemini + Nguồn chuẩn' : 'Đối chiếu cục bộ'})
                      </span>
                    </div>
                    {aiMessages.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setAiMessages([])}
                        className="text-xs text-slate-500 hover:text-rose-600 flex items-center gap-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Làm mới
                      </button>
                    )}
                  </div>

                  <div className="flex-1 overflow-y-auto p-4 space-y-3.5">
                    {aiMessages.length === 0 ? (
                      <div className="space-y-4 py-3">
                        <div className="p-4 rounded-2xl bg-emerald-50/60 border border-emerald-200 text-xs text-slate-700 leading-relaxed">
                          Đặt bất kỳ câu hỏi nào — hệ thống tự động đối chiếu trên <strong>114 văn bản pháp quy</strong> và <strong>{kb?.stats.totalChunks.toLocaleString('vi-VN') || '5.814'} đoạn toàn văn</strong>, kết hợp <strong>Gemini AI</strong> (khi bật) và luôn hiển thị nguồn tin cậy bên dưới để kiểm chứng.
                        </div>
                        <div className="space-y-2">
                          <div className="text-[11px] font-bold uppercase text-slate-400">Câu hỏi mẫu nhanh</div>
                          {AI_QUICK_QUESTIONS.map((q) => (
                            <button
                              key={q}
                              type="button"
                              onClick={() => handleAskAI(q)}
                              className="w-full text-left px-3.5 py-2.5 rounded-xl bg-slate-50 hover:bg-emerald-50 border border-slate-200 text-xs font-medium text-slate-800 flex items-center justify-between gap-2"
                            >
                              <span>{q}</span>
                              <ChevronRight className="w-4 h-4 text-[#0d3b2e] shrink-0" />
                            </button>
                          ))}
                        </div>
                      </div>
                    ) : (
                      aiMessages.map((msg) => (
                        <div key={msg.id} className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
                          <div
                            className={`max-w-[96%] rounded-2xl px-4 py-3 text-xs sm:text-sm leading-relaxed ${
                              msg.role === 'user'
                                ? 'bg-[#0d3b2e] text-white rounded-br-sm'
                                : 'bg-slate-50 border border-slate-200 text-slate-800 rounded-bl-sm'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2 mb-1 text-[10px] opacity-75">
                              <span className="font-bold">
                                {msg.role === 'user' ? 'Bạn' : msg.mode === 'gemini' ? 'Gemini AI (Có nguồn)' : 'Đối chiếu nguồn chuẩn'}
                              </span>
                              <span>{msg.timestamp}</span>
                            </div>
                            <div className="whitespace-pre-line">{msg.content}</div>

                            {msg.matchedDocs && msg.matchedDocs.length > 0 && (
                              <div className="mt-2.5 pt-2 border-t border-slate-200 flex flex-wrap gap-1.5">
                                {msg.matchedDocs.map((d) => (
                                  <button
                                    key={d.id}
                                    type="button"
                                    onClick={() => setSelectedDoc(d)}
                                    className="px-2 py-0.5 rounded bg-white border border-emerald-200 text-[11px] font-bold text-[#0d3b2e]"
                                  >
                                    {d.code}
                                  </button>
                                ))}
                              </div>
                            )}

                            {msg.citations && msg.citations.length > 0 && (
                              <div className="mt-2 pt-2 border-t border-slate-200 space-y-1">
                                {msg.citations.map((c) => (
                                  <button
                                    key={`${c.docId}-${c.chunkIdx}`}
                                    type="button"
                                    onClick={() => {
                                      setSelectedKbDocId(c.docId);
                                      setSelectedChunkIdx(c.chunkIdx);
                                    }}
                                    className="w-full text-left px-2.5 py-1.5 rounded-lg bg-white hover:bg-emerald-50 border border-slate-200 text-[11px] flex items-center justify-between gap-2"
                                  >
                                    <span className="truncate font-semibold">[{c.index}] {c.docName}</span>
                                    <span className="text-[#0d3b2e] font-bold shrink-0">Trang {c.page} →</span>
                                  </button>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                      ))
                    )}
                    {isAnswering && (
                      <div className="flex items-center gap-2 text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 w-fit">
                        <Loader2 className="w-4 h-4 animate-spin text-[#0d3b2e]" />
                        Đang truy xuất nguồn và tổng hợp câu trả lời...
                      </div>
                    )}
                    <div ref={aiEndRef} />
                  </div>

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      handleAskAI();
                    }}
                    className="p-3 border-t border-slate-100 flex items-center gap-2"
                  >
                    <input
                      type="text"
                      value={aiInput}
                      onChange={(e) => setAiInput(e.target.value)}
                      placeholder="Đặt câu hỏi pháp luật lâm nghiệp..."
                      className="flex-1 px-3 py-2 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#24a77e]"
                    />
                    <button
                      type="submit"
                      disabled={isAnswering || !aiInput.trim()}
                      className="px-4 py-2 rounded-xl bg-[#0d3b2e] hover:bg-[#145543] disabled:bg-slate-300 text-white text-xs font-bold flex items-center gap-1"
                    >
                      <Send className="w-3.5 h-3.5" />
                      Hỏi
                    </button>
                  </form>
                </div>

                {/* Cột phải: Tra cứu nhanh điều khoản & Trình đọc văn bản gốc */}
                <div className="xl:col-span-6 bg-white rounded-2xl border border-slate-200 shadow-sm flex flex-col h-[700px] overflow-hidden">
                  <div className="p-3.5 border-b border-slate-100 bg-slate-50 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-extrabold text-xs sm:text-sm text-slate-900 truncate">
                        {activeKbDoc ? activeKbDoc.name : 'Trình đọc Văn bản Gốc'}
                      </span>
                      {activeKbDoc && (
                        <div className="flex items-center gap-1.5 text-xs shrink-0">
                          <button
                            type="button"
                            disabled={selectedChunkIdx <= 0}
                            onClick={() => setSelectedChunkIdx((p) => Math.max(0, p - 1))}
                            className="px-2 py-1 rounded border border-slate-200 bg-white disabled:opacity-40"
                          >
                            ←
                          </button>
                          <span className="font-bold">
                            Tr.{activeKbDoc.chunks[selectedChunkIdx]?.page || 1}
                          </span>
                          <button
                            type="button"
                            disabled={selectedChunkIdx >= activeKbDoc.chunks.length - 1}
                            onClick={() => setSelectedChunkIdx((p) => Math.min(activeKbDoc.chunks.length - 1, p + 1))}
                            className="px-2 py-1 rounded border border-slate-200 bg-white disabled:opacity-40"
                          >
                            →
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const txt = activeKbDoc.chunks[selectedChunkIdx]?.text || '';
                              navigator.clipboard?.writeText(`${activeKbDoc.name} (Trang ${activeKbDoc.chunks[selectedChunkIdx]?.page}):\n${txt}`);
                              onTriggerToast?.('Đã sao chép trích dẫn.');
                            }}
                            className="px-2 py-1 rounded bg-[#0d3b2e] text-white font-semibold flex items-center gap-1"
                          >
                            <Copy className="w-3 h-3" /> Chép
                          </button>
                        </div>
                      )}
                    </div>

                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={clauseQuery}
                        onChange={(e) => setClauseQuery(e.target.value)}
                        placeholder="Lọc nhanh điều khoản trong 72 file (VD: trồng rừng thay thế, Điều 14)..."
                        className="w-full pl-8 pr-7 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#24a77e]"
                      />
                      {clauseQuery && (
                        <button
                          type="button"
                          onClick={() => setClauseQuery('')}
                          className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  {clauseQuery.trim() && (
                    <div className="max-h-48 overflow-y-auto border-b border-slate-200 p-2.5 space-y-1.5 bg-emerald-50/30">
                      {kbLoading ? (
                        <div className="text-xs text-slate-500 p-2">Đang tải...</div>
                      ) : fullTextMatches.length === 0 ? (
                        <div className="text-xs text-slate-500 p-2">Không tìm thấy đoạn khớp "{clauseQuery}".</div>
                      ) : (
                        fullTextMatches.map((m) => (
                          <button
                            key={`${m.docId}-${m.chunkIdx}`}
                            type="button"
                            onClick={() => {
                              setSelectedKbDocId(m.docId);
                              setSelectedChunkIdx(m.chunkIdx);
                            }}
                            className="w-full text-left p-2 rounded-lg bg-white hover:bg-emerald-50 border border-slate-200 text-[11px]"
                          >
                            <div className="flex justify-between font-bold text-[#0d3b2e]">
                              <span className="truncate">{m.docName}</span>
                              <span className="shrink-0 ml-2">Tr.{m.page}</span>
                            </div>
                            <div className="text-slate-600 line-clamp-2 mt-0.5">{m.text}</div>
                          </button>
                        ))
                      )}
                    </div>
                  )}

                  <div className="flex-1 overflow-y-auto p-5 text-xs sm:text-sm text-slate-800 leading-relaxed whitespace-pre-line">
                    {activeKbDoc?.chunks[selectedChunkIdx]?.text || 'Chọn trích dẫn hoặc gõ từ khóa để đọc toàn văn.'}
                  </div>
                </div>
              </div>
            )}

            {/* ============================================================ */}
            {/* MỤC 3: KHO 114 VĂN BẢN, PHẢ HỆ & ĐỊNH MỨC */}
            {/* ============================================================ */}
            {section === 'catalog_tools' && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 bg-white rounded-2xl border border-slate-200 p-3 shadow-sm">
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      { id: 'docs' as const, label: `Danh mục ${LEGAL_DOCUMENTS.length} Văn bản`, icon: BookOpen },
                      { id: 'lineage' as const, label: 'Phả hệ Sửa đổi – Hợp nhất', icon: GitBranch },
                      { id: 'patrol' as const, label: 'Tính Định mức Tuần tra BVR', icon: Calculator }
                    ].map((sv) => {
                      const Icon = sv.icon;
                      return (
                        <button
                          key={sv.id}
                          type="button"
                          onClick={() => setCatalogSubView(sv.id)}
                          className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition ${
                            catalogSubView === sv.id
                              ? 'bg-[#0d3b2e] text-white'
                              : 'bg-slate-50 hover:bg-emerald-50 text-slate-700 border border-slate-200'
                          }`}
                        >
                          <Icon className="w-3.5 h-3.5" />
                          {sv.label}
                        </button>
                      );
                    })}
                  </div>

                  {catalogSubView === 'docs' && (
                    <button
                      type="button"
                      onClick={exportCatalogCsv}
                      className="px-3 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-[#0d3b2e] border border-emerald-200 text-xs font-bold flex items-center gap-1.5"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Xuất Excel (CSV)
                    </button>
                  )}
                </div>

                {catalogSubView === 'docs' && (
                  <div className="space-y-3">
                    <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-3">
                      <div className="flex flex-col md:flex-row gap-2">
                        <div className="relative flex-1">
                          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                          <input
                            type="text"
                            value={docSearch}
                            onChange={(e) => setDocSearch(e.target.value)}
                            placeholder="Tìm số hiệu, tên văn bản..."
                            className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl"
                          />
                        </div>
                        <select
                          value={typeFilter}
                          onChange={(e) => setTypeFilter(e.target.value as 'Tất cả' | LegalDocType)}
                          className="px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl"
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
                          className="px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl"
                        >
                          <option value="Tất cả">Tất cả trạng thái</option>
                          <option value="active">Đang hiệu lực</option>
                          <option value="upcoming">Sắp có hiệu lực</option>
                          <option value="expired">Hết hiệu lực / Chuyển tiếp</option>
                          <option value="vbhn">Chỉ Văn bản hợp nhất</option>
                          <option value="new2026">Mới bổ sung 2026</option>
                          <option value="saved">Đã lưu ({savedIds.length})</option>
                        </select>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap gap-1.5">
                          {(['Tất cả', 'Lâm nghiệp', 'Đất đai & Đất rừng', 'PCCC, CNCH & Cháy rừng'] as const).map((dom) => (
                            <button
                              key={dom}
                              type="button"
                              onClick={() => setDomainFilter(dom)}
                              className={`px-3 py-1 rounded-lg text-xs font-bold ${
                                domainFilter === dom ? 'bg-[#0d3b2e] text-white' : 'bg-slate-100 text-slate-700'
                              }`}
                            >
                              {dom}
                            </button>
                          ))}
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setDocSearch('');
                            setDomainFilter('Tất cả');
                            setTypeFilter('Tất cả');
                            setStatusFilter('Tất cả');
                          }}
                          className="text-xs text-slate-500 hover:text-[#0d3b2e] font-semibold flex items-center gap-1"
                        >
                          <RotateCcw className="w-3 h-3" /> Đặt lại ({filteredDocs.length} VB)
                        </button>
                      </div>
                    </div>

                    <div className="grid md:grid-cols-2 gap-3">
                      {filteredDocs.map((doc) => {
                        const st = getEffectiveStatus(doc, milestoneDate);
                        return (
                          <div
                            key={doc.id}
                            onClick={() => setSelectedDoc(doc)}
                            className="bg-white rounded-2xl border border-slate-200 hover:border-[#24a77e] p-4 cursor-pointer transition shadow-sm flex flex-col justify-between gap-2"
                          >
                            <div>
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-extrabold text-[#0d3b2e] bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded">
                                  {doc.code}
                                </span>
                                {statusBadge(st)}
                              </div>
                              <h3 className="font-bold text-sm text-slate-900 mt-1.5 leading-snug">{doc.title}</h3>
                              <p className="text-xs text-slate-600 line-clamp-2 mt-1">{doc.summary}</p>
                            </div>
                            <div className="flex items-center justify-between text-[11px] text-slate-500 pt-2 border-t border-slate-100">
                              <span>{doc.domain} • HL: {formatDateVi(doc.effectiveDate)}</span>
                              <span className="text-[#0d3b2e] font-bold">Xem chi tiết →</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {catalogSubView === 'lineage' && (
                  <div className="space-y-3">
                    {LEGAL_LINEAGES.map((chain) => (
                      <div key={chain.id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
                        <div>
                          <h3 className="font-extrabold text-slate-900 text-sm sm:text-base">{chain.title}</h3>
                          <p className="text-xs text-slate-500">{chain.subtitle}</p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          {chain.steps.map((step, idx) => {
                            const matched = LEGAL_DOCUMENTS.find((x) => x.code === step.code);
                            return (
                              <React.Fragment key={step.code}>
                                <button
                                  type="button"
                                  onClick={() => matched && setSelectedDoc(matched)}
                                  className="p-2.5 rounded-xl bg-slate-50 hover:bg-emerald-50 border border-slate-200 text-left min-w-[160px]"
                                >
                                  <div className="text-xs font-extrabold text-[#0d3b2e]">{step.code}</div>
                                  <div className="text-xs font-bold text-slate-900">{step.label}</div>
                                  <div className="text-[10px] text-slate-500">{step.note}</div>
                                </button>
                                {idx < chain.steps.length - 1 && <ChevronRight className="w-4 h-4 text-slate-400 hidden sm:block" />}
                              </React.Fragment>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {catalogSubView === 'patrol' && (
                  <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4 max-w-2xl">
                    <div>
                      <h3 className="font-extrabold text-slate-900 text-base flex items-center gap-2">
                        <Calculator className="w-5 h-5 text-[#0d3b2e]" />
                        Bảng tính Định mức Tuần tra Bảo vệ rừng (Phụ lục VII TT 67/2026)
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">Công thức: Diện tích (ha) × Định mức cơ bản × Ki × Kj</p>
                    </div>
                    <div className="grid sm:grid-cols-2 gap-3 text-xs">
                      <label className="space-y-1">
                        <span className="font-bold text-slate-700">Diện tích rừng (ha)</span>
                        <input type="number" value={patrolArea} onChange={(e) => setPatrolArea(Math.max(0, Number(e.target.value)))} className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
                      </label>
                      <label className="space-y-1">
                        <span className="font-bold text-slate-700">Định mức cơ bản (7,28–8,03)</span>
                        <input type="number" step="0.01" value={patrolBaseNorm} onChange={(e) => setPatrolBaseNorm(Math.max(0, Number(e.target.value)))} className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
                      </label>
                      <label className="space-y-1">
                        <span className="font-bold text-slate-700">Hệ số khoảng cách (Ki)</span>
                        <select value={patrolKi} onChange={(e) => setPatrolKi(Number(e.target.value))} className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white">
                          <option value={1.0}>1,00 (Gần / Thuận lợi)</option>
                          <option value={1.05}>1,05 (Vùng xa / Khó khăn)</option>
                        </select>
                      </label>
                      <label className="space-y-1">
                        <span className="font-bold text-slate-700">Hệ số nguồn gốc rừng (Kj)</span>
                        <select value={patrolKj} onChange={(e) => setPatrolKj(Number(e.target.value))} className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white">
                          <option value={1.0}>1,00 (Rừng trồng)</option>
                          <option value={1.05}>1,05 (Rừng tự nhiên)</option>
                        </select>
                      </label>
                      <label className="sm:col-span-2 space-y-1">
                        <span className="font-bold text-slate-700">Đơn giá ngày công (đồng/công)</span>
                        <input type="number" step="10000" value={patrolUnitPrice} onChange={(e) => setPatrolUnitPrice(Math.max(0, Number(e.target.value)))} className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
                      </label>
                    </div>
                    <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 space-y-1.5 text-xs">
                      <div className="flex justify-between"><span>Tổng ngày công tuần tra:</span><strong className="text-[#0d3b2e] text-sm">{patrolTotalDays.toLocaleString('vi-VN')} công</strong></div>
                      <div className="flex justify-between"><span>Kinh phí nhân công:</span><strong className="text-slate-900 text-sm">{patrolLaborCost.toLocaleString('vi-VN')} đ</strong></div>
                      <div className="flex justify-between"><span>Trần vật tư, trang bị (≤ 5%):</span><strong className="text-amber-800">{patrolMaterialCap.toLocaleString('vi-VN')} đ</strong></div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </main>
        </div>
      </div>

      {/* DRAWER CHI TIẾT VĂN BẢN */}
      {selectedDoc && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex justify-end">
          <div className="bg-white w-full max-w-xl h-full overflow-y-auto shadow-2xl border-l border-slate-200 p-6 space-y-4">
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-xs font-extrabold text-[#0d3b2e]">
                    {selectedDoc.code}
                  </span>
                  {statusBadge(getEffectiveStatus(selectedDoc, milestoneDate))}
                </div>
                <h2 className="text-lg font-extrabold text-slate-900 mt-2 leading-snug">{selectedDoc.title}</h2>
              </div>
              <button type="button" onClick={() => setSelectedDoc(null)} className="p-2 rounded-xl hover:bg-slate-100">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5 bg-slate-50 border border-slate-200 rounded-2xl p-3.5 text-xs">
              <div><span className="text-slate-500">Lĩnh vực:</span><div className="font-bold">{selectedDoc.domain}</div></div>
              <div><span className="text-slate-500">Loại:</span><div className="font-bold">{selectedDoc.docType}</div></div>
              <div><span className="text-slate-500">Ban hành:</span><div className="font-bold">{formatDateVi(selectedDoc.issueDate)}</div></div>
              <div><span className="text-slate-500">Hiệu lực:</span><div className="font-bold text-[#0d3b2e]">{formatDateVi(selectedDoc.effectiveDate)}</div></div>
            </div>

            <div className="space-y-1">
              <div className="text-xs font-bold uppercase text-slate-500">Tóm tắt quy định</div>
              <p className="text-sm text-slate-700 leading-relaxed bg-slate-50 p-3.5 rounded-2xl border border-slate-200">{selectedDoc.summary}</p>
            </div>

            {selectedDoc.transitionalNote && (
              <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-950">
                <strong>Lưu ý chuyển tiếp:</strong> {selectedDoc.transitionalNote}
              </div>
            )}

            <div className="space-y-1">
              <div className="text-xs font-bold uppercase text-slate-500">Ghi chú cá nhân</div>
              <textarea
                rows={3}
                value={docNotes[selectedDoc.id] || ''}
                onChange={(e) => setDocNotes((prev) => ({ ...prev, [selectedDoc.id]: e.target.value }))}
                placeholder="Ghi chú áp dụng..."
                className="w-full p-3 text-xs border border-slate-200 rounded-xl"
              />
            </div>

            <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => openDocInReader(selectedDoc)}
                className="px-4 py-2 rounded-xl bg-[#0d3b2e] text-white text-xs font-bold flex items-center gap-1.5"
              >
                <FileText className="w-3.5 h-3.5" /> Đọc toàn văn
              </button>
              <a
                href={selectedDoc.officialUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2 rounded-xl bg-amber-50 text-amber-900 border border-amber-200 text-xs font-bold flex items-center gap-1.5"
              >
                Cổng TTĐT Chính phủ <ExternalLink className="w-3.5 h-3.5" />
              </a>
              <button
                type="button"
                onClick={() => toggleSaveDoc(selectedDoc.id)}
                className="px-4 py-2 rounded-xl bg-slate-100 text-slate-800 text-xs font-bold"
              >
                {savedIds.includes(selectedDoc.id) ? '★ Đã lưu' : '☆ Lưu'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL CẤU HÌNH GEMINI API KEY */}
      {showKeyModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
                <Key className="w-4 h-4 text-[#0d3b2e]" /> Cấu hình Gemini API Key
              </h3>
              <button type="button" onClick={() => setShowKeyModal(false)} className="p-1 rounded-lg hover:bg-slate-100">
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Dán Gemini API Key (miễn phí từ Google AI Studio, lưu cục bộ trên trình duyệt) để AI giải đáp rộng hơn dựa trên kho 114 văn bản và 72 tài liệu gốc.
            </p>
            <input
              type="password"
              value={tempKey}
              onChange={(e) => setTempKey(e.target.value)}
              placeholder="AIzaSy..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setTempKey('')} className="px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl">
                Xóa Key
              </button>
              <button
                type="button"
                onClick={() => {
                  const trimmed = tempKey.trim();
                  setGeminiKey(trimmed);
                  try {
                    if (trimmed) localStorage.setItem('bvr_gemini_api_key', trimmed);
                    else localStorage.removeItem('bvr_gemini_api_key');
                  } catch {
                    // ignore
                  }
                  setShowKeyModal(false);
                  onTriggerToast?.(trimmed ? 'Đã bật Gemini AI!' : 'Đã tắt Gemini AI.');
                }}
                className="px-4 py-2 text-xs font-bold bg-[#0d3b2e] text-white rounded-xl"
              >
                Lưu cấu hình
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
