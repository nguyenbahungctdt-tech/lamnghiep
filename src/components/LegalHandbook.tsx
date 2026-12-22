import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Search,
  ExternalLink,
  X,
  Download,
  Printer,
  ChevronRight,
  Clock,
  FileText,
  CheckCircle2,
  AlertTriangle,
  Copy,
  Calculator,
  BookOpen,
  Loader2,
  Send,
  Key,
  Trash2,
  ClipboardList,
  Plus,
  CheckSquare,
  Square,
  Pin,
  FileDown,
  PanelLeftClose,
  PanelLeftOpen,
  Volume2,
  VolumeX,
  ListChecks,
  CalendarClock,
  FileSignature,
  Upload
} from 'lucide-react';
import { NavLegalIcon, LegalSealIcon } from './ForestryIcons';
import {
  LEGAL_DOCUMENTS,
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

interface CustomSourceDoc {
  id: string;
  name: string;
  content: string;
  createdAt: string;
}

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
  followUps?: string[];
  timestamp: string;
}

interface StudioNote {
  id: string;
  title: string;
  content: string;
  createdAt: string;
}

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
  effectiveStatus: 'active' | 'upcoming' | 'unknown';
}

type StudioTab = 'reader' | 'workflows' | 'tools';

function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

const MILESTONES = [
  { id: getTodayIso(), label: `${formatDateVi(getTodayIso())} (Hôm nay)` },
  { id: '2027-01-01', label: '01/01/2027 (Khi NĐ 372 có HL)' },
  { id: '2027-01-15', label: '15/01/2027 (Khi TT 63–67 có HL)' },
  { id: '2027-07-01', label: '01/07/2027 (Khi Luật Đất đai 2026 có HL)' }
];

const STARTER_PROMPTS = [
  'Thủ tục chuyển mục đích sử dụng rừng sang mục đích khác và trồng rừng thay thế: cần làm gì?',
  'Mức xử phạt phá rừng, khai thác gỗ trái phép theo NĐ 146/2026 và ngưỡng chuyển Hình sự?',
  'Từ 15/01/2027, Thông tư 63–67/2026/TT-BNNMT thay đổi gì về quản lý lâm sản & định mức tuần tra?',
  'Quy định chi trả dịch vụ môi trường rừng (DVMTR) và tín chỉ các-bon rừng theo NĐ 180/2026?'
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
  const [milestoneDate, setMilestoneDate] = useState<string>(getTodayIso);
  const [showSourcesPanel, setShowSourcesPanel] = useState(true);
  const [studioTab, setStudioTab] = useState<StudioTab>('reader');
  const [showCatalogModal, setShowCatalogModal] = useState(false);
  const [showMaeModal, setShowMaeModal] = useState(false);
  const [maeDocs, setMaeDocs] = useState<MaeLegalDoc[]>([]);
  const [maeUpdatedAt, setMaeUpdatedAt] = useState<string>('');
  const [maeSearch, setMaeSearch] = useState('');
  const [maeTopicFilter, setMaeTopicFilter] = useState('Tất cả');
  const [maeStatusFilter, setMaeStatusFilter] = useState<'Tất cả' | 'active' | 'upcoming' | 'expired' | 'unknown'>('Tất cả');
  const [sourceDomainFilter, setSourceDomainFilter] = useState<'Tất cả' | LegalDomain>('Tất cả');
  const [activeCatalogDoc, setActiveCatalogDoc] = useState<LegalDocItem | null>(() => {
    const today = getTodayIso();
    return LEGAL_DOCUMENTS.find((d) => getEffectiveStatus(d, today) === 'active') || null;
  });

  // Nguồn dữ liệu toàn văn (72 file từ notebook-kb.json) + Nguồn người dùng tự dán (kiểu NotebookLM)
  const [kb, setKb] = useState<KBPayload | null>(null);
  const [kbLoading, setKbLoading] = useState(true);
  const [sourceSearch, setSourceSearch] = useState('');
  const [sourceCatFilter, setSourceCatFilter] = useState('Tất cả');
  const [selectedKbIds, setSelectedKbIds] = useState<Set<string>>(new Set());

  const [customSources, setCustomSources] = useState<CustomSourceDoc[]>(() => {
    try {
      const raw = localStorage.getItem('bvr_custom_legal_sources');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const [showAddSourceModal, setShowAddSourceModal] = useState(false);
  const [newSourceTitle, setNewSourceTitle] = useState('');
  const [newSourceBody, setNewSourceBody] = useState('');

  // Trình đọc nguồn (Panel phải - Reader)
  const [activeReaderDocId, setActiveReaderDocId] = useState<string>('');
  const [activeReaderChunkIdx, setActiveReaderChunkIdx] = useState<number>(0);
  const [clauseSearch, setClauseSearch] = useState('');

  // Chat Hỏi đáp (Panel giữa - NotebookLM Chat)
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
  const [isSpeaking, setIsSpeaking] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  // Studio Notes & Workflows & Patrol Calculator
  const [studioNotes, setStudioNotes] = useState<StudioNote[]>(() => {
    try {
      const raw = localStorage.getItem('bvr_studio_notes');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const [selectedWorkflowId, setSelectedWorkflowId] = useState<string>(DOSSIER_ADVISOR_DOMAINS[0].id);
  const [patrolArea, setPatrolArea] = useState<number>(500);
  const [patrolBaseNorm, setPatrolBaseNorm] = useState<number>(7.65);
  const [patrolKi, setPatrolKi] = useState<number>(1.0);
  const [patrolKj, setPatrolKj] = useState<number>(1.0);
  const [patrolUnitPrice, setPatrolUnitPrice] = useState<number>(320000);

  // Kho 114 văn bản (Modal / Drawer)
  const [docSearch, setDocSearch] = useState('');
  const [domainFilter, setDomainFilter] = useState<'Tất cả' | LegalDomain>('Tất cả');
  const [typeFilter, setTypeFilter] = useState<'Tất cả' | LegalDocType>('Tất cả');
  const [statusFilter, setStatusFilter] = useState<'Tất cả' | 'active' | 'upcoming' | 'expired' | 'vbhn'>('Tất cả');

  useEffect(() => {
    let cancelled = false;
    const rawUrl = `https://raw.githubusercontent.com/nguyenbahungctdt-tech/lamnghiep/main/public/mae-legal-docs.json?t=${Date.now()}`;
    const localUrl = new URL('mae-legal-docs.json', document.baseURI).toString();
    fetch(rawUrl)
      .then((r) => (r.ok ? r.json() : fetch(localUrl).then((lr) => (lr.ok ? lr.json() : null))))
      .catch(() => fetch(localUrl).then((lr) => (lr.ok ? lr.json() : null)))
      .then((data) => {
        if (cancelled || !data || !Array.isArray(data.documents)) return;
        setMaeDocs(data.documents);
        setMaeUpdatedAt(data.updatedAt || '');
      })
      .catch(() => {
        // ignore if offline
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    const url = new URL('notebook-kb.json', document.baseURI).toString();
    fetch(url)
      .then((r) => (r.ok ? r.json() : null))
      .then((data: KBPayload | null) => {
        if (cancelled) return;
        if (data && Array.isArray(data.documents)) {
          setKb(data);
          const ids = data.documents.filter((d) => d.hasText).map((d) => d.id);
          setSelectedKbIds(new Set(ids));
          const first = data.documents.find((d) => d.hasText);
          if (first) setActiveReaderDocId(first.id);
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
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [aiMessages, isAnswering]);

  useEffect(() => {
    try {
      localStorage.setItem('bvr_custom_legal_sources', JSON.stringify(customSources));
    } catch {
      // ignore
    }
  }, [customSources]);

  useEffect(() => {
    try {
      localStorage.setItem('bvr_studio_notes', JSON.stringify(studioNotes));
    } catch {
      // ignore
    }
  }, [studioNotes]);

  // Hợp nhất tài liệu hệ thống + tài liệu người dùng tự thêm
  const allReadableDocs = useMemo<KBDocument[]>(() => {
    const sys = kb?.documents.filter((d) => d.hasText) || [];
    const custom: KBDocument[] = customSources.map((cs) => {
      const paras = cs.content.match(/.{1,1200}(\s|$)/gs) || [cs.content];
      return {
        id: cs.id,
        name: cs.name,
        category: 'Tài liệu riêng của bạn',
        ext: 'TXT',
        hasText: true,
        totalChunks: paras.length,
        chunks: paras.map((p, idx) => ({ page: idx + 1, heading: 'Tài liệu bổ sung', text: p.trim() }))
      };
    });
    return [...custom, ...sys];
  }, [kb, customSources]);

  const sourceCategories = useMemo(() => {
    const cats = Array.from(new Set(allReadableDocs.map((d) => d.category)));
    return ['Tất cả', ...cats];
  }, [allReadableDocs]);

  const filteredSourceDocs = useMemo(() => {
    const q = normalizeVi(sourceSearch);
    return allReadableDocs.filter((d) => {
      if (sourceCatFilter !== 'Tất cả' && d.category !== sourceCatFilter) return false;
      if (!q) return true;
      return normalizeVi(`${d.name} ${d.category}`).includes(q);
    });
  }, [allReadableDocs, sourceSearch, sourceCatFilter]);

  const indexedChunks = useMemo(() => {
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
    for (const doc of allReadableDocs) {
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
  }, [allReadableDocs]);

  const fullTextMatches = useMemo(() => {
    const q = normalizeVi(clauseSearch);
    if (!q) return [];
    const tokens = q.split(' ').filter((w) => w.length >= 2);
    const scored: (typeof indexedChunks[number] & { sc: number })[] = [];
    for (const ch of indexedChunks) {
      if (!selectedKbIds.has(ch.docId) && !ch.docId.startsWith('custom-')) continue;
      let sc = 0;
      if (q.length >= 3 && ch.normText.includes(q)) sc += 15;
      let hit = 0;
      for (const t of tokens) {
        if (ch.normText.includes(t)) {
          hit++;
          sc += 3;
        }
        if (ch.normDoc.includes(t)) sc += 1.5;
      }
      if (hit > 0 || ch.normDoc.includes(q)) scored.push({ ...ch, sc });
    }
    scored.sort((a, b) => b.sc - a.sc);
    return scored.slice(0, 20);
  }, [clauseSearch, indexedChunks, selectedKbIds]);

  const activeReaderDoc = useMemo(
    () => allReadableDocs.find((d) => d.id === activeReaderDocId) || allReadableDocs[0] || null,
    [allReadableDocs, activeReaderDocId]
  );

  const selectedWorkflow = useMemo(
    () => DOSSIER_ADVISOR_DOMAINS.find((d) => d.id === selectedWorkflowId) || DOSSIER_ADVISOR_DOMAINS[0],
    [selectedWorkflowId]
  );

  // Chỉ áp dụng các văn bản ĐANG CÓ HIỆU LỰC từ kho 114 văn bản (loại bỏ hết hiệu lực & ẩn văn bản chưa đến ngày)
  const { activeEffectiveDocs, hiddenExpiredCount, hiddenUpcomingCount } = useMemo(() => {
    const active: LegalDocItem[] = [];
    let expired = 0;
    let upcoming = 0;
    for (const d of LEGAL_DOCUMENTS) {
      const st = getEffectiveStatus(d, milestoneDate);
      if (st === 'active') active.push(d);
      else if (st === 'expired') expired++;
      else upcoming++;
    }
    return { activeEffectiveDocs: active, hiddenExpiredCount: expired, hiddenUpcomingCount: upcoming };
  }, [milestoneDate]);

  // Đối chiếu ngày hiệu lực từ kho 114 văn bản chuẩn cho danh mục mae.gov.vn
  const enrichedMaeDocs = useMemo(() => {
    return maeDocs.map((m) => {
      const codeNorm = normalizeVi(m.code).replace(/\s+/g, '');
      const ref = LEGAL_DOCUMENTS.find((d) => normalizeVi(d.code).replace(/\s+/g, '') === codeNorm);
      const effectiveDate = m.effectiveDate || ref?.effectiveDate || '';
      const expireDate = ref?.expireDate || '';
      let computedStatus: 'active' | 'upcoming' | 'expired' | 'unknown' = 'unknown';
      if (expireDate && milestoneDate >= expireDate) computedStatus = 'expired';
      else if (effectiveDate) {
        computedStatus = effectiveDate <= milestoneDate ? 'active' : 'upcoming';
      }
      return {
        ...m,
        effectiveDate,
        expireDate,
        computedStatus,
        summaryNote: ref?.transitionalNote || ''
      };
    });
  }, [maeDocs, milestoneDate]);

  const maeTopics = useMemo(
    () => ['Tất cả', ...Array.from(new Set(enrichedMaeDocs.map((d) => d.topic)))],
    [enrichedMaeDocs]
  );

  const filteredMaeDocs = useMemo(() => {
    const q = normalizeVi(maeSearch);
    return enrichedMaeDocs.filter((d) => {
      if (maeTopicFilter !== 'Tất cả' && d.topic !== maeTopicFilter) return false;
      if (maeStatusFilter !== 'Tất cả' && d.computedStatus !== maeStatusFilter) return false;
      if (!q) return true;
      return normalizeVi(`${d.code} ${d.title} ${d.topic} ${d.docType}`).includes(q);
    });
  }, [enrichedMaeDocs, maeSearch, maeTopicFilter, maeStatusFilter]);

  const filteredCatalogDocs = useMemo(() => {
    const q = normalizeVi(docSearch);
    return activeEffectiveDocs.filter((item) => {
      if (domainFilter !== 'Tất cả' && item.domain !== domainFilter) return false;
      if (typeFilter !== 'Tất cả' && item.docType !== typeFilter) return false;
      if (statusFilter === 'vbhn' && item.docType !== 'Văn bản hợp nhất (VBHN)') return false;
      if (!q) return true;
      return normalizeVi(`${item.code} ${item.title} ${item.summary} ${item.domain}`).includes(q);
    });
  }, [activeEffectiveDocs, docSearch, domainFilter, typeFilter, statusFilter]);

  const patrolTotalDays = useMemo(
    () => Math.round(patrolArea * patrolBaseNorm * patrolKi * patrolKj * 100) / 100,
    [patrolArea, patrolBaseNorm, patrolKi, patrolKj]
  );
  const patrolLaborCost = useMemo(() => Math.round(patrolTotalDays * patrolUnitPrice), [patrolTotalDays, patrolUnitPrice]);
  const patrolMaterialCap = useMemo(() => Math.round(patrolLaborCost * 0.05), [patrolLaborCost]);

  const toggleSourceCheck = (id: string) => {
    setSelectedKbIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleAddCustomSource = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSourceTitle.trim() || !newSourceBody.trim()) return;
    const item: CustomSourceDoc = {
      id: `custom-${Date.now()}`,
      name: newSourceTitle.trim(),
      content: newSourceBody.trim(),
      createdAt: new Date().toLocaleDateString('vi-VN')
    };
    setCustomSources((prev) => [item, ...prev]);
    setSelectedKbIds((prev) => new Set(prev).add(item.id));
    setActiveReaderDocId(item.id);
    setActiveReaderChunkIdx(0);
    setNewSourceTitle('');
    setNewSourceBody('');
    setShowAddSourceModal(false);
    onTriggerToast?.(`Đã thêm nguồn "${item.name}" vào Sổ tay tra cứu.`);
  };

  const handleLocalFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const baseName = file.name.replace(/\.[^.]+$/, '');
    if (!newSourceTitle.trim()) setNewSourceTitle(file.name);
    if (/\.(txt|md|csv|json|xml|html)$/i.test(file.name)) {
      const reader = new FileReader();
      reader.onload = () => {
        setNewSourceBody(String(reader.result || '').slice(0, 60000));
        onTriggerToast?.(`Đã nạp nội dung từ file máy "${file.name}". Bấm "Thêm vào Nguồn" để lưu.`);
      };
      reader.readAsText(file, 'utf-8');
    } else {
      setNewSourceBody(
        `[Tài liệu đính kèm từ máy: ${file.name} (${Math.round(file.size / 1024)} KB)]\nTiêu đề gợi ý: ${baseName}\n(Để AI phân tích chi tiết từng điều khoản bên trong file PDF/Word scan, bạn có thể dán thêm đoạn nội dung cần hỏi vào đây.)`
      );
      onTriggerToast?.(`Đã đính kèm file "${file.name}". Bạn có thể bổ sung tóm tắt nếu cần.`);
    }
    e.target.value = '';
  };

  const retrieveGroundedContext = (question: string) => {
    const normQ = normalizeVi(question);
    const stop = new Set(['la', 'va', 'cua', 'cho', 'trong', 'theo', 'voi', 'cac', 'nhung', 'duoc', 'co', 'khong', 'khi', 'nao', 'nhu', 'the', 'tai', 'tu', 'den', 'de', 'gi', 'sao', 'bao', 'nhieu', 'hay', 'hoac', 've', 'can', 'lam']);
    const tokens = Array.from(new Set(normQ.split(' ').filter((w) => w.length >= 2 && !stop.has(w))));

    const matchedDocs = activeEffectiveDocs.map((doc) => {
      const hay = normalizeVi(`${doc.code} ${doc.title} ${doc.summary} ${doc.domain}`);
      let sc = 0;
      if (normQ.includes(normalizeVi(doc.code.split('/')[0]))) sc += 14;
      for (const t of tokens) if (hay.includes(t)) sc += 3;
      return { doc, sc };
    })
      .filter((x) => x.sc >= 3)
      .sort((a, b) => b.sc - a.sc)
      .slice(0, 5)
      .map((x) => x.doc);

    const scoredChunks: (typeof indexedChunks[number] & { sc: number })[] = [];
    for (const ch of indexedChunks) {
      if (!selectedKbIds.has(ch.docId) && !ch.docId.startsWith('custom-')) continue;
      let sc = ch.docId.startsWith('custom-') ? 4 : 0;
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
      if (hits > 0) scoredChunks.push({ ...ch, sc });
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

    // Gợi ý 3 câu hỏi tiếp theo thông minh kiểu NotebookLM
    const followUps = [
      matchedDocs[0] ? `Hồ sơ và biểu mẫu cần chuẩn bị theo ${matchedDocs[0].code} gồm những gì?` : 'Thủ tục này cần chuẩn bị hồ sơ gì?',
      `Thẩm quyền giải quyết và thời hạn xử lý tại mốc ${formatDateVi(milestoneDate)}?`,
      'Những rủi ro và mức xử phạt nào cần tránh khi thực hiện?'
    ];

    return { matchedDocs, citations, followUps };
  };

  const buildLocalNotebookAnswer = (
    question: string,
    matchedDocs: LegalDocItem[],
    citations: GroundedCitation[]
  ): string => {
    if (matchedDocs.length === 0 && citations.length === 0) {
      return `Chưa tìm thấy đoạn khớp trực tiếp trong ${selectedKbIds.size} nguồn đang chọn cho câu hỏi: "${question}".\n\nGợi ý: Hãy tích chọn thêm nguồn ở cột bên trái, dùng từ khóa ngắn hơn, hoặc gắn Gemini API Key để phân tích rộng hơn.`;
    }
    const parts: string[] = [`📌 TỔNG HỢP TỪ ${selectedKbIds.size} NGUỒN ĐÃ CHỌN (MỐC ${formatDateVi(milestoneDate)}):`];
    if (matchedDocs.length > 0) {
      parts.push('\nI. VĂN BẢN PHÁP QUY LIÊN QUAN:');
      matchedDocs.forEach((d) => {
        const st = getEffectiveStatus(d, milestoneDate);
        const stTxt = st === 'active' ? 'Đang hiệu lực' : st === 'upcoming' ? 'Sắp hiệu lực' : 'Hết HL / Chuyển tiếp';
        parts.push(`• ${d.code} — ${d.title} [${stTxt}]`);
      });
    }
    if (citations.length > 0) {
      parts.push('\nII. TRÍCH YẾU QUY ĐỊNH & HƯỚNG DẪN TỪ TÀI LIỆU GỐC:');
      citations.slice(0, 4).forEach((c) => {
        parts.push(`• [${c.index}] ${c.docName} (Trang ${c.page}): ${c.text.replace(/\s+/g, ' ').slice(0, 260).trim()}...`);
      });
    }
    parts.push('\nIII. CẦN LÀM GÌ TIẾP THEO?\n• Bấm vào thẻ [1]..[6] bên dưới để nhảy thẳng tới đúng trang gốc ở bảng Trình xem Nguồn bên phải.\n• Hoặc chuyển Studio sang tab "Cần làm gì?" để xem quy trình 4 bước và bộ hồ sơ mẫu.');
    return parts.join('\n');
  };

  const callGeminiNotebook = async (
    question: string,
    matchedDocs: LegalDocItem[],
    citations: GroundedCitation[],
    apiKey: string
  ): Promise<string> => {
    const docCtx = matchedDocs.map((d) => `- ${d.code} | ${d.title} | ${d.summary}`).join('\n');
    const chunkCtx = citations.map((c) => `[${c.index}] ${c.docName} (Trang ${c.page}):\n${c.text}`).join('\n\n---\n\n');
    const prompt = `Bạn là Trợ lý Nghiên cứu Pháp chế Lâm nghiệp (phong cách NotebookLM) cho cán bộ Kiểm lâm & Chủ rừng Việt Nam.
Dựa vào các NGUỒN ĐÃ CHỌN bên dưới tại mốc hiệu lực ${formatDateVi(milestoneDate)}, hãy trả lời súc tích, dễ hiểu, thực tiễn theo 3 mục:
1. CĂN CỨ & KẾT LUẬN NGẮN GỌN (gắn ký hiệu [1], [2]... tương ứng trích đoạn bên dưới).
2. CẦN LÀM GÌ? (liệt kê từng bước thực hiện, hồ sơ, thẩm quyền).
3. LƯU Ý & NGUỒN TIN CẬY THAM CHIẾU (nêu rõ số hiệu văn bản và vanban.chinhphu.vn / vbpl.vn / vnforest.gov.vn).
Không bịa đặt số hiệu văn bản.

CÂU HỎI: ${question}

DANH MỤC VĂN BẢN:
${docCtx || '(Không có)'}

TRÍCH ĐOẠN NGUỒN GỐC:
${chunkCtx || '(Không có)'}`;

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { temperature: 0.2 } })
      }
    );
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    const txt = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!txt) throw new Error('Empty response');
    return txt;
  };

  const handleAsk = async (customQ?: string) => {
    const q = (customQ ?? aiInput).trim();
    if (!q || isAnswering) return;
    if (!customQ) setAiInput('');

    setAiMessages((prev) => [
      ...prev,
      {
        id: `u-${Date.now()}`,
        role: 'user',
        content: q,
        timestamp: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
      }
    ]);
    setIsAnswering(true);

    const { matchedDocs, citations, followUps } = retrieveGroundedContext(q);
    if (citations.length > 0) {
      setActiveReaderDocId(citations[0].docId);
      setActiveReaderChunkIdx(citations[0].chunkIdx);
      setStudioTab('reader');
    }

    let content = '';
    let mode: 'gemini' | 'local' = 'local';
    if (geminiKey.trim()) {
      try {
        content = await callGeminiNotebook(q, matchedDocs, citations, geminiKey.trim());
        mode = 'gemini';
      } catch {
        content = buildLocalNotebookAnswer(q, matchedDocs, citations);
        onTriggerToast?.('Gemini tạm gián đoạn, đã tổng hợp trực tiếp từ nguồn đã chọn.');
      }
    } else {
      content = buildLocalNotebookAnswer(q, matchedDocs, citations);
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
        followUps,
        timestamp: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
      }
    ]);
    setIsAnswering(false);
  };

  const toggleSpeakText = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      onTriggerToast?.('Trình duyệt chưa hỗ trợ đọc văn bản bằng giọng nói.');
      return;
    }
    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }
    const lastAi = [...aiMessages].reverse().find((m) => m.role === 'assistant');
    const sourceText =
      lastAi?.content ||
      studioNotes[0]?.content ||
      activeReaderDoc?.chunks[activeReaderChunkIdx]?.text ||
      'Chưa có nội dung để đọc. Hãy đặt câu hỏi hoặc chọn một văn bản nguồn bên trái.';
    const cleaned = sourceText.replace(/[#*`\[\]]/g, ' ').slice(0, 1800);
    const utter = new SpeechSynthesisUtterance(cleaned);
    utter.lang = 'vi-VN';
    utter.rate = 1.0;
    utter.onend = () => setIsSpeaking(false);
    utter.onerror = () => setIsSpeaking(false);
    window.speechSynthesis.cancel();
    setIsSpeaking(true);
    window.speechSynthesis.speak(utter);
    onTriggerToast?.('Đang đọc tóm tắt bằng giọng nói tiếng Việt (Audio Overview)...');
  };

  const generateStudioBriefing = () => {
    const activeDocs = LEGAL_DOCUMENTS.filter((d) => getEffectiveStatus(d, milestoneDate) === 'active');
    const topCodes = activeDocs.slice(0, 6).map((d) => `• ${d.code}: ${d.title}`).join('\n');
    const content = `BÁO CÁO TÓM TẮT ĐIỀU HÀNH (MỐC ${formatDateVi(milestoneDate)})\n\n` +
      `• Tổng số văn bản theo dõi: ${LEGAL_DOCUMENTS.length} VB (${activeDocs.length} đang hiệu lực).\n` +
      `• Số nguồn toàn văn đang tích chọn: ${selectedKbIds.size} / ${allReadableDocs.length} file.\n\n` +
      `CÁC VĂN BẢN TRỌNG TÂM ĐANG ÁP DỤNG:\n${topCodes}\n\n` +
      `LƯU Ý CHUYỂN GIAO QUAN TRỌNG:\n• Từ 01/01/2027: NĐ 372/2026 về định danh & truy xuất nguồn gốc.\n• Từ 15/01/2027: Bộ 05 Thông tư 63–67/2026/TT-BNNMT thay thế TT 84, 16, 26, 85/2025.\n• Từ 01/07/2027: Luật Đất đai 2026 (47/2026/QH16) có hiệu lực.`;
    setStudioNotes((prev) => [
      { id: `brief-${Date.now()}`, title: '📄 Tóm tắt điều hành (Briefing)', content, createdAt: new Date().toLocaleDateString('vi-VN') },
      ...prev
    ]);
    onTriggerToast?.('Đã tạo Tóm tắt điều hành trong Studio!');
  };

  const generateStudioFaq = () => {
    const content = `BỘ CÂU HỎI & GIẢI ĐÁP NHANH (FAQ LÂM NGHIỆP)\n\n` +
      `1. Hồ sơ chuyển mục đích sử dụng rừng đã nộp trước 15/01/2027 xử lý thế nào?\n→ Tiếp tục giải quyết theo quy định cũ (TT 84/2025/TT-BNNMT) theo điều khoản chuyển tiếp Điều 22 TT 63/2026.\n\n` +
      `2. Mức phạt tối đa xử phạt VPHC lâm nghiệp hiện nay?\n→ Cá nhân tối đa 500 triệu đồng; Tổ chức tối đa 1 tỷ đồng theo Nghị định 146/2026/NĐ-CP.\n\n` +
      `3. Khi nào bắt buộc dùng Bảng kê lâm sản điện tử mã QR?\n→ Từ 15/01/2027 theo Thông tư 65/2026/TT-BNNMT & NĐ 372/2026/NĐ-CP.\n\n` +
      `4. Định mức tuần tra bảo vệ rừng được tính ra sao?\n→ Diện tích (ha) × 7,28–8,03 công/ha × Ki × Kj (Phụ lục VII TT 67/2026; vật tư ≤ 5%).`;
    setStudioNotes((prev) => [
      { id: `faq-${Date.now()}`, title: '❓ Hỏi đáp nhanh FAQ Nghiệp vụ', content, createdAt: new Date().toLocaleDateString('vi-VN') },
      ...prev
    ]);
    onTriggerToast?.('Đã tạo Bộ câu hỏi FAQ trong Studio!');
  };

  const generateStudioTimeline = () => {
    const content = `DÒNG THỜI GIAN HIỆU LỰC PHÁP LUẬT LÂM NGHIỆP (2024–2027)\n\n` +
      `• 01/08/2024: Luật Đất đai 2024 (31/2024/QH15) có hiệu lực.\n` +
      `• 01/07/2025: Luật PCCC & CNCH (55/2024/QH15), NĐ 131 & 136/2025 chính quyền 2 cấp.\n` +
      `• 01/01/2026: Luật sửa đổi 15 luật NN&MT (146/2025/QH15), TT 84 & 85/2025.\n` +
      `• 25/06/2026: Nghị định 146/2026/NĐ-CP (XLVPHC Lâm nghiệp) thay NĐ 35/2019.\n` +
      `• 15/07/2026: NĐ 180/2026 & TT 31/2026 (Dịch vụ hấp thụ các-bon rừng).\n` +
      `• 01/01/2027: NĐ 372/2026 (Định danh & truy xuất nguồn gốc).\n` +
      `• 15/01/2027: Bộ 05 Thông tư 63–67/2026/TT-BNNMT đồng loạt có hiệu lực.\n` +
      `• 01/07/2027: Luật Đất đai 2026 (47/2026/QH16) thay thế Luật 2024.`;
    setStudioNotes((prev) => [
      { id: `tl-${Date.now()}`, title: '🕒 Dòng thời gian hiệu lực 2024–2027', content, createdAt: new Date().toLocaleDateString('vi-VN') },
      ...prev
    ]);
    onTriggerToast?.('Đã tạo Dòng thời gian hiệu lực trong Studio!');
  };

  const exportNotesToWord = () => {
    const bodyHtml =
      studioNotes.length > 0
        ? studioNotes
            .map((n) => `<h3>${n.title}</h3><p style="white-space:pre-line">${n.content}</p><hr/>`)
            .join('')
        : aiMessages
            .filter((m) => m.role === 'assistant')
            .map((m) => `<p style="white-space:pre-line">${m.content}</p><hr/>`)
            .join('') || '<p>Chưa có ghi chú hoặc câu trả lời nào được lưu.</p>';
    const html = `<html><head><meta charset="utf-8"><title>Báo cáo Pháp lý Lâm nghiệp - Gis.vn</title></head><body style="font-family:Times New Roman,serif;line-height:1.5;padding:24px"><h2 style="text-align:center">TỔNG HỢP TRA CỨU PHÁP LÝ LÂM NGHIỆP - GIS.VN</h2><p style="text-align:center"><i>Mốc hiệu lực: ${formatDateVi(milestoneDate)}</i></p>${bodyHtml}</body></html>`;
    const blob = new Blob(['\ufeff', html], { type: 'application/msword' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Bao_cao_Phap_ly_Lam_nghiep_${milestoneDate}.doc`;
    a.click();
    URL.revokeObjectURL(url);
    onTriggerToast?.('Đã xuất file Word (.doc) tổng hợp tra cứu.');
  };

  const exportNotesToPdf = () => {
    const items =
      studioNotes.length > 0
        ? studioNotes.map((n) => `<h3>${n.title}</h3><p style="white-space:pre-line">${n.content}</p><hr/>`).join('')
        : aiMessages
            .filter((m) => m.role === 'assistant')
            .map((m) => `<p style="white-space:pre-line">${m.content}</p><hr/>`)
            .join('') || '<p>Chưa có ghi chú hoặc câu trả lời nào được lưu.</p>';
    const win = window.open('', '_blank', 'width=900,height=700');
    if (!win) {
      window.print();
      return;
    }
    win.document.write(
      `<!doctype html><html lang="vi"><head><meta charset="utf-8"><title>Báo cáo Pháp lý Lâm nghiệp - Gis.vn</title><style>body{font-family:"Times New Roman",serif;padding:28px;line-height:1.55;color:#111}h2{text-align:center;margin-bottom:4px}h3{color:#0d3b2e;margin-top:16px}hr{border:none;border-top:1px solid #ddd;margin:14px 0}</style></head><body><h2>BÁO CÁO TỔNG HỢP PHÁP LÝ LÂM NGHIỆP - GIS.VN</h2><p style="text-align:center"><i>Mốc hiệu lực: ${formatDateVi(milestoneDate)}</i></p>${items}</body></html>`
    );
    win.document.close();
    setTimeout(() => win.print(), 300);
    onTriggerToast?.('Đã mở cửa sổ In / Lưu PDF chuẩn A4.');
  };

  const exportNotesToExcel = () => {
    const header = ['STT', 'Tiêu đề / Mục', 'Nội dung tổng hợp', 'Ngày tạo / Mốc'];
    const rows =
      studioNotes.length > 0
        ? studioNotes.map((n, i) => [
            i + 1,
            `"${n.title.replace(/"/g, '""')}"`,
            `"${n.content.replace(/\r?\n/g, ' ').replace(/"/g, '""')}"`,
            `"${n.createdAt}"`
          ])
        : aiMessages
            .filter((m) => m.role === 'assistant')
            .map((m, i) => [
              i + 1,
              `"Trả lời AI #${i + 1}"`,
              `"${m.content.replace(/\r?\n/g, ' ').replace(/"/g, '""')}"`,
              `"${formatDateVi(milestoneDate)}"`
            ]);
    const csv = '\uFEFF' + [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Tong_hop_Phap_ly_Lam_nghiep_${milestoneDate}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    onTriggerToast?.('Đã xuất file Excel (.csv) tổng hợp tra cứu.');
  };

  const exportCatalogCsv = () => {
    const header = ['STT', 'Số hiệu', 'Tên văn bản', 'Lĩnh vực', 'Loại', 'Ngày hiệu lực', 'Trạng thái'];
    const rows = filteredCatalogDocs.map((x, idx) => {
      const st = getEffectiveStatus(x, milestoneDate);
      const stLabel = st === 'active' ? 'Đang hiệu lực' : st === 'upcoming' ? 'Sắp hiệu lực' : 'Hết hiệu lực';
      return [
        idx + 1,
        `"${x.code}"`,
        `"${x.title.replace(/"/g, '""')}"`,
        `"${x.domain}"`,
        `"${x.docType}"`,
        formatDateVi(x.effectiveDate),
        `"${stLabel}"`
      ].join(',');
    });
    const csv = '\uFEFF' + [header.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Danh_muc_114_Van_ban_${milestoneDate}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    onTriggerToast?.(`Đã xuất ${filteredCatalogDocs.length} văn bản ra file Excel (.csv).`);
  };

  const statusBadge = (st: 'active' | 'upcoming' | 'expired') => {
    if (st === 'active') {
      return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-[#0d3b2e]">Đang HL</span>;
    }
    if (st === 'upcoming') {
      return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-900">Sắp HL</span>;
    }
    return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800">Hết HL</span>;
  };

  return (
    <div className="bg-gradient-to-br from-[#e6efe9] via-[#f2f6f3] to-[#ebe6da] min-h-screen py-5">
      <div className="max-w-[1520px] mx-auto px-3 sm:px-6 space-y-4">
        {/* TOP NOTEBOOK STUDIO BAR (FORESTRY RESERVE AESTHETIC) */}
        <div className="bg-gradient-to-r from-[#0a2e23] via-[#114637] to-[#1b6950] text-white rounded-3xl px-5 py-4 shadow-lg border border-emerald-400/20 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setShowSourcesPanel((p) => !p)}
              className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-emerald-100"
              title="Ẩn/hiện cột Nguồn"
            >
              {showSourcesPanel ? <PanelLeftClose className="w-4 h-4" /> : <PanelLeftOpen className="w-4 h-4" />}
            </button>
            <NavLegalIcon className="w-6 h-6 text-amber-300 shrink-0" />
            <div>
              <div className="font-extrabold text-sm sm:text-base leading-tight">
                Sổ Tay Nghiên Cứu Pháp Luật Lâm Nghiệp (Notebook Studio)
              </div>
              <div className="text-[11px] text-emerald-200">
                Áp dụng {activeEffectiveDocs.length} văn bản đang hiệu lực (+{customSources.length} file riêng) • Đã tự loại {hiddenExpiredCount} hết HL &amp; ẩn {hiddenUpcomingCount} chưa đến ngày
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5 bg-black/25 border border-white/15 rounded-xl px-2.5 py-1.5 text-xs">
              <Clock className="w-3.5 h-3.5 text-amber-300" />
              <select
                value={milestoneDate}
                onChange={(e) => {
                  setMilestoneDate(e.target.value);
                  onTriggerToast?.(`Đang áp dụng các văn bản có hiệu lực tại ngày ${formatDateVi(e.target.value)}`);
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
              onClick={() => setShowCatalogModal(true)}
              className="px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold flex items-center gap-1.5"
            >
              <BookOpen className="w-3.5 h-3.5 text-amber-300" />
              Danh mục ({activeEffectiveDocs.length} VB)
            </button>

            <button
              type="button"
              onClick={() => setShowMaeModal(true)}
              className="px-3 py-1.5 rounded-xl bg-emerald-500/25 hover:bg-emerald-500/40 border border-emerald-300/40 text-white text-xs font-bold flex items-center gap-1.5"
            >
              <ExternalLink className="w-3.5 h-3.5 text-amber-300" />
              Bộ NN&amp;MT ({enrichedMaeDocs.length})
            </button>

            <button
              type="button"
              onClick={() => {
                setTempKey(geminiKey);
                setShowKeyModal(true);
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 ${
                geminiKey ? 'bg-amber-400 text-slate-950' : 'bg-white/15 hover:bg-white/25 text-white'
              }`}
            >
              <Key className="w-3.5 h-3.5" />
              {geminiKey ? 'Gemini AI: Bật' : 'Gắn Gemini AI'}
            </button>
          </div>
        </div>

        {/* 3-PANEL NOTEBOOKLM WORKSPACE: SOURCES | CHAT & BRIEFINGS | STUDIO */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-start">
          {/* PANEL 1: NGUỒN TÀI LIỆU (SOURCES) */}
          {showSourcesPanel && (
            <aside className="lg:col-span-3 bg-white rounded-2xl border border-slate-200 shadow-sm flex flex-col h-[700px] overflow-hidden">
              <div className="p-3.5 border-b border-slate-100 space-y-2.5 bg-slate-50/80">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-extrabold text-xs uppercase tracking-wider text-slate-700">
                    Văn bản hiệu lực ({activeEffectiveDocs.length + customSources.length})
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowAddSourceModal(true)}
                    className="px-2.5 py-1 rounded-lg bg-[#0d3b2e] hover:bg-[#145543] text-white text-[11px] font-bold flex items-center gap-1"
                  >
                    <Upload className="w-3 h-3" /> File máy
                  </button>
                </div>

                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={sourceSearch}
                    onChange={(e) => setSourceSearch(e.target.value)}
                    placeholder="Tìm số hiệu, tên văn bản..."
                    className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#24a77e]"
                  />
                </div>

                <select
                  value={sourceDomainFilter}
                  onChange={(e) => setSourceDomainFilter(e.target.value as 'Tất cả' | LegalDomain)}
                  className="w-full px-2.5 py-1.5 text-[11px] font-semibold bg-white border border-slate-200 rounded-lg"
                >
                  <option value="Tất cả">Tất cả 3 lĩnh vực ({activeEffectiveDocs.length})</option>
                  <option value="Lâm nghiệp">Lâm nghiệp</option>
                  <option value="Đất đai & Đất rừng">Đất đai &amp; Đất rừng</option>
                  <option value="PCCC, CNCH & Cháy rừng">PCCC, CNCH &amp; Cháy rừng</option>
                </select>
              </div>

              <div className="flex-1 overflow-y-auto p-2 space-y-1">
                {customSources.length > 0 && (
                  <div className="space-y-1 pb-2 mb-2 border-b border-slate-100">
                    <div className="text-[10px] font-bold uppercase text-amber-800 px-1">
                      Tài liệu từ máy bạn ({customSources.length})
                    </div>
                    {customSources.map((cs) => (
                      <div
                        key={cs.id}
                        className="p-2 rounded-xl bg-amber-50/70 border border-amber-200 text-xs flex items-start justify-between gap-2"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setActiveCatalogDoc(null);
                            setActiveReaderDocId(cs.id);
                            setActiveReaderChunkIdx(0);
                            setStudioTab('reader');
                          }}
                          className="text-left min-w-0 flex-1"
                        >
                          <div className="font-bold text-slate-900 truncate">{cs.name}</div>
                          <div className="text-[10px] text-amber-800">Thêm ngày {cs.createdAt}</div>
                        </button>
                        <button
                          type="button"
                          onClick={() => setCustomSources((p) => p.filter((x) => x.id !== cs.id))}
                          className="text-rose-600 text-[10px] font-bold shrink-0"
                        >
                          Xóa
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {activeEffectiveDocs
                  .filter((d) => {
                    if (sourceDomainFilter !== 'Tất cả' && d.domain !== sourceDomainFilter) return false;
                    const q = normalizeVi(sourceSearch);
                    if (!q) return true;
                    return normalizeVi(`${d.code} ${d.title} ${d.domain} ${d.summary}`).includes(q);
                  })
                  .map((doc) => {
                    const isSelected = activeCatalogDoc?.id === doc.id;
                    return (
                      <button
                        key={doc.id}
                        type="button"
                        onClick={() => {
                          setActiveCatalogDoc(doc);
                          const hint = normalizeVi(doc.kbMatchHint || doc.code.split('/')[0]);
                          const matchedFile = allReadableDocs.find((f) => normalizeVi(f.name).includes(hint));
                          if (matchedFile) {
                            setActiveReaderDocId(matchedFile.id);
                            setActiveReaderChunkIdx(0);
                          }
                          setStudioTab('reader');
                        }}
                        className={`w-full text-left p-2.5 rounded-xl border text-xs transition ${
                          isSelected
                            ? 'bg-emerald-50 border-emerald-300 shadow-sm'
                            : 'bg-white border-transparent hover:bg-slate-50 hover:border-slate-200'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1.5">
                          <span className="font-extrabold text-[#0d3b2e] text-[11px] truncate">{doc.code}</span>
                          {statusBadge('active')}
                        </div>
                        <div className="font-semibold text-slate-800 line-clamp-2 leading-snug mt-1 text-[11px]">
                          {doc.title}
                        </div>
                        <div className="text-[10px] text-slate-500 mt-0.5 flex justify-between">
                          <span className="truncate">{doc.domain}</span>
                          <span className="shrink-0 ml-1">HL: {formatDateVi(doc.effectiveDate)}</span>
                        </div>
                      </button>
                    );
                  })}
              </div>
            </aside>
          )}

          {/* PANEL 2: TRỢ LÝ NGHIÊN CỨU & HỎI ĐÁP (NOTEBOOK CHAT) */}
          <section
            className={`${
              showSourcesPanel ? 'lg:col-span-5' : 'lg:col-span-7'
            } bg-white rounded-2xl border border-slate-200 shadow-sm flex flex-col h-[700px] overflow-hidden`}
          >
            <div className="px-4 py-3 border-b border-slate-100 bg-slate-50/70 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <LegalSealIcon className="w-4 h-4 text-[#0d3b2e]" />
                <span className="font-extrabold text-xs sm:text-sm text-slate-900">
                  Hỏi đáp &amp; Tổng hợp theo Nguồn ({geminiKey ? 'Gemini AI' : 'Cục bộ'})
                </span>
              </div>
              {aiMessages.length > 0 && (
                <button
                  type="button"
                  onClick={() => setAiMessages([])}
                  className="text-xs text-slate-500 hover:text-rose-600 flex items-center gap-1"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Mới
                </button>
              )}
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {aiMessages.length === 0 ? (
                <div className="py-4 space-y-4">
                  <div className="p-4 rounded-2xl bg-gradient-to-br from-emerald-50 to-slate-50 border border-emerald-200 space-y-2">
                    <div className="text-xs font-extrabold uppercase tracking-wider text-[#0d3b2e]">
                      Tổng quan Sổ tay Pháp chế
                    </div>
                    <p className="text-xs text-slate-700 leading-relaxed">
                      Chọn các văn bản nguồn ở cột bên trái (hoặc bấm <strong>+ Thêm nguồn</strong> để dán văn bản riêng của tỉnh/địa phương), sau đó đặt câu hỏi bên dưới. Mọi câu trả lời đều kèm thẻ trích dẫn <strong>[1], [2]...</strong> để kiểm tra trực tiếp trên trang gốc.
                    </p>
                  </div>

                  <div className="space-y-2">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Câu hỏi gợi ý nhanh
                    </div>
                    {STARTER_PROMPTS.map((q) => (
                      <button
                        key={q}
                        type="button"
                        onClick={() => handleAsk(q)}
                        className="w-full text-left px-3.5 py-2.5 rounded-xl bg-slate-50 hover:bg-emerald-50 border border-slate-200 hover:border-[#24a77e] text-xs font-medium text-slate-800 flex items-center justify-between gap-2 transition"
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
                      <div className="flex items-center justify-between gap-3 mb-1 text-[10px] opacity-75">
                        <span className="font-bold">
                          {msg.role === 'user' ? 'Bạn' : msg.mode === 'gemini' ? 'Gemini AI (Theo nguồn)' : 'Tổng hợp từ nguồn'}
                        </span>
                        <span>{msg.timestamp}</span>
                      </div>

                      <div className="whitespace-pre-line">{msg.content}</div>

                      {msg.citations && msg.citations.length > 0 && (
                        <div className="mt-3 pt-2.5 border-t border-slate-200 space-y-1.5">
                          <div className="text-[10px] font-bold uppercase text-slate-500">
                            Nguồn trích dẫn (Bấm để mở ở Studio bên phải):
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {msg.citations.map((c) => (
                              <button
                                key={`${c.docId}-${c.chunkIdx}`}
                                type="button"
                                onClick={() => {
                                  setActiveReaderDocId(c.docId);
                                  setActiveReaderChunkIdx(c.chunkIdx);
                                  setStudioTab('reader');
                                }}
                                className="px-2 py-1 rounded-lg bg-white hover:bg-emerald-50 border border-emerald-200 text-[11px] font-bold text-[#0d3b2e] max-w-full truncate"
                                title={c.docName}
                              >
                                [{c.index}] {c.docName.slice(0, 28)}... (Tr.{c.page})
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      {msg.role === 'assistant' && (
                        <div className="mt-2.5 pt-2 border-t border-slate-200/80 flex flex-wrap items-center gap-2 text-[11px]">
                          <button
                            type="button"
                            onClick={() => {
                              setStudioNotes((prev) => [
                                {
                                  id: `note-${Date.now()}`,
                                  title: `Ghi chú ${msg.timestamp}`,
                                  content: msg.content,
                                  createdAt: new Date().toLocaleDateString('vi-VN')
                                },
                                ...prev
                              ]);
                              setStudioTab('tools');
                              onTriggerToast?.('Đã ghim câu trả lời vào Studio Ghi chú.');
                            }}
                            className="inline-flex items-center gap-1 text-[#0d3b2e] font-bold hover:underline"
                          >
                            <Pin className="w-3 h-3" /> Ghim vào Studio
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard?.writeText(msg.content);
                              onTriggerToast?.('Đã sao chép nội dung.');
                            }}
                            className="inline-flex items-center gap-1 text-slate-600 font-semibold hover:underline"
                          >
                            <Copy className="w-3 h-3" /> Sao chép
                          </button>
                        </div>
                      )}

                      {msg.followUps && msg.followUps.length > 0 && (
                        <div className="mt-2.5 pt-2 border-t border-slate-200/80 space-y-1">
                          <div className="text-[10px] font-bold uppercase text-slate-400">Hỏi tiếp gợi ý:</div>
                          {msg.followUps.map((fq) => (
                            <button
                              key={fq}
                              type="button"
                              onClick={() => handleAsk(fq)}
                              className="block w-full text-left px-2.5 py-1.5 rounded-lg bg-white hover:bg-emerald-50 border border-slate-200 text-[11px] font-medium text-[#0d3b2e]"
                            >
                              ↳ {fq}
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
                  Đang đọc {selectedKbIds.size} nguồn và tổng hợp...
                </div>
              )}
              <div ref={chatEndRef} />
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleAsk();
              }}
              className="p-3 border-t border-slate-100 bg-white flex items-center gap-2"
            >
              <input
                type="text"
                value={aiInput}
                onChange={(e) => setAiInput(e.target.value)}
                placeholder={`Hỏi từ ${selectedKbIds.size} nguồn đang chọn...`}
                className="flex-1 px-3.5 py-2.5 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#24a77e]"
              />
              <button
                type="submit"
                disabled={isAnswering || !aiInput.trim()}
                className="px-4 py-2.5 rounded-xl bg-[#0d3b2e] hover:bg-[#145543] disabled:bg-slate-300 text-white text-xs sm:text-sm font-bold flex items-center gap-1.5 shrink-0"
              >
                <Send className="w-4 h-4" /> Hỏi
              </button>
            </form>
          </section>

          {/* PANEL 3: STUDIO ĐẦU RA (TRÌNH ĐỌC NGUỒN | CẦN LÀM GÌ? | GHI CHÚ & ĐỊNH MỨC) */}
          <aside
            className={`${
              showSourcesPanel ? 'lg:col-span-4' : 'lg:col-span-5'
            } bg-white rounded-2xl border border-slate-200 shadow-sm flex flex-col h-[700px] overflow-hidden`}
          >
            <div className="px-3 py-2.5 border-b border-slate-100 bg-slate-50/80 flex items-center gap-1">
              {[
                { id: 'reader' as StudioTab, label: 'Đọc Nguồn gốc', icon: FileText },
                { id: 'workflows' as StudioTab, label: 'Cần làm gì?', icon: ClipboardList },
                { id: 'tools' as StudioTab, label: `Studio (${studioNotes.length})`, icon: Calculator }
              ].map((t) => {
                const Icon = t.icon;
                const active = studioTab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setStudioTab(t.id)}
                    className={`flex-1 py-1.5 px-2 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1 transition ${
                      active ? 'bg-[#0d3b2e] text-white shadow-sm' : 'text-slate-600 hover:bg-slate-200/60'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    {t.label}
                  </button>
                );
              })}
            </div>

            {/* STUDIO TAB 1: TRÌNH ĐỌC NGUỒN GỐC & PHÂN TÍCH VĂN BẢN */}
            {studioTab === 'reader' && (
              <div className="flex-1 flex flex-col overflow-hidden">
                {activeCatalogDoc && (
                  <div className="p-3 border-b border-emerald-200 bg-emerald-50/60 space-y-1.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-extrabold text-[#0d3b2e]">{activeCatalogDoc.code}</span>
                      {statusBadge(getEffectiveStatus(activeCatalogDoc, milestoneDate))}
                    </div>
                    <div className="font-bold text-slate-900 leading-snug">{activeCatalogDoc.title}</div>
                    <p className="text-[11px] text-slate-700 leading-relaxed">{activeCatalogDoc.summary}</p>
                    {activeCatalogDoc.transitionalNote && (
                      <div className="text-[11px] text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-2 py-1">
                        <strong>Chuyển tiếp:</strong> {activeCatalogDoc.transitionalNote}
                      </div>
                    )}
                    <div className="flex items-center justify-between text-[10px] text-slate-600 pt-0.5">
                      <span>BH: {formatDateVi(activeCatalogDoc.issueDate)} • HL: {formatDateVi(activeCatalogDoc.effectiveDate)}</span>
                      <a
                        href={activeCatalogDoc.officialUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[#0d3b2e] font-bold flex items-center gap-0.5 hover:underline"
                      >
                        Cổng CP <ExternalLink className="w-2.5 h-2.5" />
                      </a>
                    </div>
                  </div>
                )}
                <div className="p-3 border-b border-slate-100 space-y-2 bg-white">
                  <div className="flex items-center justify-between gap-2">
                    <div className="font-bold text-xs text-slate-900 truncate">
                      {activeReaderDoc?.name || 'Chọn tài liệu bên trái'}
                    </div>
                    {activeReaderDoc && (
                      <div className="flex items-center gap-1 text-[11px] shrink-0">
                        <button
                          type="button"
                          disabled={activeReaderChunkIdx <= 0}
                          onClick={() => setActiveReaderChunkIdx((p) => Math.max(0, p - 1))}
                          className="px-2 py-0.5 rounded border border-slate-200 disabled:opacity-40"
                        >
                          ←
                        </button>
                        <span className="font-bold">Tr.{activeReaderDoc.chunks[activeReaderChunkIdx]?.page || 1}</span>
                        <button
                          type="button"
                          disabled={activeReaderChunkIdx >= activeReaderDoc.chunks.length - 1}
                          onClick={() =>
                            setActiveReaderChunkIdx((p) => Math.min(activeReaderDoc.chunks.length - 1, p + 1))
                          }
                          className="px-2 py-0.5 rounded border border-slate-200 disabled:opacity-40"
                        >
                          →
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={clauseSearch}
                      onChange={(e) => setClauseSearch(e.target.value)}
                      placeholder="Tìm nhanh điều khoản trong nguồn..."
                      className="w-full pl-8 pr-6 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg"
                    />
                    {clauseSearch && (
                      <button
                        type="button"
                        onClick={() => setClauseSearch('')}
                        className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {clauseSearch.trim() && (
                  <div className="max-h-40 overflow-y-auto border-b border-slate-200 p-2 space-y-1 bg-emerald-50/40">
                    {fullTextMatches.map((m) => (
                      <button
                        key={`${m.docId}-${m.chunkIdx}`}
                        type="button"
                        onClick={() => {
                          setActiveReaderDocId(m.docId);
                          setActiveReaderChunkIdx(m.chunkIdx);
                        }}
                        className="w-full text-left p-2 rounded-lg bg-white border border-slate-200 text-[11px]"
                      >
                        <div className="flex justify-between font-bold text-[#0d3b2e]">
                          <span className="truncate">{m.docName}</span>
                          <span className="shrink-0 ml-1">Tr.{m.page}</span>
                        </div>
                        <div className="text-slate-600 line-clamp-1">{m.text}</div>
                      </button>
                    ))}
                  </div>
                )}

                <div className="flex-1 overflow-y-auto p-4 text-xs sm:text-sm text-slate-800 leading-relaxed whitespace-pre-line">
                  {activeReaderDoc?.chunks[activeReaderChunkIdx]?.text || 'Chưa có nội dung hiển thị.'}
                </div>
              </div>
            )}

            {/* STUDIO TAB 2: HƯỚNG DẪN "CẦN LÀM GÌ?" */}
            {studioTab === 'workflows' && (
              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                <select
                  value={selectedWorkflowId}
                  onChange={(e) => setSelectedWorkflowId(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-bold bg-emerald-50 border border-emerald-200 text-[#0d3b2e] rounded-xl"
                >
                  {DOSSIER_ADVISOR_DOMAINS.map((wf) => (
                    <option key={wf.id} value={wf.id}>
                      {wf.name}
                    </option>
                  ))}
                </select>

                <div className="space-y-2">
                  <div className="text-[11px] font-extrabold uppercase text-[#0d3b2e]">Cần làm gì? (Từng bước)</div>
                  {selectedWorkflow.steps.map((st, idx) => (
                    <div key={idx} className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-800">
                      {st}
                    </div>
                  ))}
                </div>

                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1 text-xs">
                  <div className="font-bold text-slate-800">Hồ sơ cần chuẩn bị:</div>
                  <ul className="list-disc pl-4 space-y-1 text-slate-600">
                    {selectedWorkflow.dossiers.map((d, i) => (
                      <li key={i}>{d}</li>
                    ))}
                  </ul>
                </div>

                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-950 space-y-1">
                  <div className="font-bold">Thẩm quyền &amp; Lưu ý:</div>
                  <p>{selectedWorkflow.authority}</p>
                  <p className="text-rose-800 font-medium">{selectedWorkflow.riskNote}</p>
                </div>
              </div>
            )}

            {/* STUDIO TAB 3: NOTEBOOKLM STUDIO CARDS, GHI CHÚ, XUẤT WORD/PDF/EXCEL & ĐỊNH MỨC */}
            {studioTab === 'tools' && (
              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {/* 4 Công cụ Tạo nhanh kiểu NotebookLM */}
                <div className="space-y-2">
                  <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#0d3b2e]">
                    Tạo nhanh Studio (NotebookLM)
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={generateStudioBriefing}
                      className="p-2.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-left transition"
                    >
                      <div className="flex items-center gap-1.5 text-xs font-bold text-[#0d3b2e]">
                        <FileSignature className="w-3.5 h-3.5 text-[#24a77e]" />
                        Tóm tắt điều hành
                      </div>
                      <div className="text-[10px] text-slate-600 mt-0.5">Briefing từ nguồn chọn</div>
                    </button>

                    <button
                      type="button"
                      onClick={generateStudioFaq}
                      className="p-2.5 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-left transition"
                    >
                      <div className="flex items-center gap-1.5 text-xs font-bold text-amber-900">
                        <ListChecks className="w-3.5 h-3.5 text-amber-700" />
                        Bộ câu hỏi FAQ
                      </div>
                      <div className="text-[10px] text-slate-600 mt-0.5">Hỏi đáp nhanh nghiệp vụ</div>
                    </button>

                    <button
                      type="button"
                      onClick={generateStudioTimeline}
                      className="p-2.5 rounded-xl bg-sky-50 hover:bg-sky-100 border border-sky-200 text-left transition"
                    >
                      <div className="flex items-center gap-1.5 text-xs font-bold text-sky-900">
                        <CalendarClock className="w-3.5 h-3.5 text-sky-700" />
                        Dòng thời gian
                      </div>
                      <div className="text-[10px] text-slate-600 mt-0.5">Mốc hiệu lực 2024–2027</div>
                    </button>

                    <button
                      type="button"
                      onClick={toggleSpeakText}
                      className={`p-2.5 rounded-xl border text-left transition ${
                        isSpeaking
                          ? 'bg-rose-600 text-white border-rose-700'
                          : 'bg-indigo-50 hover:bg-indigo-100 border-indigo-200 text-indigo-900'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 text-xs font-bold">
                        {isSpeaking ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5 text-indigo-700" />}
                        {isSpeaking ? 'Dừng nghe' : 'Audio Overview'}
                      </div>
                      <div className={`text-[10px] mt-0.5 ${isSpeaking ? 'text-rose-100' : 'text-slate-600'}`}>
                        {isSpeaking ? 'Đang đọc tiếng Việt' : 'Đọc tóm tắt bằng giọng'}
                      </div>
                    </button>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-700">Tổng hợp &amp; Xuất Báo cáo</div>
                  <div className="grid grid-cols-3 gap-1.5">
                    <button
                      type="button"
                      onClick={exportNotesToWord}
                      className="py-2 px-2 rounded-xl bg-[#0d3b2e] hover:bg-[#145543] text-white text-[11px] font-bold flex items-center justify-center gap-1"
                    >
                      <FileDown className="w-3.5 h-3.5" /> Word
                    </button>
                    <button
                      type="button"
                      onClick={exportNotesToPdf}
                      className="py-2 px-2 rounded-xl bg-rose-700 hover:bg-rose-800 text-white text-[11px] font-bold flex items-center justify-center gap-1"
                    >
                      <Printer className="w-3.5 h-3.5" /> PDF
                    </button>
                    <button
                      type="button"
                      onClick={exportNotesToExcel}
                      className="py-2 px-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-[11px] font-bold flex items-center justify-center gap-1"
                    >
                      <Download className="w-3.5 h-3.5" /> Excel
                    </button>
                  </div>
                </div>

                {studioNotes.length === 0 ? (
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-500 text-center">
                    Bấm <strong>Ghim vào Studio</strong> dưới mỗi câu trả lời AI để lưu ghi chú tại đây.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {studioNotes.map((n) => (
                      <div key={n.id} className="p-3 rounded-xl bg-emerald-50/50 border border-emerald-200 text-xs space-y-1">
                        <div className="flex justify-between font-bold text-[#0d3b2e]">
                          <span>{n.title}</span>
                          <button
                            type="button"
                            onClick={() => setStudioNotes((p) => p.filter((x) => x.id !== n.id))}
                            className="text-rose-600"
                          >
                            Xóa
                          </button>
                        </div>
                        <p className="text-slate-700 line-clamp-4 whitespace-pre-line">{n.content}</p>
                      </div>
                    ))}
                  </div>
                )}

                {/* Máy tính định mức tuần tra BVR */}
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5">
                  <div className="text-xs font-extrabold text-slate-900 flex items-center gap-1.5">
                    <Calculator className="w-4 h-4 text-[#0d3b2e]" />
                    Tính Định mức Tuần tra BVR (TT 67/2026)
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-[11px]">
                    <label>
                      <span className="font-semibold text-slate-600">Diện tích (ha)</span>
                      <input type="number" value={patrolArea} onChange={(e) => setPatrolArea(Math.max(0, Number(e.target.value)))} className="w-full mt-0.5 px-2 py-1 border rounded-lg bg-white" />
                    </label>
                    <label>
                      <span className="font-semibold text-slate-600">ĐM cơ bản</span>
                      <input type="number" step="0.01" value={patrolBaseNorm} onChange={(e) => setPatrolBaseNorm(Math.max(0, Number(e.target.value)))} className="w-full mt-0.5 px-2 py-1 border rounded-lg bg-white" />
                    </label>
                    <label>
                      <span className="font-semibold text-slate-600">Hệ số Ki</span>
                      <select value={patrolKi} onChange={(e) => setPatrolKi(Number(e.target.value))} className="w-full mt-0.5 px-2 py-1 border rounded-lg bg-white">
                        <option value={1.0}>1,00</option>
                        <option value={1.05}>1,05</option>
                      </select>
                    </label>
                    <label>
                      <span className="font-semibold text-slate-600">Hệ số Kj</span>
                      <select value={patrolKj} onChange={(e) => setPatrolKj(Number(e.target.value))} className="w-full mt-0.5 px-2 py-1 border rounded-lg bg-white">
                        <option value={1.0}>1,00 (Trồng)</option>
                        <option value={1.05}>1,05 (Tự nhiên)</option>
                      </select>
                    </label>
                    <label className="col-span-2">
                      <span className="font-semibold text-slate-600">Đơn giá công (đồng)</span>
                      <input type="number" step="10000" value={patrolUnitPrice} onChange={(e) => setPatrolUnitPrice(Math.max(0, Number(e.target.value)))} className="w-full mt-0.5 px-2 py-1 border rounded-lg bg-white" />
                    </label>
                  </div>
                  <div className="p-2.5 rounded-xl bg-white border border-emerald-200 text-xs space-y-1">
                    <div className="flex justify-between"><span>Ngày công:</span><strong className="text-[#0d3b2e]">{patrolTotalDays.toLocaleString('vi-VN')} công</strong></div>
                    <div className="flex justify-between"><span>Nhân công:</span><strong>{patrolLaborCost.toLocaleString('vi-VN')} đ</strong></div>
                    <div className="flex justify-between"><span>Vật tư (≤ 5%):</span><strong className="text-amber-800">{patrolMaterialCap.toLocaleString('vi-VN')} đ</strong></div>
                  </div>
                </div>
              </div>
            )}
          </aside>
        </div>
      </div>

      {/* MODAL KHO 114 VĂN BẢN PHÁP QUY */}
      {showCatalogModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-5xl w-full max-h-[88vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-3 bg-slate-50">
              <div>
                <h3 className="font-extrabold text-base text-slate-900">
                  Danh mục {activeEffectiveDocs.length} Văn bản đang có hiệu lực (Ngày {formatDateVi(milestoneDate)})
                </h3>
                <p className="text-xs text-slate-500">
                  Từ kho 114 văn bản chuẩn — đã tự động loại bỏ {hiddenExpiredCount} văn bản hết hiệu lực &amp; ẩn {hiddenUpcomingCount} văn bản chưa đến ngày hiệu lực.
                </p>
              </div>
              <button type="button" onClick={() => setShowCatalogModal(false)} className="p-2 rounded-xl hover:bg-slate-200">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 border-b border-slate-100 flex flex-wrap gap-2">
              <input
                type="text"
                value={docSearch}
                onChange={(e) => setDocSearch(e.target.value)}
                placeholder="Tìm số hiệu, tên văn bản..."
                className="flex-1 min-w-[200px] px-3 py-1.5 text-xs border border-slate-200 rounded-xl"
              />
              <select value={domainFilter} onChange={(e) => setDomainFilter(e.target.value as 'Tất cả' | LegalDomain)} className="px-2.5 py-1.5 text-xs border rounded-xl">
                <option value="Tất cả">Tất cả lĩnh vực</option>
                <option value="Lâm nghiệp">Lâm nghiệp</option>
                <option value="Đất đai & Đất rừng">Đất đai &amp; Đất rừng</option>
                <option value="PCCC, CNCH & Cháy rừng">PCCC, CNCH &amp; Cháy rừng</option>
              </select>
              <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)} className="px-2.5 py-1.5 text-xs border rounded-xl">
                <option value="Tất cả">Tất cả trạng thái</option>
                <option value="active">Đang hiệu lực</option>
                <option value="upcoming">Sắp hiệu lực</option>
                <option value="expired">Hết hiệu lực</option>
                <option value="vbhn">Chỉ VBHN</option>
              </select>
              <button
                type="button"
                onClick={exportCatalogCsv}
                className="px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-[#0d3b2e] border border-emerald-200 text-xs font-bold flex items-center gap-1"
              >
                <Download className="w-3.5 h-3.5" /> Xuất Excel
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 grid md:grid-cols-2 gap-3">
              {filteredCatalogDocs.map((doc) => (
                <div key={doc.id} className="p-3.5 rounded-2xl border border-slate-200 hover:border-[#24a77e] space-y-1.5">
                  <div className="flex justify-between items-center gap-2">
                    <span className="text-xs font-extrabold text-[#0d3b2e] bg-emerald-50 px-2 py-0.5 rounded">{doc.code}</span>
                    {statusBadge(getEffectiveStatus(doc, milestoneDate))}
                  </div>
                  <div className="font-bold text-xs sm:text-sm text-slate-900">{doc.title}</div>
                  <p className="text-xs text-slate-600 line-clamp-2">{doc.summary}</p>
                  <div className="flex justify-between items-center pt-1 text-[11px]">
                    <span className="text-slate-500">HL: {formatDateVi(doc.effectiveDate)}</span>
                    <a href={doc.officialUrl} target="_blank" rel="noopener noreferrer" className="text-[#0d3b2e] font-bold flex items-center gap-1">
                      Cổng CP <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* MODAL THÊM NGUỒN RIÊNG (KIỂU NOTEBOOKLM) */}
      {showAddSourceModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <form onSubmit={handleAddCustomSource} className="bg-white rounded-2xl max-w-lg w-full p-5 shadow-2xl border border-slate-200 space-y-3">
            <div className="flex justify-between items-center">
              <h3 className="font-bold text-slate-900 text-base">Thêm nguồn từ file máy hoặc dán văn bản</h3>
              <button type="button" onClick={() => setShowAddSourceModal(false)} className="p-1 rounded-lg hover:bg-slate-100">
                <X className="w-4 h-4" />
              </button>
            </div>
            <label className="block w-full p-4 rounded-xl border-2 border-dashed border-emerald-300 bg-emerald-50/50 hover:bg-emerald-50 cursor-pointer text-center space-y-1 transition">
              <Upload className="w-6 h-6 text-[#0d3b2e] mx-auto" />
              <div className="text-xs font-bold text-[#0d3b2e]">Chọn file từ máy tính</div>
              <div className="text-[11px] text-slate-500">Hỗ trợ đọc trực tiếp .TXT, .MD, .CSV, .JSON và đính kèm .PDF, .DOC, .DOCX</div>
              <input
                type="file"
                accept=".txt,.md,.csv,.json,.xml,.html,.pdf,.doc,.docx"
                onChange={handleLocalFileChange}
                className="hidden"
              />
            </label>
            <input
              type="text"
              required
              value={newSourceTitle}
              onChange={(e) => setNewSourceTitle(e.target.value)}
              placeholder="Tên văn bản (VD: QĐ 12/2026/QĐ-UBND tỉnh...)"
              className="w-full px-3 py-2 text-xs sm:text-sm border border-slate-300 rounded-xl"
            />
            <textarea
              rows={6}
              required
              value={newSourceBody}
              onChange={(e) => setNewSourceBody(e.target.value)}
              placeholder="Dán nội dung văn bản, công văn hoặc ghi chú thực địa tại đây để AI đối chiếu trực tiếp..."
              className="w-full px-3 py-2 text-xs sm:text-sm border border-slate-300 rounded-xl"
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setShowAddSourceModal(false)} className="px-3 py-2 text-xs font-semibold text-slate-600">
                Hủy
              </button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-[#0d3b2e] text-white text-xs font-bold">
                Thêm vào Nguồn
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL VĂN BẢN TỰ ĐỘNG TỪ BỘ NN&MT (mae.gov.vn) */}
      {showMaeModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-6xl w-full max-h-[90vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-3 bg-[#0d3b2e] text-white">
              <div>
                <h3 className="font-extrabold text-base sm:text-lg">
                  Văn bản Pháp luật tự động cập nhật từ Bộ NN&amp;MT (mae.gov.vn)
                </h3>
                <p className="text-xs text-emerald-200 mt-0.5">
                  Đã quét toàn bộ các trang tại mae.gov.vn/van-ban-phap-luat.htm • Chọn lọc {enrichedMaeDocs.length} văn bản Lâm nghiệp, Đất rừng, GIS &amp; Đa dạng sinh học
                  {maeUpdatedAt ? ` • Cập nhật: ${maeUpdatedAt}` : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowMaeModal(false)}
                className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 border-b border-slate-100 bg-slate-50 space-y-2.5">
              <div className="flex flex-col md:flex-row gap-2">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={maeSearch}
                    onChange={(e) => setMaeSearch(e.target.value)}
                    placeholder="Tìm số hiệu, trích yếu văn bản trên mae.gov.vn..."
                    className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm bg-white border border-slate-200 rounded-xl"
                  />
                </div>
                <select
                  value={maeTopicFilter}
                  onChange={(e) => setMaeTopicFilter(e.target.value)}
                  className="px-3 py-2 text-xs font-semibold bg-white border border-slate-200 rounded-xl"
                >
                  {maeTopics.map((tp) => (
                    <option key={tp} value={tp}>
                      {tp === 'Tất cả' ? `Tất cả chuyên mục (${enrichedMaeDocs.length})` : tp}
                    </option>
                  ))}
                </select>
                <select
                  value={maeStatusFilter}
                  onChange={(e) => setMaeStatusFilter(e.target.value as typeof maeStatusFilter)}
                  className="px-3 py-2 text-xs font-semibold bg-white border border-slate-200 rounded-xl"
                >
                  <option value="Tất cả">Tất cả tình trạng hiệu lực</option>
                  <option value="active">Đang có hiệu lực</option>
                  <option value="upcoming">Chưa có hiệu lực (Sắp HL)</option>
                  <option value="expired">Đã hết hiệu lực</option>
                  <option value="unknown">Chưa ghi ngày hiệu lực (xem file)</option>
                </select>
              </div>
              <div className="text-[11px] text-slate-600">
                Hiển thị <strong>{filteredMaeDocs.length}</strong> văn bản (Mốc kiểm tra: <strong>{formatDateVi(milestoneDate)}</strong>)
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 grid md:grid-cols-2 gap-3">
              {filteredMaeDocs.map((doc) => {
                const badge =
                  doc.computedStatus === 'active' ? (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-[#0d3b2e]">
                      Có hiệu lực
                    </span>
                  ) : doc.computedStatus === 'upcoming' ? (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-900">
                      Chưa có hiệu lực
                    </span>
                  ) : doc.computedStatus === 'expired' ? (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800">
                      Hết hiệu lực
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700">
                      Xem ngày HL trong file
                    </span>
                  );

                return (
                  <div
                    key={doc.id}
                    className="p-4 rounded-2xl border border-slate-200 hover:border-[#24a77e] bg-white shadow-sm flex flex-col justify-between gap-2.5"
                  >
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-1.5">
                        <span className="text-xs font-extrabold text-[#0d3b2e] bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-lg">
                          {doc.code}
                        </span>
                        {badge}
                      </div>
                      <div className="flex flex-wrap gap-1.5 text-[10px] font-semibold">
                        <span className="px-2 py-0.5 rounded bg-sky-50 text-sky-800">{doc.topic}</span>
                        <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600">{doc.docType}</span>
                      </div>
                      <p className="text-xs text-slate-800 leading-relaxed line-clamp-3 font-medium">
                        {doc.title}
                      </p>
                      {doc.summaryNote && (
                        <div className="text-[11px] text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-2 py-1">
                          {doc.summaryNote}
                        </div>
                      )}
                    </div>

                    <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                      <div className="text-slate-600 space-x-2">
                        <span>BH: <strong>{doc.issueDateRaw || formatDateVi(doc.issueDate)}</strong></span>
                        <span>•</span>
                        <span>
                          HL:{' '}
                          <strong className={doc.effectiveDate ? 'text-[#0d3b2e]' : 'text-slate-500'}>
                            {doc.effectiveDate ? formatDateVi(doc.effectiveDate) : 'Xem file gốc'}
                          </strong>
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        {doc.fileUrl && (
                          <a
                            href={doc.fileUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-2.5 py-1 rounded-lg bg-[#0d3b2e] hover:bg-[#145543] text-white font-bold flex items-center gap-1"
                          >
                            <Download className="w-3 h-3" /> Tải file
                          </a>
                        )}
                        <a
                          href={doc.detailUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[#0d3b2e] font-bold hover:underline flex items-center gap-0.5"
                        >
                          mae.gov.vn <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                    </div>
                  </div>
                );
              })}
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
              Dán Gemini API Key (miễn phí từ Google AI Studio, lưu cục bộ trên trình duyệt) để AI giải đáp rộng hơn dựa trên các nguồn bạn đã tích chọn.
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
