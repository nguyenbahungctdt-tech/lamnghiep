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
  Wand2
} from 'lucide-react';

export interface VideoScene {
  id: string;
  title: string;
  durationSec: number;
  narration: string;
  subtitle: string;
  legalBadge: string;
  veoPrompt: string;
  ambientAudio: string;
  cameraMotion: 'zoom-in' | 'zoom-out' | 'pan-left' | 'pan-right';
  imageUrl: string;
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

const FOREST_BACKDROPS = [
  'https://images.unsplash.com/photo-1448375240586-882707db888b?auto=format&fit=crop&w=1280&q=85',
  'https://images.unsplash.com/photo-1511497584788-876760111969?auto=format&fit=crop&w=1280&q=85',
  'https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?auto=format&fit=crop&w=1280&q=85',
  'https://images.unsplash.com/photo-1518531933037-91b2f5f229cc?auto=format&fit=crop&w=1280&q=85',
  'https://images.unsplash.com/photo-1473448912268-2022ce9509d8?auto=format&fit=crop&w=1280&q=85'
];

const VEO_MODELS = [
  { id: 'veo-3.1-generate-preview', label: 'Veo 3.1 Preview (Mới nhất, có âm thanh)' },
  { id: 'veo-3.0-generate-001', label: 'Veo 3.0 (Chất lượng điện ảnh)' },
  { id: 'veo-2.0-generate-001', label: 'Veo 2.0 (Ổn định, tiết kiệm)' }
];

function buildFallbackStoryboard(
  topic: string,
  sourceText: string,
  legalCode: string,
  sceneCount: number
): VideoScene[] {
  const cleanSrc = sourceText
    .replace(/[#*`>]/g, '')
    .replace(/\[\d+\]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  const sentences = cleanSrc
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 25);

  const badge = legalCode || 'Bộ NN&MT · Gis.vn';
  const templates: {
    title: string;
    motion: VideoScene['cameraMotion'];
    prompt: string;
    audio: string;
    defaultNarr: string;
    defaultSub: string;
  }[] = [
    {
      title: 'Cảnh mở đầu — Toàn cảnh rừng Việt Nam',
      motion: 'zoom-in',
      prompt: `Photorealistic 4K cinematic drone shot sweeping over lush misty tropical rainforest mountains in Vietnam's Central Highlands at golden sunrise, soft volumetric fog between ancient tree canopies, natural documentary lighting, ARRI Alexa 35 aesthetic, ultra-detailed foliage, steady aerial movement, no text or watermarks. Context: ${topic}`,
      audio: 'Ambient dawn forest wind, distant tropical birds, subtle warm cinematic underscore',
      defaultNarr: `Chào mừng bạn đến với bản tin Thông tin Lâm nghiệp - Gis.vn. Hôm nay, chúng ta cùng tìm hiểu chi tiết về: ${topic}.`,
      defaultSub: topic.slice(0, 95)
    },
    {
      title: 'Cảnh 2 — Thực địa tuần tra & kiểm tra rừng',
      motion: 'pan-right',
      prompt: `Ultra-realistic documentary footage of two Vietnamese forest rangers in authentic dark green uniforms walking carefully along a mossy forest trail checking boundary markers and taking GPS readings on a rugged tablet, dappled sunlight filtering through dense bamboo and hardwood trees, handheld cinema camera, shallow depth of field, natural skin texture, authentic Vietnam terrain, no text.`,
      audio: 'Footsteps on dry leaves, rustling foliage, faint radio beep, natural forest ambience',
      defaultNarr:
        sentences[0] ||
        `Trong thực tiễn quản lý và bảo vệ rừng, việc nắm đúng quy định và quy trình kỹ thuật giúp lực lượng kiểm lâm và chủ rừng triển khai chính xác, minh bạch.`,
      defaultSub: (sentences[0] || `Áp dụng đúng quy định hiện hành theo ${badge}`).slice(0, 100)
    },
    {
      title: 'Cảnh 3 — Hướng dẫn nghiệp vụ & bản đồ GIS',
      motion: 'pan-left',
      prompt: `Realistic close-up to medium shot of a Vietnamese forestry engineer in a field station inspecting detailed digital topographic forest maps on a laptop screen alongside printed VN-2000 maps and a compass, natural daylight coming through an open wooden window overlooking green pine hills, authentic documentary cinematography, crisp focus, no legible fake text.`,
      audio: 'Subtle paper rustle, soft keyboard taps, calm informative narrator pacing',
      defaultNarr:
        sentences[1] ||
        `Các bước trọng tâm gồm: đối chiếu hồ sơ hiện trạng, kiểm tra điều kiện hiệu lực văn bản, đo đếm ngoài thực địa và hoàn thiện báo cáo theo đúng biểu mẫu quy định.`,
      defaultSub: (sentences[1] || 'Thực hiện đúng trình tự, hồ sơ & biểu mẫu kỹ thuật').slice(0, 100)
    },
    {
      title: 'Cảnh 4 — Giám sát bền vững & tương lai xanh',
      motion: 'zoom-out',
      prompt: `Breathtaking photorealistic slow aerial pullback revealing a thriving green Vietnamese forest valley with a small clear stream winding through protected woodland under clear late-afternoon sunlight, slight atmospheric haze, symbolizing sustainable forestry and carbon conservation, National Geographic documentary quality, smooth drone ascent, 24fps, no text.`,
      audio: 'Gentle flowing stream, uplifting subtle acoustic strings, peaceful fade out',
      defaultNarr:
        sentences[2] ||
        `Tuân thủ đúng pháp luật lâm nghiệp là nền tảng bảo vệ tài nguyên rừng bền vững. Truy cập lamnghiep.gis.vn để tra cứu toàn văn và tính định mức chi tiết.`,
      defaultSub: 'Bảo vệ rừng bền vững · Thông tin Lâm nghiệp - Gis.vn'
    },
    {
      title: 'Cảnh 5 — Tổng kết & Căn cứ pháp lý',
      motion: 'zoom-in',
      prompt: `Photorealistic macro cinematic shot of fresh green forest seedlings planted in rich dark soil with morning dew drops glistening in warm sunlight, shallow depth of field with blurred tall forest trees in background, calm hopeful atmosphere, authentic nature documentary cinematography, 4K.`,
      audio: 'Soft morning breeze, gentle piano resolution',
      defaultNarr: `Cảm ơn bạn đã theo dõi chuyên đề cùng Thông tin Lâm nghiệp - Gis.vn. Hãy đối chiếu văn bản gốc tại mae.gov.vn khi lập hồ sơ chính thức.`,
      defaultSub: `Căn cứ: ${badge} · lamnghiep.gis.vn`
    }
  ];

  return templates.slice(0, sceneCount).map((tpl, idx) => ({
    id: `sc-${Date.now()}-${idx}`,
    title: tpl.title,
    durationSec: 8,
    narration: tpl.defaultNarr,
    subtitle: tpl.defaultSub,
    legalBadge: badge,
    veoPrompt: tpl.prompt,
    ambientAudio: tpl.audio,
    cameraMotion: tpl.motion,
    imageUrl: FOREST_BACKDROPS[idx % FOREST_BACKDROPS.length],
    veoStatus: 'idle'
  }));
}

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
  const [topic, setTopic] = useState(initialTopic || 'Quy định quản lý & bảo vệ rừng bền vững');
  const [sourceText, setSourceText] = useState(initialSourceText || '');
  const [style, setStyle] = useState('Phóng sự thực tế (National Geographic)');
  const [aspectRatio, setAspectRatio] = useState<'16:9' | '9:16'>('16:9');
  const [sceneCount, setSceneCount] = useState(4);
  const [veoModel, setVeoModel] = useState(VEO_MODELS[0].id);

  const [scenes, setScenes] = useState<VideoScene[]>([]);
  const [directorThought, setDirectorThought] = useState('');
  const [showThought, setShowThought] = useState(true);
  const [isScripting, setIsScripting] = useState(false);

  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [isAssembling, setIsAssembling] = useState(false);
  const [assembleProgress, setAssembleProgress] = useState(0);
  const [assembledVideoUrl, setAssembledVideoUrl] = useState<string | null>(null);
  const [isSpeakingNarr, setIsSpeakingNarr] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      setTopic(initialTopic || 'Quy định quản lý & bảo vệ rừng bền vững');
      setSourceText(initialSourceText || '');
      setScenes(
        buildFallbackStoryboard(
          initialTopic || 'Quy định quản lý & bảo vệ rừng bền vững',
          initialSourceText || '',
          initialLegalCode || '',
          sceneCount
        )
      );
      setAssembledVideoUrl(null);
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

  const copyText = (text: string, id: string, msg = 'Đã sao chép prompt!') => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedId(id);
    onTriggerToast?.(msg);
    setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
  };

  // Bước 1: Dùng Gemini 2.5 Flash (bật Thinking thật) để viết kịch bản & Veo prompt điện ảnh
  const generateStoryboardWithGemini = async () => {
    if (!geminiKey.trim()) {
      setScenes(buildFallbackStoryboard(topic, sourceText, initialLegalCode || '', sceneCount));
      onTriggerToast?.('Chưa gắn Gemini API Key — đã tạo kịch bản mẫu chuẩn. Kết nối Gemini để AI đạo diễn sâu hơn!');
      return;
    }

    setIsScripting(true);
    setDirectorThought('');
    try {
      const directorPrompt = `Bạn là Đạo diễn phim tài liệu Lâm nghiệp & Chuyên gia Prompt Google Veo 3.
NHIỆM VỤ: Hãy suy nghĩ kỹ về cách chuyển thể chủ đề và nội dung pháp lý/nghiệp vụ sau thành một VIDEO NGẮN CHÂN THẬT NHẤT (phong cách: ${style}, tỷ lệ khung hình: ${aspectRatio}, đúng ${sceneCount} cảnh quay, mỗi cảnh 8 giây).

CHỦ ĐỀ: ${topic}
CĂN CỨ PHÁP LÝ GỐC: ${initialLegalCode || 'Bộ NN&MT / lamnghiep.gis.vn'}
NỘI DUNG THAM CHIẾU:
${sourceText.slice(0, 4500) || '(Không có văn bản đính kèm — hãy dựa trên kiến thức chuẩn về lâm nghiệp Việt Nam)'}

YÊU CẦU BẮT BUỘC:
- Trả về DUY NHẤT một mảng JSON hợp lệ (không bọc text ngoài JSON), đúng ${sceneCount} phần tử.
- Mỗi phần tử có cấu trúc:
  {
    "title": "Tên ngắn cảnh quay tiếng Việt",
    "durationSec": 8,
    "narration": "Lời thuyết minh tiếng Việt tự nhiên, chân thật, truyền cảm, dễ nghe (~22-32 từ)",
    "subtitle": "Phụ đề ngắn gọn trên màn hình (≤ 95 ký tự)",
    "legalBadge": "Mã văn bản hoặc nguồn ngắn gọn",
    "veoPrompt": "Ultra-detailed photorealistic English prompt for Google Veo 3 specifying: real Vietnam forest location/environment, authentic Vietnamese rangers/engineers if relevant, exact camera movement (drone/handheld/macro/tracking), lens/lighting (golden hour/overcast/dappled sunlight), natural textures, realistic motion, 4K documentary realism, NO text/watermarks/subtitles inside frame.",
    "ambientAudio": "Cues for natural ambient sound & music in English",
    "cameraMotion": "zoom-in" | "zoom-out" | "pan-left" | "pan-right"
  }
- Giữ đúng tinh thần nội dung pháp lý, KHÔNG bịa đặt số hiệu văn bản.`;

      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
          geminiKey.trim()
        )}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: directorPrompt }] }],
            generationConfig: {
              temperature: 0.45,
              thinkingConfig: { includeThoughts: true, thinkingBudget: 2048 }
            }
          })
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
      const answer = parts
        .filter((p) => !p.thought && p.text)
        .map((p) => p.text)
        .join('\n')
        .trim();

      if (thought) setDirectorThought(thought);

      const jsonMatch = answer.match(/\[[\s\S]*\]/);
      if (!jsonMatch) throw new Error('Không trích xuất được mảng JSON storyboard');
      const parsed = JSON.parse(jsonMatch[0]);
      if (!Array.isArray(parsed) || parsed.length === 0) throw new Error('Storyboard rỗng');

      const mapped: VideoScene[] = parsed.slice(0, sceneCount).map((it: Partial<VideoScene>, i: number) => ({
        id: `sc-${Date.now()}-${i}`,
        title: it.title || `Cảnh ${i + 1}`,
        durationSec: Math.min(10, Math.max(4, Number(it.durationSec) || 8)),
        narration: it.narration || '',
        subtitle: (it.subtitle || it.narration || '').slice(0, 110),
        legalBadge: it.legalBadge || initialLegalCode || 'Bộ NN&MT · Gis.vn',
        veoPrompt: it.veoPrompt || '',
        ambientAudio: it.ambientAudio || 'Natural forest ambience',
        cameraMotion: (['zoom-in', 'zoom-out', 'pan-left', 'pan-right'].includes(it.cameraMotion || '')
          ? it.cameraMotion
          : 'zoom-in') as VideoScene['cameraMotion'],
        imageUrl: FOREST_BACKDROPS[i % FOREST_BACKDROPS.length],
        veoStatus: 'idle'
      }));
      setScenes(mapped);
      onTriggerToast?.(`Gemini đã suy nghĩ & đạo diễn xong ${mapped.length} cảnh quay chân thật!`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Lỗi không xác định';
      setScenes(buildFallbackStoryboard(topic, sourceText, initialLegalCode || '', sceneCount));
      onTriggerToast?.(`Không gọi được Gemini (${msg}), đã dùng kịch bản đạo diễn chuẩn.`);
    } finally {
      setIsScripting(false);
    }
  };

  // Bước 2A: Gọi trực tiếp Google Veo API (predictLongRunning) cho từng cảnh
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
      const submitRes = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${veoModel}:predictLongRunning`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': key
          },
          body: JSON.stringify({
            instances: [{ prompt: target.veoPrompt }],
            parameters: {
              sampleCount: 1,
              aspectRatio,
              durationSeconds: Math.min(8, Math.max(5, target.durationSec))
            }
          })
        }
      );

      if (!submitRes.ok) {
        const errBody = await submitRes.text().catch(() => '');
        if (submitRes.status === 403 || submitRes.status === 429 || errBody.toLowerCase().includes('billing')) {
          throw new Error(
            'Veo API yêu cầu tài khoản Gemini API có bật thanh toán (Pay-as-you-go). Bạn có thể bấm "Mở Gemini Web / Veo" để tạo bằng tài khoản Google AI Pro/Ultra hoặc bấm "Xuất Video HD (.webm)" ngay bên dưới.'
          );
        }
        throw new Error(`Veo trả về HTTP ${submitRes.status}: ${errBody.slice(0, 140)}`);
      }

      const op = await submitRes.json();
      const opName: string = op?.name || '';
      if (!opName) throw new Error('Không nhận được mã tác vụ render (operation name) từ Veo.');

      // Poll tối đa ~3 phút (24 lần × 7.5s)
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

      if (!done || !opData) {
        throw new Error('Render Veo mất quá lâu (timeout). Vui lòng thử lại hoặc dùng Gemini Web.');
      }
      if (opData?.error?.message) {
        throw new Error(opData.error.message);
      }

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
        // Fetch video kèm API key để tạo blob phát được trực tiếp trên trình duyệt
        const dlRes = await fetch(
          videoUri.includes('key=')
            ? videoUri
            : `${videoUri}${videoUri.includes('?') ? '&' : '?'}key=${encodeURIComponent(key)}`
        );
        if (dlRes.ok) {
          finalUrl = URL.createObjectURL(await dlRes.blob());
        } else {
          finalUrl = videoUri;
        }
      }

      if (!finalUrl) throw new Error('Veo hoàn tất nhưng không trả về tệp video.');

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
      onTriggerToast?.(`Đã render xong cảnh "${target.title}" bằng Google Veo!`);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Lỗi kết nối Veo API.';
      setScenes((prev) =>
        prev.map((s) => (s.id === sceneId ? { ...s, veoStatus: 'error', veoError: message } : s))
      );
    }
  };

  // Tải ảnh / video thật của người dùng vào từng cảnh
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
    onTriggerToast?.(`Đã nạp ${isVid ? 'video' : 'ảnh'} "${file.name}" vào cảnh quay.`);
    e.target.value = '';
  };

  // Bước 2B: Copy Master Prompt & mở Gemini Web App để đăng nhập & render Veo trực tiếp
  const buildMasterPrompt = () => {
    const sceneLines = scenes
      .map(
        (s, i) =>
          `[Scene ${i + 1} - ${s.durationSec}s - ${s.title}]\nVisual Prompt: ${s.veoPrompt}\nAudio/SFX: ${s.ambientAudio}\nVietnamese Voiceover: "${s.narration}"\nSubtitle: "${s.subtitle}"`
      )
      .join('\n\n');
    return `Create a photorealistic, cinematic documentary video (${aspectRatio}, style: ${style}) about "${topic}" (Reference: ${initialLegalCode || 'Vietnam Forestry Portal - lamnghiep.gis.vn'}).\n\n${sceneLines}`;
  };

  const openGeminiWebWithPrompt = () => {
    copyText(buildMasterPrompt(), 'master', 'Đã sao chép Master Prompt! Dán vào Gemini / Veo để tạo video.');
    window.open('https://gemini.google.com/app', '_blank', 'noopener,noreferrer');
  };

  // Nghe thuyết minh toàn bộ kịch bản bằng tiếng Việt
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
    const script = scenes.map((s) => s.narration).join('. ');
    const utter = new SpeechSynthesisUtterance(script);
    utter.lang = 'vi-VN';
    utter.rate = 0.98;
    utter.onend = () => setIsSpeakingNarr(false);
    utter.onerror = () => setIsSpeakingNarr(false);
    setIsSpeakingNarr(true);
    window.speechSynthesis.speak(utter);
  };

  // Bước 2C: Ghép & xuất Video HD (.webm) hoàn chỉnh trực tiếp trên trình duyệt
  const assembleDownloadableVideo = async () => {
    if (isAssembling || scenes.length === 0) return;
    if (typeof MediaRecorder === 'undefined') {
      onTriggerToast?.('Trình duyệt hiện tại không hỗ trợ MediaRecorder để xuất video.');
      return;
    }

    setIsAssembling(true);
    setAssembleProgress(2);
    setAssembledVideoUrl(null);

    const width = aspectRatio === '16:9' ? 1280 : 720;
    const height = aspectRatio === '16:9' ? 720 : 1280;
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

    // Tải trước media từng cảnh
    const loadedMedia = await Promise.all(
      scenes.map(async (s) => {
        if (s.customMediaType === 'video' && s.customMediaUrl) {
          return { kind: 'video' as const, el: await loadVid(s.customMediaUrl) };
        }
        const imgUrl = s.customMediaUrl || s.imageUrl;
        return { kind: 'image' as const, el: await loadImg(imgUrl) };
      })
    );

    const fps = 24;
    const stream = canvas.captureStream(fps);
    const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
      ? 'video/webm;codecs=vp9'
      : 'video/webm';
    const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 3_000_000 });
    const chunks: BlobPart[] = [];
    recorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) chunks.push(ev.data);
    };

    const donePromise = new Promise<string>((resolve) => {
      recorder.onstop = () => {
        const blob = new Blob(chunks, { type: 'video/webm' });
        resolve(URL.createObjectURL(blob));
      };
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

    const drawFrameWait = () => new Promise((r) => setTimeout(r, 1000 / fps));

    // Intro (2.2s)
    const introFrames = Math.round(2.2 * fps);
    for (let f = 0; f < introFrames; f++) {
      const p = f / introFrames;
      const grad = ctx.createLinearGradient(0, 0, width, height);
      grad.addColorStop(0, '#072219');
      grad.addColorStop(1, '#145543');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);
      ctx.globalAlpha = Math.min(1, p * 2.2);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fbbf24';
      ctx.font = `bold ${aspectRatio === '16:9' ? 22 : 20}px system-ui, sans-serif`;
      ctx.fillText('THÔNG TIN LÂM NGHIỆP - GIS.VN', width / 2, height * 0.36);

      ctx.fillStyle = '#ffffff';
      ctx.font = `800 ${aspectRatio === '16:9' ? 44 : 36}px system-ui, sans-serif`;
      const titleLines = wrapCanvasText(ctx, topic, width * 0.8);
      titleLines.slice(0, 3).forEach((ln, idx) => {
        ctx.fillText(ln, width / 2, height * 0.46 + idx * (aspectRatio === '16:9' ? 54 : 46));
      });

      ctx.fillStyle = '#a7f3d0';
      ctx.font = `600 20px system-ui, sans-serif`;
      ctx.fillText(initialLegalCode || 'Chuyên đề Nghiệp vụ & Pháp luật Lâm nghiệp', width / 2, height * 0.72);
      ctx.globalAlpha = 1;
      setAssembleProgress(Math.round((f / introFrames) * 8));
      await drawFrameWait();
    }

    // Các cảnh quay (mỗi cảnh ~4s mượt để xuất nhanh trong trình duyệt, vẫn đủ đọc phụ đề)
    const clipSec = 4.2;
    for (let si = 0; si < scenes.length; si++) {
      const sc = scenes[si];
      const media = loadedMedia[si];
      if (media.kind === 'video' && media.el) {
        try {
          media.el.currentTime = 0;
          await media.el.play();
        } catch {
          // ignore autoplay error
        }
      }

      const totalF = Math.round(clipSec * fps);
      for (let f = 0; f < totalF; f++) {
        const p = f / totalF;
        ctx.fillStyle = '#072219';
        ctx.fillRect(0, 0, width, height);

        if (media.kind === 'video' && media.el && media.el.videoWidth > 0) {
          drawCover(media.el, media.el.videoWidth, media.el.videoHeight, p, sc.cameraMotion);
        } else if (media.kind === 'image' && media.el && media.el.naturalWidth > 0) {
          drawCover(media.el, media.el.naturalWidth, media.el.naturalHeight, p, sc.cameraMotion);
        } else {
          const g = ctx.createLinearGradient(0, 0, width, height);
          g.addColorStop(0, '#0d3b2e');
          g.addColorStop(1, '#1b6950');
          ctx.fillStyle = g;
          ctx.fillRect(0, 0, width, height);
        }

        // Phủ vignette điện ảnh phía dưới để phụ đề cực rõ nét
        const shade = ctx.createLinearGradient(0, height * 0.55, 0, height);
        shade.addColorStop(0, 'rgba(0,0,0,0)');
        shade.addColorStop(1, 'rgba(2,18,12,0.88)');
        ctx.fillStyle = shade;
        ctx.fillRect(0, height * 0.55, width, height * 0.45);

        // Huy hiệu góc trên trái
        ctx.fillStyle = 'rgba(13,59,46,0.88)';
        const badgeText = sc.legalBadge || 'Gis.vn Lâm nghiệp';
        ctx.font = 'bold 18px system-ui, sans-serif';
        const bw = Math.min(width - 60, ctx.measureText(badgeText).width + 32);
        ctx.beginPath();
        ctx.roundRect(28, 28, bw, 36, 18);
        ctx.fill();
        ctx.fillStyle = '#fbbf24';
        ctx.textAlign = 'left';
        ctx.fillText(badgeText, 44, 52);

        // Watermark góc trên phải
        ctx.textAlign = 'right';
        ctx.fillStyle = 'rgba(255,255,255,0.85)';
        ctx.font = '600 17px system-ui, sans-serif';
        ctx.fillText('lamnghiep.gis.vn', width - 28, 52);

        // Phụ đề tiếng Việt ở dưới
        ctx.textAlign = 'center';
        ctx.fillStyle = '#ffffff';
        ctx.font = `700 ${aspectRatio === '16:9' ? 28 : 26}px system-ui, sans-serif`;
        const subLines = wrapCanvasText(ctx, sc.subtitle || sc.narration, width * 0.86);
        const startY = height - 48 - (subLines.slice(0, 3).length - 1) * 38;
        subLines.slice(0, 3).forEach((ln, li) => {
          ctx.fillText(ln, width / 2, startY + li * 38);
        });

        // Thanh tiến trình video phía đáy
        const overall = (si + p) / scenes.length;
        ctx.fillStyle = 'rgba(255,255,255,0.22)';
        ctx.fillRect(0, height - 6, width, 6);
        ctx.fillStyle = '#34d399';
        ctx.fillRect(0, height - 6, width * overall, 6);

        // Hiệu ứng fade nhẹ đầu/cuối cảnh
        if (f < 8) {
          ctx.fillStyle = `rgba(0,0,0,${(1 - f / 8) * 0.5})`;
          ctx.fillRect(0, 0, width, height);
        }

        setAssembleProgress(Math.round(8 + overall * 86));
        await drawFrameWait();
      }
      if (media.kind === 'video' && media.el) {
        media.el.pause();
      }
    }

    // Outro (1.8s)
    const outroFrames = Math.round(1.8 * fps);
    for (let f = 0; f < outroFrames; f++) {
      ctx.fillStyle = '#072219';
      ctx.fillRect(0, 0, width, height);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#34d399';
      ctx.font = 'bold 24px system-ui, sans-serif';
      ctx.fillText('THÔNG TIN LÂM NGHIỆP - GIS.VN', width / 2, height * 0.44);
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 32px system-ui, sans-serif';
      ctx.fillText('Tra cứu văn bản · Định mức · Bảo vệ rừng', width / 2, height * 0.53);
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '500 20px system-ui, sans-serif';
      ctx.fillText('Nguồn pháp lý chính thống: mae.gov.vn', width / 2, height * 0.62);
      setAssembleProgress(Math.round(94 + (f / outroFrames) * 6));
      await drawFrameWait();
    }

    recorder.stop();
    const outUrl = await donePromise;
    setAssembledVideoUrl(outUrl);
    setAssembleProgress(100);
    setIsAssembling(false);
    onTriggerToast?.('Đã xuất xong video HD (.webm)! Bạn có thể xem trực tiếp hoặc tải xuống.');
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4">
      <div className="bg-white rounded-3xl max-w-6xl w-full max-h-[93vh] overflow-hidden shadow-2xl border border-slate-200 flex flex-col">
        {/* HEADER */}
        <div className="bg-gradient-to-r from-[#072219] via-[#0d3b2e] to-[#17644b] text-white px-5 py-4 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-amber-400/20 border border-amber-300/40 flex items-center justify-center shrink-0">
              <Clapperboard className="w-5 h-5 text-amber-300" />
            </div>
            <div className="min-w-0">
              <h2 className="font-extrabold text-sm sm:text-base truncate">
                Studio Tạo Video AI Chân Thật (Gemini Thinking + Google Veo)
              </h2>
              <p className="text-[11px] text-emerald-100 truncate">
                Tự động suy nghĩ kịch bản theo Gemini · Render clip thực tế bằng Veo API hoặc mở Gemini Web · Ghép xuất video HD (.webm)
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
          {/* THANH KẾT NỐI GEMINI / GOOGLE */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-xs">
              <span
                className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                  geminiKey ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'
                }`}
              />
              <span className="text-slate-700">
                {geminiKey ? (
                  <>
                    Đã kết nối <strong className="text-[#0d3b2e]">Gemini API</strong> (sẵn sàng suy nghĩ đạo diễn &amp; gọi Veo API)
                  </>
                ) : (
                  <>
                    Chưa đăng nhập / gắn <strong className="text-amber-800">Gemini API Key</strong> — vẫn xem kịch bản mẫu &amp; xuất video HD miễn phí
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

          {/* BƯỚC 1: THIẾT LẬP & GEMINI ĐẠO DIỄN */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-extrabold text-sm text-slate-900 flex items-center gap-2">
                <Wand2 className="w-4 h-4 text-[#0d6e52]" />
                Bước 1 — Gemini suy nghĩ &amp; lên kịch bản quay chân thật
              </h3>
              <button
                type="button"
                disabled={isScripting}
                onClick={generateStoryboardWithGemini}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#0d3b2e] to-[#1b8a64] hover:opacity-95 disabled:opacity-60 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm"
              >
                {isScripting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                {isScripting ? 'Gemini đang suy nghĩ...' : 'Tạo kịch bản bằng Gemini Thinking'}
              </button>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              <label className="sm:col-span-2 space-y-1">
                <span className="font-bold text-slate-700">Chủ đề / Tiêu đề video</span>
                <input
                  type="text"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:border-[#0d6e52]"
                />
              </label>
              <label className="space-y-1">
                <span className="font-bold text-slate-700">Tỷ lệ khung hình</span>
                <select
                  value={aspectRatio}
                  onChange={(e) => setAspectRatio(e.target.value as '16:9' | '9:16')}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white"
                >
                  <option value="16:9">16:9 Ngang (YouTube / Báo cáo)</option>
                  <option value="9:16">9:16 Dọc (Reels / TikTok / Shorts)</option>
                </select>
              </label>
              <label className="space-y-1">
                <span className="font-bold text-slate-700">Số cảnh quay (mỗi cảnh 8s)</span>
                <select
                  value={sceneCount}
                  onChange={(e) => setSceneCount(Number(e.target.value))}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white"
                >
                  <option value={3}>3 cảnh (~24 giây)</option>
                  <option value={4}>4 cảnh (~32 giây)</option>
                  <option value={5}>5 cảnh (~40 giây)</option>
                </select>
              </label>
              <label className="sm:col-span-2 space-y-1">
                <span className="font-bold text-slate-700">Phong cách hình ảnh điện ảnh</span>
                <select
                  value={style}
                  onChange={(e) => setStyle(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white"
                >
                  <option>Phóng sự thực tế (National Geographic)</option>
                  <option>Bản tin Kiểm lâm &amp; Bảo vệ rừng</option>
                  <option>Hướng dẫn nghiệp vụ thực địa</option>
                  <option>Tuyên truyền người dân &amp; chủ rừng</option>
                </select>
              </label>
              <label className="sm:col-span-2 space-y-1">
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
              <span className="font-bold text-slate-700">Nội dung nguồn để Gemini chuyển thể (đã lấy sẵn từ câu trả lời / văn bản)</span>
              <textarea
                rows={2}
                value={sourceText}
                onChange={(e) => setSourceText(e.target.value)}
                placeholder="Dán nội dung hướng dẫn, điều khoản hoặc báo cáo cần dựng thành video..."
                className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:border-[#0d6e52]"
              />
            </label>

            {/* QUÁ TRÌNH SUY NGHĨ THẬT CỦA GEMINI */}
            {directorThought && (
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 overflow-hidden">
                <button
                  type="button"
                  onClick={() => setShowThought((p) => !p)}
                  className="w-full px-4 py-2.5 flex items-center justify-between text-xs font-bold text-[#0d3b2e]"
                >
                  <span className="flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-[#1b8a64]" />
                    Quá trình suy nghĩ đạo diễn của Gemini 2.5 Flash
                  </span>
                  {showThought ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </button>
                {showThought && (
                  <pre className="px-4 pb-3 text-[11px] text-slate-700 whitespace-pre-wrap font-sans leading-relaxed max-h-40 overflow-y-auto">
                    {directorThought}
                  </pre>
                )}
              </div>
            )}
          </div>

          {/* BƯỚC 2: DANH SÁCH CẢNH QUAY & RENDER VEO */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-extrabold text-sm text-slate-900 flex items-center gap-2">
                <Film className="w-4 h-4 text-[#0d6e52]" />
                Bước 2 — Storyboard {scenes.length} cảnh quay &amp; Render video thực tế
              </h3>
              <div className="flex flex-wrap gap-2">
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
                  {isSpeakingNarr ? 'Dừng đọc thuyết minh' : 'Nghe thuyết minh'}
                </button>
                <button
                  type="button"
                  onClick={() => copyText(buildMasterPrompt(), 'master-top', 'Đã sao chép toàn bộ Master Prompt cho Gemini/Veo!')}
                  className="px-3 py-1.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-800 text-xs font-bold flex items-center gap-1.5"
                >
                  {copiedId === 'master-top' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  Copy Master Prompt
                </button>
              </div>
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              {scenes.map((sc, idx) => (
                <div
                  key={sc.id}
                  className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm flex flex-col"
                >
                  {/* Khung xem trước ảnh/video của cảnh */}
                  <div className="relative h-44 bg-slate-900 overflow-hidden">
                    {sc.customMediaType === 'video' && sc.customMediaUrl ? (
                      <video
                        src={sc.customMediaUrl}
                        controls
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <img
                        src={sc.customMediaUrl || sc.imageUrl}
                        alt={sc.title}
                        className="w-full h-full object-cover"
                      />
                    )}
                    <div className="absolute top-2 left-2 px-2.5 py-0.5 rounded-full bg-[#0d3b2e]/90 text-amber-300 text-[10px] font-bold">
                      Cảnh {idx + 1} · {sc.durationSec}s
                    </div>
                    {sc.veoStatus === 'done' && (
                      <div className="absolute top-2 right-2 px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-bold flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3" /> Video Veo thật
                      </div>
                    )}
                    <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/80 to-transparent px-3 py-2 text-[11px] text-white font-semibold line-clamp-2">
                      {sc.subtitle}
                    </div>
                  </div>

                  {/* Nội dung biên tập cảnh */}
                  <div className="p-3.5 space-y-2.5 text-xs flex-1 flex flex-col justify-between">
                    <div className="space-y-2">
                      <div className="font-extrabold text-slate-900">{sc.title}</div>
                      <label className="block space-y-1">
                        <span className="text-[10px] font-bold uppercase text-slate-500">Lời thuyết minh tiếng Việt</span>
                        <textarea
                          rows={2}
                          value={sc.narration}
                          onChange={(e) =>
                            setScenes((prev) =>
                              prev.map((x) => (x.id === sc.id ? { ...x, narration: e.target.value } : x))
                            )
                          }
                          className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg text-[11.5px]"
                        />
                      </label>
                      <label className="block space-y-1">
                        <span className="text-[10px] font-bold uppercase text-slate-500">Prompt Veo điện ảnh (EN)</span>
                        <textarea
                          rows={2}
                          value={sc.veoPrompt}
                          onChange={(e) =>
                            setScenes((prev) =>
                              prev.map((x) => (x.id === sc.id ? { ...x, veoPrompt: e.target.value } : x))
                            )
                          }
                          className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg text-[11px] text-slate-600 bg-slate-50"
                        />
                      </label>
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
                        disabled={sc.veoStatus === 'generating'}
                        onClick={() => renderSceneWithVeo(sc.id)}
                        className="px-2.5 py-1.5 rounded-lg bg-[#0d3b2e] hover:bg-[#145543] disabled:opacity-60 text-white text-[11px] font-bold flex items-center gap-1"
                      >
                        {sc.veoStatus === 'generating' ? (
                          <Loader2 className="w-3 h-3 animate-spin" />
                        ) : (
                          <Sparkles className="w-3 h-3 text-amber-300" />
                        )}
                        {sc.veoStatus === 'generating' ? 'Đang render Veo...' : 'Render bằng Veo API'}
                      </button>

                      <button
                        type="button"
                        onClick={() => copyText(sc.veoPrompt, sc.id, `Đã copy Prompt cảnh ${idx + 1}!`)}
                        className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-semibold flex items-center gap-1"
                      >
                        {copiedId === sc.id ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                        Copy Prompt
                      </button>

                      <label className="px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-[#0d3b2e] border border-emerald-200 text-[11px] font-semibold flex items-center gap-1 cursor-pointer">
                        <Upload className="w-3 h-3" /> Ảnh/Video riêng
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
              ))}
            </div>
          </div>

          {/* BƯỚC 3: GHÉP & XUẤT VIDEO HD HOÀN CHỈNH */}
          <div className="bg-gradient-to-r from-[#0a2d22] to-[#165943] text-white rounded-2xl p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="font-extrabold text-sm sm:text-base flex items-center gap-2">
                  <Play className="w-4 h-4 text-amber-300" />
                  Bước 3 — Ghép hoàn chỉnh &amp; Xuất Video HD (.webm)
                </h3>
                <p className="text-[11.5px] text-emerald-100 mt-0.5">
                  Tự động ghép Intro thương hiệu, các cảnh quay (ưu tiên clip Veo thật hoặc ảnh/video bạn tải lên), hiệu ứng lia máy Ken Burns, phụ đề tiếng Việt, huy hiệu văn bản &amp; Outro.
                </p>
              </div>
              <button
                type="button"
                disabled={isAssembling}
                onClick={assembleDownloadableVideo}
                className="px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-60 text-slate-950 font-extrabold text-xs sm:text-sm flex items-center justify-center gap-2 shrink-0 shadow"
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
                  className="w-full max-h-[400px] rounded-xl bg-black mx-auto"
                />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
