import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Search,
  ExternalLink,
  X,
  Download,
  Printer,
  ChevronRight,
  FileText,
  Copy,
  Loader2,
  Send,
  Key,
  Trash2,
  Upload,
  CheckSquare,
  Square,
  Pin,
  FileDown,
  PanelLeftClose,
  PanelLeftOpen,
  Volume2,
  VolumeX,
  FileSignature,
  BarChart3,
  RefreshCw
} from 'lucide-react';
import { NavLegalIcon, LegalSealIcon } from './ForestryIcons';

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
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  mode?: 'gemini' | 'local';
  citations?: ChatCitation[];
  followUps?: string[];
  timestamp: string;
}

interface StudioNote {
  id: string;
  title: string;
  content: string;
  createdAt: string;
}

type StudioTab = 'detail' | 'studio';

const STARTER_PROMPTS = [
  'Các văn bản mới nhất năm 2026 về kiểm kê rừng, diễn biến rừng và bản đồ GIS?',
  'Tra cứu thông tư về quản lý lâm sản, gỗ hợp pháp và truy xuất nguồn gốc?',
  'Văn bản nào quy định về loài nguy cấp, quý, hiếm và đa dạng sinh học?',
  'Quy định về định mức kinh tế - kỹ thuật lâm sinh và giống cây trồng lâm nghiệp?'
];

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

function getEffectiveBadge(doc: MaeLegalDoc) {
  if (doc.isCustom) {
    return (
      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-900">
        File riêng
      </span>
    );
  }
  const todayIso = new Date().toISOString().slice(0, 10);
  if (doc.effectiveDate) {
    if (doc.effectiveDate > todayIso) {
      return (
        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-900">
          Chưa HL ({doc.effectiveDateRaw || doc.effectiveDate})
        </span>
      );
    }
    return (
      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-[#0d3b2e]">
        Có hiệu lực
      </span>
    );
  }
  return (
    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700">
      Xem ngày HL trong file
    </span>
  );
}

export default function LegalHandbook({
  onTriggerToast
}: {
  onTriggerToast?: (msg: string) => void;
}) {
  const [showSourcesPanel, setShowSourcesPanel] = useState(true);
  const [studioTab, setStudioTab] = useState<StudioTab>('detail');

  // Dữ liệu TỰ ĐỘNG duy nhất từ https://mae.gov.vn/van-ban-phap-luat.htm (đã tải PDF đọc toàn văn & lọc hiệu lực)
  const [maeMeta, setMaeMeta] = useState<Omit<MaePayload, 'documents'> | null>(null);
  const [maeDocs, setMaeDocs] = useState<MaeLegalDoc[]>([]);
  const [fullTextMap, setFullTextMap] = useState<Record<string, { page: number; text: string }[]>>({});
  const [statusCounts, setStatusCounts] = useState({ active: 0, expired: 0, upcoming: 0, unknown: 0, withFullText: 0 });
  const [activePageIdx, setActivePageIdx] = useState(0);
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

  // Hỏi đáp NotebookLM
  const [aiInput, setAiInput] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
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

        // Loại bỏ văn bản hết hiệu lực & không áp dụng văn bản chưa có hiệu lực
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
        setStatusCounts({ active: activeC, expired: expiredC, upcoming: upcomingC, unknown: unknownC, withFullText: withFT });
        setMaeDocs(usableDocs);
        setCheckedIds(new Set([...customDocs.map((d) => d.id), ...usableDocs.map((d) => d.id)]));
        setActiveDoc((prev) => prev || usableDocs[0] || null);
        setLoading(false);
        if (isManualRefresh) {
          onTriggerToast?.(`Đã đồng bộ ${usableDocs.length} văn bản đang áp dụng (loại ${expiredC} hết HL, giữ ${upcomingC} chưa HL).`);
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
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isAnswering]);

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
      // Tìm cả bên trong toàn văn các trang PDF đã tải vào bộ nhớ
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
      setNewBody(`[File đính kèm từ máy: ${file.name} (${Math.round(file.size / 1024)} KB)]\nDán thêm nội dung điều khoản cần hỏi để AI phân tích sâu hơn.`);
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
    setActiveDoc(doc);
    setStudioTab('detail');
    setNewTitle('');
    setNewBody('');
    setShowAddModal(false);
    onTriggerToast?.(`Đã thêm "${doc.title}" vào nguồn NotebookLM.`);
  };

  // Truy xuất chính xác cao (IDF + khớp cụm từ bigram/trigram + ranh giới từ + ưu tiên dấu tiếng Việt)
  const retrieveBestDocs = (question: string): { citations: ChatCitation[]; followUps: string[] } => {
    const qLower = question.toLowerCase().replace(/\s+/g, ' ').trim();
    const normQ = normalizeVi(question);
    const stop = new Set([
      'la', 'va', 'cua', 'cho', 'trong', 'theo', 'voi', 'cac', 'nhung', 'duoc', 'co', 'khong',
      'khi', 'nao', 'nhu', 'the', 'tai', 'tu', 'den', 'de', 'gi', 'sao', 'bao', 'nhieu',
      'hay', 'hoac', 've', 'can', 'lam', 'van', 'ban', 'quy', 'dinh', 'moi', 'nhat', 'nam',
      'cai', 'nay', 'kia', 'mot', 'nha', 'chi', 'ti', 'tiet', 'cu', 'hoi', 'xem', 'tim', 'tra', 'cuu'
    ]);
    const rawWords = qLower
      .replace(/[?,.;:!()[\]"]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length >= 2 && !stop.has(normalizeVi(w)));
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
        // Thưởng khớp chính xác dấu tiếng Việt trong tiêu đề
        for (const rw of rawWords) {
          if (titleLower.includes(rw)) score += 2.5;
        }
        // Thưởng cụm từ bigram / trigram trong tiêu đề
        for (const bg of normBigrams) {
          if (normTitle.includes(bg)) score += 9;
        }
        for (const tg of normTrigrams) {
          if (normTitle.includes(tg)) score += 14;
        }

        // Quét toàn văn các trang PDF đã tải vào bộ nhớ (fullTextMap)
        const pdfChunks = fullTextMap[doc.id] || [];
        const extractedKeyPoints: string[] = [];
        const extractedActionSteps: string[] = [];
        if (pdfChunks.length > 0 && tokens.length > 0) {
          let bestChunkScore = 0;
          let totalChunkHits = 0;
          const scoredClauses: { text: string; page: number; score: number; isAction: boolean }[] = [];

          for (const ch of pdfChunks) {
            const rawChLower = ch.text.toLowerCase();
            const normCh = normalizeVi(ch.text);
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
              bestExcerpt = ch.text;
            }

            // Tách câu / điều khoản cụ thể để trích xuất hướng dẫn chi tiết
            if (chHits >= 1) {
              const parts = ch.text
                .replace(/\s+/g, ' ')
                .split(/(?<=[.;:])\s+(?=[A-ZĐ0-9a-z]\)|[0-9]+\.|Điều\s+\d+|Khoản\s+\d+|[A-ZĐ])/)
                .map((s) => s.trim())
                .filter((s) => s.length >= 35 && s.length <= 360);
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
                if (/^(căn cứ|số:|hà nội|cộng hòa|độc lập|nơi nhận|kt\. bộ trưởng|thứ trưởng|bộ trưởng)/i.test(p)) {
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
            const labeled = `(Tr.${sc.page}) ${sc.text}`;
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

        // Thưởng văn bản có tiêu đề khớp nhiều từ khóa và ban hành mới hơn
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
      actionSteps: s.extractedActionSteps
    }));
    const topTopic = citations[0]?.doc.topic || 'lâm nghiệp';
    const followUps = [
      citations[0]
        ? `Tóm tắt điểm chính và lưu ý khi áp dụng văn bản ${citations[0].doc.code}?`
        : 'Các văn bản mới nhất năm 2026 của Bộ NN&MT?',
      `Liệt kê thêm các thông tư khác thuộc chuyên mục "${topTopic}"?`,
      'So sánh những văn bản mới ban hành trong năm 2025–2026 về chủ đề này?'
    ];
    return { citations, followUps };
  };

  const buildLocalAccurateAnswer = (question: string, citations: ChatCitation[]): string => {
    if (citations.length === 0) {
      return `Chưa tìm thấy điều khoản khớp trực tiếp trong ${checkedIds.size} nguồn Bộ NN&MT đang chọn cho câu hỏi: "${question}".\n\nHướng dẫn xử lý nhanh:\n1. Bấm "Chọn hết" ở cột Nguồn bên trái để bật toàn bộ văn bản còn hiệu lực.\n2. Nhập ngắn gọn theo từ khóa nghiệp vụ (VD: "quy trình giao rừng", "định mức tuần tra", "truy xuất gỗ", "kiểm kê rừng", "hệ số K") hoặc số hiệu văn bản.\n3. Gắn Gemini API Key để AI tổng hợp, giải thích tình huống sâu hơn từ toàn văn PDF.`;
    }

    const top = citations[0];
    const directPoints: string[] = [];
    const stepItems: string[] = [];

    citations.slice(0, 4).forEach((c) => {
      if (c.keyPoints && c.keyPoints.length > 0) {
        c.keyPoints.slice(0, 2).forEach((kp) => directPoints.push(`• [${c.index}] ${c.doc.code} ${kp}`));
      } else if (c.excerpt) {
        directPoints.push(
          `• [${c.index}] ${c.doc.code} (Tr.${c.page || 1}): ${c.excerpt.replace(/\s+/g, ' ').slice(0, 260)}...`
        );
      } else if (c.doc.isCustom && c.doc.customContent) {
        directPoints.push(`• [${c.index}] ${c.doc.title}: ${c.doc.customContent.slice(0, 260)}...`);
      }

      if (c.actionSteps && c.actionSteps.length > 0) {
        c.actionSteps.slice(0, 2).forEach((st) => stepItems.push(`${st} [${c.index}]`));
      }
    });

    const lines: string[] = [];
    lines.push(`I. TRẢ LỜI TRỰC TIẾP & NỘI DUNG QUY ĐỊNH CỤ THỂ`);
    lines.push(
      `Với câu hỏi "${question}", quy định hiện hành tập trung trực tiếp tại ${top.doc.code} (${top.doc.docType} về ${top.doc.topic})${
        citations.length > 1 ? ` và ${citations.length - 1} văn bản liên quan dưới đây` : ''
      }:`
    );
    if (directPoints.length > 0) {
      lines.push(directPoints.join('\n'));
    } else {
      lines.push(`• [${top.index}] ${top.doc.code}: ${top.doc.title} (bấm tải PDF để xem đầy đủ các bảng biểu/phụ lục).`);
    }

    lines.push(`\nII. HƯỚNG DẪN THỰC HIỆN CHI TIẾT (CẦN LÀM GÌ)`);
    if (stepItems.length > 0) {
      stepItems.slice(0, 6).forEach((st, idx) => {
        lines.push(`${idx + 1}. ${st}`);
      });
    } else {
      lines.push(
        `1. Xác định đúng đối tượng, phạm vi và loại hình nghiệp vụ thuộc ${top.doc.topic} theo ${top.doc.code} [${top.index}].`
      );
      lines.push(
        `2. Mở toàn văn văn bản gốc (cột bên phải) để kiểm tra Phụ lục, biểu mẫu, định mức hoặc trình tự hồ sơ kèm theo.`
      );
      lines.push(
        `3. Áp dụng đồng bộ các quy định kỹ thuật/đơn giá địa phương khi lập hồ sơ trình cấp có thẩm quyền phê duyệt.`
      );
    }

    lines.push(`\nIII. LƯU Ý ÁP DỤNG & HIỆU LỰC`);
    const activeCount = citations.filter((c) => c.doc.effectiveStatus === 'active').length;
    const unknownCount = citations.filter((c) => c.doc.effectiveStatus === 'unknown').length;
    lines.push(
      `• Tình trạng hiệu lực trong kết quả: ${activeCount} văn bản đã xác nhận còn hiệu lực${
        unknownCount > 0 ? `, ${unknownCount} văn bản cần đối chiếu thêm ngày hiệu lực trong file PDF gốc` : ''
      }.`
    );
    lines.push(
      `• Hệ thống đã tự động loại bỏ các văn bản hết hiệu lực và tạm giữ các văn bản chưa đến ngày hiệu lực khỏi kết quả trả lời trực tiếp.`
    );

    lines.push(`\nIV. CĂN CỨ PHÁP LÝ ĐỐI CHIẾU`);
    citations.forEach((c) => {
      const d = c.doc;
      const eff = d.effectiveDateRaw ? `HL: ${d.effectiveDateRaw}` : 'HL: xem PDF gốc';
      lines.push(`[${c.index}] ${d.code} (${d.issueDateRaw || '—'} | ${eff}) — ${d.title}`);
    });

    return lines.join('\n');
  };

  const callGeminiStrict = async (question: string, citations: ChatCitation[], apiKey: string): Promise<string> => {
    const srcText = citations
      .map((c) => {
        const bullets = [...(c.actionSteps || []), ...(c.keyPoints || [])].slice(0, 6).join('\n  - ');
        return `[${c.index}] Số hiệu: ${c.doc.code} | Loại: ${c.doc.docType} | Chuyên mục: ${c.doc.topic} | Ngày ban hành: ${c.doc.issueDateRaw || 'Không rõ'} | Ngày hiệu lực: ${c.doc.effectiveDateRaw || 'Xem trong file đính kèm'} | Nguồn: ${c.doc.detailUrl || 'File người dùng tải lên'}\nTrích yếu: ${c.doc.title}${bullets ? `\nĐiều khoản trích xuất cụ thể:\n  - ${bullets}` : ''}${c.excerpt ? `\nToàn văn trích xuất (Trang ${c.page || 1}): ${c.excerpt}` : ''}${c.doc.customContent ? `\nNội dung file: ${c.doc.customContent.slice(0, 3500)}` : ''}`;
      })
      .join('\n\n---\n\n');

    const prompt = `Bạn là Chuyên gia Pháp luật & Nghiệp vụ Lâm nghiệp của Bộ Nông nghiệp và Môi trường (mae.gov.vn).
NHIỆM VỤ: Trả lời CỤ THỂ, RÕ RÀNG, DỄ HIỂU và HƯỚNG DẪN CHI TIẾT CÁCH THỰC HIỆN cho câu hỏi của người dùng dựa trên các NGUỒN VĂN BẢN DƯỚI ĐÂY.

NGUYÊN TẮC BẮT BUỘC:
1. KHÔNG chỉ liệt kê tên/số hiệu văn bản hay "căn cứ". Phải TRẢ LỜI THẲNG vào vấn đề, giải thích cụ thể từng quy định, con số, tỷ lệ, hệ số, thời hạn, hồ sơ, thẩm quyền có trong nguồn.
2. Trình bày theo đúng 4 phần rõ ràng:
   I. Trả lời trực tiếp & Kết luận cụ thể
   II. Hướng dẫn thực hiện chi tiết (từng bước cần làm, hồ sơ/thủ tục, công thức/định mức nếu có)
   III. Lưu ý thực tiễn & Điều kiện hiệu lực (cần tránh sai sót gì, mốc thời gian nào phải chú ý)
   IV. Căn cứ pháp lý đối chiếu (ngắn gọn ở cuối, gắn ký hiệu [1], [2]...)
3. Gắn ký hiệu trích dẫn [1], [2]... ngay sau mỗi ý quan trọng.
4. TUYỆT ĐỐI KHÔNG bịa đặt số hiệu, ngày hiệu lực hoặc con số không có trong nguồn.

CÂU HỎI: ${question}

CÁC NGUỒN ĐÃ CHỌN TỪ mae.gov.vn:
${srcText || '(Không có văn bản trùng khớp trực tiếp)'}`;

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { temperature: 0.15 } })
      }
    );
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    const txt = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!txt) throw new Error('Phản hồi rỗng');
    return txt;
  };

  const handleAsk = async (customQ?: string) => {
    const q = (customQ ?? aiInput).trim();
    if (!q || isAnswering) return;
    if (!customQ) setAiInput('');

    setMessages((prev) => [
      ...prev,
      {
        id: `u-${Date.now()}`,
        role: 'user',
        content: q,
        timestamp: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
      }
    ]);
    setIsAnswering(true);

    const { citations, followUps } = retrieveBestDocs(q);
    if (citations.length > 0) {
      setActiveDoc(citations[0].doc);
      setStudioTab('detail');
    }

    let content = '';
    let mode: 'gemini' | 'local' = 'local';
    if (geminiKey.trim()) {
      try {
        content = await callGeminiStrict(q, citations, geminiKey.trim());
        mode = 'gemini';
      } catch {
        content = buildLocalAccurateAnswer(q, citations);
        onTriggerToast?.('Gemini tạm gián đoạn, đã trả lời chính xác từ danh mục nguồn mae.gov.vn.');
      }
    } else {
      content = buildLocalAccurateAnswer(q, citations);
    }

    setMessages((prev) => [
      ...prev,
      {
        id: `a-${Date.now()}`,
        role: 'assistant',
        content,
        mode,
        citations,
        followUps,
        timestamp: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
      }
    ]);
    setIsAnswering(false);
  };

  const toggleSpeak = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      onTriggerToast?.('Trình duyệt không hỗ trợ đọc giọng nói.');
      return;
    }
    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }
    const lastAi = [...messages].reverse().find((m) => m.role === 'assistant');
    const txt = (lastAi?.content || activeDoc?.title || 'Chưa có nội dung để đọc.').replace(/[#*`\[\]]/g, ' ').slice(0, 1800);
    const u = new SpeechSynthesisUtterance(txt);
    u.lang = 'vi-VN';
    u.onend = () => setIsSpeaking(false);
    u.onerror = () => setIsSpeaking(false);
    window.speechSynthesis.cancel();
    setIsSpeaking(true);
    window.speechSynthesis.speak(u);
  };

  const generateBriefing = () => {
    const lines = topicStats.map(([t, c]) => `• ${t}: ${c} văn bản`).join('\n');
    const newest = maeDocs.slice(0, 5).map((d) => `• ${d.code} (${d.issueDateRaw}): ${d.title}`).join('\n');
    setStudioNotes((p) => [
      {
        id: `br-${Date.now()}`,
        title: `Tóm tắt Kho Bộ NN&MT (${maeDocs.length} VB)`,
        content: `THỐNG KÊ CHUYÊN MỤC:\n${lines}\n\n5 VĂN BẢN MỚI NHẤT:\n${newest}`,
        createdAt: new Date().toLocaleDateString('vi-VN')
      },
      ...p
    ]);
    onTriggerToast?.('Đã tạo Tóm tắt điều hành trong Studio!');
  };

  const exportWord = () => {
    const htmlBody =
      studioNotes.length > 0
        ? studioNotes.map((n) => `<h3>${n.title}</h3><p style="white-space:pre-line">${n.content}</p><hr/>`).join('')
        : messages
            .filter((m) => m.role === 'assistant')
            .map((m) => `<p style="white-space:pre-line">${m.content}</p><hr/>`)
            .join('') || '<p>Chưa có nội dung tổng hợp.</p>';
    const html = `<html><head><meta charset="utf-8"><title>Tổng hợp văn bản Bộ NN&MT</title></head><body style="font-family:Times New Roman,serif;padding:24px;line-height:1.5"><h2 style="text-align:center">TỔNG HỢP VĂN BẢN PHÁP LUẬT BỘ NN&amp;MT (mae.gov.vn)</h2>${htmlBody}</body></html>`;
    const blob = new Blob(['\ufeff', html], { type: 'application/msword' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `Tong_hop_Van_ban_Bo_NNMT.doc`;
    a.click();
    onTriggerToast?.('Đã xuất file Word (.doc).');
  };

  const exportPdf = () => {
    const items =
      studioNotes.length > 0
        ? studioNotes.map((n) => `<h3>${n.title}</h3><p style="white-space:pre-line">${n.content}</p><hr/>`).join('')
        : messages
            .filter((m) => m.role === 'assistant')
            .map((m) => `<p style="white-space:pre-line">${m.content}</p><hr/>`)
            .join('') || '<p>Chưa có nội dung tổng hợp.</p>';
    const win = window.open('', '_blank', 'width=900,height=700');
    if (!win) {
      window.print();
      return;
    }
    win.document.write(
      `<!doctype html><html lang="vi"><head><meta charset="utf-8"><title>Báo cáo Văn bản Bộ NN&MT</title><style>body{font-family:"Times New Roman",serif;padding:28px;line-height:1.55}h2{text-align:center}hr{border:none;border-top:1px solid #ddd;margin:14px 0}</style></head><body><h2>TỔNG HỢP VĂN BẢN BỘ NN&amp;MT (mae.gov.vn)</h2>${items}</body></html>`
    );
    win.document.close();
    setTimeout(() => win.print(), 300);
  };

  const exportExcel = () => {
    const header = ['STT', 'Số hiệu', 'Loại', 'Chuyên mục', 'Ngày ban hành', 'Ngày hiệu lực', 'Trích yếu', 'Link tải file', 'Link mae.gov.vn'];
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

  return (
    <div className="bg-gradient-to-br from-[#e6efe9] via-[#f2f6f3] to-[#ebe6da] min-h-screen py-5">
      <div className="max-w-[1520px] mx-auto px-3 sm:px-6 space-y-4">
        {/* TOP HEADER BAR */}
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
                NotebookLM Văn Bản Pháp Luật Bộ NN&amp;MT (mae.gov.vn)
              </div>
              <div className="text-[11px] text-emerald-200">
                Áp dụng: <strong>{maeDocs.length}</strong> VB ({statusCounts.active} có HL • {statusCounts.withFullText} đọc toàn văn PDF) • Đã loại <strong>{statusCounts.expired}</strong> hết HL • Chưa áp dụng <strong>{statusCounts.upcoming}</strong> chưa HL
                {maeMeta?.updatedAt ? ` • ${maeMeta.updatedAt}` : ''}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => loadMaeData(true)}
              className="px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold flex items-center gap-1.5"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              Quét mới
            </button>
            <button
              type="button"
              onClick={() => setShowAddModal(true)}
              className="px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold flex items-center gap-1.5"
            >
              <Upload className="w-3.5 h-3.5 text-amber-300" />
              Thêm file máy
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

        {loadError && (
          <div className="bg-rose-50 border border-rose-200 text-rose-900 rounded-2xl p-4 text-xs">
            {loadError}
          </div>
        )}

        {/* 3-PANEL NOTEBOOKLM WORKSPACE */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-start">
          {/* PANEL 1: NGUỒN 209+ VĂN BẢN BỘ NN&MT */}
          {showSourcesPanel && (
            <aside className="lg:col-span-3 bg-white rounded-2xl border border-slate-200 shadow-sm flex flex-col h-[720px] overflow-hidden">
              <div className="p-3.5 border-b border-slate-100 space-y-2.5 bg-slate-50/80">
                <div className="flex items-center justify-between">
                  <span className="font-extrabold text-xs uppercase tracking-wider text-[#0d3b2e]">
                    Nguồn ({checkedIds.size}/{allDocs.length})
                  </span>
                  <div className="flex items-center gap-2 text-[11px]">
                    <button
                      type="button"
                      onClick={() => setCheckedIds(new Set(filteredDocs.map((d) => d.id)))}
                      className="font-bold text-[#0d3b2e] hover:underline"
                    >
                      Chọn hết
                    </button>
                    <button
                      type="button"
                      onClick={() => setCheckedIds(new Set())}
                      className="text-slate-500 hover:underline"
                    >
                      Bỏ
                    </button>
                  </div>
                </div>

                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={sourceSearch}
                    onChange={(e) => setSourceSearch(e.target.value)}
                    placeholder="Tìm số hiệu, trích yếu..."
                    className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#24a77e]"
                  />
                </div>

                <div className="grid grid-cols-1 gap-1.5">
                  <select
                    value={topicFilter}
                    onChange={(e) => setTopicFilter(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-[11px] font-semibold bg-white border border-slate-200 rounded-lg"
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
                    className="w-full px-2.5 py-1.5 text-[11px] bg-white border border-slate-200 rounded-lg"
                  >
                    {docTypes.map((t) => (
                      <option key={t} value={t}>
                        {t === 'Tất cả' ? 'Tất cả loại văn bản' : t}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-2 space-y-1">
                {loading ? (
                  <div className="py-12 text-center text-xs text-slate-500 flex flex-col items-center gap-2">
                    <Loader2 className="w-5 h-5 animate-spin text-[#0d3b2e]" />
                    Đang tải nguồn mae.gov.vn...
                  </div>
                ) : (
                  filteredDocs.map((doc) => {
                    const checked = checkedIds.has(doc.id);
                    const isActive = activeDoc?.id === doc.id;
                    return (
                      <div
                        key={doc.id}
                        className={`flex items-start gap-2 p-2.5 rounded-xl border text-xs transition cursor-pointer ${
                          isActive
                            ? 'bg-emerald-50 border-emerald-300 shadow-sm'
                            : 'bg-white border-transparent hover:bg-slate-50 hover:border-slate-200'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => toggleCheck(doc.id)}
                          className="mt-0.5 text-[#0d3b2e] shrink-0"
                        >
                          {checked ? <CheckSquare className="w-4 h-4" /> : <Square className="w-4 h-4 text-slate-300" />}
                        </button>
                        <div
                          onClick={() => {
                            setActiveDoc(doc);
                            setStudioTab('detail');
                          }}
                          className="flex-1 min-w-0"
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="font-extrabold text-[#0d3b2e] text-[11px] truncate">{doc.code}</span>
                            <span className="text-[10px] text-slate-500 shrink-0">{doc.issueDateRaw}</span>
                          </div>
                          <div className="font-medium text-slate-800 line-clamp-2 leading-snug mt-0.5 text-[11px]">
                            {doc.title}
                          </div>
                          <div className="mt-1 flex items-center justify-between gap-1">
                            <span className="text-[9px] px-1.5 py-0.5 rounded bg-sky-50 text-sky-800 truncate max-w-[140px]">
                              {doc.topic}
                            </span>
                            {doc.isCustom && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setCustomDocs((p) => p.filter((x) => x.id !== doc.id));
                                }}
                                className="text-[10px] text-rose-600 font-bold"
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

          {/* PANEL 2: HỎI ĐÁP CHÍNH XÁC THEO NGUỒN (NOTEBOOKLM CHAT) */}
          <section
            className={`${
              showSourcesPanel ? 'lg:col-span-5' : 'lg:col-span-7'
            } bg-white rounded-2xl border border-slate-200 shadow-sm flex flex-col h-[720px] overflow-hidden`}
          >
            <div className="px-4 py-3 border-b border-slate-100 bg-slate-50/80 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <LegalSealIcon className="w-4 h-4 text-[#0d3b2e]" />
                <span className="font-extrabold text-xs sm:text-sm text-slate-900">
                  Hỏi đáp Văn bản Chính xác ({geminiKey ? 'Gemini AI' : 'Đối chiếu trực tiếp'})
                </span>
              </div>
              {messages.length > 0 && (
                <button
                  type="button"
                  onClick={() => setMessages([])}
                  className="text-xs text-slate-500 hover:text-rose-600 flex items-center gap-1"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Mới
                </button>
              )}
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {messages.length === 0 ? (
                <div className="py-4 space-y-4">
                  <div className="p-4 rounded-2xl bg-gradient-to-br from-emerald-50 to-slate-50 border border-emerald-200 space-y-1.5">
                    <div className="text-xs font-extrabold uppercase tracking-wider text-[#0d3b2e]">
                      Chế độ trả lời bám sát nguồn Bộ NN&amp;MT
                    </div>
                    <p className="text-xs text-slate-700 leading-relaxed">
                      Hệ thống chỉ tra cứu trên <strong>{checkedIds.size} văn bản đang tích chọn</strong> từ <strong>mae.gov.vn</strong> (và file máy bạn tải lên). Mỗi câu trả lời đều gắn thẻ <strong>[1], [2]...</strong> để mở chi tiết và tải file PDF/DOC gốc ngay bên phải.
                    </p>
                  </div>

                  <div className="space-y-2">
                    <div className="text-[11px] font-bold uppercase text-slate-400">Câu hỏi gợi ý</div>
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
                messages.map((msg) => (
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
                          {msg.role === 'user' ? 'Bạn' : msg.mode === 'gemini' ? 'Gemini AI (Chuẩn nguồn mae.gov.vn)' : 'Đối chiếu mae.gov.vn'}
                        </span>
                        <span>{msg.timestamp}</span>
                      </div>

                      <div className="whitespace-pre-line">{msg.content}</div>

                      {msg.citations && msg.citations.length > 0 && (
                        <div className="mt-3 pt-2.5 border-t border-slate-200 flex flex-wrap gap-1.5">
                          {msg.citations.map((c) => (
                            <button
                              key={c.doc.id}
                              type="button"
                              onClick={() => {
                                setActiveDoc(c.doc);
                                setStudioTab('detail');
                              }}
                              className="px-2.5 py-1 rounded-lg bg-white hover:bg-emerald-50 border border-emerald-200 text-[11px] font-bold text-[#0d3b2e]"
                            >
                              [{c.index}] {c.doc.code}
                            </button>
                          ))}
                        </div>
                      )}

                      {msg.role === 'assistant' && (
                        <div className="mt-2.5 pt-2 border-t border-slate-200/80 flex items-center gap-3 text-[11px]">
                          <button
                            type="button"
                            onClick={() => {
                              setStudioNotes((p) => [
                                { id: `n-${Date.now()}`, title: `Ghi chú ${msg.timestamp}`, content: msg.content, createdAt: new Date().toLocaleDateString('vi-VN') },
                                ...p
                              ]);
                              setStudioTab('studio');
                              onTriggerToast?.('Đã ghim câu trả lời vào Studio.');
                            }}
                            className="inline-flex items-center gap-1 font-bold text-[#0d3b2e] hover:underline"
                          >
                            <Pin className="w-3 h-3" /> Ghim vào Studio
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard?.writeText(msg.content);
                              onTriggerToast?.('Đã sao chép.');
                            }}
                            className="inline-flex items-center gap-1 text-slate-600 hover:underline"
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
                  Đang đối chiếu {checkedIds.size} văn bản Bộ NN&amp;MT...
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
                placeholder={`Hỏi từ ${checkedIds.size} nguồn Bộ NN&MT đang chọn...`}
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

          {/* PANEL 3: CHI TIẾT VĂN BẢN & STUDIO */}
          <aside
            className={`${
              showSourcesPanel ? 'lg:col-span-4' : 'lg:col-span-5'
            } bg-white rounded-2xl border border-slate-200 shadow-sm flex flex-col h-[720px] overflow-hidden`}
          >
            <div className="px-3 py-2.5 border-b border-slate-100 bg-slate-50/80 flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setStudioTab('detail')}
                className={`flex-1 py-1.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition ${
                  studioTab === 'detail' ? 'bg-[#0d3b2e] text-white' : 'text-slate-600 hover:bg-slate-200/60'
                }`}
              >
                <FileText className="w-3.5 h-3.5" /> Chi tiết Văn bản
              </button>
              <button
                type="button"
                onClick={() => setStudioTab('studio')}
                className={`flex-1 py-1.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition ${
                  studioTab === 'studio' ? 'bg-[#0d3b2e] text-white' : 'text-slate-600 hover:bg-slate-200/60'
                }`}
              >
                <BarChart3 className="w-3.5 h-3.5" /> Studio ({studioNotes.length})
              </button>
            </div>

            {studioTab === 'detail' ? (
              <div className="flex-1 overflow-y-auto p-5 space-y-4">
                {!activeDoc ? (
                  <div className="py-16 text-center text-xs text-slate-500">
                    Chọn một văn bản ở cột bên trái hoặc bấm vào thẻ trích dẫn [1], [2]... để xem chi tiết.
                  </div>
                ) : (
                  <>
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-xs font-extrabold text-[#0d3b2e]">
                          {activeDoc.code}
                        </span>
                        {getEffectiveBadge(activeDoc)}
                      </div>
                      <div className="flex flex-wrap gap-1.5 text-[11px] font-semibold">
                        <span className="px-2 py-0.5 rounded bg-sky-50 text-sky-800">{activeDoc.topic}</span>
                        <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700">{activeDoc.docType}</span>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5 bg-slate-50 border border-slate-200 rounded-2xl p-3.5 text-xs">
                      <div>
                        <span className="text-slate-500">Ngày ban hành:</span>
                        <div className="font-bold text-slate-900 mt-0.5">{activeDoc.issueDateRaw || '—'}</div>
                      </div>
                      <div>
                        <span className="text-slate-500">Ngày hiệu lực:</span>
                        <div className="font-bold text-[#0d3b2e] mt-0.5">
                          {activeDoc.effectiveDateRaw || 'Xem trong file đính kèm'}
                        </div>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <div className="text-xs font-bold uppercase tracking-wider text-slate-500">Trích yếu nội dung</div>
                      <p className="text-sm text-slate-800 leading-relaxed bg-emerald-50/40 border border-emerald-200/70 p-4 rounded-2xl">
                        {activeDoc.title}
                      </p>
                    </div>

                    {fullTextMap[activeDoc.id] && fullTextMap[activeDoc.id].length > 0 && (
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <div className="text-xs font-bold uppercase tracking-wider text-[#0d3b2e]">
                            Toàn văn PDF đã lưu bộ nhớ ({fullTextMap[activeDoc.id].length} trang)
                          </div>
                          <div className="flex items-center gap-1 text-[11px]">
                            <button
                              type="button"
                              disabled={activePageIdx <= 0}
                              onClick={() => setActivePageIdx((p) => Math.max(0, p - 1))}
                              className="px-2 py-0.5 rounded border border-slate-200 bg-white disabled:opacity-40"
                            >
                              ←
                            </button>
                            <span className="font-bold">
                              Tr.{fullTextMap[activeDoc.id][activePageIdx]?.page || 1}
                            </span>
                            <button
                              type="button"
                              disabled={activePageIdx >= fullTextMap[activeDoc.id].length - 1}
                              onClick={() =>
                                setActivePageIdx((p) => Math.min(fullTextMap[activeDoc.id].length - 1, p + 1))
                              }
                              className="px-2 py-0.5 rounded border border-slate-200 bg-white disabled:opacity-40"
                            >
                              →
                            </button>
                          </div>
                        </div>
                        <div className="text-xs text-slate-700 leading-relaxed whitespace-pre-line bg-slate-50 border border-slate-200 p-3.5 rounded-2xl max-h-64 overflow-y-auto">
                          {fullTextMap[activeDoc.id][activePageIdx]?.text || ''}
                        </div>
                      </div>
                    )}

                    {activeDoc.customContent && (
                      <div className="space-y-1.5">
                        <div className="text-xs font-bold uppercase tracking-wider text-slate-500">Nội dung tệp đính kèm</div>
                        <pre className="text-xs text-slate-700 whitespace-pre-wrap bg-slate-50 border border-slate-200 p-3.5 rounded-2xl max-h-64 overflow-y-auto font-sans">
                          {activeDoc.customContent}
                        </pre>
                      </div>
                    )}

                    <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100">
                      {activeDoc.fileUrl && (
                        <a
                          href={activeDoc.fileUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-4 py-2 rounded-xl bg-[#0d3b2e] hover:bg-[#145543] text-white text-xs font-bold flex items-center gap-1.5"
                        >
                          <Download className="w-3.5 h-3.5" /> Tải file gốc (PDF/DOC)
                        </a>
                      )}
                      {activeDoc.detailUrl && (
                        <a
                          href={activeDoc.detailUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-4 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 text-xs font-bold flex items-center gap-1.5"
                        >
                          Mở trên mae.gov.vn <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => handleAsk(`Phân tích nội dung chính và lưu ý khi thực hiện văn bản ${activeDoc.code}`)}
                        className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold"
                      >
                        Hỏi AI về VB này →
                      </button>
                    </div>
                  </>
                )}
              </div>
            ) : (
              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={generateBriefing}
                    className="p-2.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-left text-xs font-bold text-[#0d3b2e] flex items-center gap-1.5"
                  >
                    <FileSignature className="w-4 h-4 text-[#24a77e]" /> Tóm tắt kho VB
                  </button>
                  <button
                    type="button"
                    onClick={toggleSpeak}
                    className={`p-2.5 rounded-xl border text-left text-xs font-bold flex items-center gap-1.5 ${
                      isSpeaking ? 'bg-rose-600 text-white border-rose-700' : 'bg-indigo-50 hover:bg-indigo-100 border-indigo-200 text-indigo-900'
                    }`}
                  >
                    {isSpeaking ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                    {isSpeaking ? 'Dừng đọc' : 'Audio Overview'}
                  </button>
                </div>

                <div className="space-y-2">
                  <div className="text-[11px] font-extrabold uppercase text-slate-700">Xuất Báo cáo Tổng hợp</div>
                  <div className="grid grid-cols-3 gap-1.5">
                    <button type="button" onClick={exportWord} className="py-2 rounded-xl bg-[#0d3b2e] text-white text-[11px] font-bold flex items-center justify-center gap-1">
                      <FileDown className="w-3.5 h-3.5" /> Word
                    </button>
                    <button type="button" onClick={exportPdf} className="py-2 rounded-xl bg-rose-700 text-white text-[11px] font-bold flex items-center justify-center gap-1">
                      <Printer className="w-3.5 h-3.5" /> PDF
                    </button>
                    <button type="button" onClick={exportExcel} className="py-2 rounded-xl bg-emerald-700 text-white text-[11px] font-bold flex items-center justify-center gap-1">
                      <Download className="w-3.5 h-3.5" /> Excel
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="text-[11px] font-extrabold uppercase text-slate-700">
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
                        className="w-full flex items-center justify-between px-3 py-1.5 rounded-lg bg-slate-50 hover:bg-emerald-50 border border-slate-200 text-[11px]"
                      >
                        <span className="truncate font-medium text-slate-800">{tp}</span>
                        <span className="font-extrabold text-[#0d3b2e] shrink-0 ml-2">{count}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {studioNotes.length > 0 && (
                  <div className="space-y-2">
                    <div className="text-[11px] font-extrabold uppercase text-slate-700">Ghi chú đã ghim</div>
                    {studioNotes.map((n) => (
                      <div key={n.id} className="p-3 rounded-xl bg-emerald-50/50 border border-emerald-200 text-xs space-y-1">
                        <div className="flex justify-between font-bold text-[#0d3b2e]">
                          <span>{n.title}</span>
                          <button type="button" onClick={() => setStudioNotes((p) => p.filter((x) => x.id !== n.id))} className="text-rose-600">
                            Xóa
                          </button>
                        </div>
                        <p className="text-slate-700 line-clamp-4 whitespace-pre-line">{n.content}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </aside>
        </div>
      </div>

      {/* MODAL THÊM FILE MÁY */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <form onSubmit={handleAddCustomDoc} className="bg-white rounded-2xl max-w-lg w-full p-5 shadow-2xl border border-slate-200 space-y-3">
            <div className="flex justify-between items-center">
              <h3 className="font-bold text-slate-900 text-base">Thêm tài liệu riêng từ máy tính</h3>
              <button type="button" onClick={() => setShowAddModal(false)} className="p-1 rounded-lg hover:bg-slate-100">
                <X className="w-4 h-4" />
              </button>
            </div>
            <label className="block w-full p-4 rounded-xl border-2 border-dashed border-emerald-300 bg-emerald-50/50 hover:bg-emerald-50 cursor-pointer text-center space-y-1">
              <Upload className="w-6 h-6 text-[#0d3b2e] mx-auto" />
              <div className="text-xs font-bold text-[#0d3b2e]">Chọn file từ máy (.TXT, .MD, .CSV, .JSON, .PDF, .DOC, .DOCX)</div>
              <input type="file" accept=".txt,.md,.csv,.json,.xml,.html,.pdf,.doc,.docx" onChange={handleFileUpload} className="hidden" />
            </label>
            <input
              type="text"
              required
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Tên văn bản / số hiệu..."
              className="w-full px-3 py-2 text-xs sm:text-sm border border-slate-300 rounded-xl"
            />
            <textarea
              rows={5}
              required
              value={newBody}
              onChange={(e) => setNewBody(e.target.value)}
              placeholder="Dán nội dung văn bản để NotebookLM phân tích trực tiếp..."
              className="w-full px-3 py-2 text-xs sm:text-sm border border-slate-300 rounded-xl"
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setShowAddModal(false)} className="px-3 py-2 text-xs font-semibold text-slate-600">
                Hủy
              </button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-[#0d3b2e] text-white text-xs font-bold">
                Thêm vào Nguồn
              </button>
            </div>
          </form>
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
              Dán Gemini API Key (lưu cục bộ trên trình duyệt) để AI phân tích sâu và chính xác dựa trên 209+ văn bản từ <strong>mae.gov.vn</strong> bạn đang tích chọn.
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
