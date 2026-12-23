import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Search,
  ExternalLink,
  X,
  Download,
  Printer,
  FileText,
  Copy,
  Check,
  Loader2,
  Send,
  Key,
  Upload,
  CheckSquare,
  Square,
  Pin,
  FileDown,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
  Volume2,
  VolumeX,
  FileSignature,
  BarChart3,
  RefreshCw,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  Plus,
  BookOpen,
  ShieldCheck,
  ArrowUpRight,
  Compass,
  Scale,
  Trees,
  Calculator,
  Sparkles,
  CheckCircle2,
  Clapperboard
} from 'lucide-react';
import {
  GeminiMarkdown,
  cleanVietnamesePdfText,
  markdownToExportHtml,
  type MarkdownCitationMeta
} from './GeminiMarkdown';
import GeminiVideoStudio from './GeminiVideoStudio';

interface MaeLegalDoc {
  id: string;
  code: string;
  title: string;
  issueDateRaw: string;
  issueDate: string;
  effectiveDateRaw: string;
  effectiveDate: string;
  detailUrl: string;
  fileUrl: string;
  docType: string;
  topic: string;
  effectiveStatus: 'active' | 'upcoming' | 'expired' | 'unknown';
  expireDate?: string;
  hasFullText?: boolean;
  pageCount?: number;
  replacesCodes?: string[];
  isCustom?: boolean;
  customContent?: string;
}

interface MaeFullTextEntry {
  id: string;
  code: string;
  chunks: { page: number; text: string }[];
}

interface MaePayload {
  source: string;
  updatedAt: string;
  referenceDate: string;
  pagesScanned: number;
  totalScanned: number;
  totalRelevant: number;
  documents: MaeLegalDoc[];
}

interface ChatCitation {
  index: number;
  doc: MaeLegalDoc;
  page?: number;
  excerpt?: string;
  keyPoints?: string[];
  actionSteps?: string[];
  score?: number;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  thoughtText?: string;
  mode?: 'gemini' | 'local';
  citations?: ChatCitation[];
  followUps?: string[];
  queryTokens?: string[];
  searchedCount?: number;
  isStreaming?: boolean;
  timestamp: string;
}

interface StudioNote {
  id: string;
  title: string;
  content: string;
  createdAt: string;
}

type StudioTab = 'detail' | 'studio';

const STARTER_CARDS = [
  {
    category: 'Kiểm kê & GIS',
    icon: Compass,
    prompt: 'Các văn bản mới nhất năm 2026 về kiểm kê rừng, diễn biến rừng và bản đồ GIS?'
  },
  {
    category: 'Lâm sản & Gỗ hợp pháp',
    icon: Scale,
    prompt: 'Tra cứu thông tư về quản lý lâm sản, gỗ hợp pháp và truy xuất nguồn gốc?'
  },
  {
    category: 'Bảo tồn & Sách Đỏ',
    icon: Trees,
    prompt: 'Văn bản nào quy định về loài nguy cấp, quý, hiếm và đa dạng sinh học?'
  },
  {
    category: 'Định mức KT-KT',
    icon: Calculator,
    prompt: 'Quy định về định mức kinh tế - kỹ thuật lâm sinh và giống cây trồng lâm nghiệp?'
  }
];

function GeminiForestSparkle({
  className = 'w-5 h-5',
  animated = false
}: {
  className?: string;
  animated?: boolean;
}) {
  return (
    <svg
      viewBox="0 0 28 28"
      fill="none"
      className={`${className} ${animated ? 'gemini-sparkle-spin' : ''}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="geminiForestGrad" x1="2" y1="2" x2="26" y2="26" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#0d3b2e" />
          <stop offset="52%" stopColor="#1e8e68" />
          <stop offset="100%" stopColor="#34d399" />
        </linearGradient>
      </defs>
      <path
        d="M14 2C14.65 8.85 19.15 13.35 26 14C19.15 14.65 14.65 19.15 14 26C13.35 19.15 8.85 14.65 2 14C8.85 13.35 13.35 8.85 14 2Z"
        fill="url(#geminiForestGrad)"
      />
    </svg>
  );
}

function normalizeVi(str: string): string {
  return str
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9\s/]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function hasExactWord(normText: string, token: string): boolean {
  if (!token) return false;
  return new RegExp(`(?:^|\\s)${escapeRegExp(token)}(?:$|\\s)`).test(normText);
}

function buildNgrams(tokens: string[], n: number): string[] {
  const out: string[] = [];
  for (let i = 0; i <= tokens.length - n; i++) {
    out.push(tokens.slice(i, i + n).join(' '));
  }
  return out;
}

function getEffectiveLabel(doc: MaeLegalDoc): string {
  if (doc.isCustom) return 'Tài liệu riêng';
  const todayIso = new Date().toISOString().slice(0, 10);
  if (doc.effectiveDate) {
    if (doc.effectiveDate > todayIso) return `Chưa HL (${doc.effectiveDateRaw || doc.effectiveDate})`;
    return `Hiệu lực ${doc.effectiveDateRaw || doc.effectiveDate}`;
  }
  return 'Xem trong file PDF';
}

function getEffectiveBadge(doc: MaeLegalDoc) {
  if (doc.isCustom) {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-semibold bg-amber-50 text-amber-800 border border-amber-200/80">
        Tài liệu riêng
      </span>
    );
  }
  const todayIso = new Date().toISOString().slice(0, 10);
  if (doc.effectiveDate) {
    if (doc.effectiveDate > todayIso) {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-semibold bg-amber-50 text-amber-800 border border-amber-200/80">
          Chưa HL ({doc.effectiveDateRaw || doc.effectiveDate})
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-semibold bg-emerald-50 text-[#0d5940] border border-emerald-200/90">
        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
        Còn hiệu lực
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-medium bg-slate-100 text-slate-600 border border-slate-200/80">
      Xem ngày HL trong file
    </span>
  );
}

/** Highlights matched Vietnamese keywords inside the full-text PDF viewer */
function renderHighlightedText(text: string, terms: string[]): React.ReactNode {
  const validTerms = terms.filter((t) => t.trim().length >= 2).slice(0, 8);
  if (!validTerms.length) return text;
  const pattern = new RegExp(`(${validTerms.map(escapeRegExp).join('|')})`, 'gi');
  const segments = text.split(pattern);
  return segments.map((seg, i) =>
    i % 2 === 1 ? (
      <mark key={i} className="bg-amber-200/80 text-slate-950 rounded px-0.5 font-medium">
        {seg}
      </mark>
    ) : (
      <React.Fragment key={i}>{seg}</React.Fragment>
    )
  );
}

export default function LegalHandbook({
  onTriggerToast
}: {
  onTriggerToast?: (msg: string) => void;
}) {
  const [showSourcesPanel, setShowSourcesPanel] = useState(true);
  const [showRightPanel, setShowRightPanel] = useState(true);
  const [studioTab, setStudioTab] = useState<StudioTab>('detail');

  // Dữ liệu tự động từ https://mae.gov.vn/van-ban-phap-luat.htm
  const [maeMeta, setMaeMeta] = useState<Omit<MaePayload, 'documents'> | null>(null);
  const [maeDocs, setMaeDocs] = useState<MaeLegalDoc[]>([]);
  const [fullTextMap, setFullTextMap] = useState<Record<string, { page: number; text: string }[]>>({});
  const [statusCounts, setStatusCounts] = useState({
    active: 0,
    expired: 0,
    upcoming: 0,
    unknown: 0,
    withFullText: 0
  });
  const [activePageIdx, setActivePageIdx] = useState(0);
  const [citedPageNotice, setCitedPageNotice] = useState<number | null>(null);
  const [highlightTerms, setHighlightTerms] = useState<string[]>([]);
  const [docPageSearch, setDocPageSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Nguồn riêng do người dùng tải từ máy tính
  const [customDocs, setCustomDocs] = useState<MaeLegalDoc[]>(() => {
    try {
      const raw = localStorage.getItem('bvr_mae_custom_docs');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const [showAddModal, setShowAddModal] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newBody, setNewBody] = useState('');

  // Bộ lọc cột trái
  const [sourceSearch, setSourceSearch] = useState('');
  const [topicFilter, setTopicFilter] = useState('Tất cả');
  const [typeFilter, setTypeFilter] = useState('Tất cả');
  const [checkedIds, setCheckedIds] = useState<Set<string>>(new Set());
  const [activeDoc, setActiveDoc] = useState<MaeLegalDoc | null>(null);

  // Hỏi đáp kiểu Gemini
  const [aiInput, setAiInput] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isAnswering, setIsAnswering] = useState(false);
  const [thinkingStage, setThinkingStage] = useState('');
  const [expandedTraces, setExpandedTraces] = useState<Record<string, boolean>>({});
  const [copiedMsgId, setCopiedMsgId] = useState<string | null>(null);
  const [speakingMsgId, setSpeakingMsgId] = useState<string | null>(null);
  const [geminiKey, setGeminiKey] = useState<string>(() => {
    try {
      return localStorage.getItem('bvr_gemini_api_key') || '';
    } catch {
      return '';
    }
  });
  const [showKeyModal, setShowKeyModal] = useState(false);
  const [tempKey, setTempKey] = useState(geminiKey);
  const [videoStudioOpen, setVideoStudioOpen] = useState(false);
  const [answerStyle, setAnswerStyle] = useState<'auto' | 'steps' | 'compare' | 'brief'>('auto');
  const [videoStudioSeed, setVideoStudioSeed] = useState<{
    topic: string;
    sourceText: string;
    legalCode?: string;
  }>({ topic: '', sourceText: '' });
  const chatScrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Studio Notes
  const [studioNotes, setStudioNotes] = useState<StudioNote[]>(() => {
    try {
      const raw = localStorage.getItem('bvr_mae_studio_notes');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const loadMaeData = (isManualRefresh = false) => {
    setLoading(true);
    setLoadError(null);
    const metaRaw = `https://raw.githubusercontent.com/nguyenbahungctdt-tech/lamnghiep/main/public/mae-legal-docs.json?t=${Date.now()}`;
    const metaLocal = new URL('mae-legal-docs.json', document.baseURI).toString();
    const kbRaw = `https://raw.githubusercontent.com/nguyenbahungctdt-tech/lamnghiep/main/public/mae-fulltext-kb.json?t=${Date.now()}`;
    const kbLocal = new URL('mae-fulltext-kb.json', document.baseURI).toString();

    const metaReq = fetch(metaRaw)
      .then((r) => (r.ok ? r.json() : fetch(metaLocal).then((lr) => (lr.ok ? lr.json() : null))))
      .catch(() => fetch(metaLocal).then((lr) => (lr.ok ? lr.json() : null)));

    const kbReq = fetch(kbRaw)
      .then((r) => (r.ok ? r.json() : fetch(kbLocal).then((lr) => (lr.ok ? lr.json() : null))))
      .catch(() => fetch(kbLocal).then((lr) => (lr.ok ? lr.json() : null)));

    Promise.all([metaReq, kbReq])
      .then(([data, kbData]: [MaePayload | null, { docs?: MaeFullTextEntry[] } | null]) => {
        if (!data || !Array.isArray(data.documents)) {
          throw new Error('Không đọc được dữ liệu mae-legal-docs.json');
        }
        const todayIso = new Date().toISOString().slice(0, 10);
        let activeC = 0;
        let expiredC = 0;
        let upcomingC = 0;
        let unknownC = 0;

        // Loại bỏ văn bản hết hiệu lực & tạm giữ văn bản chưa có hiệu lực
        const usableDocs: MaeLegalDoc[] = [];
        for (const d of data.documents) {
          const isExp = d.effectiveStatus === 'expired' || (d.expireDate && todayIso >= d.expireDate);
          const isUp = !isExp && (d.effectiveStatus === 'upcoming' || (d.effectiveDate && d.effectiveDate > todayIso));
          if (isExp) {
            expiredC++;
            continue;
          }
          if (isUp) {
            upcomingC++;
            continue;
          }
          if (d.effectiveDate) activeC++;
          else unknownC++;
          usableDocs.push(d);
        }

        const ftMap: Record<string, { page: number; text: string }[]> = {};
        if (kbData && Array.isArray(kbData.docs)) {
          for (const entry of kbData.docs) {
            if (entry.id && Array.isArray(entry.chunks) && entry.chunks.length > 0) {
              ftMap[entry.id] = entry.chunks;
            }
          }
        }
        const withFT = usableDocs.filter((d) => Boolean(ftMap[d.id])).length;

        setMaeMeta({
          source: data.source,
          updatedAt: data.updatedAt,
          referenceDate: data.referenceDate,
          pagesScanned: data.pagesScanned,
          totalScanned: data.totalScanned,
          totalRelevant: data.totalRelevant
        });
        setFullTextMap(ftMap);
        setStatusCounts({
          active: activeC,
          expired: expiredC,
          upcoming: upcomingC,
          unknown: unknownC,
          withFullText: withFT
        });
        setMaeDocs(usableDocs);
        setCheckedIds(new Set([...customDocs.map((d) => d.id), ...usableDocs.map((d) => d.id)]));
        setActiveDoc((prev) => prev || usableDocs[0] || null);
        setLoading(false);
        if (isManualRefresh) {
          onTriggerToast?.(
            `Đã đồng bộ ${usableDocs.length} văn bản đang áp dụng (loại ${expiredC} hết HL, giữ ${upcomingC} chưa HL).`
          );
        }
      })
      .catch((err) => {
        setLoadError(`Không tải được kho văn bản Bộ NN&MT (${err.message}).`);
        setLoading(false);
      });
  };

  useEffect(() => {
    loadMaeData(false);
  }, []);

  useEffect(() => {
    const el = chatScrollRef.current;
    if (!el || messages.length === 0) return;
    el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
  }, [messages.length, isAnswering]);

  useEffect(() => {
    try {
      localStorage.setItem('bvr_mae_custom_docs', JSON.stringify(customDocs));
    } catch {
      // ignore
    }
  }, [customDocs]);

  useEffect(() => {
    try {
      localStorage.setItem('bvr_mae_studio_notes', JSON.stringify(studioNotes));
    } catch {
      // ignore
    }
  }, [studioNotes]);

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  // Auto-resize prompt textarea
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 148)}px`;
  }, [aiInput]);

  const allDocs = useMemo(() => [...customDocs, ...maeDocs], [customDocs, maeDocs]);

  const topics = useMemo(
    () => ['Tất cả', ...Array.from(new Set(allDocs.map((d) => d.topic)))],
    [allDocs]
  );

  const docTypes = useMemo(
    () => ['Tất cả', ...Array.from(new Set(allDocs.map((d) => d.docType)))],
    [allDocs]
  );

  const filteredDocs = useMemo(() => {
    const q = normalizeVi(sourceSearch);
    const qRaw = sourceSearch.trim().toLowerCase();
    return allDocs.filter((d) => {
      if (topicFilter !== 'Tất cả' && d.topic !== topicFilter) return false;
      if (typeFilter !== 'Tất cả' && d.docType !== typeFilter) return false;
      if (!q) return true;
      const metaBlob = `${d.code} ${d.title} ${d.topic} ${d.docType} ${d.customContent || ''}`;
      if (metaBlob.toLowerCase().includes(qRaw) || normalizeVi(metaBlob).includes(q)) return true;
      const chunks = fullTextMap[d.id];
      if (chunks && q.length >= 3) {
        return chunks.some((ch) => ch.text.toLowerCase().includes(qRaw) || normalizeVi(ch.text).includes(q));
      }
      return false;
    });
  }, [allDocs, sourceSearch, topicFilter, typeFilter, fullTextMap]);

  const topicStats = useMemo(() => {
    const map: Record<string, number> = {};
    maeDocs.forEach((d) => {
      map[d.topic] = (map[d.topic] || 0) + 1;
    });
    return Object.entries(map).sort((a, b) => b[1] - a[1]);
  }, [maeDocs]);

  // Helper to open a specific document & optionally jump directly to a cited PDF page
  const openDocumentInspector = (doc: MaeLegalDoc, targetPage?: number, terms?: string[]) => {
    setActiveDoc(doc);
    setStudioTab('detail');
    setShowRightPanel(true);
    setDocPageSearch('');
    const chunks = fullTextMap[doc.id] || [];
    if (typeof targetPage === 'number' && chunks.length > 0) {
      const foundIdx = chunks.findIndex((c) => c.page === targetPage);
      setActivePageIdx(foundIdx >= 0 ? foundIdx : 0);
      setCitedPageNotice(targetPage);
    } else {
      setActivePageIdx(0);
      setCitedPageNotice(null);
    }
    if (terms) {
      setHighlightTerms(terms);
    }
  };

  // In-document page matches for the active PDF
  const activeDocChunks = activeDoc ? fullTextMap[activeDoc.id] || [] : [];
  const activeDocMatchingPages = useMemo(() => {
    const q = normalizeVi(docPageSearch);
    if (!q || q.length < 2 || activeDocChunks.length === 0) return [];
    const matches: number[] = [];
    activeDocChunks.forEach((ch, idx) => {
      if (normalizeVi(cleanVietnamesePdfText(ch.text, ch.page)).includes(q)) {
        matches.push(idx);
      }
    });
    return matches;
  }, [activeDocChunks, docPageSearch]);

  const toggleCheck = (id: string) => {
    setCheckedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!newTitle.trim()) setNewTitle(file.name);
    if (/\.(txt|md|csv|json|xml|html)$/i.test(file.name)) {
      const reader = new FileReader();
      reader.onload = () => {
        setNewBody(String(reader.result || '').slice(0, 60000));
        onTriggerToast?.(`Đã nạp nội dung từ file "${file.name}".`);
      };
      reader.readAsText(file, 'utf-8');
    } else {
      setNewBody(
        `[File đính kèm từ máy: ${file.name} (${Math.round(file.size / 1024)} KB)]\nDán thêm nội dung điều khoản cần hỏi để hệ thống phân tích sâu hơn.`
      );
    }
    e.target.value = '';
  };

  const handleAddCustomDoc = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newBody.trim()) return;
    const today = new Date();
    const doc: MaeLegalDoc = {
      id: `custom-${Date.now()}`,
      code: 'FILE-RIÊNG',
      title: newTitle.trim(),
      issueDateRaw: today.toLocaleDateString('vi-VN'),
      issueDate: today.toISOString().slice(0, 10),
      effectiveDateRaw: 'Theo văn bản đính kèm',
      effectiveDate: '',
      detailUrl: '',
      fileUrl: '',
      docType: 'Tài liệu riêng',
      topic: 'Tài liệu từ máy bạn',
      effectiveStatus: 'unknown',
      isCustom: true,
      customContent: newBody.trim()
    };
    setCustomDocs((prev) => [doc, ...prev]);
    setCheckedIds((prev) => new Set(prev).add(doc.id));
    openDocumentInspector(doc);
    setNewTitle('');
    setNewBody('');
    setShowAddModal(false);
    onTriggerToast?.(`Đã thêm "${doc.title}" vào kho nguồn tra cứu.`);
  };

  // Truy xuất chính xác cao (IDF + khớp cụm từ bigram/trigram + ranh giới từ + làm sạch toàn văn PDF)
  const retrieveBestDocs = (
    question: string
  ): { citations: ChatCitation[]; followUps: string[]; rawTerms: string[] } => {
    const qLower = question.toLowerCase().replace(/\s+/g, ' ').trim();
    const normQ = normalizeVi(question);
    const stop = new Set([
      'la', 'va', 'cua', 'cho', 'trong', 'theo', 'voi', 'cac', 'nhung', 'duoc', 'co', 'khong',
      'khi', 'nao', 'nhu', 'the', 'tai', 'tu', 'den', 'de', 'gi', 'sao', 'bao', 'nhieu',
      'hay', 'hoac', 've', 'can', 'lam', 'van', 'ban', 'quy', 'dinh', 'moi', 'nhat', 'nam',
      'cai', 'nay', 'kia', 'mot', 'nha', 'chi', 'ti', 'tiet', 'cu', 'hoi', 'xem', 'tim', 'tra', 'cuu'
    ]);
    const rawWords = Array.from(
      new Set(
        qLower
          .replace(/[?,.;:!()[\]"]/g, ' ')
          .split(/\s+/)
          .filter((w) => w.length >= 2 && !stop.has(normalizeVi(w)))
      )
    );
    const tokens = Array.from(new Set(normQ.split(' ').filter((w) => w.length >= 2 && !stop.has(w))));
    const normBigrams = buildNgrams(normQ.split(' ').filter((w) => w.length >= 2), 2);
    const normTrigrams = buildNgrams(normQ.split(' ').filter((w) => w.length >= 2), 3);
    const codeMatch = question.match(/\b\d{1,4}\/\d{4}\b/);
    const shortCodeMatch = question.match(/\b\d{1,3}\/(?:vbhn|tt|nd|qd)\b/i);

    const pool = allDocs.filter((d) => checkedIds.has(d.id));
    const docFreq: Record<string, number> = {};
    for (const t of tokens) {
      let df = 0;
      for (const d of pool) {
        const meta = normalizeVi(`${d.code} ${d.title} ${d.topic} ${d.customContent || ''}`);
        if (hasExactWord(meta, t)) {
          df++;
          continue;
        }
        const chs = fullTextMap[d.id] || [];
        if (chs.some((c) => hasExactWord(normalizeVi(c.text), t))) df++;
      }
      docFreq[t] = df;
    }
    const idf = (t: string) => Math.log(1 + (pool.length + 1) / ((docFreq[t] || 0) + 1));

    const actionRegex =
      /\b(phải|thực hiện|gồm|bao gồm|trình tự|thủ tục|hồ sơ|thời hạn|không quá|tối thiểu|tối đa|định mức|hệ số|công thức|thẩm quyền|nguyên tắc|trách nhiệm|báo cáo|kiểm tra|nghiệm thu|phê duyệt|giao nộp|tổ chức|hướng dẫn|từ\s+\d|≤|≥|%)\b/i;

    const scored = pool
      .map((doc) => {
        const titleLower = doc.title.toLowerCase();
        const normCode = normalizeVi(doc.code);
        const normTitle = normalizeVi(doc.title);
        const normTopic = normalizeVi(doc.topic);
        const normBody = normalizeVi(doc.customContent || '');
        let score = 0;
        let bestPage: number | undefined;
        let bestExcerpt: string | undefined;

        if (codeMatch && doc.code.includes(codeMatch[0])) score += 60;
        if (shortCodeMatch && normalizeVi(doc.code).includes(normalizeVi(shortCodeMatch[0]))) score += 45;
        if (normQ.length >= 6 && normTitle.includes(normQ)) score += 28;
        if (normQ.length >= 6 && normBody.includes(normQ)) score += 24;

        let titleHits = 0;
        for (const t of tokens) {
          const w = idf(t);
          if (hasExactWord(normCode, t)) score += 10 * w;
          if (hasExactWord(normTitle, t)) {
            titleHits++;
            score += 6.5 * w;
          }
          if (hasExactWord(normTopic, t)) score += 2.5 * w;
          if (normBody && hasExactWord(normBody, t)) score += 3.5 * w;
        }
        for (const rw of rawWords) {
          if (titleLower.includes(rw)) score += 2.5;
        }
        for (const bg of normBigrams) {
          if (normTitle.includes(bg)) score += 9;
        }
        for (const tg of normTrigrams) {
          if (normTitle.includes(tg)) score += 14;
        }

        const pdfChunks = fullTextMap[doc.id] || [];
        const extractedKeyPoints: string[] = [];
        const extractedActionSteps: string[] = [];
        if (pdfChunks.length > 0 && tokens.length > 0) {
          let bestChunkScore = 0;
          let totalChunkHits = 0;
          const scoredClauses: { text: string; page: number; score: number; isAction: boolean }[] = [];

          for (const ch of pdfChunks) {
            const cleanedText = cleanVietnamesePdfText(ch.text, ch.page);
            const rawChLower = cleanedText.toLowerCase();
            const normCh = normalizeVi(cleanedText);
            let chScore = 0;
            if (normQ.length >= 6 && normCh.includes(normQ)) chScore += 28;
            let chHits = 0;
            for (const t of tokens) {
              if (hasExactWord(normCh, t)) {
                chHits++;
                chScore += 3.2 * idf(t);
              }
            }
            for (const rw of rawWords) {
              if (rawChLower.includes(rw)) chScore += 1.2;
            }
            for (const bg of normBigrams) {
              if (normCh.includes(bg)) chScore += 7;
            }
            for (const tg of normTrigrams) {
              if (normCh.includes(tg)) chScore += 12;
            }
            if (chHits >= 2) totalChunkHits++;
            if (chScore > bestChunkScore) {
              bestChunkScore = chScore;
              bestPage = ch.page;
              bestExcerpt = cleanedText;
            }

            if (chHits >= 1) {
              const parts = cleanedText
                .replace(/\s+/g, ' ')
                .split(/(?<=[.;:])\s+(?=[A-ZĐ0-9a-z]\)|[0-9]+\.|Điều\s+\d+|Khoản\s+\d+|[A-ZĐ])/)
                .map((s) => s.trim())
                .filter((s) => s.length >= 38 && s.length <= 360);
              for (const p of parts) {
                const pl = p.toLowerCase();
                const np = normalizeVi(p);
                let ps = 0;
                let phits = 0;
                for (const t of tokens) {
                  if (hasExactWord(np, t)) {
                    phits++;
                    ps += 3.2 * idf(t);
                  }
                }
                if (phits === 0) continue;
                for (const rw of rawWords) {
                  if (pl.includes(rw)) ps += 1.5;
                }
                for (const bg of normBigrams) {
                  if (np.includes(bg)) ps += 6.5;
                }
                const isAct = actionRegex.test(p);
                if (isAct) ps += 3;
                if (/\d/.test(p)) ps += 1.2;
                if (
                  /^(căn cứ|số:|hà nội|cộng hòa|độc lập|nơi nhận|kt\. bộ trưởng|thứ trưởng|bộ trưởng|phụ lục|mẫu số)/i.test(
                    p
                  )
                ) {
                  ps -= 10;
                }
                if (ps >= 4.5) {
                  scoredClauses.push({ text: p, page: ch.page, score: ps, isAction: isAct });
                }
              }
            }
          }

          scoredClauses.sort((a, b) => b.score - a.score);
          const seenClause = new Set<string>();
          for (const sc of scoredClauses) {
            const key = sc.text.slice(0, 55).toLowerCase();
            if (seenClause.has(key)) continue;
            seenClause.add(key);
            const labeled = `**Tr.${sc.page}:** ${sc.text}`;
            if (sc.isAction && extractedActionSteps.length < 5) {
              extractedActionSteps.push(labeled);
            } else if (extractedKeyPoints.length < 4) {
              extractedKeyPoints.push(labeled);
            }
            if (extractedKeyPoints.length >= 4 && extractedActionSteps.length >= 5) break;
          }

          if (bestChunkScore > 0) {
            score += Math.min(48, bestChunkScore) + Math.min(10, totalChunkHits * 1.5);
          }
        }

        if (tokens.length >= 2 && titleHits >= 2) score += titleHits * 2.5;
        if (score > 0 && doc.issueDate >= '2026-01-01') score += 2.5;
        else if (score > 0 && doc.issueDate >= '2025-01-01') score += 1.2;

        return { doc, score, bestPage, bestExcerpt, extractedKeyPoints, extractedActionSteps };
      })
      .filter((x) => x.score >= 5)
      .sort((a, b) => {
        if (b.score !== a.score) return b.score - a.score;
        return (b.doc.issueDate || '').localeCompare(a.doc.issueDate || '');
      })
      .slice(0, 6);

    const citations: ChatCitation[] = scored.map((s, idx) => ({
      index: idx + 1,
      doc: s.doc,
      page: s.bestPage,
      excerpt: s.bestExcerpt,
      keyPoints: s.extractedKeyPoints,
      actionSteps: s.extractedActionSteps,
      score: Math.round(s.score)
    }));

    const topTopic = citations[0]?.doc.topic || 'lâm nghiệp';
    const followUps = [
      citations[0]
        ? `Tóm tắt điểm chính và lưu ý khi áp dụng văn bản ${citations[0].doc.code}?`
        : 'Các văn bản mới nhất năm 2026 của Bộ NN&MT?',
      `Liệt kê các văn bản hiệu lực thuộc chuyên mục "${topTopic}"?`,
      'So sánh những văn bản mới ban hành trong năm 2025–2026 về chủ đề này?'
    ];
    return { citations, followUps, rawTerms: rawWords };
  };

  // Tổng hợp câu trả lời chuẩn Markdown phong cách Gemini khi không dùng API Key
  const buildLocalAccurateAnswer = (question: string, citations: ChatCitation[]): string => {
    if (citations.length === 0) {
      return [
        `Chưa tìm thấy điều khoản khớp trực tiếp trong **${checkedIds.size} nguồn đang chọn** cho truy vấn *"${question}"*.`,
        '',
        '### Gợi ý mở rộng tra cứu',
        '1. Nhấn **Chọn hết** ở cột **Kho nguồn** bên trái để bật toàn bộ văn bản còn hiệu lực của Bộ NN&MT.',
        '2. Thử từ khóa nghiệp vụ ngắn gọn hơn (ví dụ: `kiểm kê rừng`, `truy xuất gỗ`, `định mức tuần tra`, `loài nguy cấp`, hoặc số hiệu như `63/2026`).',
        '3. Kết nối **Gemini AI** ở góc trên để AI tổng hợp, phân tích sâu tình huống pháp lý từ toàn văn PDF.',
        '',
        '> [!TIP] Bạn cũng có thể tải thêm văn bản riêng từ máy tính (`.TXT`, `.MD`, `.CSV`...) để tra cứu song song cùng kho Bộ NN&MT.'
      ].join('\n');
    }

    const top = citations[0];
    const directPoints: string[] = [];
    const stepItems: string[] = [];

    citations.slice(0, 4).forEach((c) => {
      if (c.keyPoints && c.keyPoints.length > 0) {
        c.keyPoints.slice(0, 2).forEach((kp) => {
          const pMatch = kp.match(/Tr\.(\d+)/);
          const citeTag = pMatch ? `[${c.index}#p${pMatch[1]}]` : `[${c.index}]`;
          directPoints.push(`- **${c.doc.code}** (${kp}) ${citeTag}`);
        });
      } else if (c.excerpt) {
        const snippet = c.excerpt.replace(/\s+/g, ' ').slice(0, 250).trim();
        const pTag = c.page ? `[${c.index}#p${c.page}]` : `[${c.index}]`;
        directPoints.push(`- **${c.doc.code}** (**Tr.${c.page || 1}:** ${snippet}...) ${pTag}`);
      } else if (c.doc.isCustom && c.doc.customContent) {
        directPoints.push(
          `- **${c.doc.title}**: ${c.doc.customContent.replace(/\s+/g, ' ').slice(0, 240).trim()}... [${c.index}]`
        );
      } else {
        directPoints.push(`- **${c.doc.code}**: ${c.doc.title} [${c.index}]`);
      }

      if (c.actionSteps && c.actionSteps.length > 0) {
        c.actionSteps.slice(0, 2).forEach((st) => {
          const pMatch = st.match(/Tr\.(\d+)/);
          const citeTag = pMatch ? `[${c.index}#p${pMatch[1]}]` : `[${c.index}]`;
          stepItems.push(`${st} — *theo ${c.doc.code}* ${citeTag}`);
        });
      }
    });

    const activeCount = citations.filter((c) => c.doc.effectiveStatus === 'active').length;
    const unknownCount = citations.filter((c) => c.doc.effectiveStatus === 'unknown').length;

    const tableRows = citations.map((c) => {
      const d = c.doc;
      const eff = d.effectiveDateRaw ? d.effectiveDateRaw : 'Xem PDF gốc';
      const safeTitle = d.title.replace(/\|/g, ' - ').slice(0, 105) + (d.title.length > 105 ? '…' : '');
      return `| [${c.index}] | \`${d.code}\` | ${d.issueDateRaw || '—'} | ${eff} | ${safeTitle} |`;
    });

    const sections: string[] = [];

    sections.push(
      `Đối với câu hỏi về **${question.replace(/[?]+$/, '')}**, quy định hiện hành tập trung trực tiếp tại văn bản \`${top.doc.code}\` (*${top.doc.docType} — ${top.doc.topic}*) [${top.index}]${
        citations.length > 1
          ? ` cùng **${citations.length - 1} văn bản liên quan** đang có hiệu lực dưới đây.`
          : '.'
      }`
    );

    sections.push('\n### Nội dung quy định trọng tâm');
    sections.push(directPoints.join('\n'));

    sections.push('\n### Hướng dẫn áp dụng & thực hiện');
    if (stepItems.length > 0) {
      stepItems.slice(0, 5).forEach((st, idx) => {
        sections.push(`${idx + 1}. ${st}`);
      });
    } else {
      sections.push(
        `1. **Xác định phạm vi & đối tượng áp dụng:** Đối chiếu đúng chuyên mục *${top.doc.topic}* theo \`${top.doc.code}\` [${top.index}].`,
        `2. **Kiểm tra biểu mẫu & phụ lục kỹ thuật:** Nhấn trực tiếp vào thẻ trích dẫn [${top.index}] để mở toàn văn và tải file gốc PDF/DOC ở bảng Chi tiết bên phải.`,
        `3. **Áp dụng đồng bộ tại địa phương:** Kết hợp quy chuẩn kỹ thuật Bộ NN&MT với đơn giá, hướng dẫn triển khai hiện hành khi lập hồ sơ trình phê duyệt.`
      );
    }

    sections.push('\n### Bảng đối chiếu căn cứ pháp lý');
    sections.push('| Nguồn | Số hiệu | Ban hành | Hiệu lực | Trích yếu nội dung |');
    sections.push('| --- | --- | --- | --- | --- |');
    sections.push(...tableRows);

    sections.push(
      `\n> [!NOTE] **Xác thực hiệu lực:** Trong ${citations.length} văn bản đối chiếu có **${activeCount} văn bản xác nhận còn hiệu lực**${
        unknownCount > 0 ? ` và ${unknownCount} văn bản cần đối chiếu thêm ngày hiệu lực trong tệp PDF gốc` : ''
      }. Hệ thống đã tự động loại trừ các văn bản hết hiệu lực và tạm giữ văn bản chưa đến ngày hiệu lực.`
    );

    return sections.join('\n');
  };

  // Gọi Gemini 2.5 Flash với Thinking thật (includeThoughts) + streaming SSE + ngữ cảnh đa lượt + chuẩn Markdown
  const callGeminiStream = async (
    question: string,
    citations: ChatCitation[],
    apiKey: string,
    history: ChatMessage[],
    onChunk: (accumulated: string, thought: string) => void
  ): Promise<{ text: string; thought: string }> => {
    const srcText = citations
      .map((c) => {
        const bullets = [...(c.actionSteps || []), ...(c.keyPoints || [])]
          .slice(0, 6)
          .map((b) => b.replace(/\*\*/g, ''))
          .join('\n  - ');
        return `[${c.index}] Số hiệu: ${c.doc.code} | Loại: ${c.doc.docType} | Chuyên mục: ${c.doc.topic} | Ngày ban hành: ${c.doc.issueDateRaw || 'Không rõ'} | Ngày hiệu lực: ${c.doc.effectiveDateRaw || 'Xem trong file đính kèm'} | Nguồn: ${c.doc.detailUrl || 'File người dùng tải lên'}\nTrích yếu: ${c.doc.title}${
          bullets ? `\nĐiều khoản trích xuất cụ thể:\n  - ${bullets}` : ''
        }${c.excerpt ? `\nToàn văn trích xuất (Trang ${c.page || 1}): ${c.excerpt.slice(0, 2200)}` : ''}${
          c.doc.customContent ? `\nNội dung file: ${c.doc.customContent.slice(0, 3500)}` : ''
        }`;
      })
      .join('\n\n---\n\n');

    const recentHistory = history
      .slice(-4)
      .map((m) => `${m.role === 'user' ? 'Người dùng' : 'Trợ lý'}: ${m.content.slice(0, 600)}`)
      .join('\n');

    const styleInstruction =
      answerStyle === 'steps'
        ? 'Trình bày theo dạng hướng dẫn thực hiện từng bước rõ ràng, cụ thể hồ sơ/điều kiện/thẩm quyền/thời hạn cần làm.'
        : answerStyle === 'compare'
        ? 'Phân tích sâu, đối chiếu ưu/nhược, điểm mới và điểm khác nhau giữa các văn bản/quy định (dùng bảng nếu phù hợp).'
        : answerStyle === 'brief'
        ? 'Tóm tắt súc tích kiểu báo cáo nhanh cho lãnh đạo: đi thẳng kết luận, các con số cốt lõi và việc cần làm ngay.'
        : 'TỰ DO CHỌN CẤU TRÚC PHÙ HỢP NHẤT theo cách suy nghĩ tự nhiên của Gemini cho đúng câu hỏi này — KHÔNG đi theo 1 khuôn mẫu cố định (câu hỏi thủ tục thì hướng dẫn từng bước, câu hỏi so sánh thì lập bảng, câu hỏi nhanh thì trả lời thẳng và ngắn gọn, câu hỏi phân tích sâu thì luận giải mạch lạc).';

    const prompt = `Bạn là Chuyên gia Pháp luật & Nghiệp vụ Lâm nghiệp của Bộ Nông nghiệp và Môi trường (mae.gov.vn).
Hãy SUY LUẬN TỰ NHIÊN, SÂU SẮC như Gemini trước khi trả lời.

PHONG CÁCH TRÌNH BÀY: ${styleInstruction}

NGUYÊN TẮC CHÍNH XÁC:
- Nêu cụ thể con số, tỷ lệ, hệ số, thời hạn, thẩm quyền, điều khoản có trong nguồn — hướng dẫn cụ thể, không chỉ liệt kê căn cứ.
- Đặt số hiệu văn bản trong dấu backtick (ví dụ: \`58/2025/TT-BNNMT\`) và gắn trích dẫn [1], [2]... ngay sau mỗi ý quan trọng.
- Khi cần nhấn mạnh lưu ý về hiệu lực hoặc rủi ro sai sót, có thể dùng blockquote \`> [!WARNING]\` hoặc \`> [!NOTE]\`.
- TUYỆT ĐỐI KHÔNG bịa đặt số hiệu, ngày hiệu lực, điều khoản hoặc con số không có trong nguồn cung cấp.

${recentHistory ? `NGỮ CẢNH HỘI THOẠI GẦN NHẤT:\n${recentHistory}\n\n` : ''}CÂU HỎI HIỆN TẠI: ${question}

CÁC NGUỒN VĂN BẢN ĐÃ TRÍCH XUẤT TỪ mae.gov.vn:
${srcText || '(Không có văn bản trùng khớp trực tiếp trong phạm vi nguồn đang chọn)'}`;

    const bodyPayload = JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.2,
        thinkingConfig: { includeThoughts: true, thinkingBudget: 2048 }
      }
    });

    // Thử SSE streaming trước để hiển thị cả dòng suy nghĩ (thought) lẫn câu trả lời mượt như Gemini
    try {
      const streamRes = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:streamGenerateContent?alt=sse&key=${encodeURIComponent(
          apiKey
        )}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: bodyPayload
        }
      );

      if (streamRes.ok && streamRes.body) {
        const reader = streamRes.body.getReader();
        const decoder = new TextDecoder('utf-8');
        let buffer = '';
        let fullText = '';
        let fullThought = '';

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          buffer = lines.pop() || '';

          for (const rawLine of lines) {
            const trimmed = rawLine.trim();
            if (!trimmed.startsWith('data:')) continue;
            const jsonStr = trimmed.slice(5).trim();
            if (!jsonStr || jsonStr === '[DONE]') continue;
            try {
              const parsed = JSON.parse(jsonStr);
              const parts: { text?: string; thought?: boolean }[] =
                parsed?.candidates?.[0]?.content?.parts || [];
              let updated = false;
              for (const part of parts) {
                if (!part.text) continue;
                if (part.thought) {
                  fullThought += part.text;
                  updated = true;
                } else {
                  fullText += part.text;
                  updated = true;
                }
              }
              if (updated) {
                onChunk(fullText, fullThought);
              }
            } catch {
              // ignore partial JSON frames
            }
          }
        }
        if (fullText.trim()) return { text: fullText, thought: fullThought };
      }
    } catch {
      // Fallback sang non-streaming bên dưới
    }

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
        apiKey
      )}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: bodyPayload
      }
    );
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    const parts: { text?: string; thought?: boolean }[] =
      data?.candidates?.[0]?.content?.parts || [];
    const thought = parts
      .filter((p) => p.thought && p.text)
      .map((p) => p.text)
      .join('\n')
      .trim();
    const txt = parts
      .filter((p) => !p.thought && p.text)
      .map((p) => p.text)
      .join('')
      .trim();
    if (!txt) throw new Error('Phản hồi rỗng');
    onChunk(txt, thought);
    return { text: txt, thought };
  };

  const handleAsk = async (customQ?: string) => {
    const q = (customQ ?? aiInput).trim();
    if (!q || isAnswering) return;
    if (!customQ) setAiInput('');

    const timestamp = new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: q,
      timestamp
    };

    const currentHistory = [...messages, userMsg];
    setMessages(currentHistory);
    setIsAnswering(true);
    setThinkingStage(`Đang phân tích câu hỏi & quét ${checkedIds.size} văn bản hiệu lực...`);

    // Cho UI cập nhật trạng thái phân tích mượt trước khi chạy retrieval
    await new Promise((r) => setTimeout(r, 120));

    const { citations, followUps, rawTerms } = retrieveBestDocs(q);
    if (citations.length > 0) {
      setActiveDoc(citations[0].doc);
      const topChunks = fullTextMap[citations[0].doc.id] || [];
      if (citations[0].page && topChunks.length > 0) {
        const pIdx = topChunks.findIndex((c) => c.page === citations[0].page);
        setActivePageIdx(pIdx >= 0 ? pIdx : 0);
        setCitedPageNotice(citations[0].page);
      } else {
        setActivePageIdx(0);
        setCitedPageNotice(null);
      }
      setHighlightTerms(rawTerms);
    }

    const assistantId = `a-${Date.now() + 1}`;
    const hasGemini = Boolean(geminiKey.trim());
    const searchedCount = checkedIds.size;

    if (hasGemini) {
      setThinkingStage(`Đã chọn ${citations.length} căn cứ liên quan · Đang tổng hợp bằng Gemini 2.5 Flash...`);
      // Chèn tin nhắn trợ lý ở trạng thái đang stream
      setMessages((prev) => [
        ...prev,
        {
          id: assistantId,
          role: 'assistant',
          content: '',
          mode: 'gemini',
          citations,
          followUps,
          queryTokens: rawTerms,
          searchedCount,
          isStreaming: true,
          timestamp
        }
      ]);

      try {
        const finalRes = await callGeminiStream(q, citations, geminiKey.trim(), messages, (acc, th) => {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantId ? { ...m, content: acc, thoughtText: th, isStreaming: true } : m
            )
          );
        });
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId
              ? { ...m, content: finalRes.text, thoughtText: finalRes.thought, isStreaming: false }
              : m
          )
        );
      } catch {
        const fallbackContent = buildLocalAccurateAnswer(q, citations);
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId
              ? { ...m, content: fallbackContent, mode: 'local', isStreaming: false }
              : m
          )
        );
        onTriggerToast?.('Gemini API tạm gián đoạn, đã tự động chuyển sang chế độ phân tích toàn văn mae.gov.vn.');
      }
    } else {
      setThinkingStage(`Tìm thấy ${citations.length} văn bản liên quan · Đang định dạng kết quả...`);
      const fullLocal = buildLocalAccurateAnswer(q, citations);

      setMessages((prev) => [
        ...prev,
        {
          id: assistantId,
          role: 'assistant',
          content: '',
          mode: 'local',
          citations,
          followUps,
          queryTokens: rawTerms,
          searchedCount,
          isStreaming: true,
          timestamp
        }
      ]);

      // Hiển thị dần mượt mà kiểu Gemini (~320ms tổng)
      const lines = fullLocal.split('\n');
      const stepSize = Math.max(2, Math.ceil(lines.length / 8));
      for (let cursor = stepSize; cursor < lines.length; cursor += stepSize) {
        const partial = lines.slice(0, cursor).join('\n');
        setMessages((prev) =>
          prev.map((m) => (m.id === assistantId ? { ...m, content: partial, isStreaming: true } : m))
        );
        await new Promise((r) => setTimeout(r, 38));
      }

      setMessages((prev) =>
        prev.map((m) => (m.id === assistantId ? { ...m, content: fullLocal, isStreaming: false } : m))
      );
    }

    setIsAnswering(false);
    setThinkingStage('');
  };

  const handleRegenerate = (assistantMsgIndex: number) => {
    if (isAnswering) return;
    // Tìm câu hỏi user ngay trước câu trả lời này
    for (let idx = assistantMsgIndex - 1; idx >= 0; idx--) {
      if (messages[idx].role === 'user') {
        handleAsk(messages[idx].content);
        break;
      }
    }
  };

  const handleSpeakText = (msgId: string, text: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      onTriggerToast?.('Trình duyệt không hỗ trợ đọc giọng nói.');
      return;
    }
    if (speakingMsgId === msgId) {
      window.speechSynthesis.cancel();
      setSpeakingMsgId(null);
      return;
    }
    const cleanTxt = text
      .replace(/#p\d+/g, '')
      .replace(/\[!?(NOTE|WARNING|TIP)\]/gi, '')
      .replace(/[#*`>|[\]]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 2200);
    const u = new SpeechSynthesisUtterance(cleanTxt || 'Chưa có nội dung để đọc.');
    u.lang = 'vi-VN';
    u.onend = () => setSpeakingMsgId(null);
    u.onerror = () => setSpeakingMsgId(null);
    window.speechSynthesis.cancel();
    setSpeakingMsgId(msgId);
    window.speechSynthesis.speak(u);
  };

  const generateBriefing = () => {
    const lines = topicStats.map(([t, c]) => `- **${t}:** ${c} văn bản`).join('\n');
    const newest = maeDocs
      .slice(0, 5)
      .map((d) => `- \`${d.code}\` (${d.issueDateRaw}): ${d.title}`)
      .join('\n');
    setStudioNotes((p) => [
      {
        id: `br-${Date.now()}`,
        title: `Tóm tắt Kho Bộ NN&MT (${maeDocs.length} VB)`,
        content: `### Thống kê chuyên mục\n${lines}\n\n### 5 văn bản mới nhất\n${newest}`,
        createdAt: new Date().toLocaleDateString('vi-VN')
      },
      ...p
    ]);
    onTriggerToast?.('Đã tạo Tóm tắt điều hành trong Studio!');
  };

  const exportWord = (singleContent?: string, title = 'Tổng hợp văn bản Bộ NN&MT') => {
    const htmlBody = singleContent
      ? markdownToExportHtml(singleContent)
      : studioNotes.length > 0
      ? studioNotes
          .map((n) => `<h3>${n.title}</h3>${markdownToExportHtml(n.content)}<hr/>`)
          .join('')
      : messages
          .filter((m) => m.role === 'assistant')
          .map((m) => `${markdownToExportHtml(m.content)}<hr/>`)
          .join('') || '<p>Chưa có nội dung tổng hợp.</p>';

    const html = `<html><head><meta charset="utf-8"><title>${title}</title></head><body style="font-family:'Times New Roman',serif;padding:28px;line-height:1.55;color:#0f172a"><h2 style="text-align:center;color:#0d3b2e;margin-bottom:16px">TỔNG HỢP TRA CỨU VĂN BẢN PHÁP LUẬT BỘ NN&amp;MT (mae.gov.vn)</h2>${htmlBody}</body></html>`;
    const blob = new Blob(['\ufeff', html], { type: 'application/msword' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `Tra_cuu_Van_ban_Bo_NNMT.doc`;
    a.click();
    onTriggerToast?.('Đã xuất file Word (.doc) định dạng chuẩn.');
  };

  const exportPdf = (singleContent?: string) => {
    const items = singleContent
      ? markdownToExportHtml(singleContent)
      : studioNotes.length > 0
      ? studioNotes
          .map((n) => `<h3>${n.title}</h3>${markdownToExportHtml(n.content)}<hr/>`)
          .join('')
      : messages
          .filter((m) => m.role === 'assistant')
          .map((m) => `${markdownToExportHtml(m.content)}<hr/>`)
          .join('') || '<p>Chưa có nội dung tổng hợp.</p>';

    const win = window.open('', '_blank', 'width=920,height=720');
    if (!win) {
      window.print();
      return;
    }
    win.document.write(
      `<!doctype html><html lang="vi"><head><meta charset="utf-8"><title>Báo cáo Tra cứu Văn bản Bộ NN&MT</title><style>body{font-family:"Times New Roman",serif;padding:30px;line-height:1.6;color:#0f172a}h2{text-align:center;color:#0d3b2e}hr{border:none;border-top:1px solid #cbd5e1;margin:16px 0}</style></head><body><h2>TỔNG HỢP TRA CỨU VĂN BẢN PHÁP LUẬT BỘ NN&amp;MT (mae.gov.vn)</h2>${items}</body></html>`
    );
    win.document.close();
    setTimeout(() => win.print(), 300);
  };

  const exportExcel = () => {
    const header = [
      'STT',
      'Số hiệu',
      'Loại',
      'Chuyên mục',
      'Ngày ban hành',
      'Ngày hiệu lực',
      'Trích yếu',
      'Link tải file',
      'Link mae.gov.vn'
    ];
    const rows = filteredDocs.map((d, i) =>
      [
        i + 1,
        `"${d.code}"`,
        `"${d.docType}"`,
        `"${d.topic}"`,
        `"${d.issueDateRaw}"`,
        `"${d.effectiveDateRaw || 'Xem trong file'}"`,
        `"${d.title.replace(/"/g, '""')}"`,
        `"${d.fileUrl}"`,
        `"${d.detailUrl}"`
      ].join(',')
    );
    const csv = '\uFEFF' + [header.join(','), ...rows].join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
    a.download = `Danh_muc_Van_ban_Bo_NNMT_mae.csv`;
    a.click();
    onTriggerToast?.(`Đã xuất ${filteredDocs.length} văn bản Bộ NN&MT ra Excel (.csv).`);
  };

  const activeCleanedPageText = useMemo(() => {
    const current = activeDocChunks[activePageIdx];
    if (!current) return '';
    return cleanVietnamesePdfText(current.text, current.page);
  }, [activeDocChunks, activePageIdx]);

  const effectiveHighlightTerms = useMemo(() => {
    if (docPageSearch.trim().length >= 2) return [docPageSearch.trim()];
    return highlightTerms;
  }, [docPageSearch, highlightTerms]);

  return (
    <div className="bg-[#f4f7f6] min-h-[calc(100vh-120px)] py-3 sm:py-4">
      <div className="max-w-[1560px] mx-auto px-2.5 sm:px-5 space-y-3">
        {/* SLIM EXECUTIVE WORKSPACE BAR */}
        <div className="bg-white rounded-2xl border border-slate-200/90 px-3.5 sm:px-5 py-2.5 shadow-[0_1px_3px_rgba(15,23,42,0.04)] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setShowSourcesPanel((p) => !p)}
              className={`p-2 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition ${
                showSourcesPanel
                  ? 'bg-[#edf5f2] border-[#c4e3d7] text-[#0d3b2e]'
                  : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
              title="Ẩn/hiện Kho nguồn văn bản"
            >
              {showSourcesPanel ? <PanelLeftClose className="w-4 h-4" /> : <PanelLeftOpen className="w-4 h-4" />}
              <span className="hidden md:inline">Kho nguồn</span>
            </button>

            <div className="h-6 w-px bg-slate-200 hidden sm:block" />

            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-[#eef6f3] border border-[#cde7dc] flex items-center justify-center shrink-0">
                <GeminiForestSparkle className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className="font-bold text-sm sm:text-[15px] text-slate-900 tracking-tight truncate">
                    Tra cứu Văn bản Pháp luật Bộ NN&amp;MT
                  </h1>
                  <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200/80 text-[10.5px] font-semibold text-[#0d5940]">
                    <ShieldCheck className="w-3 h-3" />
                    mae.gov.vn
                  </span>
                </div>
                <div className="text-[11px] text-slate-500 truncate">
                  <strong className="text-slate-700">{maeDocs.length}</strong> VB áp dụng ({statusCounts.withFullText} đọc toàn văn PDF)
                  {' · '}Đã loại <strong>{statusCounts.expired}</strong> hết HL
                  {maeMeta?.updatedAt ? ` · Cập nhật ${maeMeta.updatedAt}` : ''}
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => loadMaeData(true)}
              className="px-2.5 py-1.5 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 text-xs font-medium flex items-center gap-1.5 transition"
              title="Đồng bộ lại dữ liệu văn bản mới nhất"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-[#0d6e52] ${loading ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Đồng bộ</span>
            </button>

            <button
              type="button"
              onClick={() => setShowAddModal(true)}
              className="px-2.5 py-1.5 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 text-xs font-medium flex items-center gap-1.5 transition"
            >
              <Upload className="w-3.5 h-3.5 text-[#0d6e52]" />
              <span className="hidden sm:inline">Thêm file máy</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setTempKey(geminiKey);
                setShowKeyModal(true);
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 border transition ${
                geminiKey
                  ? 'bg-[#0d3b2e] border-[#0d3b2e] text-white shadow-xs'
                  : 'bg-[#eef6f3] hover:bg-[#e1f0ea] border-[#c2e3d6] text-[#0d3b2e]'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              {geminiKey ? 'Gemini AI: Đang bật' : 'Kết nối Gemini AI'}
            </button>

            <button
              type="button"
              onClick={() => setShowRightPanel((p) => !p)}
              className={`p-2 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition ${
                showRightPanel
                  ? 'bg-[#edf5f2] border-[#c4e3d7] text-[#0d3b2e]'
                  : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
              title="Ẩn/hiện Chi tiết văn bản & Studio"
            >
              {showRightPanel ? <PanelRightClose className="w-4 h-4" /> : <PanelRightOpen className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {loadError && (
          <div className="bg-rose-50 border border-rose-200 text-rose-900 rounded-2xl p-3.5 text-xs flex items-center justify-between gap-2">
            <span>{loadError}</span>
            <button
              type="button"
              onClick={() => loadMaeData(true)}
              className="px-3 py-1 rounded-lg bg-rose-600 text-white font-semibold shrink-0"
            >
              Thử lại
            </button>
          </div>
        )}

        {/* 3-PANEL ADAPTIVE GEMINI WORKSPACE */}
        <div className="flex flex-col lg:flex-row gap-3 items-stretch lg:h-[calc(100vh-148px)] lg:min-h-[600px]">
          {/* PANEL 1: KHO NGUỒN VĂN BẢN (COLLAPSIBLE LEFT DRAWER) */}
          {showSourcesPanel && (
            <aside className="w-full lg:w-[290px] xl:w-[305px] shrink-0 bg-white rounded-2xl border border-slate-200/90 shadow-[0_1px_3px_rgba(15,23,42,0.03)] flex flex-col h-[460px] lg:h-full overflow-hidden">
              <div className="p-3.5 border-b border-slate-100 space-y-2.5 bg-[#fafcfb]">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <BookOpen className="w-3.5 h-3.5 text-[#0d6e52]" />
                    <span className="font-bold text-xs text-slate-800">
                      Kho nguồn ({checkedIds.size}/{allDocs.length})
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-[11px]">
                    <button
                      type="button"
                      onClick={() => setCheckedIds(new Set(filteredDocs.map((d) => d.id)))}
                      className="font-semibold text-[#0d6e52] hover:underline"
                    >
                      Chọn hết
                    </button>
                    <span className="text-slate-300">|</span>
                    <button
                      type="button"
                      onClick={() => setCheckedIds(new Set())}
                      className="text-slate-500 hover:text-slate-800 hover:underline"
                    >
                      Bỏ chọn
                    </button>
                  </div>
                </div>

                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={sourceSearch}
                    onChange={(e) => setSourceSearch(e.target.value)}
                    placeholder="Tìm số hiệu, trích yếu, nội dung..."
                    className="w-full pl-8 pr-7 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#24a77e]/35 focus:border-[#24a77e] transition"
                  />
                  {sourceSearch && (
                    <button
                      type="button"
                      onClick={() => setSourceSearch('')}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-1.5">
                  <select
                    value={topicFilter}
                    onChange={(e) => setTopicFilter(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-[11.5px] font-medium text-slate-700 bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-[#24a77e]"
                  >
                    {topics.map((t) => (
                      <option key={t} value={t}>
                        {t === 'Tất cả' ? `Tất cả chuyên mục (${allDocs.length})` : t}
                      </option>
                    ))}
                  </select>
                  <select
                    value={typeFilter}
                    onChange={(e) => setTypeFilter(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-[11.5px] text-slate-600 bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-[#24a77e]"
                  >
                    {docTypes.map((t) => (
                      <option key={t} value={t}>
                        {t === 'Tất cả' ? 'Tất cả loại văn bản' : t}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto legal-scroll p-2 space-y-1">
                {loading ? (
                  <div className="py-12 text-center text-xs text-slate-500 flex flex-col items-center gap-2.5">
                    <Loader2 className="w-5 h-5 animate-spin text-[#0d6e52]" />
                    <span>Đang nạp kho văn bản mae.gov.vn...</span>
                  </div>
                ) : filteredDocs.length === 0 ? (
                  <div className="py-10 px-4 text-center text-xs text-slate-500">
                    Không tìm thấy văn bản khớp bộ lọc hiện tại.
                  </div>
                ) : (
                  filteredDocs.map((doc) => {
                    const checked = checkedIds.has(doc.id);
                    const isActive = activeDoc?.id === doc.id;
                    const hasFT = Boolean(fullTextMap[doc.id]?.length);
                    return (
                      <div
                        key={doc.id}
                        className={`group flex items-start gap-2 p-2.5 rounded-xl border text-xs transition-all cursor-pointer ${
                          isActive
                            ? 'bg-[#edf7f3] border-[#a8dbc8] shadow-[0_1px_2px_rgba(13,59,46,0.06)]'
                            : 'bg-white border-transparent hover:bg-slate-50 hover:border-slate-200/80'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => toggleCheck(doc.id)}
                          className="mt-0.5 text-[#0d6e52] shrink-0"
                          title={checked ? 'Bỏ khỏi phạm vi tra cứu' : 'Thêm vào phạm vi tra cứu'}
                        >
                          {checked ? (
                            <CheckSquare className="w-4 h-4" />
                          ) : (
                            <Square className="w-4 h-4 text-slate-300 group-hover:text-slate-400" />
                          )}
                        </button>
                        <div
                          onClick={() => openDocumentInspector(doc)}
                          className="flex-1 min-w-0"
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="font-bold text-[#0d3b2e] text-[11.5px] truncate">{doc.code}</span>
                            <span className="text-[10px] text-slate-400 shrink-0 tabular-nums">{doc.issueDateRaw}</span>
                          </div>
                          <div className="text-slate-700 line-clamp-2 leading-snug mt-0.5 text-[11.5px]">
                            {doc.title}
                          </div>
                          <div className="mt-1.5 flex items-center justify-between gap-1">
                            <div className="flex items-center gap-1 min-w-0">
                              <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-slate-100 text-slate-600 truncate max-w-[138px]">
                                {doc.topic}
                              </span>
                              {hasFT && (
                                <span
                                  className="text-[9.5px] px-1.5 py-0.5 rounded-md bg-emerald-50 text-[#0d6e52] font-semibold shrink-0"
                                  title="Đã lập chỉ mục toàn văn PDF"
                                >
                                  PDF
                                </span>
                              )}
                            </div>
                            {doc.isCustom && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setCustomDocs((p) => p.filter((x) => x.id !== doc.id));
                                }}
                                className="text-[10px] text-rose-600 font-semibold hover:underline"
                              >
                                Xóa
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </aside>
          )}

          {/* PANEL 2: GEMINI-STYLE READING & CONVERSATION CANVAS (HERO PANEL) */}
          <section className="flex-1 min-w-0 bg-white rounded-2xl border border-slate-200/90 shadow-[0_1px_3px_rgba(15,23,42,0.03)] flex flex-col min-h-[600px] lg:h-full overflow-hidden">
            {/* Minimal Chat Sub-header */}
            <div className="px-4 sm:px-6 py-2.5 border-b border-slate-100 flex items-center justify-between gap-2 bg-white/95">
              <div className="flex items-center gap-2 text-xs text-slate-600">
                <span className="inline-flex items-center gap-1.5 font-semibold text-slate-800">
                  <span
                    className={`w-2 h-2 rounded-full ${geminiKey ? 'bg-emerald-500' : 'bg-[#24a77e]'}`}
                  />
                  {geminiKey ? 'Gemini 2.5 Flash · Đối chiếu nguồn' : 'Phân tích Toàn văn PDF · Đối chiếu nguồn'}
                </span>
                <span className="text-slate-300">·</span>
                <span className="text-[11.5px] text-slate-500">
                  {checkedIds.size} văn bản đang bật
                </span>
              </div>

              {messages.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
                      window.speechSynthesis.cancel();
                    }
                    setSpeakingMsgId(null);
                    setMessages([]);
                  }}
                  className="px-2.5 py-1 rounded-full text-xs font-medium text-slate-600 hover:text-[#0d3b2e] hover:bg-[#eef6f3] flex items-center gap-1.5 transition"
                >
                  <Plus className="w-3.5 h-3.5" /> Cuộc tra cứu mới
                </button>
              )}
            </div>

            {/* Main Scrollable Gemini Feed */}
            <div ref={chatScrollRef} className="flex-1 overflow-y-auto legal-scroll px-4 sm:px-8 py-6">
              {messages.length === 0 ? (
                /* GEMINI WELCOME EMPTY STATE */
                <div className="max-w-2xl mx-auto min-h-full flex flex-col justify-center py-4 sm:py-8 space-y-8 gemini-fade-up">
                  <div className="space-y-3 text-center sm:text-left">
                    <div className="inline-flex items-center gap-2.5">
                      <div className="w-10 h-10 rounded-2xl bg-[#edf7f3] border border-[#cde7dc] flex items-center justify-center shadow-xs">
                        <GeminiForestSparkle className="w-6 h-6" />
                      </div>
                      <span className="text-xs font-semibold uppercase tracking-wider text-[#0d6e52]">
                        Trợ lý Pháp lý Lâm nghiệp
                      </span>
                    </div>
                    <h2 className="text-2xl sm:text-[28px] font-semibold text-slate-900 tracking-tight leading-snug">
                      Xin chào, bạn cần tra cứu văn bản nào?
                    </h2>
                    <p className="text-sm text-slate-600 leading-relaxed max-w-xl">
                      Mọi câu trả lời đều đối chiếu trực tiếp trên{' '}
                      <strong className="text-slate-800">{checkedIds.size} văn bản còn hiệu lực</strong> từ{' '}
                      <strong className="text-[#0d5940]">mae.gov.vn</strong>, kèm bảng tổng hợp và thẻ trích dẫn{' '}
                      <span className="inline-flex items-center justify-center px-1.5 py-0.5 rounded-full bg-[#e6f4ef] text-[#0d3b2e] border border-[#b9e1d3] text-[10.5px] font-bold">
                        1
                      </span>{' '}
                      để mở đúng trang PDF gốc.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {STARTER_CARDS.map((card) => {
                      const Icon = card.icon;
                      return (
                        <button
                          key={card.prompt}
                          type="button"
                          onClick={() => handleAsk(card.prompt)}
                          className="group text-left p-4 rounded-2xl bg-[#f8fbfa] hover:bg-[#edf6f2] border border-slate-200/80 hover:border-[#9ed6c2] transition-all flex flex-col justify-between gap-3 shadow-[0_1px_2px_rgba(15,23,42,0.02)] hover:shadow-sm"
                        >
                          <div className="flex items-center justify-between w-full">
                            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#0d6e52]">
                              <Icon className="w-3.5 h-3.5" />
                              {card.category}
                            </span>
                            <ArrowUpRight className="w-4 h-4 text-slate-300 group-hover:text-[#0d6e52] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                          </div>
                          <span className="text-[13px] font-medium text-slate-800 leading-relaxed">
                            {card.prompt}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : (
                /* GEMINI CONVERSATION THREAD */
                <div className="max-w-3xl mx-auto space-y-8 pb-4">
                  {messages.map((msg, msgIdx) => {
                    if (msg.role === 'user') {
                      return (
                        <div key={msg.id} className="flex justify-end gemini-fade-up">
                          <div className="max-w-[86%] sm:max-w-[78%] rounded-3xl rounded-tr-md bg-[#edf4f1] text-slate-900 px-5 py-3 text-[14.5px] leading-relaxed shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
                            {msg.content}
                          </div>
                        </div>
                      );
                    }

                    const mdCitations: MarkdownCitationMeta[] = (msg.citations || []).map((c) => ({
                      index: c.index,
                      code: c.doc.code,
                      title: c.doc.title,
                      page: c.page,
                      docType: c.doc.docType,
                      effectiveLabel: getEffectiveLabel(c.doc)
                    }));

                    const traceOpen = Boolean(expandedTraces[msg.id]);
                    const isMsgSpeaking = speakingMsgId === msg.id;

                    return (
                      <article key={msg.id} className="flex items-start gap-3 sm:gap-4 gemini-fade-up">
                        {/* Left Gemini Sparkle Mark */}
                        <div className="w-8 h-8 rounded-full bg-[#eef7f3] border border-[#cce7dc] flex items-center justify-center shrink-0 mt-0.5">
                          <GeminiForestSparkle className="w-4.5 h-4.5" animated={Boolean(msg.isStreaming)} />
                        </div>

                        {/* Right Full-Width Borderless Editorial Content */}
                        <div className="flex-1 min-w-0 space-y-3.5">
                          {/* Collapsible Gemini Thinking / Grounding Bar */}
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedTraces((prev) => ({ ...prev, [msg.id]: !prev[msg.id] }))
                              }
                              className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#f5f8f7] hover:bg-[#eaf3ef] border border-slate-200/80 text-[12px] text-slate-600 transition"
                            >
                              {msg.isStreaming ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#0d6e52]" />
                              ) : (
                                <CheckCircle2 className="w-3.5 h-3.5 text-[#1b8a64]" />
                              )}
                              <span className="font-medium text-slate-700">
                                {msg.isStreaming
                                  ? msg.thoughtText && !msg.content
                                    ? 'Gemini đang suy nghĩ...'
                                    : 'Đang tổng hợp kết quả...'
                                  : msg.thoughtText
                                  ? `Đã suy nghĩ & đối chiếu ${msg.citations?.length || 0} văn bản`
                                  : `Đã đối chiếu ${msg.citations?.length || 0} văn bản hiệu lực`}
                              </span>
                              <span className="text-slate-400 hidden sm:inline">
                                · {msg.mode === 'gemini' ? 'Gemini 2.5 Flash' : 'Toàn văn mae.gov.vn'}
                              </span>
                              {traceOpen ? (
                                <ChevronUp className="w-3.5 h-3.5 text-slate-400" />
                              ) : (
                                <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                              )}
                            </button>
                            <span className="text-[11px] text-slate-400 tabular-nums">{msg.timestamp}</span>
                          </div>

                          {/* Expanded Grounding Process Trace */}
                          {traceOpen && (
                            <div className="rounded-2xl bg-[#f8fbfa] border border-slate-200/80 p-3.5 text-xs text-slate-600 space-y-2.5 gemini-fade-up">
                              {msg.thoughtText && (
                                <div className="space-y-1 pb-2.5 border-b border-slate-200/70">
                                  <div className="font-semibold text-[#0d3b2e] flex items-center gap-1.5">
                                    <Sparkles className="w-3.5 h-3.5 text-[#1b8a64]" />
                                    Quá trình suy nghĩ của Gemini 2.5 Flash
                                  </div>
                                  <pre className="text-[11.5px] text-slate-700 whitespace-pre-wrap font-sans leading-relaxed max-h-56 overflow-y-auto">
                                    {msg.thoughtText}
                                  </pre>
                                </div>
                              )}
                              <div className="font-semibold text-slate-800">Quy trình đối chiếu nguồn</div>
                              <ol className="space-y-1 text-[12px] list-decimal list-inside text-slate-600">
                                <li>
                                  Quét <strong className="text-slate-800">{msg.searchedCount || checkedIds.size} văn bản</strong> đang bật (đã tự động loại trừ văn bản hết hiệu lực).
                                </li>
                                <li>
                                  Trích xuất điều khoản liên quan theo từ khóa:{' '}
                                  {(msg.queryTokens || []).slice(0, 6).map((t, ti) => (
                                    <span
                                      key={ti}
                                      className="inline-block px-1.5 py-0.5 mx-0.5 rounded bg-white border border-slate-200 text-[11px] text-slate-700"
                                    >
                                      {t}
                                    </span>
                                  ))}
                                </li>
                                <li>
                                  Xếp hạng &amp; gắn thẻ trích dẫn tương tác cho{' '}
                                  <strong className="text-slate-800">{msg.citations?.length || 0} căn cứ</strong> khớp cao nhất.
                                </li>
                              </ol>
                            </div>
                          )}

                          {/* Rich Gemini Markdown Body */}
                          {msg.content ? (
                            <GeminiMarkdown
                              content={msg.content}
                              citations={mdCitations}
                              isStreaming={Boolean(msg.isStreaming)}
                              onCitationClick={(citIndex, pageOverride) => {
                                const found = msg.citations?.find((c) => c.index === citIndex);
                                if (found) {
                                  openDocumentInspector(found.doc, pageOverride ?? found.page, msg.queryTokens);
                                }
                              }}
                            />
                          ) : (
                            <div className="space-y-2.5 py-2">
                              <div className="h-3.5 rounded-full gemini-shimmer w-full" />
                              <div className="h-3.5 rounded-full gemini-shimmer w-[86%]" />
                              <div className="h-3.5 rounded-full gemini-shimmer w-[64%]" />
                            </div>
                          )}

                          {/* Grounding Source Cards Strip */}
                          {!msg.isStreaming && msg.citations && msg.citations.length > 0 && (
                            <div className="pt-2 space-y-2">
                              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                                Nguồn căn cứ trích dẫn ({msg.citations.length})
                              </div>
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                {msg.citations.map((c) => {
                                  const isSelected = activeDoc?.id === c.doc.id;
                                  return (
                                    <div
                                      key={c.doc.id}
                                      onClick={() => openDocumentInspector(c.doc, c.page, msg.queryTokens)}
                                      className={`group p-2.5 rounded-xl border cursor-pointer transition-all flex items-start gap-2.5 ${
                                        isSelected
                                          ? 'bg-[#edf7f3] border-[#9dd6c1]'
                                          : 'bg-[#fafcfb] hover:bg-[#f2f8f5] border-slate-200/80 hover:border-[#b7dfd0]'
                                      }`}
                                    >
                                      <span className="w-5 h-5 rounded-full bg-[#0d3b2e] text-white text-[10.5px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                                        {c.index}
                                      </span>
                                      <div className="flex-1 min-w-0">
                                        <div className="flex items-center justify-between gap-1.5">
                                          <span className="font-bold text-xs text-[#0d3b2e] truncate">
                                            {c.doc.code}
                                          </span>
                                          {c.page && (
                                            <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-white border border-slate-200 text-slate-600 shrink-0">
                                              Tr.{c.page}
                                            </span>
                                          )}
                                        </div>
                                        <p className="text-[11.5px] text-slate-600 line-clamp-1 mt-0.5">
                                          {c.doc.title}
                                        </p>
                                      </div>
                                      {c.doc.fileUrl && (
                                        <a
                                          href={c.doc.fileUrl}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          onClick={(e) => e.stopPropagation()}
                                          title="Tải file PDF/DOC gốc"
                                          className="p-1.5 rounded-lg text-slate-400 hover:text-[#0d3b2e] hover:bg-white shrink-0 transition"
                                        >
                                          <Download className="w-3.5 h-3.5" />
                                        </a>
                                      )}
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          )}

                          {/* Gemini-style Action Toolbar */}
                          {!msg.isStreaming && msg.content && (
                            <div className="pt-1 flex flex-wrap items-center gap-1 text-slate-500">
                              <button
                                type="button"
                                onClick={() => {
                                  navigator.clipboard?.writeText(msg.content.replace(/#p\d+/g, ''));
                                  setCopiedMsgId(msg.id);
                                  setTimeout(() => setCopiedMsgId(null), 1800);
                                  onTriggerToast?.('Đã sao chép kết quả tra cứu.');
                                }}
                                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full hover:bg-slate-100 hover:text-slate-900 text-xs transition"
                                title="Sao chép câu trả lời"
                              >
                                {copiedMsgId === msg.id ? (
                                  <>
                                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                                    <span className="text-emerald-700 font-medium">Đã chép</span>
                                  </>
                                ) : (
                                  <>
                                    <Copy className="w-3.5 h-3.5" />
                                    <span>Sao chép</span>
                                  </>
                                )}
                              </button>

                              <button
                                type="button"
                                onClick={() => handleSpeakText(msg.id, msg.content)}
                                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-xs transition ${
                                  isMsgSpeaking
                                    ? 'bg-rose-50 text-rose-700 font-medium'
                                    : 'hover:bg-slate-100 hover:text-slate-900'
                                }`}
                                title="Nghe đọc nội dung"
                              >
                                {isMsgSpeaking ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                                <span>{isMsgSpeaking ? 'Dừng đọc' : 'Nghe'}</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => exportWord(msg.content)}
                                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full hover:bg-slate-100 hover:text-slate-900 text-xs transition"
                                title="Xuất câu trả lời ra Word (.doc)"
                              >
                                <FileDown className="w-3.5 h-3.5" />
                                <span>Word</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => exportPdf(msg.content)}
                                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full hover:bg-slate-100 hover:text-slate-900 text-xs transition"
                                title="In hoặc lưu PDF"
                              >
                                <Printer className="w-3.5 h-3.5" />
                                <span>PDF</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => {
                                  setStudioNotes((p) => [
                                    {
                                      id: `n-${Date.now()}`,
                                      title: `Tra cứu ${msg.timestamp}`,
                                      content: msg.content,
                                      createdAt: new Date().toLocaleDateString('vi-VN')
                                    },
                                    ...p
                                  ]);
                                  setStudioTab('studio');
                                  setShowRightPanel(true);
                                  onTriggerToast?.('Đã ghim kết quả vào Studio.');
                                }}
                                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full hover:bg-[#eef6f3] hover:text-[#0d3b2e] text-xs transition"
                                title="Ghim vào ghi chú Studio"
                              >
                                <Pin className="w-3.5 h-3.5" />
                                <span>Ghim Studio</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => {
                                  const prevUser = [...messages.slice(0, msgIdx)]
                                    .reverse()
                                    .find((m) => m.role === 'user');
                                  setVideoStudioSeed({
                                    topic: prevUser?.content || activeDoc?.title || 'Chuyên đề Lâm nghiệp',
                                    sourceText: msg.content,
                                    legalCode: msg.citations?.[0]?.doc.code || activeDoc?.code
                                  });
                                  setVideoStudioOpen(true);
                                }}
                                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 text-xs font-semibold transition"
                                title="Tạo video hoàn chỉnh bằng Gemini Thinking + Google Veo"
                              >
                                <Clapperboard className="w-3.5 h-3.5 text-amber-700" />
                                <span>Tạo Video AI</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => handleRegenerate(msgIdx)}
                                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full hover:bg-slate-100 hover:text-slate-900 text-xs transition"
                                title="Tạo lại câu trả lời"
                              >
                                <RotateCcw className="w-3.5 h-3.5" />
                                <span>Tạo lại</span>
                              </button>
                            </div>
                          )}

                          {/* Suggested Follow-up Chips */}
                          {!msg.isStreaming && msg.followUps && msg.followUps.length > 0 && msgIdx === messages.length - 1 && (
                            <div className="pt-2 space-y-2">
                              <div className="text-[11px] font-medium text-slate-400">Hỏi tiếp gợi ý</div>
                              <div className="flex flex-wrap gap-2">
                                {msg.followUps.map((fq) => (
                                  <button
                                    key={fq}
                                    type="button"
                                    onClick={() => handleAsk(fq)}
                                    className="text-left px-3.5 py-2 rounded-2xl bg-[#f6f9f8] hover:bg-[#eaf4f0] border border-slate-200/90 hover:border-[#a8dbc8] text-xs font-medium text-slate-700 hover:text-[#0d3b2e] transition flex items-center gap-1.5"
                                  >
                                    <span>{fq}</span>
                                    <ArrowUpRight className="w-3.5 h-3.5 text-[#1b8a64] shrink-0" />
                                  </button>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      </article>
                    );
                  })}

                  {/* Active Pre-stream Thinking Skeleton */}
                  {isAnswering && messages[messages.length - 1]?.role === 'user' && (
                    <div className="flex items-start gap-3 sm:gap-4 gemini-fade-up">
                      <div className="w-8 h-8 rounded-full bg-[#eef7f3] border border-[#cce7dc] flex items-center justify-center shrink-0">
                        <GeminiForestSparkle className="w-4.5 h-4.5" animated />
                      </div>
                      <div className="flex-1 space-y-3 pt-1">
                        <div className="inline-flex items-center gap-2 text-xs font-medium text-[#0d6e52]">
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          <span>{thinkingStage || `Đang đối chiếu ${checkedIds.size} văn bản Bộ NN&MT...`}</span>
                        </div>
                        <div className="space-y-2.5 max-w-xl">
                          <div className="h-3.5 rounded-full gemini-shimmer w-full" />
                          <div className="h-3.5 rounded-full gemini-shimmer w-[84%]" />
                          <div className="h-3.5 rounded-full gemini-shimmer w-[58%]" />
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* GEMINI-STYLE FLOATING PROMPT COMPOSER */}
            <div className="px-3.5 sm:px-6 pb-4 pt-2 bg-gradient-to-t from-white via-white to-white/80">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleAsk();
                }}
                className="max-w-3xl mx-auto rounded-3xl bg-[#f3f6f5] border border-slate-200/90 focus-within:bg-white focus-within:border-[#24a77e] focus-within:shadow-[0_4px_20px_rgba(13,59,46,0.08)] transition-all px-4 pt-3 pb-2.5"
              >
                <textarea
                  ref={textareaRef}
                  rows={1}
                  value={aiInput}
                  onChange={(e) => setAiInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleAsk();
                    }
                  }}
                  placeholder={`Hỏi quy định, định mức, thủ tục hoặc số hiệu văn bản từ ${checkedIds.size} nguồn...`}
                  className="w-full resize-none bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none leading-relaxed max-h-36"
                />

                <div className="mt-2 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <button
                      type="button"
                      onClick={() => setShowAddModal(true)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full hover:bg-slate-200/70 text-[11.5px] font-medium text-slate-600 transition"
                      title="Thêm văn bản từ máy tính"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Tài liệu</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setTempKey(geminiKey);
                        setShowKeyModal(true);
                      }}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11.5px] font-medium transition ${
                        geminiKey
                          ? 'bg-emerald-100/80 text-[#0d3b2e]'
                          : 'hover:bg-slate-200/70 text-slate-600'
                      }`}
                    >
                      <Sparkles className="w-3 h-3 text-[#0d6e52]" />
                      <span>{geminiKey ? 'Gemini 2.5 Flash' : 'Chế độ toàn văn'}</span>
                    </button>

                    <select
                      value={answerStyle}
                      onChange={(e) =>
                        setAnswerStyle(e.target.value as 'auto' | 'steps' | 'compare' | 'brief')
                      }
                      title="Chọn cách viết câu trả lời linh động"
                      className="px-2.5 py-1 rounded-full bg-white/80 border border-slate-200 text-[11px] font-medium text-slate-700 focus:outline-none focus:border-[#24a77e]"
                    >
                      <option value="auto">Cấu trúc: Tự do (Gemini)</option>
                      <option value="steps">Hướng dẫn từng bước</option>
                      <option value="compare">Phân tích &amp; so sánh</option>
                      <option value="brief">Tóm tắt nhanh</option>
                    </select>
                  </div>

                  <button
                    type="submit"
                    disabled={isAnswering || !aiInput.trim()}
                    className="w-9 h-9 rounded-full bg-[#0d3b2e] hover:bg-[#145543] disabled:bg-slate-300 text-white flex items-center justify-center shrink-0 transition shadow-xs cursor-pointer disabled:cursor-not-allowed"
                    title="Gửi câu hỏi (Enter)"
                  >
                    {isAnswering ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                  </button>
                </div>
              </form>
              <div className="max-w-3xl mx-auto text-center mt-1.5 text-[10.5px] text-slate-400">
                Đối chiếu nguồn trực tiếp từ Cổng thông tin Bộ NN&amp;MT (mae.gov.vn) · Nhấn thẻ [1], [2] để kiểm chứng toàn văn gốc.
              </div>
            </div>
          </section>

          {/* PANEL 3: CHI TIẾT VĂN BẢN & STUDIO (COLLAPSIBLE RIGHT INSPECTOR) */}
          {showRightPanel && (
            <aside className="w-full lg:w-[355px] xl:w-[390px] shrink-0 bg-white rounded-2xl border border-slate-200/90 shadow-[0_1px_3px_rgba(15,23,42,0.03)] flex flex-col h-[540px] lg:h-full overflow-hidden">
              <div className="p-2.5 border-b border-slate-100 bg-[#fafcfb] flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setStudioTab('detail')}
                  className={`flex-1 py-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition ${
                    studioTab === 'detail'
                      ? 'bg-[#0d3b2e] text-white shadow-xs'
                      : 'text-slate-600 hover:bg-slate-200/60'
                  }`}
                >
                  <FileText className="w-3.5 h-3.5" /> Chi tiết Văn bản
                </button>
                <button
                  type="button"
                  onClick={() => setStudioTab('studio')}
                  className={`flex-1 py-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition ${
                    studioTab === 'studio'
                      ? 'bg-[#0d3b2e] text-white shadow-xs'
                      : 'text-slate-600 hover:bg-slate-200/60'
                  }`}
                >
                  <BarChart3 className="w-3.5 h-3.5" /> Studio ({studioNotes.length})
                </button>
              </div>

              {studioTab === 'detail' ? (
                <div className="flex-1 overflow-y-auto legal-scroll p-4 pb-24 space-y-4">
                  {!activeDoc ? (
                    <div className="py-16 px-4 text-center text-xs text-slate-500 space-y-2">
                      <FileText className="w-8 h-8 text-slate-300 mx-auto" />
                      <p>Chọn một văn bản ở Kho nguồn hoặc nhấn vào thẻ trích dẫn [1], [2] để kiểm chứng toàn văn gốc.</p>
                    </div>
                  ) : (
                    <>
                      <div className="space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="px-2.5 py-1 rounded-lg bg-[#edf7f3] border border-[#bde2d4] text-xs font-bold text-[#0d3b2e]">
                            {activeDoc.code}
                          </span>
                          {getEffectiveBadge(activeDoc)}
                        </div>
                        <div className="flex flex-wrap gap-1.5 text-[11px] font-medium">
                          <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700">{activeDoc.topic}</span>
                          <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600">{activeDoc.docType}</span>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2.5 bg-[#f8faf9] border border-slate-200/80 rounded-xl p-3 text-xs">
                        <div>
                          <span className="text-[11px] text-slate-500">Ngày ban hành</span>
                          <div className="font-semibold text-slate-900 mt-0.5 tabular-nums">
                            {activeDoc.issueDateRaw || '—'}
                          </div>
                        </div>
                        <div>
                          <span className="text-[11px] text-slate-500">Ngày hiệu lực</span>
                          <div className="font-semibold text-[#0d5940] mt-0.5 tabular-nums">
                            {activeDoc.effectiveDateRaw || 'Xem trong file gốc'}
                          </div>
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                          Trích yếu nội dung
                        </div>
                        <p className="text-[13px] text-slate-800 leading-relaxed bg-[#f5faf8] border border-[#d6ede4] p-3.5 rounded-xl">
                          {activeDoc.title}
                        </p>
                      </div>

                      {activeDocChunks.length > 0 && (
                        <div className="space-y-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#0d5940]">
                              Toàn văn PDF ({activeDocChunks.length} trang)
                            </div>
                            <div className="flex items-center gap-1 text-[11px]">
                              <button
                                type="button"
                                disabled={activePageIdx <= 0}
                                onClick={() => {
                                  setActivePageIdx((p) => Math.max(0, p - 1));
                                  setCitedPageNotice(null);
                                }}
                                className="px-2 py-0.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40"
                              >
                                ←
                              </button>
                              <span className="font-semibold text-slate-700 px-1 tabular-nums">
                                Tr.{activeDocChunks[activePageIdx]?.page || 1}
                              </span>
                              <button
                                type="button"
                                disabled={activePageIdx >= activeDocChunks.length - 1}
                                onClick={() => {
                                  setActivePageIdx((p) => Math.min(activeDocChunks.length - 1, p + 1));
                                  setCitedPageNotice(null);
                                }}
                                className="px-2 py-0.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40"
                              >
                                →
                              </button>
                            </div>
                          </div>

                          {citedPageNotice && (
                            <div className="px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-200/80 text-[11px] font-medium text-amber-900 flex items-center justify-between gap-2">
                              <span>Đang mở trang trích dẫn (Tr.{citedPageNotice})</span>
                              <button
                                type="button"
                                onClick={() => {
                                  setCitedPageNotice(null);
                                  setHighlightTerms([]);
                                }}
                                className="text-amber-700 hover:underline text-[10.5px]"
                              >
                                Tắt tô sáng
                              </button>
                            </div>
                          )}

                          {/* In-document quick search */}
                          <div className="relative">
                            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                            <input
                              type="text"
                              value={docPageSearch}
                              onChange={(e) => setDocPageSearch(e.target.value)}
                              placeholder="Tìm nhanh trong toàn văn văn bản này..."
                              className="w-full pl-8 pr-3 py-1.5 text-[11.5px] bg-[#f8faf9] border border-slate-200 rounded-xl focus:outline-none focus:bg-white focus:border-[#24a77e]"
                            />
                          </div>

                          {activeDocMatchingPages.length > 0 && (
                            <div className="flex flex-wrap items-center gap-1 text-[10.5px]">
                              <span className="text-slate-500">Khớp tại trang:</span>
                              {activeDocMatchingPages.slice(0, 8).map((idx) => (
                                <button
                                  key={idx}
                                  type="button"
                                  onClick={() => setActivePageIdx(idx)}
                                  className={`px-2 py-0.5 rounded-md font-semibold transition ${
                                    activePageIdx === idx
                                      ? 'bg-[#0d3b2e] text-white'
                                      : 'bg-emerald-50 text-[#0d5940] hover:bg-emerald-100'
                                  }`}
                                >
                                  Tr.{activeDocChunks[idx]?.page}
                                </button>
                              ))}
                            </div>
                          )}

                          <div className="text-[12.5px] text-slate-700 leading-[1.68] whitespace-pre-line bg-[#fafcfb] border border-slate-200/90 p-3.5 rounded-xl max-h-72 overflow-y-auto legal-scroll">
                            {renderHighlightedText(activeCleanedPageText, effectiveHighlightTerms)}
                          </div>
                        </div>
                      )}

                      {activeDoc.customContent && (
                        <div className="space-y-1.5">
                          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                            Nội dung tệp đính kèm
                          </div>
                          <pre className="text-xs text-slate-700 whitespace-pre-wrap bg-[#fafcfb] border border-slate-200 p-3.5 rounded-xl max-h-64 overflow-y-auto legal-scroll font-sans leading-relaxed">
                            {activeDoc.customContent}
                          </pre>
                        </div>
                      )}

                      <div className="flex flex-wrap gap-2 pt-3 border-t border-slate-100">
                        {activeDoc.fileUrl && (
                          <a
                            href={activeDoc.fileUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-3.5 py-2 rounded-xl bg-[#0d3b2e] hover:bg-[#145543] text-white text-xs font-semibold flex items-center gap-1.5 transition"
                          >
                            <Download className="w-3.5 h-3.5" /> Tải PDF/DOC gốc
                          </a>
                        )}
                        {activeDoc.detailUrl && (
                          <a
                            href={activeDoc.detailUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-3.5 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200/90 text-xs font-semibold flex items-center gap-1.5 transition"
                          >
                            mae.gov.vn <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            handleAsk(`Phân tích nội dung chính, đối tượng áp dụng và lưu ý khi thực hiện văn bản ${activeDoc.code}`)
                          }
                          className="w-full px-3.5 py-2 rounded-xl bg-[#eef6f3] hover:bg-[#e0efe9] text-[#0d3b2e] border border-[#c5e4d8] text-xs font-semibold flex items-center justify-center gap-1.5 transition"
                        >
                          <Sparkles className="w-3.5 h-3.5" /> Phân tích chuyên sâu văn bản này
                        </button>
                      </div>
                    </>
                  )}
                </div>
              ) : (
                <div className="flex-1 overflow-y-auto legal-scroll p-4 space-y-4">
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={generateBriefing}
                      className="p-2.5 rounded-xl bg-[#edf7f3] hover:bg-[#dff1ea] border border-[#c4e3d7] text-left text-xs font-semibold text-[#0d3b2e] flex items-center gap-1.5 transition"
                    >
                      <FileSignature className="w-4 h-4 text-[#1b8a64] shrink-0" /> Tóm tắt kho VB
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const lastAi = [...messages].reverse().find((m) => m.role === 'assistant');
                        handleSpeakText('studio-audio', lastAi?.content || activeDoc?.title || '');
                      }}
                      className={`p-2.5 rounded-xl border text-left text-xs font-semibold flex items-center gap-1.5 transition ${
                        speakingMsgId === 'studio-audio'
                          ? 'bg-rose-600 text-white border-rose-700'
                          : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-800'
                      }`}
                    >
                      {speakingMsgId === 'studio-audio' ? (
                        <VolumeX className="w-4 h-4 shrink-0" />
                      ) : (
                        <Volume2 className="w-4 h-4 text-[#0d6e52] shrink-0" />
                      )}
                      {speakingMsgId === 'studio-audio' ? 'Dừng đọc' : 'Đọc tổng hợp'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const lastAi = [...messages].reverse().find((m) => m.role === 'assistant');
                        const lastQ = [...messages].reverse().find((m) => m.role === 'user');
                        setVideoStudioSeed({
                          topic: lastQ?.content || activeDoc?.title || 'Tuyên truyền pháp luật Lâm nghiệp',
                          sourceText: lastAi?.content || activeDoc?.title || '',
                          legalCode: lastAi?.citations?.[0]?.doc.code || activeDoc?.code
                        });
                        setVideoStudioOpen(true);
                      }}
                      className="col-span-2 p-2.5 rounded-xl bg-gradient-to-r from-[#0d3b2e] to-[#17644b] hover:opacity-95 text-white text-left text-xs font-bold flex items-center justify-between gap-2 shadow-sm transition"
                    >
                      <span className="flex items-center gap-2">
                        <Clapperboard className="w-4 h-4 text-amber-300 shrink-0" />
                        Tạo Video AI chân thật (Gemini + Veo)
                      </span>
                      <ArrowUpRight className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                    </button>
                  </div>

                  <div className="space-y-2">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      Xuất báo cáo tổng hợp
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      <button
                        type="button"
                        onClick={() => exportWord()}
                        className="py-2 rounded-xl bg-[#0d3b2e] hover:bg-[#145543] text-white text-[11.5px] font-semibold flex items-center justify-center gap-1 transition"
                      >
                        <FileDown className="w-3.5 h-3.5" /> Word
                      </button>
                      <button
                        type="button"
                        onClick={() => exportPdf()}
                        className="py-2 rounded-xl bg-rose-700 hover:bg-rose-800 text-white text-[11.5px] font-semibold flex items-center justify-center gap-1 transition"
                      >
                        <Printer className="w-3.5 h-3.5" /> PDF
                      </button>
                      <button
                        type="button"
                        onClick={exportExcel}
                        className="py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-[11.5px] font-semibold flex items-center justify-center gap-1 transition"
                      >
                        <Download className="w-3.5 h-3.5" /> Excel
                      </button>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      Thống kê {maeDocs.length} văn bản theo chuyên mục
                    </div>
                    <div className="space-y-1">
                      {topicStats.map(([tp, count]) => (
                        <button
                          key={tp}
                          type="button"
                          onClick={() => {
                            setTopicFilter(tp);
                            setShowSourcesPanel(true);
                          }}
                          className="w-full flex items-center justify-between px-3 py-1.5 rounded-xl bg-[#f8faf9] hover:bg-[#edf7f3] border border-slate-200/80 text-[11.5px] transition"
                        >
                          <span className="truncate font-medium text-slate-700">{tp}</span>
                          <span className="font-bold text-[#0d3b2e] shrink-0 ml-2 tabular-nums">{count}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {studioNotes.length > 0 && (
                    <div className="space-y-2">
                      <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                        Ghi chú đã ghim
                      </div>
                      {studioNotes.map((n) => (
                        <div
                          key={n.id}
                          className="p-3 rounded-xl bg-[#f5faf8] border border-[#cde7dc] text-xs space-y-1.5"
                        >
                          <div className="flex justify-between items-center font-semibold text-[#0d3b2e]">
                            <span className="truncate">{n.title}</span>
                            <button
                              type="button"
                              onClick={() => setStudioNotes((p) => p.filter((x) => x.id !== n.id))}
                              className="text-rose-600 text-[11px] hover:underline shrink-0 ml-2"
                            >
                              Xóa
                            </button>
                          </div>
                          <div className="text-slate-700 line-clamp-4 whitespace-pre-line text-[11.5px] leading-relaxed">
                            {n.content.replace(/#p\d+/g, '').replace(/[#*`>]/g, '')}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </aside>
          )}
        </div>
      </div>

      {/* MODAL THÊM FILE MÁY */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleAddCustomDoc}
            className="bg-white rounded-2xl max-w-lg w-full p-5 shadow-2xl border border-slate-200 space-y-3.5"
          >
            <div className="flex justify-between items-center">
              <h3 className="font-bold text-slate-900 text-base">Thêm tài liệu riêng từ máy tính</h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <label className="block w-full p-4 rounded-xl border-2 border-dashed border-[#a8dbc8] bg-[#f4faf7] hover:bg-[#eaf6f1] cursor-pointer text-center space-y-1 transition">
              <Upload className="w-6 h-6 text-[#0d6e52] mx-auto" />
              <div className="text-xs font-semibold text-[#0d3b2e]">
                Chọn file từ máy (.TXT, .MD, .CSV, .JSON, .PDF, .DOC, .DOCX)
              </div>
              <input
                type="file"
                accept=".txt,.md,.csv,.json,.xml,.html,.pdf,.doc,.docx"
                onChange={handleFileUpload}
                className="hidden"
              />
            </label>
            <input
              type="text"
              required
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Tên văn bản / số hiệu..."
              className="w-full px-3.5 py-2 text-xs sm:text-sm border border-slate-300 rounded-xl focus:outline-none focus:border-[#24a77e]"
            />
            <textarea
              rows={5}
              required
              value={newBody}
              onChange={(e) => setNewBody(e.target.value)}
              placeholder="Dán nội dung văn bản để hệ thống phân tích và đối chiếu trực tiếp..."
              className="w-full px-3.5 py-2 text-xs sm:text-sm border border-slate-300 rounded-xl focus:outline-none focus:border-[#24a77e]"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="px-3.5 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#0d3b2e] hover:bg-[#145543] text-white text-xs font-semibold"
              >
                Thêm vào Kho nguồn
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL CẤU HÌNH GEMINI API KEY */}
      {showKeyModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
                <Key className="w-4 h-4 text-[#0d6e52]" /> Kết nối Gemini 2.5 Flash
              </h3>
              <button
                type="button"
                onClick={() => setShowKeyModal(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Nhập Gemini API Key (chỉ lưu cục bộ trên trình duyệt của bạn) để kích hoạt <strong>Gemini Thinking</strong> (hiển thị dòng suy nghĩ thật), gọi <strong>Google Veo</strong> dựng video chân thật và stream câu trả lời từ{' '}
              <strong>{maeDocs.length} văn bản hiệu lực</strong> của Bộ NN&amp;MT.
            </p>
            <div className="flex flex-wrap gap-2 text-[11px] font-semibold">
              <a
                href="https://aistudio.google.com/apikey"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-[#0d3b2e] border border-emerald-200"
              >
                Lấy Key tại Google AI Studio <ExternalLink className="w-3 h-3" />
              </a>
              <a
                href="https://gemini.google.com/app"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-sky-50 hover:bg-sky-100 text-sky-800 border border-sky-200"
              >
                Đăng nhập Gemini Web / Veo <ExternalLink className="w-3 h-3" />
              </a>
            </div>
            <input
              type="password"
              value={tempKey}
              onChange={(e) => setTempKey(e.target.value)}
              placeholder="AIzaSy..."
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:border-[#24a77e]"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setTempKey('')}
                className="px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
              >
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
                  onTriggerToast?.(trimmed ? 'Đã bật chế độ Gemini 2.5 Flash!' : 'Đã chuyển về chế độ Phân tích toàn văn.');
                }}
                className="px-4 py-2 text-xs font-semibold bg-[#0d3b2e] hover:bg-[#145543] text-white rounded-xl"
              >
                Lưu cấu hình
              </button>
            </div>
          </div>
        </div>
      )}

      {/* STUDIO TẠO VIDEO AI (GEMINI THINKING + GOOGLE VEO + XUẤT VIDEO HD) */}
      <GeminiVideoStudio
        isOpen={videoStudioOpen}
        onClose={() => setVideoStudioOpen(false)}
        initialTopic={videoStudioSeed.topic}
        initialSourceText={videoStudioSeed.sourceText}
        initialLegalCode={videoStudioSeed.legalCode}
        geminiKey={geminiKey}
        onOpenKeyModal={() => {
          setTempKey(geminiKey);
          setShowKeyModal(true);
        }}
        onTriggerToast={onTriggerToast}
      />
    </div>
  );
}
