import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Sparkles,
  Search,
  FileText,
  FolderOpen,
  Send,
  BookOpen,
  CheckSquare,
  Square,
  ChevronRight,
  Key,
  Bookmark,
  Trash2,
  Download,
  AlertCircle,
  Loader2,
  Layers,
  X,
  Quote,
  Bot,
  User,
  FileSpreadsheet,
  Printer,
  FileDown
} from 'lucide-react';
import { NavLegalIcon, LegalSealIcon } from './ForestryIcons';

export interface KBChunk {
  page: number;
  heading: string;
  text: string;
}

export interface KBDocument {
  id: string;
  name: string;
  category: string;
  ext: string;
  sizeBytes: number;
  hasText: boolean;
  totalChunks?: number;
  preview?: string;
  note?: string;
  chunks: KBChunk[];
}

export interface KBPayload {
  generatedAt: string;
  sourceFolder: string;
  stats: {
    totalFiles: number;
    withText: number;
    skippedScan: number;
    errors: number;
    totalChunks: number;
  };
  documents: KBDocument[];
}

interface Citation {
  index: number;
  docId: string;
  docName: string;
  category: string;
  page: number;
  heading: string;
  text: string;
  chunkIdx: number;
  score: number;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  citations?: Citation[];
  mode?: 'offline' | 'gemini';
  timestamp: string;
}

interface SavedNote {
  id: string;
  title: string;
  content: string;
  sources: string[];
  createdAt: string;
}

// Chuẩn hóa tiếng Việt không dấu để tìm kiếm chính xác hơn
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

const STOP_WORDS = new Set([
  'la', 'va', 'cua', 'cho', 'trong', 'theo', 'voi', 'cac', 'nhung',
  'duoc', 'co', 'khong', 'khi', 'nao', 'nhu', 'the', 'tai', 'tu',
  'den', 'de', 'ban', 'toi', 'minh', 'gi', 'sao', 'bao', 'nhieu',
  'hay', 'hoac', 'nham', 'tren', 'duoi', 'nha', 'em', 'anh'
]);

function tokenizeQuery(query: string): string[] {
  const norm = normalizeVi(query);
  const words = norm.split(' ').filter((w) => w.length >= 2 && !STOP_WORDS.has(w));
  return Array.from(new Set(words));
}

function highlightKeywords(text: string, tokens: string[]): React.ReactNode {
  if (!tokens.length) return text;
  const escaped = tokens
    .slice(0, 8)
    .map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  if (!escaped.length) return text;
  // Highlight on case-insensitive match for ASCII/simple words or original words
  const parts = text.split(new RegExp(`(${escaped.join('|')})`, 'gi'));
  return parts.map((part, i) =>
    tokens.some((t) => normalizeVi(part) === t) ? (
      <mark key={i} className="bg-amber-200/80 text-slate-900 px-0.5 rounded">
        {part}
      </mark>
    ) : (
      part
    )
  );
}

const QUICK_PROMPTS = [
  'Điều kiện chuyển mục đích sử dụng rừng sang mục đích khác?',
  'Quy định về tín chỉ cacbon rừng và chi trả dịch vụ môi trường rừng?',
  'Định mức kinh tế kỹ thuật trồng rừng, giao rừng?',
  'Quy trình kiểm kê rừng và theo dõi diễn biến rừng?',
  'Quy định xử phạt vi phạm hành chính trong lĩnh vực lâm nghiệp?'
];

export default function NotebookAI({
  onTriggerToast
}: {
  onTriggerToast?: (msg: string) => void;
}) {
  const [kb, setKb] = useState<KBPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Nguồn tài liệu (Left Panel)
  const [sourceSearch, setSourceSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Tất cả');
  const [selectedDocIds, setSelectedDocIds] = useState<Set<string>>(new Set());
  const [showOnlyWithText, setShowOnlyWithText] = useState(true);

  // Trình xem nguồn (Right Panel)
  const [inspectDocId, setInspectDocId] = useState<string | null>(null);
  const [inspectChunkIdx, setInspectChunkIdx] = useState<number>(0);
  const [rightTab, setRightTab] = useState<'source' | 'notes'>('source');

  // Tra cứu trực tiếp & Tư vấn (Center Panel)
  const [centerMode, setCenterMode] = useState<'search' | 'consult'>('search');
  const [clauseSearch, setClauseSearch] = useState('');
  const [queryInput, setQueryInput] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isAnswering, setIsAnswering] = useState(false);
  const [lastTokens, setLastTokens] = useState<string[]>([]);

  // Gemini API Key (tùy chọn)
  const [geminiKey, setGeminiKey] = useState<string>(() => {
    try {
      return localStorage.getItem('bvr_gemini_api_key') || '';
    } catch {
      return '';
    }
  });
  const [showKeyModal, setShowKeyModal] = useState(false);
  const [tempKey, setTempKey] = useState(geminiKey);

  // Ghi chú đã lưu (Notebook Notes)
  const [savedNotes, setSavedNotes] = useState<SavedNote[]>(() => {
    try {
      const raw = localStorage.getItem('bvr_notebook_notes');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  // Trình bày Báo cáo chuyên nghiệp (Word / PDF)
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportOrg, setReportOrg] = useState('ĐƠN VỊ / HẠT KIỂM LÂM / CHỦ RỪNG');
  const [reportTitle, setReportTitle] = useState('BÁO CÁO RÀ SOÁT QUY ĐỊNH PHÁP LUẬT LÂM NGHIỆP');
  const [reportTopic, setReportTopic] = useState('');
  const [reportBody, setReportBody] = useState('');
  const [reportCitations, setReportCitations] = useState<Citation[]>([]);
  const [isGeneratingReport, setIsGeneratingReport] = useState(false);

  const chatEndRef = useRef<HTMLDivElement>(null);

  // Tải cơ sở dữ liệu văn bản
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    const kbUrl = new URL('notebook-kb.json', document.baseURI).toString();
    fetch(kbUrl)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data: KBPayload) => {
        if (cancelled) return;
        setKb(data);
        const textDocIds = data.documents.filter((d) => d.hasText).map((d) => d.id);
        setSelectedDocIds(new Set(textDocIds));
        const firstTextDoc = data.documents.find((d) => d.hasText);
        if (firstTextDoc) setInspectDocId(firstTextDoc.id);
        setLoading(false);
      })
      .catch((err) => {
        if (cancelled) return;
        setLoadError(
          `Không tải được cơ sở dữ liệu văn bản (${err.message}). Nếu bạn đang mở trực tiếp bằng file://, hãy chạy qua máy chủ web hoặc mở trên GitHub Pages.`
        );
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isAnswering]);

  useEffect(() => {
    try {
      localStorage.setItem('bvr_notebook_notes', JSON.stringify(savedNotes));
    } catch {
      // ignore storage errors
    }
  }, [savedNotes]);

  const categories = useMemo(() => {
    if (!kb) return ['Tất cả'];
    const cats = Array.from(new Set(kb.documents.map((d) => d.category)));
    return ['Tất cả', ...cats];
  }, [kb]);

  // Chỉ mục hóa trước toàn bộ văn bản giúp tra cứu tức thì (< 10ms)
  const indexedChunks = useMemo(() => {
    if (!kb) return [];
    const list: {
      docId: string;
      docName: string;
      category: string;
      normDocName: string;
      chunkIdx: number;
      page: number;
      heading: string;
      text: string;
      normText: string;
      normHeading: string;
    }[] = [];
    for (const doc of kb.documents) {
      if (!doc.hasText) continue;
      const normDocName = normalizeVi(doc.name);
      doc.chunks.forEach((ch, idx) => {
        list.push({
          docId: doc.id,
          docName: doc.name,
          category: doc.category,
          normDocName,
          chunkIdx: idx,
          page: ch.page,
          heading: ch.heading,
          text: ch.text,
          normText: normalizeVi(ch.text),
          normHeading: normalizeVi(ch.heading || '')
        });
      });
    }
    return list;
  }, [kb]);

  const filteredDocs = useMemo(() => {
    if (!kb) return [];
    const q = normalizeVi(sourceSearch);
    return kb.documents.filter((doc) => {
      if (showOnlyWithText && !doc.hasText) return false;
      if (selectedCategory !== 'Tất cả' && doc.category !== selectedCategory) return false;
      if (!q) return true;
      if (normalizeVi(doc.name).includes(q) || normalizeVi(doc.category).includes(q)) return true;
      return doc.chunks.some((ch) => normalizeVi(ch.text).includes(q) || normalizeVi(ch.heading || '').includes(q));
    });
  }, [kb, sourceSearch, selectedCategory, showOnlyWithText]);

  const instantClauseMatches = useMemo(() => {
    const q = clauseSearch.trim();
    if (!q || indexedChunks.length === 0) return [];
    const tokens = tokenizeQuery(q);
    const normQ = normalizeVi(q);
    const scored: Citation[] = [];

    for (const item of indexedChunks) {
      if (!selectedDocIds.has(item.docId)) continue;
      let score = 0;
      if (normQ.length >= 3 && item.normText.includes(normQ)) score += 14;
      if (normQ.length >= 3 && item.normHeading.includes(normQ)) score += 16;
      if (normQ.length >= 3 && item.normDocName.includes(normQ)) score += 10;

      let matchedTerms = 0;
      for (const t of tokens) {
        if (item.normText.includes(t)) {
          matchedTerms++;
          score += 2.5;
        }
        if (item.normHeading.includes(t)) score += 4;
        if (item.normDocName.includes(t)) score += 2;
      }

      if (matchedTerms === tokens.length && tokens.length >= 2) score += 6;
      if (score > 0 && (matchedTerms > 0 || item.normDocName.includes(normQ))) {
        scored.push({
          index: 0,
          docId: item.docId,
          docName: item.docName,
          category: item.category,
          page: item.page,
          heading: item.heading,
          text: item.text,
          chunkIdx: item.chunkIdx,
          score
        });
      }
    }

    scored.sort((a, b) => b.score - a.score);
    return scored.slice(0, 25).map((item, idx) => ({ ...item, index: idx + 1 }));
  }, [clauseSearch, indexedChunks, selectedDocIds]);

  const inspectedDoc = useMemo(() => {
    if (!kb || !inspectDocId) return null;
    return kb.documents.find((d) => d.id === inspectDocId) || null;
  }, [kb, inspectDocId]);

  const toggleDoc = (id: string) => {
    setSelectedDocIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const selectAllVisible = () => {
    setSelectedDocIds((prev) => {
      const next = new Set(prev);
      filteredDocs.filter((d) => d.hasText).forEach((d) => next.add(d.id));
      return next;
    });
  };

  const deselectAllVisible = () => {
    setSelectedDocIds((prev) => {
      const next = new Set(prev);
      filteredDocs.forEach((d) => next.delete(d.id));
      return next;
    });
  };

  // Tìm kiếm ngữ nghĩa từ khóa (BM25-lite + khớp cụm từ) trên các nguồn đã chọn
  const retrieveTopChunks = (question: string, topK = 6): { citations: Citation[]; tokens: string[] } => {
    if (!kb) return { citations: [], tokens: [] };
    const tokens = tokenizeQuery(question);
    const normQuestion = normalizeVi(question);
    if (tokens.length === 0 && !normQuestion) return { citations: [], tokens: [] };

    const results: Citation[] = [];

    for (const doc of kb.documents) {
      if (!doc.hasText || !selectedDocIds.has(doc.id)) continue;
      const normDocName = normalizeVi(doc.name);
      let nameBoost = 0;
      for (const t of tokens) {
        if (normDocName.includes(t)) nameBoost += 2.5;
      }

      doc.chunks.forEach((chunk, idx) => {
        const normText = normalizeVi(chunk.text);
        const normHeading = normalizeVi(chunk.heading || '');
        let score = nameBoost;
        let matchedTerms = 0;

        for (const t of tokens) {
          if (normText.includes(t)) {
            matchedTerms++;
            // Đếm tần suất xuất hiện (giới hạn 5 để tránh thiên vị đoạn quá dài)
            const count = Math.min(5, normText.split(t).length - 1);
            score += 2 + count * 0.6;
          }
          if (normHeading.includes(t)) {
            score += 3;
          }
        }

        // Thưởng điểm nếu khớp nguyên cụm 2-3 từ liên tiếp
        if (tokens.length >= 2) {
          for (let i = 0; i < tokens.length - 1; i++) {
            const bigram = `${tokens[i]} ${tokens[i + 1]}`;
            if (normText.includes(bigram)) score += 4;
          }
        }

        // Chỉ nhận đoạn có ít nhất 1 từ khóa khớp thực sự trong nội dung
        if (matchedTerms > 0 && score > nameBoost) {
          // Ưu tiên đoạn khớp nhiều từ khóa khác nhau
          score += (matchedTerms / Math.max(1, tokens.length)) * 5;
          results.push({
            index: 0,
            docId: doc.id,
            docName: doc.name,
            category: doc.category,
            page: chunk.page,
            heading: chunk.heading,
            text: chunk.text,
            chunkIdx: idx,
            score
          });
        }
      });
    }

    results.sort((a, b) => b.score - a.score);

    // Đa dạng hóa nguồn: tối đa 2 đoạn từ cùng 1 văn bản để câu trả lời bao quát nhiều văn bản
    const picked: Citation[] = [];
    const perDocCount: Record<string, number> = {};
    for (const r of results) {
      const cnt = perDocCount[r.docId] || 0;
      if (cnt >= 2) continue;
      perDocCount[r.docId] = cnt + 1;
      picked.push({ ...r, index: picked.length + 1 });
      if (picked.length >= topK) break;
    }

    return { citations: picked, tokens };
  };

  const buildOfflineAnswer = (question: string, citations: Citation[]): string => {
    if (citations.length === 0) {
      return `I. TƯ VẤN NHANH\nChưa tìm thấy quy định khớp trực tiếp trong ${selectedDocIds.size} văn bản đang chọn cho vấn đề: "${question}".\n\nII. GỢI Ý TRA CỨU\n• Thử dùng từ khóa ngắn gọn hơn (VD: "chuyển mục đích sử dụng rừng", "trồng rừng thay thế", "tín chỉ cacbon", "bảng kê lâm sản", "kiểm kê rừng").\n• Kiểm tra xem đã chọn "Tất cả nhóm văn bản" và bấm "Chọn hết" ở cột bên trái chưa.`;
    }

    const uniqueDocs = Array.from(new Set(citations.map((c) => c.docName)));
    const allSentences: { text: string; ref: number }[] = [];
    citations.forEach((c) => {
      const cleaned = c.text.replace(/\s+/g, ' ').trim();
      const sents = cleaned
        .split(/(?<=[.;])\s+/)
        .map((s) => s.trim())
        .filter((s) => s.length >= 35 && s.length <= 360);
      sents.forEach((s) => allSentences.push({ text: s, ref: c.index }));
    });

    const pickByKeywords = (kws: string[], limit = 3) => {
      const matched = allSentences.filter((s) => {
        const low = s.text.toLowerCase();
        return kws.some((k) => low.includes(k));
      });
      const uniq: string[] = [];
      for (const m of matched) {
        const formatted = `• ${m.text} [${m.ref}]`;
        if (!uniq.some((u) => u.slice(0, 45) === formatted.slice(0, 45))) {
          uniq.push(formatted);
        }
        if (uniq.length >= limit) break;
      }
      return uniq;
    };

    const conditions = pickByKeywords(['phải', 'điều kiện', 'bảo đảm', 'được phép', 'không được', 'nghiêm cấm', 'tiêu chí'], 3);
    const dossiers = pickByKeywords(['hồ sơ', 'tờ trình', 'báo cáo', 'phương án', 'bảng kê', 'mẫu số', 'phụ lục', 'văn bản đề nghị'], 3);
    const procedures = pickByKeywords(['trình tự', 'thủ tục', 'thời hạn', 'ngày làm việc', 'thẩm quyền', 'ủy ban nhân dân', 'chủ tịch', 'cơ quan', 'phê duyệt', 'chấp thuận'], 3);
    const rates = pickByKeywords(['%', 'đồng', 'ha', 'm3', 'm2', 'định mức', 'hệ số', 'mức chi', 'tỷ lệ'], 3);

    const qLow = question.toLowerCase();
    const practicalAdvice: string[] = [];
    if (qLow.includes('chuyển mục đích') || qLow.includes('đất rừng')) {
      practicalAdvice.push('• Kiểm tra ranh giới 3 loại rừng (Đặc dụng, Phòng hộ, Sản xuất) và hiện trạng rừng tự nhiên trước khi lập hồ sơ chủ trương chuyển mục đích.');
      practicalAdvice.push('• Lưu ý nghĩa vụ trồng rừng thay thế hoặc nộp tiền trồng rừng thay thế vào Quỹ Bảo vệ và Phát triển rừng theo quy định hiện hành.');
    } else if (qLow.includes('cacbon') || qLow.includes('carbon') || qLow.includes('dvmtr')) {
      practicalAdvice.push('• Cần đối chiếu đồng thời quy định về đo đạc, báo cáo, thẩm định (MRV) và mức chi trả dịch vụ môi trường rừng / tín chỉ cacbon trong VBHN mới nhất.');
    } else if (qLow.includes('kiểm kê') || qLow.includes('diễn biến')) {
      practicalAdvice.push('• Chuẩn hóa bảng thuộc tính (Tiểu khu - Khoảnh - Lô - Trạng thái rừng) và hệ quy chiếu VN-2000 trước khi cập nhật lên hệ thống theo dõi diễn biến rừng.');
    } else if (qLow.includes('trồng rừng') || qLow.includes('định mức') || qLow.includes('giao rừng')) {
      practicalAdvice.push('• Áp dụng đúng hệ số lập địa, cấp đất, cự ly vận chuyển và định mức vật tư/nhân công trong Thông tư định mức kinh tế - kỹ thuật mới nhất.');
    } else {
      practicalAdvice.push('• Đối chiếu thêm các Phụ lục & Biểu mẫu kèm theo văn bản hợp nhất để bảo đảm đúng mẫu biểu khi trình cơ quan có thẩm quyền.');
    }
    practicalAdvice.push('• Nếu cần trình lãnh đạo hoặc lưu hồ sơ, bấm "Xuất báo cáo Word / PDF" để tạo văn bản chuẩn hành chính.');

    const sections: string[] = [
      `I. TƯ VẤN & CĂN CỨ PHÁP LÝ ÁP DỤNG`,
      `Đối với vấn đề "${question}", hệ thống đối chiếu trực tiếp từ ${uniqueDocs.length} văn bản quy phạm pháp luật còn hiệu lực:\n• ${uniqueDocs.join('\n• ')}`,
      `\nII. HƯỚNG DẪN THỰC HIỆN CỤ THỂ (CĂN CỨ TÀI LIỆU)`
    ];

    if (conditions.length > 0) {
      sections.push(`1. Điều kiện & Yêu cầu tuân thủ:\n${conditions.join('\n')}`);
    }
    if (dossiers.length > 0) {
      sections.push(`2. Hồ sơ, Phương án & Biểu mẫu cần chuẩn bị:\n${dossiers.join('\n')}`);
    }
    if (procedures.length > 0) {
      sections.push(`3. Trình tự, Thẩm quyền & Thời hạn giải quyết:\n${procedures.join('\n')}`);
    }
    if (rates.length > 0) {
      sections.push(`4. Định mức / Mức áp dụng liên quan:\n${rates.join('\n')}`);
    }

    if (conditions.length === 0 && dossiers.length === 0 && procedures.length === 0 && rates.length === 0) {
      const fallbackPoints = citations.slice(0, 3).map((c) => {
        const snip = c.text.replace(/\s+/g, ' ').slice(0, 260).trim();
        return `• Theo ${c.docName} (Trang ${c.page}${c.heading ? `, ${c.heading}` : ''}): ${snip}... [${c.index}]`;
      });
      sections.push(`Nội dung hướng dẫn chính:\n${fallbackPoints.join('\n')}`);
    }

    sections.push(`\nIII. TƯ VẤN CHUYÊN MÔN & LƯU Ý THỰC TẾ\n${practicalAdvice.join('\n')}`);
    sections.push(`\nIV. ĐỐI CHIẾU TOÀN VĂN\nBấm vào các thẻ [1]..[${citations.length}] bên dưới để mở đúng điều khoản và số trang trong văn bản gốc ở cột bên phải.`);

    return sections.join('\n');
  };

  const callGeminiWithGroundedChunks = async (
    question: string,
    citations: Citation[],
    apiKey: string
  ): Promise<string> => {
    const contextText = citations
      .map(
        (c) =>
          `[Nguồn ${c.index}] Tài liệu: ${c.docName} (Nhóm: ${c.category}, Trang ${c.page}, Mục: ${c.heading || 'Không rõ'})\nNội dung:\n${c.text}`
      )
      .join('\n\n---\n\n');

    const prompt = `Bạn là Chuyên gia Tư vấn Pháp lý Lâm nghiệp Việt Nam. Dựa trên CÁC VĂN BẢN QUY PHẠM PHÁP LUẬT ĐƯỢC CUNG CẤP dưới đây, KHÔNG CHỈ trích dẫn nguyên văn mà hãy viết thành **BẢN TƯ VẤN & HƯỚNG DẪN THỰC HIỆN CỤ THỂ** bằng tiếng Việt theo đúng 4 phần:
I. TƯ VẤN & KẾT LUẬN PHÁP LÝ (nêu rõ văn bản hợp nhất / luật / nghị định / thông tư áp dụng)
II. HƯỚNG DẪN THỰC HIỆN CỤ THỂ (chia rõ: 1. Điều kiện áp dụng; 2. Thành phần hồ sơ / biểu mẫu; 3. Trình tự, thẩm quyền & thời hạn thực hiện; 4. Định mức/mức chi trả nếu có)
III. TƯ VẤN CHUYÊN MÔN & LƯU Ý RỦI RO (hướng dẫn thực tế cho cán bộ kiểm lâm, chủ rừng hoặc doanh nghiệp)
IV. CĂN CỨ TRÍCH DẪN (gắn ký hiệu [1], [2]... tương ứng nguồn cung cấp, không bịa đặt số hiệu ngoài nguồn).

VẤN ĐỀ CẦN TƯ VẤN: ${question}

CÁC NGUỒN TÀI LIỆU:
${contextText}`;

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

    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData?.error?.message || `HTTP ${res.status}`);
    }
    const data = await res.json();
    const answer = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!answer) throw new Error('Không nhận được phản hồi từ Gemini API.');
    return answer;
  };

  const handleAsk = async (customPrompt?: string) => {
    const q = (customPrompt ?? queryInput).trim();
    if (!q || isAnswering) return;
    if (selectedDocIds.size === 0) {
      onTriggerToast?.('Vui lòng chọn ít nhất 1 văn bản ở cột Nguồn tài liệu bên trái.');
      return;
    }

    if (!customPrompt) setQueryInput('');
    setCenterMode('consult');
    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: q,
      timestamp: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
    };
    setMessages((prev) => [...prev, userMsg]);
    setIsAnswering(true);

    const { citations, tokens } = retrieveTopChunks(q, 6);
    setLastTokens(tokens);

    if (citations.length > 0) {
      setInspectDocId(citations[0].docId);
      setInspectChunkIdx(citations[0].chunkIdx);
      setRightTab('source');
    }

    let answerText = '';
    let usedMode: 'offline' | 'gemini' = 'offline';

    if (geminiKey.trim() && citations.length > 0) {
      try {
        answerText = await callGeminiWithGroundedChunks(q, citations, geminiKey.trim());
        usedMode = 'gemini';
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Lỗi kết nối Gemini';
        onTriggerToast?.(`Gemini API lỗi (${msg}), đã tự động chuyển sang chế độ tra cứu cục bộ.`);
        answerText = buildOfflineAnswer(q, citations);
        usedMode = 'offline';
      }
    } else {
      answerText = buildOfflineAnswer(q, citations);
      usedMode = 'offline';
    }

    const botMsg: ChatMessage = {
      id: `a-${Date.now()}`,
      role: 'assistant',
      content: answerText,
      citations,
      mode: usedMode,
      timestamp: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
    };

    setMessages((prev) => [...prev, botMsg]);
    setIsAnswering(false);
  };

  const handleSaveNote = (msg: ChatMessage) => {
    const note: SavedNote = {
      id: `note-${Date.now()}`,
      title: msg.citations?.[0]?.docName || 'Ghi chú tra cứu văn bản',
      content: msg.content,
      sources: msg.citations?.map((c) => `[${c.index}] ${c.docName} (Tr.${c.page})`) || [],
      createdAt: new Date().toLocaleString('vi-VN')
    };
    setSavedNotes((prev) => [note, ...prev]);
    setRightTab('notes');
    onTriggerToast?.('Đã lưu câu trả lời vào mục Ghi chú (Notebook Notes).');
  };

  const exportNotesMarkdown = () => {
    if (savedNotes.length === 0) return;
    const md = savedNotes
      .map(
        (n, i) =>
          `## ${i + 1}. ${n.title}\n*Thời gian: ${n.createdAt}*\n\n${n.content}\n\n**Nguồn:** ${n.sources.join('; ')}\n\n---`
      )
      .join('\n\n');
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ghi-chu-lam-nghiep-${new Date().toISOString().slice(0, 10)}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const buildStructuredReportText = (topic: string, cits: Citation[], baseAnswer?: string) => {
    const uniqueDocs = Array.from(new Set(cits.map((c) => `${c.docName} (${c.category})`)));
    const legalBasis = uniqueDocs.length
      ? uniqueDocs.map((d, i) => `${i + 1}. ${d}`).join('\n')
      : 'Bộ tài liệu văn bản hiệu lực chuyên ngành Lâm nghiệp.';

    const analysis =
      baseAnswer && baseAnswer.trim()
        ? baseAnswer
        : cits.length > 0
        ? cits
            .map(
              (c) =>
                `[${c.index}] Theo ${c.docName} (Trang ${c.page}${c.heading ? `, ${c.heading}` : ''}):\n${c.text}`
            )
            .join('\n\n')
        : 'Chưa có trích đoạn đối chiếu. Vui lòng nhập vấn đề cụ thể và bấm "Tổng hợp lại từ kho văn bản".';

    return `I. ĐẶT VẤN ĐỀ & PHẠM VI RÀ SOÁT\nBáo cáo tổng hợp, đối chiếu các quy định pháp luật và hướng dẫn kỹ thuật hiện hành liên quan đến vấn đề: "${topic}".\n\nII. CĂN CỨ PHÁP LÝ & TÀI LIỆU ĐỐI CHIẾU\n${legalBasis}\n\nIII. NỘI DUNG PHÂN TÍCH & QUY ĐỊNH CHI TIẾT\n${analysis}\n\nIV. KẾT LUẬN & KIẾN NGHỊ THỰC HIỆN\n1. Tuân thủ đúng trình tự, thẩm quyền và hồ sơ theo các văn bản hợp nhất, nghị định, thông tư đã trích dẫn ở Mục II và III.\n2. Rà soát đối chiếu thực địa bản đồ ranh giới 3 loại rừng và hồ sơ địa chính trước khi triển khai.`;
  };

  const openReportStudio = (topic?: string, msg?: ChatMessage) => {
    const lastUser = [...messages].reverse().find((m) => m.role === 'user');
    const lastBot = [...messages].reverse().find((m) => m.role === 'assistant');
    const chosenTopic = (topic || lastUser?.content || 'Quy định pháp luật Lâm nghiệp hiện hành').trim();
    const chosenCits = msg?.citations || lastBot?.citations || [];
    const chosenAnswer = msg?.content || lastBot?.content || '';

    setReportTopic(chosenTopic);
    setReportTitle(`BÁO CÁO CHUYÊN ĐỀ: ${chosenTopic.toUpperCase()}`);
    setReportCitations(chosenCits);
    setReportBody(buildStructuredReportText(chosenTopic, chosenCits, chosenAnswer));
    setShowReportModal(true);
  };

  const regenerateReportFromTopic = async () => {
    const topic = reportTopic.trim();
    if (!topic) return;
    setIsGeneratingReport(true);
    const { citations } = retrieveTopChunks(topic, 8);
    setReportCitations(citations);
    setReportTitle(`BÁO CÁO CHUYÊN ĐỀ: ${topic.toUpperCase()}`);

    if (geminiKey.trim() && citations.length > 0) {
      try {
        const contextText = citations
          .map(
            (c) =>
              `[${c.index}] ${c.docName} (Trang ${c.page}, ${c.heading || ''}):\n${c.text}`
          )
          .join('\n\n---\n\n');
        const prompt = `Hãy soạn một BÁO CÁO CHUYÊN ĐỀ HÀNH CHÍNH - KỸ THUẬT LÂM NGHIỆP chuyên nghiệp bằng tiếng Việt về vấn đề: "${topic}".\nBáo cáo gồm đúng 4 mục:\nI. ĐẶT VẤN ĐỀ & PHẠM VI RÀ SOÁT\nII. CĂN CỨ PHÁP LÝ & TÀI LIỆU ĐỐI CHIẾU\nIII. NỘI DUNG PHÂN TÍCH & QUY ĐỊNH CHI TIẾT (gắn trích dẫn [1], [2]...)\nIV. KẾT LUẬN & KIẾN NGHỊ THỰC HIỆN\n\nChỉ sử dụng thông tin có trong các nguồn sau:\n${contextText}`;
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(geminiKey.trim())}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [{ parts: [{ text: prompt }] }],
              generationConfig: { temperature: 0.2 }
            })
          }
        );
        const data = await res.json();
        const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (text) {
          setReportBody(text);
          setIsGeneratingReport(false);
          return;
        }
      } catch {
        // fallback below
      }
    }

    setReportBody(buildStructuredReportText(topic, citations));
    setIsGeneratingReport(false);
  };

  const buildReportHtml = () => {
    const today = new Date();
    const dateLine = `Ngày ${today.getDate()} tháng ${today.getMonth() + 1} năm ${today.getFullYear()}`;
    const escapeHtml = (s: string) =>
      s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

    const bodyHtml = escapeHtml(reportBody)
      .split('\n')
      .map((line) => {
        const t = line.trim();
        if (!t) return '<p style="margin:4pt 0;"></p>';
        if (/^(I|II|III|IV|V)\.\s+/.test(t)) {
          return `<h3 style="font-size:13pt;font-weight:bold;margin:12pt 0 6pt 0;color:#112A20;">${t}</h3>`;
        }
        return `<p style="margin:4pt 0;text-align:justify;line-height:1.5;">${t}</p>`;
      })
      .join('');

    const citRows = reportCitations
      .map(
        (c) =>
          `<tr>
            <td style="border:1px solid #cbd5e1;padding:6pt;text-align:center;font-weight:bold;">[${c.index}]</td>
            <td style="border:1px solid #cbd5e1;padding:6pt;">${escapeHtml(c.docName)}</td>
            <td style="border:1px solid #cbd5e1;padding:6pt;">${escapeHtml(c.category)}</td>
            <td style="border:1px solid #cbd5e1;padding:6pt;text-align:center;">Trang ${c.page}</td>
          </tr>`
      )
      .join('');

    return `<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" lang="vi">
<head>
<meta charset="utf-8" />
<title>${escapeHtml(reportTitle)}</title>
<style>
  @page { size: A4; margin: 20mm 20mm 20mm 25mm; }
  body { font-family: "Times New Roman", Times, serif; font-size: 13pt; color: #0f172a; margin: 0; padding: 16px; }
  table { border-collapse: collapse; width: 100%; font-size: 11.5pt; }
</style>
</head>
<body>
  <table style="width:100%;border:none;margin-bottom:14pt;">
    <tr>
      <td style="width:45%;text-align:center;vertical-align:top;">
        <div style="font-weight:bold;font-size:11.5pt;text-transform:uppercase;">${escapeHtml(reportOrg)}</div>
        <div style="width:80px;border-bottom:1px solid #000;margin:4pt auto;"></div>
      </td>
      <td style="width:55%;text-align:center;vertical-align:top;">
        <div style="font-weight:bold;font-size:11.5pt;">CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM</div>
        <div style="font-weight:bold;font-size:12pt;margin-top:2pt;">Độc lập - Tự do - Hạnh phúc</div>
        <div style="width:130px;border-bottom:1px solid #000;margin:4pt auto;"></div>
        <div style="font-style:italic;font-size:11.5pt;margin-top:4pt;">${dateLine}</div>
      </td>
    </tr>
  </table>

  <h1 style="text-align:center;font-size:15pt;font-weight:bold;margin:14pt 0 6pt 0;text-transform:uppercase;">${escapeHtml(reportTitle)}</h1>
  <p style="text-align:center;font-style:italic;font-size:12pt;margin:0 0 14pt 0;">(Tổng hợp từ Hệ thống Tra cứu Văn bản Hiệu lực Lâm nghiệp)</p>

  ${bodyHtml}

  ${
    citRows
      ? `<h3 style="font-size:13pt;font-weight:bold;margin:14pt 0 6pt 0;color:#112A20;">PHỤ LỤC: DANH MỤC TÀI LIỆU ĐỐI CHIẾU</h3>
         <table>
           <thead>
             <tr style="background:#f1f5f9;">
               <th style="border:1px solid #cbd5e1;padding:6pt;width:50px;">Ký hiệu</th>
               <th style="border:1px solid #cbd5e1;padding:6pt;">Tên văn bản / Tài liệu</th>
               <th style="border:1px solid #cbd5e1;padding:6pt;">Thư mục</th>
               <th style="border:1px solid #cbd5e1;padding:6pt;width:80px;">Vị trí</th>
             </tr>
           </thead>
           <tbody>${citRows}</tbody>
         </table>`
      : ''
  }
</body>
</html>`;
  };

  const exportReportWord = () => {
    const html = buildReportHtml();
    const blob = new Blob(['\ufeff', html], { type: 'application/msword;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bao-cao-lam-nghiep-${new Date().toISOString().slice(0, 10)}.doc`;
    a.click();
    URL.revokeObjectURL(url);
    onTriggerToast?.('Đã xuất file Word (.doc) thành công!');
  };

  const exportReportPDF = () => {
    const html = buildReportHtml();
    const win = window.open('', '_blank', 'width=900,height=750');
    if (!win) {
      onTriggerToast?.('Trình duyệt đang chặn cửa sổ bật lên (Popup). Vui lòng cho phép popup để xuất PDF.');
      return;
    }
    win.document.open();
    win.document.write(html);
    win.document.close();
    win.focus();
    setTimeout(() => {
      win.print();
    }, 350);
  };

  const saveGeminiKey = () => {
    const trimmed = tempKey.trim();
    setGeminiKey(trimmed);
    try {
      if (trimmed) localStorage.setItem('bvr_gemini_api_key', trimmed);
      else localStorage.removeItem('bvr_gemini_api_key');
    } catch {
      // ignore
    }
    setShowKeyModal(false);
    onTriggerToast?.(
      trimmed
        ? 'Đã lưu Gemini API Key. Notebook AI sẽ tổng hợp câu trả lời tự nhiên bằng Gemini.'
        : 'Đã xóa API Key. Notebook AI chuyển về chế độ tra cứu trích dẫn cục bộ.'
    );
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 text-center">
        <Loader2 className="w-10 h-10 text-emerald-700 animate-spin mx-auto mb-3" />
        <h3 className="text-lg font-bold text-slate-900">Đang nạp kho văn bản hiệu lực vào Notebook AI...</h3>
        <p className="text-sm text-slate-500 mt-1">Đang khởi tạo chỉ mục tìm kiếm từ bộ tài liệu Lâm nghiệp.</p>
      </div>
    );
  }

  if (loadError || !kb) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-14">
        <div className="bg-rose-50 border border-rose-200 rounded-2xl p-6 text-rose-900 flex items-start gap-3">
          <AlertCircle className="w-6 h-6 text-rose-600 shrink-0 mt-0.5" />
          <div>
            <h3 className="font-bold text-base">Không thể nạp dữ liệu Notebook AI</h3>
            <p className="text-sm mt-1">{loadError}</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6">
      {/* Header Tra cứu văn bản */}
      <div className="bg-gradient-to-r from-[#16654c] via-[#1b7a5c] to-[#24a77e] text-white rounded-3xl p-5 sm:p-6 mb-4 shadow-lg flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight">
            Tra Cứu Văn Bản Pháp Luật &amp; Lập Báo Cáo Chuyên Đề Lâm Nghiệp
          </h1>
        </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              onClick={() => openReportStudio()}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold bg-white text-[#16654c] hover:bg-amber-300 shadow-md transition"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-[#24a77e]" />
              Trình bày Báo cáo (Word / PDF)
            </button>
            <button
              onClick={() => {
                setTempKey(geminiKey);
                setShowKeyModal(true);
              }}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold border transition ${
                geminiKey
                  ? 'bg-amber-400 text-slate-950 border-amber-300 hover:bg-amber-300'
                  : 'bg-black/20 text-white border-white/30 hover:bg-black/30'
              }`}
            >
              <Key className="w-3.5 h-3.5" />
              {geminiKey ? 'Gemini AI: Đang bật' : 'Gắn Gemini API Key (Tùy chọn)'}
            </button>
          </div>
      </div>

      {/* Hướng dẫn 3 bước sử dụng nhanh */}
      <div className="grid sm:grid-cols-3 gap-3 mb-4 text-xs">
        <div className="bg-white border border-slate-200 rounded-2xl p-3 flex items-center gap-3 shadow-sm">
          <span className="w-7 h-7 rounded-full bg-[#24a77e] text-white font-extrabold flex items-center justify-center shrink-0">1</span>
          <div>
            <div className="font-bold text-slate-900">Chọn nhóm văn bản hiệu lực</div>
            <div className="text-slate-500">Lọc theo thư mục hoặc chọn tất cả {kb.stats.withText} file bên trái</div>
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-3 flex items-center gap-3 shadow-sm">
          <span className="w-7 h-7 rounded-full bg-[#24a77e] text-white font-extrabold flex items-center justify-center shrink-0">2</span>
          <div>
            <div className="font-bold text-slate-900">Đặt câu hỏi hoặc chọn vấn đề</div>
            <div className="text-slate-500">Hệ thống trích đúng Điều, Khoản, Trang văn bản</div>
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-3 flex items-center gap-3 shadow-sm">
          <span className="w-7 h-7 rounded-full bg-[#24a77e] text-white font-extrabold flex items-center justify-center shrink-0">3</span>
          <div>
            <div className="font-bold text-slate-900">Xem gốc &amp; Xuất Word / PDF</div>
            <div className="text-slate-500">Bấm [1], [2] để đối chiếu và xuất báo cáo chuẩn A4</div>
          </div>
        </div>
      </div>

      {/* 3-Column NotebookLM Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* CỘT TRÁI: NGUỒN TÀI LIỆU (SOURCES) */}
        <aside className="lg:col-span-3 bg-white rounded-2xl border border-slate-200 shadow-sm flex flex-col h-[540px] lg:h-[720px] overflow-hidden">
          <div className="p-4 border-b border-slate-100 space-y-3 bg-slate-50/70">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                <FolderOpen className="w-4 h-4 text-emerald-700" />
                Nguồn tài liệu ({filteredDocs.length})
              </h2>
              <div className="flex items-center gap-1.5 text-[11px]">
                <button
                  onClick={selectAllVisible}
                  className="text-emerald-700 hover:underline font-semibold"
                >
                  Chọn hết
                </button>
                <span className="text-slate-300">|</span>
                <button
                  onClick={deselectAllVisible}
                  className="text-slate-500 hover:underline font-medium"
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
                placeholder="Tìm tên văn bản..."
                className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>

            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600"
            >
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat === 'Tất cả' ? 'Tất cả nhóm văn bản hiệu lực' : cat}
                </option>
              ))}
            </select>
          </div>

          <div className="flex-1 overflow-y-auto p-2 space-y-1">
            {filteredDocs.map((doc) => {
              const checked = selectedDocIds.has(doc.id);
              const isInspecting = inspectDocId === doc.id;
              return (
                <div
                  key={doc.id}
                  className={`group flex items-start gap-2 p-2.5 rounded-xl border text-xs transition cursor-pointer ${
                    isInspecting
                      ? 'bg-emerald-50 border-emerald-300'
                      : 'bg-white border-transparent hover:bg-slate-50 hover:border-slate-200'
                  }`}
                >
                  <button
                    type="button"
                    disabled={!doc.hasText}
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleDoc(doc.id);
                    }}
                    className={`mt-0.5 shrink-0 ${
                      doc.hasText ? 'text-emerald-700 hover:text-emerald-900' : 'text-slate-300 cursor-not-allowed'
                    }`}
                    title={doc.hasText ? 'Bật/tắt nguồn này khi hỏi AI' : 'Bản scan không có text'}
                  >
                    {checked ? <CheckSquare className="w-4 h-4" /> : <Square className="w-4 h-4" />}
                  </button>

                  <div
                    className="flex-1 min-w-0"
                    onClick={() => {
                      setInspectDocId(doc.id);
                      setInspectChunkIdx(0);
                      setRightTab('source');
                    }}
                  >
                    <div className="font-semibold text-slate-800 line-clamp-2 leading-snug group-hover:text-emerald-800">
                      {doc.name}
                    </div>
                    <div className="flex items-center gap-1.5 mt-1 text-[10px] text-slate-500">
                      <span
                        className={`px-1.5 py-0.5 rounded font-bold ${
                          doc.ext === 'PDF'
                            ? 'bg-rose-50 text-rose-700'
                            : 'bg-sky-50 text-sky-700'
                        }`}
                      >
                        {doc.ext}
                      </span>
                      <span className="truncate">{doc.category}</span>
                      {doc.hasText ? (
                        <span className="ml-auto shrink-0 text-emerald-700 font-medium">
                          {doc.totalChunks} đoạn
                        </span>
                      ) : (
                        <span className="ml-auto shrink-0 text-amber-600 font-medium">Scan</span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </aside>

        {/* CỘT GIỮA: TRA CỨU NHANH ĐIỀU KHOẢN & TƯ VẤN PHÁP LÝ */}
        <section className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 shadow-sm flex flex-col h-[620px] lg:h-[720px] overflow-hidden">
          <div className="px-3.5 py-2.5 border-b border-slate-100 bg-slate-50/70 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1 bg-slate-200/70 p-1 rounded-xl">
              <button
                type="button"
                onClick={() => setCenterMode('search')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition ${
                  centerMode === 'search'
                    ? 'bg-white text-[#16654c] shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Search className="w-3.5 h-3.5" />
                Tra cứu Điều khoản
              </button>
              <button
                type="button"
                onClick={() => setCenterMode('consult')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition ${
                  centerMode === 'consult'
                    ? 'bg-white text-[#16654c] shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <LegalSealIcon className="w-3.5 h-3.5" />
                Tư vấn &amp; Hướng dẫn
              </button>
            </div>
            {centerMode === 'consult' && messages.length > 0 && (
              <button
                onClick={() => setMessages([])}
                className="text-xs text-slate-500 hover:text-rose-600 flex items-center gap-1"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Làm mới
              </button>
            )}
          </div>

          {centerMode === 'search' ? (
            <div className="flex-1 flex flex-col overflow-hidden">
              <div className="p-3.5 border-b border-slate-100 space-y-2.5 bg-white">
                <div className="relative">
                  <Search className="w-4 h-4 text-[#24a77e] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={clauseSearch}
                    onChange={(e) => setClauseSearch(e.target.value)}
                    placeholder="Nhập từ khóa, số điều, số văn bản (VD: Điều 14, trồng rừng thay thế, TT 24)..."
                    className="w-full pl-10 pr-8 py-2.5 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#24a77e] focus:bg-white"
                  />
                  {clauseSearch && (
                    <button
                      type="button"
                      onClick={() => setClauseSearch('')}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                  <span className="font-bold text-slate-500">Chuyên đề:</span>
                  {[
                    'chuyển mục đích sử dụng rừng',
                    'trồng rừng thay thế',
                    'giao rừng',
                    'kiểm kê rừng',
                    'dịch vụ môi trường rừng',
                    'hồ sơ lâm sản',
                    'PCCCR'
                  ].map((topic) => (
                    <button
                      key={topic}
                      type="button"
                      onClick={() => setClauseSearch(topic)}
                      className="px-2 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-[#16654c] border border-emerald-200 font-semibold transition"
                    >
                      {topic}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-3.5 space-y-2.5">
                {!clauseSearch.trim() ? (
                  <div className="py-6 text-center space-y-3">
                    <div className="w-12 h-12 rounded-xl bg-emerald-50 border border-emerald-200 text-[#16654c] flex items-center justify-center mx-auto shadow-sm">
                      <NavLegalIcon className="w-6 h-6" />
                    </div>
                    <h3 className="font-bold text-slate-900 text-sm sm:text-base">
                      Tra cứu nhanh toàn văn {kb.stats.withText} văn bản Lâm nghiệp
                    </h3>
                    <p className="text-xs text-slate-500 max-w-sm mx-auto leading-relaxed">
                      Gõ trực tiếp tên điều khoản, số hiệu văn bản hoặc bấm chọn một chuyên đề nghiệp vụ ở trên để đối chiếu ngay nội dung gốc và chuyển sang Tư vấn thực hiện.
                    </p>
                  </div>
                ) : instantClauseMatches.length === 0 ? (
                  <div className="py-8 text-center space-y-2">
                    <AlertCircle className="w-8 h-8 text-amber-500 mx-auto" />
                    <div className="text-sm font-bold text-slate-800">
                      Không tìm thấy điều khoản khớp "{clauseSearch}"
                    </div>
                    <p className="text-xs text-slate-500">
                      Thử dùng từ khóa ngắn hơn hoặc kiểm tra lại bộ lọc văn bản ở cột bên trái.
                    </p>
                  </div>
                ) : (
                  <>
                    <div className="flex items-center justify-between text-[11px] text-slate-500 px-1">
                      <span>
                        Tìm thấy <strong>{instantClauseMatches.length}</strong> đoạn liên quan nhất
                      </span>
                      <button
                        type="button"
                        onClick={() => handleAsk(`Hướng dẫn thực hiện và căn cứ pháp lý về: ${clauseSearch}`)}
                        className="text-[#16654c] font-bold hover:underline flex items-center gap-1"
                      >
                        <LegalSealIcon className="w-3.5 h-3.5" />
                        Tổng hợp tư vấn chuyên gia →
                      </button>
                    </div>
                    {instantClauseMatches.map((m) => (
                      <div
                        key={`${m.docId}-${m.chunkIdx}`}
                        onClick={() => {
                          setInspectDocId(m.docId);
                          setInspectChunkIdx(m.chunkIdx);
                          setLastTokens(tokenizeQuery(clauseSearch));
                          setRightTab('source');
                        }}
                        className="p-3 rounded-xl border border-slate-200 hover:border-[#24a77e] bg-slate-50/70 hover:bg-emerald-50/40 cursor-pointer transition space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          <span className="font-bold text-[#16654c] truncate">
                            {m.docName}
                          </span>
                          <span className="px-2 py-0.5 rounded bg-white border border-slate-200 text-slate-600 font-semibold shrink-0">
                            Trang {m.page}
                          </span>
                        </div>
                        {m.heading && (
                          <div className="text-[11px] font-semibold text-amber-800 bg-amber-50 px-2 py-0.5 rounded inline-block">
                            {m.heading}
                          </div>
                        )}
                        <p className="text-xs text-slate-700 line-clamp-3 leading-relaxed">
                          {highlightKeywords(m.text, tokenizeQuery(clauseSearch))}
                        </p>
                      </div>
                    ))}
                  </>
                )}
              </div>
            </div>
          ) : (
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {messages.length === 0 ? (
              <div className="py-6 space-y-5">
                <div className="text-center max-w-md mx-auto">
                  <div className="w-12 h-12 rounded-xl bg-emerald-50 border border-emerald-200 text-[#16654c] flex items-center justify-center mx-auto mb-3 shadow-sm">
                    <NavLegalIcon className="w-6 h-6" />
                  </div>
                  <h3 className="font-bold text-slate-900 text-base">
                    Tra cứu Luật, VBHN, Nghị định, Thông tư &amp; Phụ lục Lâm nghiệp
                  </h3>
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                    Đặt câu hỏi về thủ tục, điều kiện, hồ sơ, thẩm quyền hoặc định mức. Hệ thống sẽ tư vấn, tổng hợp hướng dẫn thực hiện từng bước và đối chiếu điều khoản gốc bên phải.
                  </p>
                </div>

                <div className="space-y-2">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 px-1">
                    Câu hỏi gợi ý
                  </div>
                  {QUICK_PROMPTS.map((qp) => (
                    <button
                      key={qp}
                      onClick={() => handleAsk(qp)}
                      className="w-full text-left px-3.5 py-2.5 rounded-xl bg-stone-50 hover:bg-emerald-50 border border-slate-200 hover:border-emerald-300 text-xs font-medium text-slate-700 hover:text-emerald-900 transition flex items-center justify-between gap-2"
                    >
                      <span>{qp}</span>
                      <ChevronRight className="w-4 h-4 shrink-0 text-emerald-600" />
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((m) => (
                <div
                  key={m.id}
                  className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[95%] rounded-2xl px-4 py-3 text-xs sm:text-sm leading-relaxed ${
                      m.role === 'user'
                        ? 'bg-emerald-800 text-white rounded-br-sm'
                        : 'bg-stone-50 border border-slate-200 text-slate-800 rounded-bl-sm'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3 mb-1.5 text-[10px] opacity-75">
                      <span className="font-bold flex items-center gap-1">
                        {m.role === 'user' ? (
                          <>
                            <User className="w-3 h-3" /> Bạn
                          </>
                        ) : (
                          <>
                            <LegalSealIcon className="w-3.5 h-3.5 text-emerald-700" />
                            Tư vấn Pháp quy ({m.mode === 'gemini' ? 'Gemini tổng hợp' : 'Trích xuất cục bộ'})
                          </>
                        )}
                      </span>
                      <span>{m.timestamp}</span>
                    </div>

                    <div className="whitespace-pre-line">{m.content}</div>

                    {/* Thẻ trích dẫn bấm để nhảy tới đúng trang bên phải */}
                    {m.citations && m.citations.length > 0 && (
                      <div className="mt-3 pt-2.5 border-t border-slate-200/80 space-y-1.5">
                        <div className="text-[11px] font-bold text-slate-500 flex items-center gap-1">
                          <Quote className="w-3 h-3" />
                          Nguồn trích dẫn (bấm để xem chi tiết):
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {m.citations.map((c) => (
                            <button
                              key={`${m.id}-cit-${c.index}`}
                              onClick={() => {
                                setInspectDocId(c.docId);
                                setInspectChunkIdx(c.chunkIdx);
                                setRightTab('source');
                              }}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white hover:bg-emerald-100 border border-emerald-200 text-[11px] font-semibold text-emerald-900 transition text-left"
                            >
                              <span className="w-4 h-4 rounded-full bg-emerald-700 text-white text-[10px] flex items-center justify-center shrink-0">
                                {c.index}
                              </span>
                              <span className="truncate max-w-[180px]">{c.docName}</span>
                              <span className="text-slate-400 shrink-0">Tr.{c.page}</span>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {m.role === 'assistant' && (
                      <div className="mt-2.5 flex flex-wrap items-center justify-end gap-3">
                        <button
                          onClick={() => openReportStudio(undefined, m)}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 hover:text-amber-900"
                        >
                          <FileDown className="w-3.5 h-3.5" />
                          Xuất báo cáo Word / PDF
                        </button>
                        <button
                          onClick={() => handleSaveNote(m)}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 hover:text-emerald-900"
                        >
                          <Bookmark className="w-3.5 h-3.5" />
                          Lưu vào Ghi chú
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}

            {isAnswering && (
              <div className="flex items-center gap-2 text-xs text-slate-500 bg-stone-50 border border-slate-200 rounded-xl px-3.5 py-2.5 w-fit">
                <Loader2 className="w-4 h-4 animate-spin text-emerald-700" />
                Đang đối chiếu {selectedDocIds.size} văn bản và tổng hợp trích dẫn...
              </div>
            )}
            <div ref={chatEndRef} />
          </div>
          )}

          {/* Thanh nhập câu hỏi */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleAsk();
            }}
            className="p-3 border-t border-slate-100 bg-white"
          >
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={queryInput}
                onChange={(e) => setQueryInput(e.target.value)}
                placeholder="Đặt câu hỏi nghiệp vụ, thủ tục, định mức lâm nghiệp..."
                className="flex-1 px-3.5 py-2.5 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
              <button
                type="submit"
                disabled={isAnswering || !queryInput.trim()}
                className="px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:bg-slate-300 text-white font-semibold text-xs sm:text-sm flex items-center gap-1.5 transition shrink-0"
              >
                <Send className="w-4 h-4" />
                Tư vấn
              </button>
            </div>
          </form>
        </section>

        {/* CỘT PHẢI: TRÌNH XEM VĂN BẢN GỐC & GHI CHÚ (STUDIO / SOURCE VIEWER) */}
        <aside className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 shadow-sm flex flex-col h-[540px] lg:h-[720px] overflow-hidden">
          <div className="px-3 pt-3 border-b border-slate-100 bg-slate-50/70 flex items-center gap-2">
            <button
              onClick={() => setRightTab('source')}
              className={`px-3 py-2 text-xs font-bold rounded-t-xl border-b-2 transition flex items-center gap-1.5 ${
                rightTab === 'source'
                  ? 'border-emerald-700 text-emerald-900 bg-white'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              Xem văn bản gốc
            </button>
            <button
              onClick={() => setRightTab('notes')}
              className={`px-3 py-2 text-xs font-bold rounded-t-xl border-b-2 transition flex items-center gap-1.5 ${
                rightTab === 'notes'
                  ? 'border-emerald-700 text-emerald-900 bg-white'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <Bookmark className="w-3.5 h-3.5" />
              Ghi chú ({savedNotes.length})
            </button>
          </div>

          {rightTab === 'source' ? (
            inspectedDoc ? (
              <div className="flex-1 flex flex-col overflow-hidden">
                <div className="p-3.5 border-b border-slate-100 bg-emerald-50/40">
                  <div className="text-[11px] font-semibold text-emerald-700 flex items-center gap-1">
                    <Layers className="w-3.5 h-3.5" />
                    {inspectedDoc.category}
                  </div>
                  <h3 className="font-bold text-slate-900 text-sm mt-0.5 leading-snug">
                    {inspectedDoc.name}
                  </h3>
                  {inspectedDoc.hasText && (
                    <div className="flex items-center justify-between mt-2 text-[11px] text-slate-500">
                      <span>
                        Đoạn {inspectChunkIdx + 1} / {inspectedDoc.chunks.length} (Trang{' '}
                        {inspectedDoc.chunks[inspectChunkIdx]?.page || 1})
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          disabled={inspectChunkIdx <= 0}
                          onClick={() => setInspectChunkIdx((i) => Math.max(0, i - 1))}
                          className="px-2 py-0.5 rounded bg-white border border-slate-200 disabled:opacity-40 hover:bg-slate-50"
                        >
                          Trước
                        </button>
                        <button
                          disabled={inspectChunkIdx >= inspectedDoc.chunks.length - 1}
                          onClick={() =>
                            setInspectChunkIdx((i) =>
                              Math.min(inspectedDoc.chunks.length - 1, i + 1)
                            )
                          }
                          className="px-2 py-0.5 rounded bg-white border border-slate-200 disabled:opacity-40 hover:bg-slate-50"
                        >
                          Sau
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex-1 overflow-y-auto p-4 space-y-3">
                  {!inspectedDoc.hasText ? (
                    <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-xs text-amber-900">
                      <strong>Thông báo:</strong> {inspectedDoc.note}
                    </div>
                  ) : (
                    inspectedDoc.chunks.map((ch, idx) => {
                      const isCurrent = idx === inspectChunkIdx;
                      return (
                        <div
                          key={idx}
                          onClick={() => setInspectChunkIdx(idx)}
                          className={`p-3 rounded-xl border text-xs leading-relaxed transition cursor-pointer ${
                            isCurrent
                              ? 'bg-amber-50/70 border-amber-300 shadow-sm'
                              : 'bg-white border-slate-100 hover:border-slate-200'
                          }`}
                        >
                          <div className="flex items-center justify-between text-[10px] font-bold text-slate-400 mb-1">
                            <span>
                              Trang {ch.page}
                              {ch.heading ? ` • ${ch.heading}` : ''}
                            </span>
                            <span>#{idx + 1}</span>
                          </div>
                          <div className="whitespace-pre-line text-slate-700">
                            {isCurrent ? highlightKeywords(ch.text, lastTokens) : ch.text}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            ) : (
              <div className="flex-1 flex items-center justify-center p-6 text-xs text-slate-400 text-center">
                Chọn một tài liệu bên trái hoặc bấm vào trích dẫn [1], [2]... để xem nội dung gốc.
              </div>
            )
          ) : (
            <div className="flex-1 flex flex-col overflow-hidden">
              <div className="p-3 border-b border-slate-100 flex items-center justify-between">
                <span className="text-xs text-slate-600 font-medium">
                  Các đoạn tổng hợp đã lưu ({savedNotes.length})
                </span>
                {savedNotes.length > 0 && (
                  <button
                    onClick={exportNotesMarkdown}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:text-emerald-900"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Xuất .MD
                  </button>
                )}
              </div>
              <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
                {savedNotes.length === 0 ? (
                  <div className="text-center py-12 text-xs text-slate-400">
                    Chưa có ghi chú nào. Bấm <strong>"Lưu vào Ghi chú"</strong> ở câu trả lời AI để lưu lại.
                  </div>
                ) : (
                  savedNotes.map((n) => (
                    <div
                      key={n.id}
                      className="p-3 rounded-xl bg-stone-50 border border-slate-200 text-xs space-y-1.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="font-bold text-slate-900">{n.title}</div>
                        <button
                          onClick={() =>
                            setSavedNotes((prev) => prev.filter((item) => item.id !== n.id))
                          }
                          className="text-slate-400 hover:text-rose-600"
                          title="Xóa ghi chú"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <div className="text-[10px] text-slate-400">{n.createdAt}</div>
                      <div className="text-slate-700 whitespace-pre-line line-clamp-6">
                        {n.content}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </aside>
      </div>

      {/* Modal Trình bày Báo cáo Chuyên nghiệp (Xuất Word / PDF) */}
      {showReportModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-4xl w-full max-h-[92vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 bg-gradient-to-r from-[#112A20] to-emerald-800 text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <FileSpreadsheet className="w-5 h-5 text-amber-300" />
                <div>
                  <h3 className="font-bold text-base">Trình bày Báo cáo Chuyên đề Lâm nghiệp</h3>
                  <p className="text-[11px] text-emerald-100">
                    Chuẩn thể thức văn bản hành chính • Xuất trực tiếp ra file Word (.doc) hoặc PDF (A4)
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowReportModal(false)}
                className="p-1.5 rounded-xl hover:bg-white/10 text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Tên cơ quan / Đơn vị ban hành
                  </label>
                  <input
                    type="text"
                    value={reportOrg}
                    onChange={(e) => setReportOrg(e.target.value)}
                    className="w-full px-3 py-2 text-xs sm:text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Vấn đề cần tổng hợp báo cáo
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={reportTopic}
                      onChange={(e) => setReportTopic(e.target.value)}
                      placeholder="VD: Chuyển mục đích sử dụng rừng sang mục đích khác"
                      className="flex-1 px-3 py-2 text-xs sm:text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600"
                    />
                    <button
                      type="button"
                      onClick={regenerateReportFromTopic}
                      disabled={isGeneratingReport || !reportTopic.trim()}
                      className="px-3 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:bg-slate-300 text-white text-xs font-semibold shrink-0 flex items-center gap-1"
                    >
                      {isGeneratingReport ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <LegalSealIcon className="w-3.5 h-3.5" />
                      )}
                      Tổng hợp lại
                    </button>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Tiêu đề báo cáo
                </label>
                <input
                  type="text"
                  value={reportTitle}
                  onChange={(e) => setReportTitle(e.target.value)}
                  className="w-full px-3 py-2 text-xs sm:text-sm font-bold border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-bold text-slate-700">
                    Nội dung báo cáo (có thể chỉnh sửa trực tiếp trước khi xuất)
                  </label>
                  <span className="text-[11px] text-slate-500">
                    Đính kèm bảng {reportCitations.length} văn bản đối chiếu
                  </span>
                </div>
                <textarea
                  rows={12}
                  value={reportBody}
                  onChange={(e) => setReportBody(e.target.value)}
                  className="w-full px-4 py-3 text-xs sm:text-sm leading-relaxed font-serif border border-slate-300 rounded-2xl bg-stone-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>
            </div>

            <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <button
                onClick={() => setShowReportModal(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-200 rounded-xl"
              >
                Đóng
              </button>
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  onClick={exportReportWord}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-sky-700 hover:bg-sky-800 text-white text-xs sm:text-sm font-bold shadow-sm transition"
                >
                  <FileDown className="w-4 h-4" />
                  Xuất file Word (.doc)
                </button>
                <button
                  onClick={exportReportPDF}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-rose-700 hover:bg-rose-800 text-white text-xs sm:text-sm font-bold shadow-sm transition"
                >
                  <Printer className="w-4 h-4" />
                  Xuất file PDF (In A4)
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal cấu hình Gemini API Key (tùy chọn) */}
      {showKeyModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
                <Key className="w-4 h-4 text-emerald-700" />
                Cấu hình Gemini API Key (Tùy chọn)
              </h3>
              <button
                onClick={() => setShowKeyModal(false)}
                className="p-1 rounded-lg hover:bg-slate-100 text-slate-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Không cần API Key, Notebook AI vẫn tự động tra cứu và trích dẫn đúng điều khoản trong{' '}
              <strong>{kb.stats.withText}</strong> văn bản. Nếu muốn AI tổng hợp câu trả lời mạch lạc hơn bằng{' '}
              <strong>Gemini 2.5 Flash</strong>, bạn có thể nhập API Key (chỉ lưu trong trình duyệt của bạn).
            </p>
            <input
              type="password"
              value={tempKey}
              onChange={(e) => setTempKey(e.target.value)}
              placeholder="AIzaSy..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
            <div className="flex items-center justify-end gap-2">
              <button
                onClick={() => {
                  setTempKey('');
                }}
                className="px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
              >
                Xóa Key
              </button>
              <button
                onClick={saveGeminiKey}
                className="px-4 py-2 text-xs font-semibold bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl"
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
