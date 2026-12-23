import React, { useState, useRef, useEffect } from 'react';
import {
  X,
  Film,
  Sparkles,
  Key,
  ExternalLink,
  Copy,
  Check,
  Loader2,
  Play,
  Square,
  Download,
  Upload,
  Volume2,
  VolumeX,
  ChevronDown,
  ChevronUp,
  Clapperboard,
  AlertTriangle,
  CheckCircle2,
  Wand2,
  Image as ImageIcon,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  RefreshCw,
  Settings2,
  Lightbulb
} from 'lucide-react';

export interface ScriptConcept {
  id: string;
  title: string;
  angle: string;
  tone: string;
  structure: string;
  hook: string;
  visualMood: string;
  suggestedScenes: number;
}

export interface VideoScene {
  id: string;
  title: string;
  durationSec: number;
  narration: string;
  subtitle: string;
  legalBadge: string;
  imagePrompt: string;
  veoPrompt: string;
  ambientAudio: string;
  cameraMotion: 'zoom-in' | 'zoom-out' | 'pan-left' | 'pan-right' | 'static';
  generatedImageUrl?: string;
  imageStatus?: 'idle' | 'generating' | 'done' | 'error';
  imageError?: string;
  customMediaUrl?: string;
  customMediaType?: 'image' | 'video';
  veoStatus?: 'idle' | 'generating' | 'done' | 'error';
  veoError?: string;
  veoVideoUrl?: string;
}

interface GeminiVideoStudioProps {
  isOpen: boolean;
  onClose: () => void;
  initialTopic: string;
  initialSourceText: string;
  initialLegalCode?: string;
  geminiKey: string;
  onOpenKeyModal: () => void;
  onTriggerToast?: (msg: string) => void;
}

const VEO_MODELS = [
  { id: 'veo-3.1-generate-preview', label: 'Veo 3.1 Preview (Mới nhất, có âm thanh)' },
  { id: 'veo-3.0-generate-001', label: 'Veo 3.0 (Chất lượng điện ảnh)' },
  { id: 'veo-2.0-generate-001', label: 'Veo 2.0 (Ổn định)' }
];

const IMAGE_MODELS = [
  { id: 'gemini-2.5-flash-image', label: 'Gemini 2.5 Flash Image (Tạo ảnh gốc mới)' },
  { id: 'gemini-2.0-flash-exp-image-generation', label: 'Gemini 2.0 Flash Image (Dự phòng)' }
];

const COLOR_GRADES: Record<string, { label: string; overlay: string }> = {
  natural: { label: 'Tự nhiên', overlay: 'rgba(0,0,0,0)' },
  cinematic: { label: 'Ấm điện ảnh', overlay: 'rgba(180,100,20,0.09)' },
  forest: { label: 'Xanh rừng sâu', overlay: 'rgba(10,70,50,0.14)' },
  crisp: { label: 'Tài liệu sắc nét', overlay: 'rgba(15,40,70,0.08)' }
};

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = w;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function getDimensions(ratio: '16:9' | '9:16' | '1:1' | '4:3'): { w: number; h: number } {
  if (ratio === '9:16') return { w: 720, h: 1280 };
  if (ratio === '1:1') return { w: 1080, h: 1080 };
  if (ratio === '4:3') return { w: 1024, h: 768 };
  return { w: 1280, h: 720 };
}

function extractJsonArray<T>(raw: string): T[] | null {
  const cleaned = raw.replace(/```json|```/gi, '').trim();
  const match = cleaned.match(/\[[\s\S]*\]/);
  if (!match) return null;
  try {
    const parsed = JSON.parse(match[0]);
    return Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export default function GeminiVideoStudio({
  isOpen,
  onClose,
  initialTopic,
  initialSourceText,
  initialLegalCode,
  geminiKey,
  onOpenKeyModal,
  onTriggerToast
}: GeminiVideoStudioProps) {
  // Đầu vào linh động
  const [topic, setTopic] = useState(initialTopic || '');
  const [sourceText, setSourceText] = useState(initialSourceText || '');
  const [customDirection, setCustomDirection] = useState('');
  const [aspectRatio, setAspectRatio] = useState<'16:9' | '9:16' | '1:1' | '4:3'>('16:9');
  const [desiredScenes, setDesiredScenes] = useState<'auto' | number>('auto');
  const [imageModel, setImageModel] = useState(IMAGE_MODELS[0].id);
  const [veoModel, setVeoModel] = useState(VEO_MODELS[0].id);

  // Bước 1: Gợi ý các hướng kịch bản hoàn toàn mới theo Gemini
  const [concepts, setConcepts] = useState<ScriptConcept[]>([]);
  const [selectedConceptId, setSelectedConceptId] = useState<string | null>(null);
  const [conceptThought, setConceptThought] = useState('');
  const [isSuggesting, setIsSuggesting] = useState(false);

  // Bước 2: Storyboard động (chỉnh sửa/thêm/xóa/đảo thứ tự tự do)
  const [scenes, setScenes] = useState<VideoScene[]>([]);
  const [directorThought, setDirectorThought] = useState('');
  const [showThought, setShowThought] = useState(true);
  const [isScripting, setIsScripting] = useState(false);
  const [isAddingAiScene, setIsAddingAiScene] = useState(false);
  const [isBatchGeneratingImages, setIsBatchGeneratingImages] = useState(false);

  // Bước 4: Tùy biến linh động Intro / Outro / Branding / Màu sắc / Phụ đề
  const [showExportSettings, setShowExportSettings] = useState(false);
  const [includeIntro, setIncludeIntro] = useState(true);
  const [introBrand, setIntroBrand] = useState('THÔNG TIN LÂM NGHIỆP - GIS.VN');
  const [introTitle, setIntroTitle] = useState(initialTopic || '');
  const [introSubtitle, setIntroSubtitle] = useState(initialLegalCode || '');
  const [includeOutro, setIncludeOutro] = useState(true);
  const [outroTitle, setOutroTitle] = useState('Tra cứu văn bản · Định mức · Bảo vệ rừng');
  const [outroSubtitle, setOutroSubtitle] = useState('Nguồn pháp lý: mae.gov.vn · lamnghiep.gis.vn');
  const [watermarkText, setWatermarkText] = useState('lamnghiep.gis.vn');
  const [showSubtitles, setShowSubtitles] = useState(true);
  const [showLegalBadge, setShowLegalBadge] = useState(true);
  const [colorGrade, setColorGrade] = useState<string>('natural');

  // Xuất video & trạng thái UI
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [isAssembling, setIsAssembling] = useState(false);
  const [assembleProgress, setAssembleProgress] = useState(0);
  const [assembledVideoUrl, setAssembledVideoUrl] = useState<string | null>(null);
  const [isSpeakingNarr, setIsSpeakingNarr] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      setTopic(initialTopic || '');
      setSourceText(initialSourceText || '');
      setIntroTitle(initialTopic || '');
      setIntroSubtitle(initialLegalCode || '');
      setAssembledVideoUrl(null);
      setConcepts([]);
      setSelectedConceptId(null);
      setScenes([]);
      setConceptThought('');
      setDirectorThought('');
    }
  }, [isOpen, initialTopic, initialSourceText, initialLegalCode]);

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  if (!isOpen) return null;

  const copyText = (text: string, id: string, msg = 'Đã sao chép!') => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedId(id);
    onTriggerToast?.(msg);
    setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
  };

  // Helper gọi Gemini 2.5 Flash có Thinking thật
  const callGeminiThinking = async (prompt: string, temperature = 0.7) => {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
        geminiKey.trim()
      )}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            temperature,
            thinkingConfig: { includeThoughts: true, thinkingBudget: 2048 }
          }
        })
      }
    );
    if (!res.ok) {
      const txt = await res.text().catch(() => '');
      throw new Error(`HTTP ${res.status}${txt ? `: ${txt.slice(0, 120)}` : ''}`);
    }
    const data = await res.json();
    const parts: { text?: string; thought?: boolean }[] =
      data?.candidates?.[0]?.content?.parts || [];
    const thought = parts
      .filter((p) => p.thought && p.text)
      .map((p) => p.text)
      .join('\n')
      .trim();
    const text = parts
      .filter((p) => !p.thought && p.text)
      .map((p) => p.text)
      .join('\n')
      .trim();
    return { thought, text };
  };

  // BƯỚC 1: Gemini tự nghĩ & đề xuất 4 hướng kịch bản HOÀN TOÀN KHÁC NHAU (không rập khuôn)
  const suggestConcepts = async () => {
    if (!geminiKey.trim()) {
      onOpenKeyModal();
      onTriggerToast?.('Hãy gắn Gemini API Key để Gemini tự sáng tạo các hướng kịch bản mới.');
      return;
    }
    if (!topic.trim() && !sourceText.trim()) {
      onTriggerToast?.('Vui lòng nhập chủ đề hoặc nội dung nguồn trước.');
      return;
    }

    setIsSuggesting(true);
    setConceptThought('');
    setConcepts([]);
    setSelectedConceptId(null);

    try {
      const prompt = `Bạn là Giám đốc sáng tạo & Đạo diễn video chuyên ngành Lâm nghiệp, Thiên nhiên và Pháp luật Việt Nam.
Hãy tự suy nghĩ sáng tạo và đề xuất 4 HƯỚNG KỊCH BẢN VIDEO HOÀN TOÀN KHÁC NHAU (không đi theo 1 công thức cố định nào — mỗi hướng phải khác hẳn nhau về góc nhìn, giọng điệu, cấu trúc kể chuyện, nhịp dựng và phong cách hình ảnh!).

CHỦ ĐỀ: ${topic || '(Rút ra từ nội dung nguồn)'}
CĂN CỨ THAM CHIẾU: ${initialLegalCode || 'Tự do theo nội dung'}
NỘI DUNG NGUỒN:
${sourceText.slice(0, 4000) || '(Không có tài liệu đính kèm)'}
${customDirection.trim() ? `MONG MUỐN THÊM CỦA NGƯỜI DÙNG: ${customDirection.trim()}` : ''}

YÊU CẦU:
- Trả về DUY NHẤT một mảng JSON hợp lệ gồm 4 phần tử (không viết thêm chữ ngoài JSON).
- Mỗi phần tử có:
  {
    "title": "Tên ý tưởng kịch bản sáng tạo, cuốn hút (tiếng Việt)",
    "angle": "Góc tiếp cận độc đáo (VD: kể chuyện một ngày của kiểm lâm, hỏi-đáp nhanh xóa hiểu lầm, so sánh trước/sau, phóng sự điều tra, ẩn dụ thiên nhiên...)",
    "tone": "Giọng điệu (ấm áp, khẩn trương, gần gũi, chuyên gia, truyền cảm hứng...)",
    "structure": "Cấu trúc kể chuyện riêng do bạn tự thiết kế cho ý tưởng này (VD: Mở bằng tình huống thật -> Bẻ khóa nút thắt -> Hành động cụ thể)",
    "hook": "Câu mở đầu 3 giây đầu tiên gây chú ý thật mạnh (tiếng Việt)",
    "visualMood": "Phong cách hình ảnh & ánh sáng chủ đạo (tiếng Việt)",
    "suggestedScenes": số nguyên từ 3 đến 6 phù hợp nhất với ý tưởng này
  }`;

      const { thought, text } = await callGeminiThinking(prompt, 0.9);
      if (thought) setConceptThought(thought);
      const arr = extractJsonArray<Partial<ScriptConcept>>(text);
      if (!arr || arr.length === 0) throw new Error('Gemini không trả về đúng định dạng danh sách ý tưởng.');

      const mapped: ScriptConcept[] = arr.slice(0, 4).map((c, i) => ({
        id: `concept-${Date.now()}-${i}`,
        title: c.title || `Hướng sáng tạo ${i + 1}`,
        angle: c.angle || '',
        tone: c.tone || '',
        structure: c.structure || '',
        hook: c.hook || '',
        visualMood: c.visualMood || '',
        suggestedScenes: Math.min(7, Math.max(2, Number(c.suggestedScenes) || 4))
      }));
      setConcepts(mapped);
      setSelectedConceptId(mapped[0].id);
      onTriggerToast?.(`Gemini đã sáng tạo ${mapped.length} hướng kịch bản khác nhau để bạn lựa chọn!`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Lỗi kết nối';
      onTriggerToast?.(`Không gợi ý được kịch bản (${msg}). Vui lòng kiểm tra Gemini API Key.`);
    } finally {
      setIsSuggesting(false);
    }
  };

  // BƯỚC 2: Gemini xây dựng kịch bản & storyboard MỚI HOÀN TOÀN theo ý tưởng đã chọn (hoặc yêu cầu tự do)
  const buildOriginalStoryboard = async (overrideConcept?: ScriptConcept) => {
    if (!geminiKey.trim()) {
      onOpenKeyModal();
      onTriggerToast?.('Hãy gắn Gemini API Key để Gemini xây dựng kịch bản mới hoàn toàn.');
      return;
    }

    const chosen = overrideConcept || concepts.find((c) => c.id === selectedConceptId);
    const sceneRule =
      desiredScenes === 'auto'
        ? chosen
          ? `tự chọn số cảnh tối ưu (gợi ý khoảng ${chosen.suggestedScenes} cảnh, nhưng có thể linh hoạt theo mạch truyện)`
          : 'tự chọn số cảnh tự nhiên nhất (thường 3–6 cảnh) phù hợp với mạch nội dung'
        : `đúng ${desiredScenes} cảnh quay`;

    setIsScripting(true);
    setDirectorThought('');

    try {
      const prompt = `Bạn là Đạo diễn hình ảnh & Biên kịch video tự do.
Hãy viết MỘT KỊCH BẢN VIDEO MỚI HOÀN TOÀN dựa trên nội dung dưới đây — KHÔNG dùng khuôn mẫu cố định (không nhất thiết phải Mở đầu toàn cảnh -> Tuần tra -> Bản đồ -> Kết luận!). Hãy sáng tạo mạch truyện, nhịp cắt, độ dài từng cảnh và góc máy tự nhiên nhất.

CHỦ ĐỀ: ${topic || '(Rút từ nội dung)'}
CĂN CỨ PHÁP LÝ (nếu phù hợp để trích dẫn): ${initialLegalCode || 'Tự chọn theo nội dung'}
TỶ LỆ KHUNG HÌNH: ${aspectRatio}
SỐ CẢNH: ${sceneRule}
${
  chosen
    ? `HƯỚNG KỊCH BẢN NGƯỜI DÙNG ĐÃ CHỌN:
- Tên ý tưởng: ${chosen.title}
- Góc tiếp cận: ${chosen.angle}
- Giọng điệu: ${chosen.tone}
- Cấu trúc tự do: ${chosen.structure}
- Câu mở đầu (Hook): ${chosen.hook}
- Phong cách hình ảnh: ${chosen.visualMood}`
    : ''
}
${customDirection.trim() ? `YÊU CẦU TỰ DO CỦA NGƯỜI DÙNG: ${customDirection.trim()}` : ''}

NỘI DUNG NGUỒN:
${sourceText.slice(0, 5000) || '(Không có tài liệu đính kèm)'}

YÊU CẦU BẮT BUỘC:
- Trả về DUY NHẤT một mảng JSON hợp lệ (không text ngoài JSON).
- Mỗi cảnh quay gồm:
  {
    "title": "Tên ngắn cảnh quay (tiếng Việt)",
    "durationSec": số giây tự nhiên của riêng cảnh này (từ 3 đến 10),
    "narration": "Lời thuyết minh tiếng Việt tự nhiên, chân thật, đúng giọng điệu đã chọn",
    "subtitle": "Phụ đề ngắn gọn, dễ đọc trên màn hình (≤ 105 ký tự)",
    "legalBadge": "Nhãn ngắn ở góc màn hình (mã văn bản hoặc nhãn thông điệp; để trống nếu không cần)",
    "imagePrompt": "Rich, original, photorealistic English image-generation prompt tailored specifically to THIS scene (exact subject, Vietnam authentic setting, lighting, composition, lens, atmosphere, textures, ${aspectRatio} framing, NO text/watermarks).",
    "veoPrompt": "Rich English video-generation prompt for Google Veo describing realistic continuous motion, camera movement, natural physics, lighting, and ambience for THIS scene, NO text/watermarks.",
    "ambientAudio": "Ambient sound & music cue in English",
    "cameraMotion": "zoom-in" | "zoom-out" | "pan-left" | "pan-right" | "static"
  }
- Giữ chính xác thông tin pháp lý, KHÔNG bịa đặt số hiệu văn bản.`;

      const { thought, text } = await callGeminiThinking(prompt, 0.85);
      if (thought) setDirectorThought(thought);
      const arr = extractJsonArray<Partial<VideoScene>>(text);
      if (!arr || arr.length === 0) throw new Error('Gemini không trả về đúng mảng JSON kịch bản.');

      const mapped: VideoScene[] = arr.map((it, i) => ({
        id: `sc-${Date.now()}-${i}`,
        title: it.title || `Cảnh ${i + 1}`,
        durationSec: Math.min(12, Math.max(2, Number(it.durationSec) || 6)),
        narration: it.narration || '',
        subtitle: it.subtitle || (it.narration || '').slice(0, 105),
        legalBadge: it.legalBadge ?? (initialLegalCode || ''),
        imagePrompt: it.imagePrompt || it.veoPrompt || '',
        veoPrompt: it.veoPrompt || it.imagePrompt || '',
        ambientAudio: it.ambientAudio || '',
        cameraMotion: (['zoom-in', 'zoom-out', 'pan-left', 'pan-right', 'static'].includes(
          it.cameraMotion || ''
        )
          ? it.cameraMotion
          : 'zoom-in') as VideoScene['cameraMotion'],
        imageStatus: 'idle',
        veoStatus: 'idle'
      }));
      setScenes(mapped);
      setAssembledVideoUrl(null);
      if (!introTitle.trim() && topic.trim()) setIntroTitle(topic.trim());
      onTriggerToast?.(`Đã xây dựng kịch bản mới gồm ${mapped.length} cảnh! Bạn có thể sửa tự do hoặc bấm "Tạo ảnh Gemini cho tất cả cảnh".`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Lỗi kết nối';
      onTriggerToast?.(`Chưa tạo được kịch bản (${msg}). Vui lòng thử lại.`);
    } finally {
      setIsScripting(false);
    }
  };

  // Thêm 1 cảnh mới do Gemini tự viết nối tiếp mạch hiện tại
  const addAiScene = async () => {
    if (!geminiKey.trim()) {
      onOpenKeyModal();
      return;
    }
    setIsAddingAiScene(true);
    try {
      const existingSummary = scenes
        .map((s, i) => `${i + 1}. ${s.title}: ${s.narration}`)
        .join('\n');
      const prompt = `Bạn là biên kịch video. Dựa trên các cảnh hiện có dưới đây cho chủ đề "${topic}", hãy đề xuất THÊM 1 CẢNH QUAY MỚI nối tiếp hợp lý, sáng tạo, khác biệt.
CÁC CẢNH HIỆN CÓ:
${existingSummary || '(Chưa có cảnh nào)'}

Trả về DUY NHẤT 1 mảng JSON chứa 1 object với các trường: title, durationSec, narration, subtitle, legalBadge, imagePrompt, veoPrompt, ambientAudio, cameraMotion.`;
      const { text } = await callGeminiThinking(prompt, 0.85);
      const arr = extractJsonArray<Partial<VideoScene>>(text);
      if (!arr || !arr[0]) throw new Error('Không đọc được cảnh mới.');
      const it = arr[0];
      setScenes((prev) => [
        ...prev,
        {
          id: `sc-${Date.now()}-ai`,
          title: it.title || `Cảnh ${prev.length + 1}`,
          durationSec: Math.min(12, Math.max(2, Number(it.durationSec) || 6)),
          narration: it.narration || '',
          subtitle: it.subtitle || '',
          legalBadge: it.legalBadge ?? (initialLegalCode || ''),
          imagePrompt: it.imagePrompt || it.veoPrompt || '',
          veoPrompt: it.veoPrompt || it.imagePrompt || '',
          ambientAudio: it.ambientAudio || '',
          cameraMotion: 'zoom-in',
          imageStatus: 'idle',
          veoStatus: 'idle'
        }
      ]);
      onTriggerToast?.('Gemini đã bổ sung thêm 1 cảnh mới!');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Lỗi';
      onTriggerToast?.(`Không thêm được cảnh AI (${msg}).`);
    } finally {
      setIsAddingAiScene(false);
    }
  };

  // Thêm cảnh trống để người dùng tự do sáng tạo
  const addBlankScene = () => {
    setScenes((prev) => [
      ...prev,
      {
        id: `sc-${Date.now()}-manual`,
        title: `Cảnh ${prev.length + 1}`,
        durationSec: 5,
        narration: '',
        subtitle: '',
        legalBadge: initialLegalCode || '',
        imagePrompt: '',
        veoPrompt: '',
        ambientAudio: '',
        cameraMotion: 'zoom-in',
        imageStatus: 'idle',
        veoStatus: 'idle'
      }
    ]);
  };

  const moveScene = (index: number, delta: -1 | 1) => {
    setScenes((prev) => {
      const target = index + delta;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const [item] = copy.splice(index, 1);
      copy.splice(target, 0, item);
      return copy;
    });
  };

  const deleteScene = (id: string) => {
    setScenes((prev) => prev.filter((s) => s.id !== id));
  };

  // BƯỚC 3A: TỰ TẠO HÌNH ẢNH MỚI BẰNG GEMINI (`gemini-2.5-flash-image`)
  const generateSceneImage = async (sceneId: string) => {
    const key = geminiKey.trim();
    if (!key) {
      onOpenKeyModal();
      return;
    }
    const sc = scenes.find((x) => x.id === sceneId);
    if (!sc) return;
    const promptText =
      sc.imagePrompt.trim() ||
      sc.veoPrompt.trim() ||
      `Photorealistic cinematic scene illustrating: ${sc.title}. ${sc.narration}. Authentic Vietnam setting, natural lighting, ultra detailed, no text, no watermarks.`;

    setScenes((prev) =>
      prev.map((x) => (x.id === sceneId ? { ...x, imageStatus: 'generating', imageError: undefined } : x))
    );

    const modelsToTry = [
      imageModel,
      ...IMAGE_MODELS.map((m) => m.id).filter((id) => id !== imageModel)
    ];

    let lastErr = '';
    for (const modelId of modelsToTry) {
      try {
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${modelId}:generateContent`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'x-goog-api-key': key
            },
            body: JSON.stringify({
              contents: [{ role: 'user', parts: [{ text: promptText }] }],
              generationConfig: {
                responseModalities: ['TEXT', 'IMAGE'],
                imageConfig: { aspectRatio },
                candidateCount: 1
              }
            })
          }
        );

        if (!res.ok) {
          const errBody = await res.text().catch(() => '');
          lastErr = `HTTP ${res.status} (${modelId}): ${errBody.slice(0, 140)}`;
          continue;
        }

        const data = await res.json();
        const parts: { inlineData?: { data?: string; mimeType?: string } }[] =
          data?.candidates?.[0]?.content?.parts || [];
        const imgPart = parts.find((p) => p.inlineData?.data);
        if (!imgPart?.inlineData?.data) {
          lastErr = `${modelId} không trả về dữ liệu ảnh.`;
          continue;
        }

        const mime = imgPart.inlineData.mimeType || 'image/png';
        const dataUrl = `data:${mime};base64,${imgPart.inlineData.data}`;
        setScenes((prev) =>
          prev.map((x) =>
            x.id === sceneId
              ? {
                  ...x,
                  generatedImageUrl: dataUrl,
                  customMediaUrl: undefined,
                  customMediaType: undefined,
                  imageStatus: 'done',
                  imageError: undefined
                }
              : x
          )
        );
        return;
      } catch (err) {
        lastErr = err instanceof Error ? err.message : 'Lỗi kết nối';
      }
    }

    setScenes((prev) =>
      prev.map((x) =>
        x.id === sceneId
          ? {
              ...x,
              imageStatus: 'error',
              imageError: `${lastErr || 'Không tạo được ảnh'}. Lưu ý: mô hình tạo ảnh Gemini yêu cầu API Key hợp lệ có hạn mức hình ảnh.`
            }
          : x
      )
    );
  };

  // Tạo ảnh Gemini cho TẤT CẢ các cảnh theo thứ tự
  const generateAllImages = async () => {
    if (!geminiKey.trim()) {
      onOpenKeyModal();
      return;
    }
    if (scenes.length === 0) return;
    setIsBatchGeneratingImages(true);
    for (const sc of scenes) {
      await generateSceneImage(sc.id);
    }
    setIsBatchGeneratingImages(false);
    onTriggerToast?.('Hoàn tất lượt tạo ảnh mới bằng Gemini cho toàn bộ cảnh!');
  };

  // BƯỚC 3B: Render video clip thật bằng Google Veo API (`predictLongRunning`)
  const renderSceneWithVeo = async (sceneId: string) => {
    const key = geminiKey.trim();
    if (!key) {
      onOpenKeyModal();
      return;
    }
    const target = scenes.find((s) => s.id === sceneId);
    if (!target) return;

    setScenes((prev) =>
      prev.map((s) => (s.id === sceneId ? { ...s, veoStatus: 'generating', veoError: undefined } : s))
    );

    try {
      const veoAspect = aspectRatio === '9:16' ? '9:16' : '16:9';
      const submitRes = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${veoModel}:predictLongRunning`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': key
          },
          body: JSON.stringify({
            instances: [{ prompt: target.veoPrompt || target.imagePrompt }],
            parameters: {
              sampleCount: 1,
              aspectRatio: veoAspect,
              durationSeconds: Math.min(8, Math.max(5, target.durationSec))
            }
          })
        }
      );

      if (!submitRes.ok) {
        const errBody = await submitRes.text().catch(() => '');
        if (submitRes.status === 403 || submitRes.status === 429 || errBody.toLowerCase().includes('billing')) {
          throw new Error(
            'Veo API yêu cầu tài khoản Gemini API bật thanh toán (Pay-as-you-go). Bạn có thể tạo ảnh Gemini cho từng cảnh ở trên hoặc mở Gemini Web / Veo để dựng video trực tiếp.'
          );
        }
        throw new Error(`Veo HTTP ${submitRes.status}: ${errBody.slice(0, 140)}`);
      }

      const op = await submitRes.json();
      const opName: string = op?.name || '';
      if (!opName) throw new Error('Không nhận được mã tác vụ từ Veo.');

      let done = false;
      let opData: any = null;
      for (let attempt = 0; attempt < 24; attempt++) {
        await new Promise((r) => setTimeout(r, 7500));
        const pollRes = await fetch(`https://generativelanguage.googleapis.com/v1beta/${opName}`, {
          headers: { 'x-goog-api-key': key }
        });
        if (!pollRes.ok) continue;
        opData = await pollRes.json();
        if (opData?.done) {
          done = true;
          break;
        }
      }

      if (!done || !opData) throw new Error('Render Veo quá thời gian chờ. Vui lòng thử lại.');
      if (opData?.error?.message) throw new Error(opData.error.message);

      const generatedSample =
        opData?.response?.generateVideoResponse?.generatedSamples?.[0] ||
        opData?.response?.videos?.[0];
      const videoUri: string | undefined = generatedSample?.video?.uri;
      const bytesBase64: string | undefined = generatedSample?.video?.bytesBase64Encoded;

      let finalUrl = '';
      if (bytesBase64) {
        const bin = atob(bytesBase64);
        const arr = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
        finalUrl = URL.createObjectURL(new Blob([arr], { type: 'video/mp4' }));
      } else if (videoUri) {
        const dlRes = await fetch(
          videoUri.includes('key=')
            ? videoUri
            : `${videoUri}${videoUri.includes('?') ? '&' : '?'}key=${encodeURIComponent(key)}`
        );
        finalUrl = dlRes.ok ? URL.createObjectURL(await dlRes.blob()) : videoUri;
      }
      if (!finalUrl) throw new Error('Veo hoàn tất nhưng không trả về video.');

      setScenes((prev) =>
        prev.map((s) =>
          s.id === sceneId
            ? {
                ...s,
                veoStatus: 'done',
                veoVideoUrl: finalUrl,
                customMediaUrl: finalUrl,
                customMediaType: 'video'
              }
            : s
        )
      );
      onTriggerToast?.(`Đã render xong video Veo cho "${target.title}"!`);
    } catch (err) {
      setScenes((prev) =>
        prev.map((s) =>
          s.id === sceneId
            ? { ...s, veoStatus: 'error', veoError: err instanceof Error ? err.message : 'Lỗi Veo API' }
            : s
        )
      );
    }
  };

  // Tải ảnh / video riêng của người dùng vào cảnh
  const handleSceneUpload = (sceneId: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    const isVid = file.type.startsWith('video/');
    setScenes((prev) =>
      prev.map((s) =>
        s.id === sceneId
          ? { ...s, customMediaUrl: url, customMediaType: isVid ? 'video' : 'image' }
          : s
      )
    );
    onTriggerToast?.(`Đã nạp ${isVid ? 'video' : 'ảnh'} "${file.name}".`);
    e.target.value = '';
  };

  const buildMasterPrompt = () => {
    const chosen = concepts.find((c) => c.id === selectedConceptId);
    const lines = scenes.map(
      (s, i) =>
        `[Scene ${i + 1} · ${s.durationSec}s · ${s.title}]\nImage Prompt: ${s.imagePrompt}\nVeo Motion Prompt: ${s.veoPrompt}\nAudio: ${s.ambientAudio}\nVoiceover (VI): "${s.narration}"\nSubtitle: "${s.subtitle}"`
    );
    return `Create an original photorealistic video (${aspectRatio}) about "${topic}"${
      chosen ? ` — Concept: ${chosen.title} (${chosen.tone}; ${chosen.visualMood})` : ''
    }.\n\n${lines.join('\n\n')}`;
  };

  const openGeminiWebWithPrompt = () => {
    copyText(
      scenes.length > 0 ? buildMasterPrompt() : `Tạo video chân thật (${aspectRatio}) về: ${topic}\n${sourceText.slice(0, 1200)}`,
      'master',
      'Đã sao chép Prompt! Dán vào Gemini Web / Veo để tạo video.'
    );
    window.open('https://gemini.google.com/app', '_blank', 'noopener,noreferrer');
  };

  const toggleNarrationPreview = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      onTriggerToast?.('Trình duyệt không hỗ trợ đọc giọng nói.');
      return;
    }
    if (isSpeakingNarr) {
      window.speechSynthesis.cancel();
      setIsSpeakingNarr(false);
      return;
    }
    window.speechSynthesis.cancel();
    const script = scenes.map((s) => s.narration).filter(Boolean).join('. ');
    if (!script) {
      onTriggerToast?.('Chưa có lời thuyết minh để đọc.');
      return;
    }
    const utter = new SpeechSynthesisUtterance(script);
    utter.lang = 'vi-VN';
    utter.rate = 0.98;
    utter.onend = () => setIsSpeakingNarr(false);
    utter.onerror = () => setIsSpeakingNarr(false);
    setIsSpeakingNarr(true);
    window.speechSynthesis.speak(utter);
  };

  // BƯỚC 4: Ghép & xuất Video HD (.webm) tôn trọng mọi tùy biến của người dùng
  const assembleDownloadableVideo = async () => {
    if (isAssembling || scenes.length === 0) return;
    if (typeof MediaRecorder === 'undefined') {
      onTriggerToast?.('Trình duyệt không hỗ trợ MediaRecorder để xuất video.');
      return;
    }

    setIsAssembling(true);
    setAssembleProgress(2);
    setAssembledVideoUrl(null);

    const { w: width, h: height } = getDimensions(aspectRatio);
    const canvas = canvasRef.current || document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      setIsAssembling(false);
      return;
    }

    const loadImg = (url: string): Promise<HTMLImageElement | null> =>
      new Promise((resolve) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => resolve(img);
        img.onerror = () => resolve(null);
        img.src = url;
      });

    const loadVid = (url: string): Promise<HTMLVideoElement | null> =>
      new Promise((resolve) => {
        const v = document.createElement('video');
        v.crossOrigin = 'anonymous';
        v.muted = true;
        v.playsInline = true;
        v.loop = true;
        v.onloadeddata = () => resolve(v);
        v.onerror = () => resolve(null);
        v.src = url;
      });

    const loadedMedia = await Promise.all(
      scenes.map(async (s) => {
        if (s.customMediaType === 'video' && s.customMediaUrl) {
          return { kind: 'video' as const, el: await loadVid(s.customMediaUrl) };
        }
        const imgUrl = s.customMediaUrl || s.generatedImageUrl;
        if (imgUrl) {
          return { kind: 'image' as const, el: await loadImg(imgUrl) };
        }
        return { kind: 'none' as const, el: null };
      })
    );

    const fps = 24;
    const stream = canvas.captureStream(fps);
    const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
      ? 'video/webm;codecs=vp9'
      : 'video/webm';
    const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 3_500_000 });
    const chunks: BlobPart[] = [];
    recorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) chunks.push(ev.data);
    };

    const donePromise = new Promise<string>((resolve) => {
      recorder.onstop = () => resolve(URL.createObjectURL(new Blob(chunks, { type: 'video/webm' })));
    });

    recorder.start();

    const drawCover = (
      el: HTMLImageElement | HTMLVideoElement,
      iw: number,
      ih: number,
      progress: number,
      motion: VideoScene['cameraMotion']
    ) => {
      const baseScale = Math.max(width / iw, height / ih);
      const zoom =
        motion === 'zoom-in'
          ? 1.0 + progress * 0.1
          : motion === 'zoom-out'
          ? 1.1 - progress * 0.1
          : motion === 'static'
          ? 1.0
          : 1.07;
      const drawW = iw * baseScale * zoom;
      const drawH = ih * baseScale * zoom;
      const panRangeX = Math.max(0, drawW - width);
      const dx =
        motion === 'pan-left'
          ? -panRangeX * (1 - progress)
          : motion === 'pan-right'
          ? -panRangeX * progress
          : -(drawW - width) / 2;
      const dy = -(drawH - height) / 2;
      ctx.drawImage(el, dx, dy, drawW, drawH);
    };

    const waitFrame = () => new Promise((r) => setTimeout(r, 1000 / fps));
    const introSec = includeIntro ? 2.0 : 0;
    const outroSec = includeOutro ? 1.8 : 0;
    const totalSceneSec = scenes.reduce((sum, s) => sum + Math.max(1, s.durationSec), 0);
    const grandTotalSec = Math.max(1, introSec + totalSceneSec + outroSec);
    let elapsedSec = 0;

    // INTRO (tùy chọn)
    if (includeIntro) {
      const frames = Math.round(introSec * fps);
      for (let f = 0; f < frames; f++) {
        const p = f / frames;
        const grad = ctx.createLinearGradient(0, 0, width, height);
        grad.addColorStop(0, '#072219');
        grad.addColorStop(1, '#145543');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, width, height);
        ctx.globalAlpha = Math.min(1, p * 2.2);
        ctx.textAlign = 'center';
        ctx.fillStyle = '#fbbf24';
        ctx.font = `bold 20px system-ui, sans-serif`;
        ctx.fillText(introBrand, width / 2, height * 0.35);

        ctx.fillStyle = '#ffffff';
        ctx.font = `800 ${width >= 1080 ? 44 : 34}px system-ui, sans-serif`;
        wrapCanvasText(ctx, introTitle || topic, width * 0.82)
          .slice(0, 3)
          .forEach((ln, li) => ctx.fillText(ln, width / 2, height * 0.46 + li * 50));

        if (introSubtitle.trim()) {
          ctx.fillStyle = '#a7f3d0';
          ctx.font = `600 20px system-ui, sans-serif`;
          ctx.fillText(introSubtitle, width / 2, height * 0.72);
        }
        ctx.globalAlpha = 1;
        elapsedSec += 1 / fps;
        setAssembleProgress(Math.min(99, Math.round((elapsedSec / grandTotalSec) * 100)));
        await waitFrame();
      }
    }

    // TỪNG CẢNH QUAY (theo đúng thời lượng durationSec của cảnh!)
    const gradeOverlay = COLOR_GRADES[colorGrade]?.overlay || 'rgba(0,0,0,0)';
    for (let si = 0; si < scenes.length; si++) {
      const sc = scenes[si];
      const media = loadedMedia[si];
      if (media.kind === 'video' && media.el) {
        try {
          media.el.currentTime = 0;
          await media.el.play();
        } catch {
          // ignore
        }
      }

      const frames = Math.max(12, Math.round(Math.max(1, sc.durationSec) * fps));
      for (let f = 0; f < frames; f++) {
        const p = f / frames;
        ctx.fillStyle = '#072219';
        ctx.fillRect(0, 0, width, height);

        if (media.kind === 'video' && media.el && media.el.videoWidth > 0) {
          drawCover(media.el, media.el.videoWidth, media.el.videoHeight, p, sc.cameraMotion);
        } else if (media.kind === 'image' && media.el && media.el.naturalWidth > 0) {
          drawCover(media.el, media.el.naturalWidth, media.el.naturalHeight, p, sc.cameraMotion);
        } else {
          // Nền đồ họa chuyển sắc nhẹ khi cảnh chưa tạo ảnh
          const g = ctx.createRadialGradient(
            width * (0.3 + 0.4 * p),
            height * 0.35,
            20,
            width / 2,
            height / 2,
            Math.max(width, height) * 0.85
          );
          g.addColorStop(0, '#1e6b52');
          g.addColorStop(1, '#072219');
          ctx.fillStyle = g;
          ctx.fillRect(0, 0, width, height);
        }

        // Phủ tông màu đã chọn
        if (gradeOverlay !== 'rgba(0,0,0,0)') {
          ctx.fillStyle = gradeOverlay;
          ctx.fillRect(0, 0, width, height);
        }

        if (showSubtitles && (sc.subtitle || sc.narration)) {
          const shade = ctx.createLinearGradient(0, height * 0.56, 0, height);
          shade.addColorStop(0, 'rgba(0,0,0,0)');
          shade.addColorStop(1, 'rgba(2,18,12,0.88)');
          ctx.fillStyle = shade;
          ctx.fillRect(0, height * 0.56, width, height * 0.44);
          ctx.textAlign = 'center';
          ctx.fillStyle = '#ffffff';
          ctx.font = `700 ${width >= 1080 ? 28 : 24}px system-ui, sans-serif`;
          const subLines = wrapCanvasText(ctx, sc.subtitle || sc.narration, width * 0.86).slice(0, 3);
          const startY = height - 48 - (subLines.length - 1) * 36;
          subLines.forEach((ln, li) => ctx.fillText(ln, width / 2, startY + li * 36));
        }

        if (showLegalBadge && sc.legalBadge.trim()) {
          ctx.font = 'bold 17px system-ui, sans-serif';
          const bw = Math.min(width - 60, ctx.measureText(sc.legalBadge).width + 28);
          ctx.fillStyle = 'rgba(13,59,46,0.88)';
          ctx.beginPath();
          ctx.roundRect(26, 26, bw, 34, 17);
          ctx.fill();
          ctx.fillStyle = '#fbbf24';
          ctx.textAlign = 'left';
          ctx.fillText(sc.legalBadge, 40, 49);
        }

        if (watermarkText.trim()) {
          ctx.textAlign = 'right';
          ctx.fillStyle = 'rgba(255,255,255,0.85)';
          ctx.font = '600 16px system-ui, sans-serif';
          ctx.fillText(watermarkText, width - 26, 48);
        }

        // Thanh tiến trình
        elapsedSec += 1 / fps;
        const pct = Math.min(1, elapsedSec / grandTotalSec);
        ctx.fillStyle = 'rgba(255,255,255,0.22)';
        ctx.fillRect(0, height - 6, width, 6);
        ctx.fillStyle = '#34d399';
        ctx.fillRect(0, height - 6, width * pct, 6);

        if (f < 6) {
          ctx.fillStyle = `rgba(0,0,0,${(1 - f / 6) * 0.45})`;
          ctx.fillRect(0, 0, width, height);
        }

        setAssembleProgress(Math.min(99, Math.round(pct * 100)));
        await waitFrame();
      }
      if (media.kind === 'video' && media.el) media.el.pause();
    }

    // OUTRO (tùy chọn)
    if (includeOutro) {
      const frames = Math.round(outroSec * fps);
      for (let f = 0; f < frames; f++) {
        ctx.fillStyle = '#072219';
        ctx.fillRect(0, 0, width, height);
        ctx.textAlign = 'center';
        ctx.fillStyle = '#34d399';
        ctx.font = 'bold 22px system-ui, sans-serif';
        ctx.fillText(introBrand, width / 2, height * 0.42);
        ctx.fillStyle = '#ffffff';
        ctx.font = `700 ${width >= 1080 ? 32 : 26}px system-ui, sans-serif`;
        ctx.fillText(outroTitle, width / 2, height * 0.52);
        ctx.fillStyle = '#cbd5e1';
        ctx.font = '500 18px system-ui, sans-serif';
        ctx.fillText(outroSubtitle, width / 2, height * 0.61);
        elapsedSec += 1 / fps;
        setAssembleProgress(Math.min(99, Math.round((elapsedSec / grandTotalSec) * 100)));
        await waitFrame();
      }
    }

    recorder.stop();
    const outUrl = await donePromise;
    setAssembledVideoUrl(outUrl);
    setAssembleProgress(100);
    setIsAssembling(false);
    onTriggerToast?.('Đã xuất xong video HD (.webm) theo đúng kịch bản & hình ảnh mới của bạn!');
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4">
      <div className="bg-white rounded-3xl max-w-6xl w-full max-h-[94vh] overflow-hidden shadow-2xl border border-slate-200 flex flex-col">
        {/* HEADER */}
        <div className="bg-gradient-to-r from-[#072219] via-[#0d3b2e] to-[#17644b] text-white px-5 py-4 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-amber-400/20 border border-amber-300/40 flex items-center justify-center shrink-0">
              <Clapperboard className="w-5 h-5 text-amber-300" />
            </div>
            <div className="min-w-0">
              <h2 className="font-extrabold text-sm sm:text-base truncate">
                Studio Sáng Tạo Video &amp; Hình Ảnh Mới (Gemini Thinking + Image + Veo)
              </h2>
              <p className="text-[11px] text-emerald-100 truncate">
                Không dùng kịch bản/ảnh mẫu cố định · Gemini đề xuất nhiều hướng mới · Tự tạo ảnh gốc từng cảnh · Chỉnh sửa linh động mọi chi tiết
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl hover:bg-white/15 text-white shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* BODY */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5 bg-[#f6f9f7]">
          {/* KẾT NỐI GEMINI */}
          <div className="bg-white rounded-2xl border border-slate-200 p-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-xs">
              <span
                className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                  geminiKey ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'
                }`}
              />
              <span className="text-slate-700">
                {geminiKey ? (
                  <>
                    Đã kết nối <strong className="text-[#0d3b2e]">Gemini API</strong> — sẵn sàng gợi ý kịch bản, tạo ảnh mới &amp; render Veo
                  </>
                ) : (
                  <>
                    Cần kết nối <strong className="text-amber-800">Gemini API Key</strong> để Gemini tự sáng tạo kịch bản và tự vẽ hình ảnh mới hoàn toàn
                  </>
                )}
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={onOpenKeyModal}
                className="px-3 py-1.5 rounded-xl bg-[#0d3b2e] hover:bg-[#145543] text-white text-xs font-bold flex items-center gap-1.5"
              >
                <Key className="w-3.5 h-3.5" /> {geminiKey ? 'Đổi Gemini Key' : 'Gắn Gemini API Key'}
              </button>
              <a
                href="https://aistudio.google.com/apikey"
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold flex items-center gap-1"
              >
                Lấy Key AI Studio <ExternalLink className="w-3 h-3" />
              </a>
              <button
                type="button"
                onClick={openGeminiWebWithPrompt}
                className="px-3 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold flex items-center gap-1.5"
              >
                <Sparkles className="w-3.5 h-3.5" /> Mở Gemini Web / Veo
              </button>
            </div>
          </div>

          {/* BƯỚC 1: GỢI Ý CÁC HƯỚNG KỊCH BẢN MỚI HOÀN TOÀN */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-extrabold text-sm text-slate-900 flex items-center gap-2">
                <Lightbulb className="w-4 h-4 text-amber-500" />
                Bước 1 — Nhập ý tưởng &amp; để Gemini đề xuất các hướng kịch bản khác nhau
              </h3>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={isSuggesting}
                  onClick={suggestConcepts}
                  className="px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-60 text-slate-950 text-xs font-extrabold flex items-center gap-1.5 shadow-sm"
                >
                  {isSuggesting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Lightbulb className="w-3.5 h-3.5" />}
                  {isSuggesting ? 'Đang nghĩ ý tưởng...' : 'Gemini gợi ý 4 hướng kịch bản'}
                </button>
                <button
                  type="button"
                  disabled={isScripting}
                  onClick={() => buildOriginalStoryboard()}
                  className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#0d3b2e] to-[#1b8a64] hover:opacity-95 disabled:opacity-60 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm"
                >
                  {isScripting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Wand2 className="w-3.5 h-3.5" />}
                  {isScripting ? 'Đang viết kịch bản...' : 'Xây dựng kịch bản mới'}
                </button>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              <label className="sm:col-span-2 space-y-1">
                <span className="font-bold text-slate-700">Chủ đề / Vấn đề cần làm video</span>
                <input
                  type="text"
                  value={topic}
                  onChange={(e) => {
                    setTopic(e.target.value);
                    setIntroTitle(e.target.value);
                  }}
                  placeholder="VD: Kiểm lâm tuần tra bằng bản đồ GIS trong mùa khô..."
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:border-[#0d6e52]"
                />
              </label>
              <label className="space-y-1">
                <span className="font-bold text-slate-700">Tỷ lệ khung hình</span>
                <select
                  value={aspectRatio}
                  onChange={(e) => setAspectRatio(e.target.value as '16:9' | '9:16' | '1:1' | '4:3')}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white"
                >
                  <option value="16:9">16:9 Ngang (YouTube / Báo cáo)</option>
                  <option value="9:16">9:16 Dọc (Reels / TikTok / Shorts)</option>
                  <option value="1:1">1:1 Vuông (Facebook / Zalo)</option>
                  <option value="4:3">4:3 Cổ điển (Trình chiếu)</option>
                </select>
              </label>
              <label className="space-y-1">
                <span className="font-bold text-slate-700">Số cảnh quay</span>
                <select
                  value={desiredScenes}
                  onChange={(e) =>
                    setDesiredScenes(e.target.value === 'auto' ? 'auto' : Number(e.target.value))
                  }
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white"
                >
                  <option value="auto">Tự do để Gemini quyết định</option>
                  <option value={2}>2 cảnh</option>
                  <option value={3}>3 cảnh</option>
                  <option value={4}>4 cảnh</option>
                  <option value={5}>5 cảnh</option>
                  <option value={6}>6 cảnh</option>
                  <option value={8}>8 cảnh</option>
                </select>
              </label>
              <label className="sm:col-span-2 space-y-1">
                <span className="font-bold text-slate-700">Mong muốn riêng (tùy chọn — giọng điệu, đối tượng xem, nhịp dựng...)</span>
                <input
                  type="text"
                  value={customDirection}
                  onChange={(e) => setCustomDirection(e.target.value)}
                  placeholder="VD: Kể như một phóng sự ngắn cho người dân vùng núi dễ hiểu, hài hước nhẹ nhàng..."
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:border-[#0d6e52]"
                />
              </label>
              <label className="space-y-1">
                <span className="font-bold text-slate-700">Mô hình tạo ảnh Gemini</span>
                <select
                  value={imageModel}
                  onChange={(e) => setImageModel(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white"
                >
                  {IMAGE_MODELS.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="space-y-1">
                <span className="font-bold text-slate-700">Mô hình Google Veo API</span>
                <select
                  value={veoModel}
                  onChange={(e) => setVeoModel(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white"
                >
                  {VEO_MODELS.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <label className="block space-y-1 text-xs">
              <span className="font-bold text-slate-700">Nội dung nguồn (có thể sửa, dán thêm hoặc xóa trắng để sáng tạo tự do)</span>
              <textarea
                rows={2}
                value={sourceText}
                onChange={(e) => setSourceText(e.target.value)}
                placeholder="Nội dung văn bản, câu trả lời AI hoặc ghi chú thực địa..."
                className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:border-[#0d6e52]"
              />
            </label>

            {/* 4 THẺ GỢI Ý KỊCH BẢN ĐỂ NGƯỜI DÙNG LỰA CHỌN */}
            {concepts.length > 0 && (
              <div className="space-y-2.5 pt-1">
                <div className="text-xs font-bold text-[#0d3b2e]">
                  Chọn 1 hướng kịch bản bên dưới (hoặc bấm «Viết theo hướng này»):
                </div>
                <div className="grid sm:grid-cols-2 gap-3">
                  {concepts.map((c) => {
                    const selected = c.id === selectedConceptId;
                    return (
                      <div
                        key={c.id}
                        onClick={() => setSelectedConceptId(c.id)}
                        className={`p-3.5 rounded-2xl border cursor-pointer transition space-y-1.5 text-xs ${
                          selected
                            ? 'bg-emerald-50 border-[#0d6e52] shadow-sm ring-1 ring-[#0d6e52]'
                            : 'bg-slate-50/70 border-slate-200 hover:border-emerald-300'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="font-extrabold text-slate-900">{c.title}</div>
                          <span className="px-2 py-0.5 rounded-full bg-white border border-slate-200 text-[10px] font-bold text-[#0d3b2e] shrink-0">
                            ~{c.suggestedScenes} cảnh
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-600">
                          <strong>Góc nhìn:</strong> {c.angle} · <strong>Giọng điệu:</strong> {c.tone}
                        </div>
                        <div className="text-[11px] text-slate-600">
                          <strong>Cấu trúc:</strong> {c.structure}
                        </div>
                        <div className="text-[11px] text-[#0d3b2e] italic bg-white/80 rounded-lg px-2 py-1 border border-emerald-100">
                          “{c.hook}”
                        </div>
                        <div className="flex items-center justify-between pt-1">
                          <span className="text-[10px] text-slate-500 truncate max-w-[65%]">
                            {c.visualMood}
                          </span>
                          <button
                            type="button"
                            disabled={isScripting}
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedConceptId(c.id);
                              buildOriginalStoryboard(c);
                            }}
                            className="px-2.5 py-1 rounded-lg bg-[#0d3b2e] hover:bg-[#145543] text-white text-[10.5px] font-bold shrink-0"
                          >
                            Viết theo hướng này
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* QUÁ TRÌNH SUY NGHĨ CỦA GEMINI */}
            {(conceptThought || directorThought) && (
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 overflow-hidden">
                <button
                  type="button"
                  onClick={() => setShowThought((p) => !p)}
                  className="w-full px-4 py-2.5 flex items-center justify-between text-xs font-bold text-[#0d3b2e]"
                >
                  <span className="flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-[#1b8a64]" />
                    Quá trình suy nghĩ sáng tạo của Gemini 2.5 Flash
                  </span>
                  {showThought ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </button>
                {showThought && (
                  <pre className="px-4 pb-3 text-[11px] text-slate-700 whitespace-pre-wrap font-sans leading-relaxed max-h-44 overflow-y-auto">
                    {directorThought || conceptThought}
                  </pre>
                )}
              </div>
            )}
          </div>

          {/* BƯỚC 2: STORYBOARD LINH ĐỘNG + TỰ TẠO ẢNH GEMINI + VEO */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-extrabold text-sm text-slate-900 flex items-center gap-2">
                <Film className="w-4 h-4 text-[#0d6e52]" />
                Bước 2 — Storyboard linh động ({scenes.length} cảnh) &amp; Tạo hình ảnh mới bằng Gemini
              </h3>
              <div className="flex flex-wrap gap-1.5">
                {scenes.length > 0 && (
                  <>
                    <button
                      type="button"
                      disabled={isBatchGeneratingImages}
                      onClick={generateAllImages}
                      className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-[#0d3b2e] to-[#1b8a64] hover:opacity-95 disabled:opacity-60 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm"
                    >
                      {isBatchGeneratingImages ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <ImageIcon className="w-3.5 h-3.5 text-amber-300" />
                      )}
                      {isBatchGeneratingImages ? 'Đang vẽ ảnh...' : 'Tạo ảnh Gemini cho tất cả cảnh'}
                    </button>
                    <button
                      type="button"
                      onClick={toggleNarrationPreview}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 border ${
                        isSpeakingNarr
                          ? 'bg-rose-600 text-white border-rose-700'
                          : 'bg-white hover:bg-slate-50 text-slate-800 border-slate-200'
                      }`}
                    >
                      {isSpeakingNarr ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5 text-[#0d6e52]" />}
                      {isSpeakingNarr ? 'Dừng đọc' : 'Nghe thuyết minh'}
                    </button>
                    <button
                      type="button"
                      onClick={() => copyText(buildMasterPrompt(), 'master-top', 'Đã sao chép Master Prompt!')}
                      className="px-3 py-1.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-800 text-xs font-bold flex items-center gap-1.5"
                    >
                      {copiedId === 'master-top' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                      Copy Prompt tổng
                    </button>
                  </>
                )}
                <button
                  type="button"
                  disabled={isAddingAiScene}
                  onClick={addAiScene}
                  className="px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-[#0d3b2e] border border-emerald-200 text-xs font-bold flex items-center gap-1"
                >
                  {isAddingAiScene ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                  Thêm 1 cảnh AI
                </button>
                <button
                  type="button"
                  onClick={addBlankScene}
                  className="px-3 py-1.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs font-bold flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" /> Thêm cảnh trống
                </button>
              </div>
            </div>

            {scenes.length === 0 ? (
              <div className="bg-white rounded-2xl border-2 border-dashed border-slate-300 p-8 text-center space-y-2">
                <Sparkles className="w-7 h-7 text-[#1b8a64] mx-auto" />
                <div className="text-sm font-bold text-slate-800">
                  Chưa có cảnh quay nào — mọi thứ được tạo mới 100% theo Gemini
                </div>
                <p className="text-xs text-slate-500 max-w-xl mx-auto">
                  Hãy bấm <strong>«Gemini gợi ý 4 hướng kịch bản»</strong> để chọn góc kể chuyện bạn thích, hoặc bấm <strong>«Xây dựng kịch bản mới»</strong> để Gemini tự thiết kế toàn bộ cảnh quay &amp; prompt ảnh gốc ngay.
                </p>
              </div>
            ) : (
              <div className="grid md:grid-cols-2 gap-4">
                {scenes.map((sc, idx) => {
                  const previewImg = sc.customMediaType === 'image' ? sc.customMediaUrl : sc.generatedImageUrl;
                  return (
                    <div
                      key={sc.id}
                      className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm flex flex-col"
                    >
                      {/* Khung ảnh/video tự tạo */}
                      <div className="relative h-48 bg-gradient-to-br from-[#072219] to-[#175e46] overflow-hidden flex items-center justify-center">
                        {sc.customMediaType === 'video' && sc.customMediaUrl ? (
                          <video src={sc.customMediaUrl} controls className="w-full h-full object-cover" />
                        ) : previewImg ? (
                          <img src={previewImg} alt={sc.title} className="w-full h-full object-cover" />
                        ) : (
                          <div className="text-center px-6 space-y-2">
                            {sc.imageStatus === 'generating' ? (
                              <>
                                <Loader2 className="w-7 h-7 text-amber-300 animate-spin mx-auto" />
                                <div className="text-xs font-bold text-emerald-100">
                                  Gemini đang tạo hình ảnh mới cho cảnh {idx + 1}...
                                </div>
                              </>
                            ) : (
                              <>
                                <ImageIcon className="w-7 h-7 text-emerald-300/70 mx-auto" />
                                <div className="text-[11px] text-emerald-100/90">
                                  Chưa có hình ảnh — bấm <strong>«Tạo ảnh Gemini»</strong> bên dưới để tạo mới
                                </div>
                              </>
                            )}
                          </div>
                        )}

                        <div className="absolute top-2 left-2 flex items-center gap-1">
                          <span className="px-2.5 py-0.5 rounded-full bg-black/70 text-amber-300 text-[10px] font-bold">
                            Cảnh {idx + 1} · {sc.durationSec}s
                          </span>
                          {sc.generatedImageUrl && sc.customMediaType !== 'video' && (
                            <span className="px-2 py-0.5 rounded-full bg-emerald-600/90 text-white text-[10px] font-bold">
                              Ảnh Gemini mới
                            </span>
                          )}
                          {sc.veoStatus === 'done' && (
                            <span className="px-2 py-0.5 rounded-full bg-sky-600/90 text-white text-[10px] font-bold">
                              Clip Veo thật
                            </span>
                          )}
                        </div>

                        <div className="absolute top-2 right-2 flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => moveScene(idx, -1)}
                            disabled={idx === 0}
                            className="p-1 rounded-lg bg-black/60 hover:bg-black/80 text-white disabled:opacity-30"
                            title="Chuyển cảnh lên trước"
                          >
                            <ArrowUp className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveScene(idx, 1)}
                            disabled={idx === scenes.length - 1}
                            className="p-1 rounded-lg bg-black/60 hover:bg-black/80 text-white disabled:opacity-30"
                            title="Chuyển cảnh ra sau"
                          >
                            <ArrowDown className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteScene(sc.id)}
                            className="p-1 rounded-lg bg-rose-600/85 hover:bg-rose-700 text-white"
                            title="Xóa cảnh này"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>

                        {sc.subtitle && (
                          <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/80 to-transparent px-3 py-2 text-[11px] text-white font-semibold line-clamp-2">
                            {sc.subtitle}
                          </div>
                        )}
                      </div>

                      {/* Biểu mẫu chỉnh sửa linh động toàn bộ trường */}
                      <div className="p-3.5 space-y-2 text-xs flex-1 flex flex-col justify-between">
                        <div className="space-y-2">
                          <div className="grid grid-cols-12 gap-2">
                            <input
                              type="text"
                              value={sc.title}
                              onChange={(e) =>
                                setScenes((prev) =>
                                  prev.map((x) => (x.id === sc.id ? { ...x, title: e.target.value } : x))
                                )
                              }
                              className="col-span-7 px-2.5 py-1.5 border border-slate-200 rounded-lg font-bold text-slate-900"
                              placeholder="Tên cảnh quay"
                            />
                            <input
                              type="number"
                              min={1}
                              max={20}
                              value={sc.durationSec}
                              onChange={(e) =>
                                setScenes((prev) =>
                                  prev.map((x) =>
                                    x.id === sc.id ? { ...x, durationSec: Math.max(1, Number(e.target.value)) } : x
                                  )
                                )
                              }
                              className="col-span-2 px-2 py-1.5 border border-slate-200 rounded-lg text-center"
                              title="Số giây của cảnh"
                            />
                            <select
                              value={sc.cameraMotion}
                              onChange={(e) =>
                                setScenes((prev) =>
                                  prev.map((x) =>
                                    x.id === sc.id
                                      ? { ...x, cameraMotion: e.target.value as VideoScene['cameraMotion'] }
                                      : x
                                  )
                                )
                              }
                              className="col-span-3 px-1.5 py-1.5 border border-slate-200 rounded-lg bg-white text-[10.5px]"
                            >
                              <option value="zoom-in">Zoom vào</option>
                              <option value="zoom-out">Zoom ra</option>
                              <option value="pan-left">Lia trái</option>
                              <option value="pan-right">Lia phải</option>
                              <option value="static">Cố định</option>
                            </select>
                          </div>

                          <textarea
                            rows={2}
                            value={sc.narration}
                            onChange={(e) =>
                              setScenes((prev) =>
                                prev.map((x) => (x.id === sc.id ? { ...x, narration: e.target.value } : x))
                              )
                            }
                            placeholder="Lời thuyết minh tiếng Việt..."
                            className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg text-[11.5px]"
                          />

                          <div className="grid grid-cols-12 gap-2">
                            <input
                              type="text"
                              value={sc.subtitle}
                              onChange={(e) =>
                                setScenes((prev) =>
                                  prev.map((x) => (x.id === sc.id ? { ...x, subtitle: e.target.value } : x))
                                )
                              }
                              placeholder="Phụ đề trên hình..."
                              className="col-span-8 px-2.5 py-1.5 border border-slate-200 rounded-lg text-[11px]"
                            />
                            <input
                              type="text"
                              value={sc.legalBadge}
                              onChange={(e) =>
                                setScenes((prev) =>
                                  prev.map((x) => (x.id === sc.id ? { ...x, legalBadge: e.target.value } : x))
                                )
                              }
                              placeholder="Nhãn góc..."
                              className="col-span-4 px-2 py-1.5 border border-slate-200 rounded-lg text-[11px]"
                            />
                          </div>

                          <label className="block space-y-0.5">
                            <span className="text-[10px] font-bold uppercase text-slate-500">
                              Prompt tạo ảnh Gemini (tự sửa theo ý bạn)
                            </span>
                            <textarea
                              rows={2}
                              value={sc.imagePrompt}
                              onChange={(e) =>
                                setScenes((prev) =>
                                  prev.map((x) => (x.id === sc.id ? { ...x, imagePrompt: e.target.value } : x))
                                )
                              }
                              className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg text-[10.5px] bg-slate-50 text-slate-700"
                            />
                          </label>

                          <label className="block space-y-0.5">
                            <span className="text-[10px] font-bold uppercase text-slate-500">
                              Prompt tạo video Veo (chuyển động / ánh sáng / âm thanh)
                            </span>
                            <textarea
                              rows={2}
                              value={sc.veoPrompt}
                              onChange={(e) =>
                                setScenes((prev) =>
                                  prev.map((x) => (x.id === sc.id ? { ...x, veoPrompt: e.target.value } : x))
                                )
                              }
                              className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg text-[10.5px] bg-slate-50 text-slate-600"
                            />
                          </label>

                          {sc.imageError && (
                            <div className="p-2 rounded-xl bg-rose-50 border border-rose-200 text-[10.5px] text-rose-900 flex items-start gap-1.5">
                              <AlertTriangle className="w-3.5 h-3.5 text-rose-600 shrink-0 mt-0.5" />
                              <span>{sc.imageError}</span>
                            </div>
                          )}
                          {sc.veoError && (
                            <div className="p-2 rounded-xl bg-amber-50 border border-amber-200 text-[10.5px] text-amber-900 flex items-start gap-1.5">
                              <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                              <span>{sc.veoError}</span>
                            </div>
                          )}
                        </div>

                        <div className="pt-2 border-t border-slate-100 flex flex-wrap gap-1.5">
                          <button
                            type="button"
                            disabled={sc.imageStatus === 'generating'}
                            onClick={() => generateSceneImage(sc.id)}
                            className="px-2.5 py-1.5 rounded-lg bg-[#0d3b2e] hover:bg-[#145543] disabled:opacity-60 text-white text-[11px] font-bold flex items-center gap-1"
                          >
                            {sc.imageStatus === 'generating' ? (
                              <Loader2 className="w-3 h-3 animate-spin" />
                            ) : sc.generatedImageUrl ? (
                              <RefreshCw className="w-3 h-3 text-amber-300" />
                            ) : (
                              <ImageIcon className="w-3 h-3 text-amber-300" />
                            )}
                            {sc.generatedImageUrl ? 'Tạo lại ảnh Gemini' : 'Tạo ảnh Gemini'}
                          </button>

                          <button
                            type="button"
                            disabled={sc.veoStatus === 'generating'}
                            onClick={() => renderSceneWithVeo(sc.id)}
                            className="px-2.5 py-1.5 rounded-lg bg-sky-700 hover:bg-sky-800 disabled:opacity-60 text-white text-[11px] font-bold flex items-center gap-1"
                          >
                            {sc.veoStatus === 'generating' ? (
                              <Loader2 className="w-3 h-3 animate-spin" />
                            ) : (
                              <Sparkles className="w-3 h-3" />
                            )}
                            {sc.veoStatus === 'generating' ? 'Đang render...' : 'Render Veo API'}
                          </button>

                          {sc.generatedImageUrl && (
                            <a
                              href={sc.generatedImageUrl}
                              download={`Canh_${idx + 1}_Gemini.png`}
                              className="px-2 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-[#0d3b2e] border border-emerald-200 text-[11px] font-semibold flex items-center gap-1"
                            >
                              <Download className="w-3 h-3" /> Ảnh
                            </a>
                          )}

                          <label className="px-2 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-semibold flex items-center gap-1 cursor-pointer">
                            <Upload className="w-3 h-3" /> Tải file
                            <input
                              type="file"
                              accept="image/*,video/*"
                              onChange={(e) => handleSceneUpload(sc.id, e)}
                              className="hidden"
                            />
                          </label>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* BƯỚC 3: TÙY BIẾN LINH ĐỘNG INTRO / OUTRO / MÀU SẮC & XUẤT VIDEO HD */}
          <div className="bg-gradient-to-r from-[#0a2d22] to-[#165943] text-white rounded-2xl p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="font-extrabold text-sm sm:text-base flex items-center gap-2">
                  <Play className="w-4 h-4 text-amber-300" />
                  Bước 3 — Tùy biến linh động &amp; Xuất Video HD (.webm)
                </h3>
                <p className="text-[11.5px] text-emerald-100 mt-0.5">
                  Ghép các cảnh quay theo đúng thời lượng từng cảnh, tông màu, Intro/Outro và phụ đề bạn tự cấu hình.
                </p>
              </div>
              <div className="flex flex-wrap gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setShowExportSettings((p) => !p)}
                  className="px-3.5 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/25 text-xs font-bold flex items-center gap-1.5"
                >
                  <Settings2 className="w-4 h-4" /> Tùy biến khung hình
                </button>
                <button
                  type="button"
                  disabled={isAssembling || scenes.length === 0}
                  onClick={assembleDownloadableVideo}
                  className="px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-50 text-slate-950 font-extrabold text-xs sm:text-sm flex items-center gap-2 shadow"
                >
                  {isAssembling ? (
                    <>
                      <Square className="w-4 h-4 animate-pulse" /> Đang xuất {assembleProgress}%
                    </>
                  ) : (
                    <>
                      <Clapperboard className="w-4 h-4" /> Xuất Video HD Ngay
                    </>
                  )}
                </button>
              </div>
            </div>

            {showExportSettings && (
              <div className="bg-black/25 border border-white/15 rounded-2xl p-4 grid sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                <label className="flex items-center gap-2 font-semibold">
                  <input type="checkbox" checked={includeIntro} onChange={(e) => setIncludeIntro(e.target.checked)} />
                  Hiển thị Intro mở đầu
                </label>
                <label className="flex items-center gap-2 font-semibold">
                  <input type="checkbox" checked={includeOutro} onChange={(e) => setIncludeOutro(e.target.checked)} />
                  Hiển thị Outro kết thúc
                </label>
                <label className="flex items-center gap-2 font-semibold">
                  <input type="checkbox" checked={showSubtitles} onChange={(e) => setShowSubtitles(e.target.checked)} />
                  Hiển thị phụ đề tiếng Việt
                </label>
                <label className="flex items-center gap-2 font-semibold">
                  <input type="checkbox" checked={showLegalBadge} onChange={(e) => setShowLegalBadge(e.target.checked)} />
                  Hiển thị nhãn góc trái
                </label>
                <label className="space-y-1">
                  <span className="text-emerald-200 font-semibold">Tông màu điện ảnh</span>
                  <select
                    value={colorGrade}
                    onChange={(e) => setColorGrade(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-white/20 text-white"
                  >
                    {Object.entries(COLOR_GRADES).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="text-emerald-200 font-semibold">Chữ watermark góc phải</span>
                  <input
                    type="text"
                    value={watermarkText}
                    onChange={(e) => setWatermarkText(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-white/20 text-white"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-emerald-200 font-semibold">Dòng thương hiệu Intro</span>
                  <input
                    type="text"
                    value={introBrand}
                    onChange={(e) => setIntroBrand(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-white/20 text-white"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-emerald-200 font-semibold">Tiêu đề Intro</span>
                  <input
                    type="text"
                    value={introTitle}
                    onChange={(e) => setIntroTitle(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-white/20 text-white"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-emerald-200 font-semibold">Phụ đề Intro</span>
                  <input
                    type="text"
                    value={introSubtitle}
                    onChange={(e) => setIntroSubtitle(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-white/20 text-white"
                  />
                </label>
                <label className="space-y-1 sm:col-span-2 lg:col-span-1">
                  <span className="text-emerald-200 font-semibold">Tiêu đề Outro</span>
                  <input
                    type="text"
                    value={outroTitle}
                    onChange={(e) => setOutroTitle(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-white/20 text-white"
                  />
                </label>
                <label className="space-y-1 sm:col-span-2">
                  <span className="text-emerald-200 font-semibold">Chú thích Outro</span>
                  <input
                    type="text"
                    value={outroSubtitle}
                    onChange={(e) => setOutroSubtitle(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-white/20 text-white"
                  />
                </label>
              </div>
            )}

            {isAssembling && (
              <div className="w-full h-2.5 rounded-full bg-white/20 overflow-hidden">
                <div
                  className="h-full bg-amber-300 transition-all duration-200"
                  style={{ width: `${assembleProgress}%` }}
                />
              </div>
            )}

            <canvas ref={canvasRef} className="hidden" />

            {assembledVideoUrl && (
              <div className="bg-black/30 rounded-2xl p-4 space-y-3 border border-white/15">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" /> Video hoàn chỉnh đã sẵn sàng!
                  </span>
                  <a
                    href={assembledVideoUrl}
                    download={`LamNghiep_GisVN_${Date.now()}.webm`}
                    className="px-4 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold flex items-center gap-1.5"
                  >
                    <Download className="w-4 h-4" /> Tải video (.webm)
                  </a>
                </div>
                <video
                  src={assembledVideoUrl}
                  controls
                  className="w-full max-h-[420px] rounded-xl bg-black mx-auto"
                />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
