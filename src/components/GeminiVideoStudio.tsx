import React, { useState, useRef, useEffect } from 'react';
import {
  X,
  Sparkles,
  Key,
  ExternalLink,
  Copy,
  Check,
  Loader2,
  Download,
  Upload,
  Volume2,
  VolumeX,
  ChevronDown,
  ChevronUp,
  Clapperboard,
  AlertCircle,
  CheckCircle2,
  Lightbulb,
  SlidersHorizontal,
  RefreshCw,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  Film,
  Image as ImageIcon,
  Wand2
} from 'lucide-react';

interface ScriptIdea {
  title: string;
  angle: string;
  tone: string;
  hook: string;
  visualStyle: string;
  scenes: number;
}

interface SceneItem {
  id: string;
  title: string;
  durationSec: number;
  narration: string;
  subtitle: string;
  badge: string;
  imagePrompt: string;
  veoPrompt: string;
  motion: 'zoom-in' | 'zoom-out' | 'pan-left' | 'pan-right';
  imageUrl?: string;
  videoUrl?: string;
  imgState: 'idle' | 'loading' | 'done' | 'error';
  veoState: 'idle' | 'loading' | 'done' | 'error';
  errorMsg?: string;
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

type PipelineStep = 'idle' | 'thinking' | 'images' | 'assembling' | 'done' | 'error';

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    const test = cur ? `${cur} ${w}` : w;
    if (ctx.measureText(test).width > maxW && cur) {
      lines.push(cur);
      cur = w;
    } else {
      cur = test;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}

function parseJsonArray<T>(raw: string): T[] | null {
  const cleaned = raw.replace(/```json|```/gi, '').trim();
  const m = cleaned.match(/\[[\s\S]*\]/);
  if (!m) return null;
  try {
    const parsed = JSON.parse(m[0]);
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
  const [prompt, setPrompt] = useState(initialTopic || '');
  const [refText, setRefText] = useState(initialSourceText || '');
  const [showRef, setShowRef] = useState(false);
  const [ratio, setRatio] = useState<'16:9' | '9:16'>('16:9');
  const [showKeyGuide, setShowKeyGuide] = useState(false);

  // Ý tưởng gợi ý hoàn toàn mới từ Gemini
  const [ideas, setIdeas] = useState<ScriptIdea[]>([]);
  const [isGettingIdeas, setIsGettingIdeas] = useState(false);
  const [thought, setThought] = useState('');
  const [showThought, setShowThought] = useState(false);

  // Kịch bản & cảnh quay động (ẩn gọn, mở ra để sửa linh động)
  const [scenes, setScenes] = useState<SceneItem[]>([]);
  const [showEditor, setShowEditor] = useState(false);

  // Pipeline 1-chạm
  const [step, setStep] = useState<PipelineStep>('idle');
  const [stepNote, setStepNote] = useState('');
  const [progress, setProgress] = useState(0);
  const [finalVideoUrl, setFinalVideoUrl] = useState<string | null>(null);
  const [pipelineError, setPipelineError] = useState<string | null>(null);

  // Tiện ích
  const [copied, setCopied] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setPrompt(initialTopic || '');
    setRefText(initialSourceText || '');
    setIdeas([]);
    setScenes([]);
    setThought('');
    setStep('idle');
    setStepNote('');
    setProgress(0);
    setFinalVideoUrl(null);
    setPipelineError(null);
    setShowEditor(false);
    setShowThought(false);
    setShowKeyGuide(false);
  }, [isOpen, initialTopic, initialSourceText]);

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  if (!isOpen) return null;

  const hasKey = Boolean(geminiKey.trim());

  // Helper gọi Gemini 2.5 Flash với Thinking thật
  const runGeminiThinking = async (userPrompt: string, temperature = 0.85) => {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
        geminiKey.trim()
      )}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: userPrompt }] }],
          generationConfig: {
            temperature,
            thinkingConfig: { includeThoughts: true, thinkingBudget: 2048 }
          }
        })
      }
    );
    if (!res.ok) {
      const t = await res.text().catch(() => '');
      throw new Error(`HTTP ${res.status}${t ? ` — ${t.slice(0, 120)}` : ''}`);
    }
    const data = await res.json();
    const parts: { text?: string; thought?: boolean }[] =
      data?.candidates?.[0]?.content?.parts || [];
    return {
      thought: parts.filter((p) => p.thought && p.text).map((p) => p.text).join('\n').trim(),
      text: parts.filter((p) => !p.thought && p.text).map((p) => p.text).join('\n').trim()
    };
  };

  // Helper tự vẽ hình ảnh gốc mới hoàn toàn bằng Gemini Image
  const createImageWithGemini = async (imagePrompt: string): Promise<string> => {
    const models = ['gemini-2.5-flash-image', 'gemini-2.0-flash-exp-image-generation'];
    let lastErr = '';
    for (const model of models) {
      try {
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'x-goog-api-key': geminiKey.trim()
            },
            body: JSON.stringify({
              contents: [{ role: 'user', parts: [{ text: imagePrompt }] }],
              generationConfig: {
                responseModalities: ['TEXT', 'IMAGE'],
                imageConfig: { aspectRatio: ratio },
                candidateCount: 1
              }
            })
          }
        );
        if (!res.ok) {
          const e = await res.text().catch(() => '');
          lastErr = `${model} (${res.status}): ${e.slice(0, 100)}`;
          continue;
        }
        const data = await res.json();
        const parts: { inlineData?: { data?: string; mimeType?: string } }[] =
          data?.candidates?.[0]?.content?.parts || [];
        const img = parts.find((p) => p.inlineData?.data);
        if (img?.inlineData?.data) {
          return `data:${img.inlineData.mimeType || 'image/png'};base64,${img.inlineData.data}`;
        }
        lastErr = `${model} không trả về ảnh`;
      } catch (err) {
        lastErr = err instanceof Error ? err.message : 'Lỗi kết nối';
      }
    }
    throw new Error(lastErr || 'Không tạo được ảnh Gemini');
  };

  // Helper ghép các cảnh thành 1 video HD (.webm) hoàn chỉnh
  const stitchVideo = async (list: SceneItem[], onPct: (p: number) => void): Promise<string> => {
    if (typeof MediaRecorder === 'undefined') {
      throw new Error('Trình duyệt không hỗ trợ xuất video trực tiếp (MediaRecorder).');
    }
    const width = ratio === '9:16' ? 720 : 1280;
    const height = ratio === '9:16' ? 1280 : 720;
    const canvas = canvasRef.current || document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Không khởi tạo được bộ dựng hình.');

    const loadImg = (src: string) =>
      new Promise<HTMLImageElement | null>((resolve) => {
        const im = new Image();
        im.crossOrigin = 'anonymous';
        im.onload = () => resolve(im);
        im.onerror = () => resolve(null);
        im.src = src;
      });

    const loadVid = (src: string) =>
      new Promise<HTMLVideoElement | null>((resolve) => {
        const v = document.createElement('video');
        v.crossOrigin = 'anonymous';
        v.muted = true;
        v.playsInline = true;
        v.loop = true;
        v.onloadeddata = () => resolve(v);
        v.onerror = () => resolve(null);
        v.src = src;
      });

    const mediaList = await Promise.all(
      list.map(async (s) => {
        if (s.videoUrl) return { kind: 'video' as const, el: await loadVid(s.videoUrl) };
        if (s.imageUrl) return { kind: 'image' as const, el: await loadImg(s.imageUrl) };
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
      if (ev.data?.size) chunks.push(ev.data);
    };
    const done = new Promise<string>((resolve) => {
      recorder.onstop = () => resolve(URL.createObjectURL(new Blob(chunks, { type: 'video/webm' })));
    });
    recorder.start();

    const drawCover = (
      el: HTMLImageElement | HTMLVideoElement,
      iw: number,
      ih: number,
      p: number,
      motion: SceneItem['motion']
    ) => {
      const base = Math.max(width / iw, height / ih);
      const z =
        motion === 'zoom-in' ? 1 + p * 0.09 : motion === 'zoom-out' ? 1.09 - p * 0.09 : 1.06;
      const dw = iw * base * z;
      const dh = ih * base * z;
      const pr = Math.max(0, dw - width);
      const dx =
        motion === 'pan-left'
          ? -pr * (1 - p)
          : motion === 'pan-right'
          ? -pr * p
          : -(dw - width) / 2;
      const dy = -(dh - height) / 2;
      ctx.drawImage(el, dx, dy, dw, dh);
    };

    const wait = () => new Promise((r) => setTimeout(r, 1000 / fps));
    const introF = Math.round(1.8 * fps);
    const outroF = Math.round(1.6 * fps);
    const sceneF = list.map((s) => Math.max(24, Math.round(Math.max(2, s.durationSec) * fps)));
    const totalF = introF + sceneF.reduce((a, b) => a + b, 0) + outroF;
    let curF = 0;

    // Intro ngắn gọn, điện ảnh
    for (let f = 0; f < introF; f++) {
      const alpha = Math.min(1, (f / introF) * 2.4);
      const g = ctx.createLinearGradient(0, 0, width, height);
      g.addColorStop(0, '#072219');
      g.addColorStop(1, '#155c44');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, width, height);
      ctx.globalAlpha = alpha;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fbbf24';
      ctx.font = 'bold 20px system-ui, sans-serif';
      ctx.fillText('THÔNG TIN LÂM NGHIỆP - GIS.VN', width / 2, height * 0.36);
      ctx.fillStyle = '#ffffff';
      ctx.font = `800 ${ratio === '9:16' ? 34 : 42}px system-ui, sans-serif`;
      wrapLines(ctx, prompt || 'Chuyên đề Lâm nghiệp', width * 0.82)
        .slice(0, 3)
        .forEach((ln, i) => ctx.fillText(ln, width / 2, height * 0.48 + i * 50));
      if (initialLegalCode) {
        ctx.fillStyle = '#a7f3d0';
        ctx.font = '600 18px system-ui, sans-serif';
        ctx.fillText(initialLegalCode, width / 2, height * 0.72);
      }
      ctx.globalAlpha = 1;
      curF++;
      onPct(Math.round((curF / totalF) * 100));
      await wait();
    }

    // Các cảnh quay
    for (let si = 0; si < list.length; si++) {
      const sc = list[si];
      const media = mediaList[si];
      if (media.kind === 'video' && media.el) {
        try {
          media.el.currentTime = 0;
          await media.el.play();
        } catch {
          // ignore
        }
      }
      const frames = sceneF[si];
      for (let f = 0; f < frames; f++) {
        const p = f / frames;
        ctx.fillStyle = '#072219';
        ctx.fillRect(0, 0, width, height);
        if (media.kind === 'video' && media.el && media.el.videoWidth > 0) {
          drawCover(media.el, media.el.videoWidth, media.el.videoHeight, p, sc.motion);
        } else if (media.kind === 'image' && media.el && media.el.naturalWidth > 0) {
          drawCover(media.el, media.el.naturalWidth, media.el.naturalHeight, p, sc.motion);
        } else {
          const g = ctx.createRadialGradient(
            width * (0.3 + 0.4 * p),
            height * 0.4,
            30,
            width / 2,
            height / 2,
            Math.max(width, height) * 0.85
          );
          g.addColorStop(0, '#1e6b52');
          g.addColorStop(1, '#072219');
          ctx.fillStyle = g;
          ctx.fillRect(0, 0, width, height);
        }

        // Phủ mờ nhẹ đáy cho phụ đề cực rõ
        const shade = ctx.createLinearGradient(0, height * 0.56, 0, height);
        shade.addColorStop(0, 'rgba(0,0,0,0)');
        shade.addColorStop(1, 'rgba(0,14,10,0.88)');
        ctx.fillStyle = shade;
        ctx.fillRect(0, height * 0.56, width, height * 0.44);

        if (sc.badge) {
          ctx.font = 'bold 16px system-ui, sans-serif';
          const bw = Math.min(width - 56, ctx.measureText(sc.badge).width + 26);
          ctx.fillStyle = 'rgba(13,59,46,0.88)';
          ctx.beginPath();
          ctx.roundRect(24, 24, bw, 32, 16);
          ctx.fill();
          ctx.fillStyle = '#fbbf24';
          ctx.textAlign = 'left';
          ctx.fillText(sc.badge, 37, 46);
        }

        ctx.textAlign = 'right';
        ctx.fillStyle = 'rgba(255,255,255,0.82)';
        ctx.font = '600 15px system-ui, sans-serif';
        ctx.fillText('lamnghiep.gis.vn', width - 24, 45);

        const sub = sc.subtitle || sc.narration;
        if (sub) {
          ctx.textAlign = 'center';
          ctx.fillStyle = '#ffffff';
          ctx.font = `700 ${ratio === '9:16' ? 24 : 27}px system-ui, sans-serif`;
          const lines = wrapLines(ctx, sub, width * 0.86).slice(0, 3);
          const startY = height - 44 - (lines.length - 1) * 35;
          lines.forEach((ln, li) => ctx.fillText(ln, width / 2, startY + li * 35));
        }

        ctx.fillStyle = 'rgba(255,255,255,0.22)';
        ctx.fillRect(0, height - 5, width, 5);
        ctx.fillStyle = '#34d399';
        ctx.fillRect(0, height - 5, width * (curF / totalF), 5);

        if (f < 6) {
          ctx.fillStyle = `rgba(0,0,0,${(1 - f / 6) * 0.45})`;
          ctx.fillRect(0, 0, width, height);
        }

        curF++;
        onPct(Math.round((curF / totalF) * 100));
        await wait();
      }
      if (media.kind === 'video' && media.el) media.el.pause();
    }

    // Outro
    for (let f = 0; f < outroF; f++) {
      ctx.fillStyle = '#072219';
      ctx.fillRect(0, 0, width, height);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#34d399';
      ctx.font = 'bold 20px system-ui, sans-serif';
      ctx.fillText('THÔNG TIN LÂM NGHIỆP - GIS.VN', width / 2, height * 0.44);
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 28px system-ui, sans-serif';
      ctx.fillText('lamnghiep.gis.vn · mae.gov.vn', width / 2, height * 0.54);
      curF++;
      onPct(Math.round((curF / totalF) * 100));
      await wait();
    }

    recorder.stop();
    return done;
  };

  // Gợi ý 3-4 ý tưởng khác biệt hoàn toàn từ Gemini
  const fetchFreshIdeas = async () => {
    if (!hasKey) {
      setShowKeyGuide(true);
      return;
    }
    if (!prompt.trim() && !refText.trim()) {
      onTriggerToast?.('Hãy nhập nội dung video bạn muốn làm trước.');
      return;
    }
    setIsGettingIdeas(true);
    setPipelineError(null);
    try {
      const q = `Bạn là Giám đốc sáng tạo video. Dựa trên yêu cầu dưới đây, hãy tự nghĩ và đề xuất 3 hướng làm video HOÀN TOÀN KHÁC NHAU (khác góc nhìn, khác cảm xúc, khác cấu trúc kể chuyện — không đi theo 1 khuôn mẫu cố định nào).

YÊU CẦU: ${prompt || '(Rút từ tài liệu)'}
TÀI LIỆU THAM CHIẾU: ${refText.slice(0, 3000) || '(Không có)'}
TỶ LỆ: ${ratio}

Trả về DUY NHẤT mảng JSON 3 phần tử:
[{"title":"...","angle":"...","tone":"...","hook":"Câu mở đầu 3s thật cuốn","visualStyle":"Phong cách hình ảnh","scenes": số từ 3 đến 5}]`;
      const res = await runGeminiThinking(q, 0.92);
      if (res.thought) setThought(res.thought);
      const arr = parseJsonArray<ScriptIdea>(res.text);
      if (!arr || !arr.length) throw new Error('Chưa tách được gợi ý từ Gemini.');
      setIdeas(arr.slice(0, 4));
      setShowThought(Boolean(res.thought));
    } catch (err) {
      setPipelineError(err instanceof Error ? err.message : 'Không lấy được gợi ý từ Gemini.');
    } finally {
      setIsGettingIdeas(false);
    }
  };

  // NÚT 1-CHẠM CHÍNH: Gemini suy nghĩ kịch bản -> Tự vẽ ảnh mới -> Ghép thành 1 Video hoàn chỉnh!
  const runFullVideoPipeline = async (chosenIdea?: ScriptIdea) => {
    if (!hasKey) {
      setShowKeyGuide(true);
      return;
    }
    if (!prompt.trim() && !refText.trim()) {
      onTriggerToast?.('Hãy nhập 1 câu mô tả video bạn muốn tạo.');
      return;
    }

    setPipelineError(null);
    setFinalVideoUrl(null);
    setStep('thinking');
    setProgress(8);
    setStepNote('Gemini 2.5 Flash đang suy nghĩ và viết kịch bản hoàn toàn mới...');

    try {
      const scriptPrompt = `Bạn là Đạo diễn & Biên kịch phim ngắn chân thật.
Hãy sáng tạo MỘT KỊCH BẢN VIDEO MỚI HOÀN TOÀN (tự quyết định số cảnh tự nhiên từ 3 đến 5 cảnh, KHÔNG rập khuôn bố cục cố định nào).

YÊU CẦU NGƯỜI DÙNG: ${prompt || '(Rút từ nội dung tham chiếu)'}
${initialLegalCode ? `CĂN CỨ GỐC: ${initialLegalCode}` : ''}
${
  chosenIdea
    ? `HƯỚNG SÁNG TẠO ĐÃ CHỌN: ${chosenIdea.title} | Góc nhìn: ${chosenIdea.angle} | Giọng điệu: ${chosenIdea.tone} | Hook: "${chosenIdea.hook}" | Hình ảnh: ${chosenIdea.visualStyle}`
    : ''
}
TỶ LỆ KHUNG HÌNH: ${ratio}
NỘI DUNG THAM CHIẾU:
${refText.slice(0, 4500) || '(Tự do sáng tạo dựa trên thực tiễn Việt Nam)'}

Trả về DUY NHẤT mảng JSON hợp lệ (không chữ ngoài JSON):
[{
  "title": "Tên cảnh ngắn",
  "durationSec": số từ 4 đến 7,
  "narration": "Lời thuyết minh tiếng Việt tự nhiên, chân thật, truyền cảm",
  "subtitle": "Phụ đề gọn trên màn hình (≤ 95 ký tự)",
  "badge": "Nhãn ngắn góc trên trái (VD mã văn bản hoặc để trống)",
  "imagePrompt": "Original ultra-realistic English photo prompt tailored specifically to THIS scene in authentic Vietnam context, cinematic natural light, sharp lens detail, ${ratio} composition, NO text, NO watermark.",
  "veoPrompt": "Detailed English motion video prompt for Google Veo with realistic camera movement, natural physics, ambient sounds, NO text.",
  "motion": "zoom-in" | "zoom-out" | "pan-left" | "pan-right"
}]`;

      const res = await runGeminiThinking(scriptPrompt, 0.88);
      if (res.thought) setThought(res.thought);
      const arr = parseJsonArray<Partial<SceneItem>>(res.text);
      if (!arr || !arr.length) throw new Error('Gemini không trả về được kịch bản hợp lệ.');

      let created: SceneItem[] = arr.map((it, i) => ({
        id: `s-${Date.now()}-${i}`,
        title: it.title || `Cảnh ${i + 1}`,
        durationSec: Math.min(10, Math.max(3, Number(it.durationSec) || 5)),
        narration: it.narration || '',
        subtitle: (it.subtitle || it.narration || '').slice(0, 100),
        badge: it.badge ?? (initialLegalCode || ''),
        imagePrompt: it.imagePrompt || it.veoPrompt || '',
        veoPrompt: it.veoPrompt || it.imagePrompt || '',
        motion: (['zoom-in', 'zoom-out', 'pan-left', 'pan-right'].includes(it.motion || '')
          ? it.motion
          : i % 2 === 0
          ? 'zoom-in'
          : 'pan-right') as SceneItem['motion'],
        imgState: 'idle',
        veoState: 'idle'
      }));
      setScenes(created);

      // Bước 2: Tự tạo hình ảnh mới hoàn toàn cho từng cảnh bằng Gemini Image
      setStep('images');
      let imgSuccessCount = 0;
      for (let i = 0; i < created.length; i++) {
        setStepNote(`Gemini đang tạo hình ảnh mới (${i + 1}/${created.length}): ${created[i].title}...`);
        setProgress(20 + Math.round((i / created.length) * 45));
        created = created.map((s, idx) => (idx === i ? { ...s, imgState: 'loading' } : s));
        setScenes(created);
        try {
          const url = await createImageWithGemini(created[i].imagePrompt);
          imgSuccessCount++;
          created = created.map((s, idx) =>
            idx === i ? { ...s, imageUrl: url, imgState: 'done', errorMsg: undefined } : s
          );
        } catch (err) {
          created = created.map((s, idx) =>
            idx === i
              ? { ...s, imgState: 'error', errorMsg: err instanceof Error ? err.message : 'Lỗi tạo ảnh' }
              : s
          );
        }
        setScenes(created);
      }

      // Bước 3: Ghép thành 1 video HD hoàn chỉnh
      setStep('assembling');
      setStepNote('Đang ghép kịch bản, hình ảnh & phụ đề thành 1 video HD hoàn chỉnh...');
      const vidUrl = await stitchVideo(created, (p) => setProgress(65 + Math.round(p * 0.35)));
      setFinalVideoUrl(vidUrl);
      setStep('done');
      setProgress(100);
      setStepNote(
        imgSuccessCount > 0
          ? `Hoàn tất! Đã tạo mới ${imgSuccessCount}/${created.length} ảnh Gemini & xuất video HD.`
          : 'Đã xuất video từ kịch bản Gemini (lưu ý: API Key hiện tại chưa hỗ trợ mô hình tạo ảnh — bạn có thể dùng «Mở Gemini Web / Veo» hoặc tải ảnh riêng vào từng cảnh).'
      );
      onTriggerToast?.('Đã tạo xong video hoàn chỉnh!');
    } catch (err) {
      setStep('error');
      setPipelineError(err instanceof Error ? err.message : 'Đã xảy ra lỗi khi tạo video.');
    }
  };

  // Ghép lại video sau khi người dùng sửa kịch bản / thay ảnh / thêm cảnh Veo
  const rebuildVideoOnly = async () => {
    if (!scenes.length) return;
    setPipelineError(null);
    setStep('assembling');
    setProgress(5);
    setStepNote('Đang dựng lại video HD theo nội dung bạn vừa chỉnh sửa...');
    try {
      const vidUrl = await stitchVideo(scenes, setProgress);
      setFinalVideoUrl(vidUrl);
      setStep('done');
      setProgress(100);
      setStepNote('Đã cập nhật video hoàn chỉnh!');
      onTriggerToast?.('Đã dựng lại video thành công!');
    } catch (err) {
      setStep('error');
      setPipelineError(err instanceof Error ? err.message : 'Không dựng được video.');
    }
  };

  // Tạo lại ảnh Gemini cho 1 cảnh riêng lẻ
  const regenerateOneImage = async (id: string) => {
    if (!hasKey) {
      setShowKeyGuide(true);
      return;
    }
    const target = scenes.find((s) => s.id === id);
    if (!target) return;
    setScenes((p) => p.map((s) => (s.id === id ? { ...s, imgState: 'loading', errorMsg: undefined } : s)));
    try {
      const url = await createImageWithGemini(target.imagePrompt || target.veoPrompt || target.title);
      setScenes((p) =>
        p.map((s) => (s.id === id ? { ...s, imageUrl: url, videoUrl: undefined, imgState: 'done' } : s))
      );
      onTriggerToast?.(`Đã tạo lại ảnh mới cho "${target.title}"!`);
    } catch (err) {
      setScenes((p) =>
        p.map((s) =>
          s.id === id
            ? { ...s, imgState: 'error', errorMsg: err instanceof Error ? err.message : 'Lỗi tạo ảnh' }
            : s
        )
      );
    }
  };

  // Nâng cấp 1 cảnh lên clip chuyển động thật bằng Google Veo API
  const renderOneVeo = async (id: string) => {
    if (!hasKey) {
      setShowKeyGuide(true);
      return;
    }
    const target = scenes.find((s) => s.id === id);
    if (!target) return;
    setScenes((p) => p.map((s) => (s.id === id ? { ...s, veoState: 'loading', errorMsg: undefined } : s)));
    try {
      const submit = await fetch(
        'https://generativelanguage.googleapis.com/v1beta/models/veo-3.1-generate-preview:predictLongRunning',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': geminiKey.trim()
          },
          body: JSON.stringify({
            instances: [{ prompt: target.veoPrompt || target.imagePrompt }],
            parameters: {
              sampleCount: 1,
              aspectRatio: ratio,
              durationSeconds: Math.min(8, Math.max(5, target.durationSec))
            }
          })
        }
      );
      if (!submit.ok) {
        const eb = await submit.text().catch(() => '');
        if (submit.status === 403 || submit.status === 429 || eb.toLowerCase().includes('billing')) {
          throw new Error(
            'Veo API cần API Key có bật thanh toán. Bạn có thể bấm «Mở Gemini Web / Veo» để dựng bằng tài khoản Google AI Pro/Ultra.'
          );
        }
        throw new Error(`Veo HTTP ${submit.status}`);
      }
      const op = await submit.json();
      let opData: any = null;
      for (let i = 0; i < 24; i++) {
        await new Promise((r) => setTimeout(r, 7500));
        const poll = await fetch(`https://generativelanguage.googleapis.com/v1beta/${op.name}`, {
          headers: { 'x-goog-api-key': geminiKey.trim() }
        });
        if (!poll.ok) continue;
        opData = await poll.json();
        if (opData?.done) break;
      }
      const sample =
        opData?.response?.generateVideoResponse?.generatedSamples?.[0] || opData?.response?.videos?.[0];
      const uri: string | undefined = sample?.video?.uri;
      const b64: string | undefined = sample?.video?.bytesBase64Encoded;
      let url = '';
      if (b64) {
        const bin = atob(b64);
        const bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        url = URL.createObjectURL(new Blob([bytes], { type: 'video/mp4' }));
      } else if (uri) {
        const dl = await fetch(
          uri.includes('key=') ? uri : `${uri}${uri.includes('?') ? '&' : '?'}key=${encodeURIComponent(geminiKey.trim())}`
        );
        url = dl.ok ? URL.createObjectURL(await dl.blob()) : uri;
      }
      if (!url) throw new Error('Veo chưa trả về video.');
      setScenes((p) => p.map((s) => (s.id === id ? { ...s, videoUrl: url, veoState: 'done' } : s)));
      onTriggerToast?.(`Đã render clip Veo thật cho "${target.title}"!`);
    } catch (err) {
      setScenes((p) =>
        p.map((s) =>
          s.id === id
            ? { ...s, veoState: 'error', errorMsg: err instanceof Error ? err.message : 'Lỗi Veo API' }
            : s
        )
      );
    }
  };

  // Mở Gemini Web / Veo kèm Prompt tổng hoàn chỉnh
  const openGeminiDirect = () => {
    const master =
      scenes.length > 0
        ? `Tạo một video chân thật điện ảnh (${ratio}) hoàn chỉnh với hình ảnh mới, chuyển động tự nhiên và âm thanh sống động.\nChủ đề: ${prompt}\n\n` +
          scenes
            .map(
              (s, i) =>
                `Cảnh ${i + 1} (${s.durationSec}s - ${s.title}):\nMô tả hình ảnh & chuyển động: ${s.veoPrompt || s.imagePrompt}\nLời thuyết minh: "${s.narration}"`
            )
            .join('\n\n')
        : `Hãy suy nghĩ sáng tạo và tạo một video chân thật điện ảnh (${ratio}) hoàn chỉnh về chủ đề: ${prompt || 'Bảo vệ rừng bền vững tại Việt Nam'}${
            refText ? `\n\nNội dung tham khảo:\n${refText.slice(0, 2000)}` : ''
          }`;
    navigator.clipboard?.writeText(master).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    onTriggerToast?.('Đã copy kịch bản/prompt! Đăng nhập Google Gemini và dán vào để tạo video Veo thật.');
    window.open('https://gemini.google.com/app', '_blank', 'noopener,noreferrer');
  };

  const toggleVoice = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }
    const text = scenes.map((s) => s.narration).filter(Boolean).join('. ');
    if (!text) return;
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'vi-VN';
    u.rate = 0.98;
    u.onend = () => setSpeaking(false);
    u.onerror = () => setSpeaking(false);
    setSpeaking(true);
    window.speechSynthesis.speak(u);
  };

  const isBusy = step === 'thinking' || step === 'images' || step === 'assembling';

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4">
      <div className="bg-white rounded-3xl max-w-4xl w-full max-h-[92vh] overflow-hidden shadow-2xl border border-slate-200 flex flex-col">
        {/* HEADER TỐI GIẢN */}
        <header className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-3 bg-white shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-2xl bg-[#eef7f3] border border-[#c8e7da] flex items-center justify-center shrink-0">
              <Clapperboard className="w-4.5 h-4.5 text-[#0d3b2e]" />
            </div>
            <div className="min-w-0">
              <h2 className="font-extrabold text-sm sm:text-base text-slate-900 truncate">
                Tạo Video AI cùng Gemini
              </h2>
              <p className="text-[11px] text-slate-500 truncate">
                Gemini tự suy nghĩ kịch bản mới, tự vẽ ảnh gốc &amp; ghép thành video hoàn chỉnh
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenKeyModal}
              className={`px-3 py-1.5 rounded-full text-[11.5px] font-bold flex items-center gap-1.5 border transition ${
                hasKey
                  ? 'bg-emerald-50 border-emerald-200 text-[#0d3b2e]'
                  : 'bg-amber-50 border-amber-200 text-amber-900 hover:bg-amber-100'
              }`}
            >
              <Key className="w-3.5 h-3.5" />
              {hasKey ? 'Đã kết nối Gemini' : 'Kết nối Gemini'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl hover:bg-slate-100 text-slate-500"
            >
              <X className="w-4.5 h-4.5" />
            </button>
          </div>
        </header>

        {/* NỘI DUNG CHÍNH SẠCH SẼ */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5 bg-[#fafcfb]">
          {/* Ô NHẬP DUY NHẤT KIỂU GEMINI */}
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-4 space-y-3 focus-within:border-[#1b8a64] transition">
            <textarea
              rows={3}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Mô tả video bạn muốn Gemini sáng tạo... (Ví dụ: Một phóng sự ngắn chân thật về công tác kiểm lâm tuần tra và phòng cháy rừng mùa khô ở Tây Nguyên)"
              className="w-full resize-none bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none leading-relaxed"
            />

            {showRef && (
              <textarea
                rows={3}
                value={refText}
                onChange={(e) => setRefText(e.target.value)}
                placeholder="Dán nội dung tài liệu, điều khoản hoặc ghi chú tham khảo (tùy chọn)..."
                className="w-full px-3 py-2 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-700 focus:outline-none focus:border-[#1b8a64]"
              />
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
              <div className="flex flex-wrap items-center gap-1.5">
                {(['16:9', '9:16'] as const).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setRatio(r)}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition ${
                      ratio === r
                        ? 'bg-[#0d3b2e] text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {r === '16:9' ? '16:9 Ngang' : '9:16 Dọc'}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setShowRef((p) => !p)}
                  className="px-2.5 py-1 rounded-full bg-slate-100 hover:bg-slate-200 text-[11px] font-semibold text-slate-600"
                >
                  {showRef ? 'Ẩn tài liệu' : 'Tài liệu gốc'}
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={isGettingIdeas || isBusy}
                  onClick={fetchFreshIdeas}
                  className="px-3 py-2 rounded-full bg-slate-100 hover:bg-slate-200 disabled:opacity-50 text-slate-800 text-xs font-bold flex items-center gap-1.5"
                >
                  {isGettingIdeas ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Lightbulb className="w-3.5 h-3.5 text-amber-500" />}
                  Gợi ý hướng khác
                </button>

                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => runFullVideoPipeline()}
                  className="px-4 py-2 rounded-full bg-gradient-to-r from-[#0d3b2e] to-[#1b8a64] hover:opacity-95 disabled:opacity-60 text-white text-xs font-extrabold flex items-center gap-1.5 shadow-sm"
                >
                  {isBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5 text-amber-300" />}
                  {isBusy ? 'Đang tạo video...' : 'Tạo Video Hoàn Chỉnh'}
                </button>
              </div>
            </div>
          </div>

          {/* HƯỚNG DẪN ĐĂNG NHẬP GEMINI KHI CHƯA GẮN KEY */}
          {(showKeyGuide || !hasKey) && (
            <div className="bg-white rounded-2xl border border-emerald-200 p-4 grid sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3.5 rounded-2xl bg-[#f2f9f6] border border-[#cde7dc] space-y-2">
                <div className="font-extrabold text-[#0d3b2e] flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-[#1b8a64]" />
                  Cách 1 — Đăng nhập Google Gemini trực tiếp
                </div>
                <p className="text-slate-600 leading-relaxed">
                  Không cần API Key. Bấm mở Gemini Web (sẽ tự copy sẵn kịch bản/prompt), đăng nhập tài khoản Google (AI Pro/Ultra) để tạo thẳng video Veo thật có âm thanh.
                </p>
                <button
                  type="button"
                  onClick={openGeminiDirect}
                  className="px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold inline-flex items-center gap-1.5"
                >
                  {copied ? <Check className="w-3.5 h-3.5" /> : <ExternalLink className="w-3.5 h-3.5" />}
                  Mở Gemini Web / Veo ngay
                </button>
              </div>

              <div className="p-3.5 rounded-2xl bg-amber-50/70 border border-amber-200 space-y-2">
                <div className="font-extrabold text-amber-950 flex items-center gap-1.5">
                  <Key className="w-4 h-4 text-amber-600" />
                  Cách 2 — Kết nối Gemini API Key (tự động tại đây)
                </div>
                <p className="text-slate-600 leading-relaxed">
                  Chỉ cần dán Key từ Google AI Studio (lưu cục bộ trên trình duyệt) để web tự nghĩ kịch bản, tự vẽ hình ảnh mới và xuất video HD trong 1 chạm.
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={onOpenKeyModal}
                    className="px-3.5 py-2 rounded-xl bg-[#0d3b2e] hover:bg-[#145543] text-white font-bold inline-flex items-center gap-1.5"
                  >
                    <Key className="w-3.5 h-3.5" /> Dán Gemini API Key
                  </button>
                  <a
                    href="https://aistudio.google.com/apikey"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 font-semibold inline-flex items-center gap-1"
                  >
                    Lấy Key <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>
            </div>
          )}

          {/* GỢI Ý HƯỚNG KỊCH BẢN MỚI ĐỂ CHỌN */}
          {ideas.length > 0 && (
            <div className="space-y-2">
              <div className="text-xs font-bold text-slate-700">
                Chọn 1 hướng kịch bản do Gemini tự sáng tạo:
              </div>
              <div className="grid sm:grid-cols-3 gap-3">
                {ideas.map((id, i) => (
                  <button
                    key={i}
                    type="button"
                    disabled={isBusy}
                    onClick={() => runFullVideoPipeline(id)}
                    className="text-left p-3.5 rounded-2xl bg-white hover:bg-emerald-50/70 border border-slate-200 hover:border-[#1b8a64] transition space-y-1.5"
                  >
                    <div className="font-extrabold text-xs text-slate-900">{id.title}</div>
                    <div className="text-[11px] text-slate-600 line-clamp-2">{id.angle}</div>
                    <div className="text-[11px] italic text-[#0d3b2e] line-clamp-2">“{id.hook}”</div>
                    <div className="pt-1 text-[10.5px] font-bold text-[#1b8a64] flex items-center gap-1">
                      <Wand2 className="w-3 h-3" /> Tạo video theo hướng này (~{id.scenes} cảnh)
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* TIẾN TRÌNH THỰC HIỆN THỰC TẾ */}
          {isBusy && (
            <div className="bg-white rounded-2xl border border-emerald-200 p-4 space-y-2.5">
              <div className="flex items-center justify-between text-xs font-bold text-[#0d3b2e]">
                <span className="flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin text-[#1b8a64]" />
                  {stepNote}
                </span>
                <span className="tabular-nums">{progress}%</span>
              </div>
              <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-[#0d3b2e] to-[#34d399] transition-all duration-300"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          )}

          {pipelineError && (
            <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-900 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <span>{pipelineError}</span>
            </div>
          )}

          {/* DÒNG SUY NGHĨ THẬT CỦA GEMINI (THU GỌN) */}
          {thought && (
            <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
              <button
                type="button"
                onClick={() => setShowThought((p) => !p)}
                className="w-full px-4 py-2.5 flex items-center justify-between text-xs font-bold text-slate-700 hover:bg-slate-50"
              >
                <span className="flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[#1b8a64]" />
                  Quá trình suy nghĩ của Gemini
                </span>
                {showThought ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </button>
              {showThought && (
                <pre className="px-4 pb-3.5 text-[11.5px] text-slate-600 whitespace-pre-wrap font-sans leading-relaxed max-h-48 overflow-y-auto border-t border-slate-100 pt-2.5">
                  {thought}
                </pre>
              )}
            </div>
          )}

          {/* KẾT QUẢ VIDEO HOÀN CHỈNH */}
          <canvas ref={canvasRef} className="hidden" />
          {finalVideoUrl && (
            <div className="bg-slate-950 rounded-3xl overflow-hidden shadow-lg border border-slate-800 space-y-0">
              <video
                src={finalVideoUrl}
                controls
                className="w-full max-h-[440px] mx-auto bg-black"
              />
              <div className="p-3.5 bg-slate-900 text-white flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-emerald-300 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" /> {stepNote || 'Video đã sẵn sàng'}
                </span>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={toggleVoice}
                    className="px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 font-semibold flex items-center gap-1"
                  >
                    {speaking ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                    {speaking ? 'Dừng đọc' : 'Nghe thuyết minh'}
                  </button>
                  <button
                    type="button"
                    onClick={openGeminiDirect}
                    className="px-3 py-1.5 rounded-full bg-sky-600 hover:bg-sky-500 font-semibold flex items-center gap-1"
                  >
                    {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    Mở Gemini / Veo
                  </button>
                  <a
                    href={finalVideoUrl}
                    download={`Video_Gemini_${Date.now()}.webm`}
                    className="px-3.5 py-1.5 rounded-full bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold flex items-center gap-1"
                  >
                    <Download className="w-3.5 h-3.5" /> Tải video (.webm)
                  </a>
                </div>
              </div>
            </div>
          )}

          {/* CHỈNH SỬA LINH ĐỘNG TỪNG CẢNH (THU GỌN MẶC ĐỊNH CHO GỌN SẠCH) */}
          {scenes.length > 0 && (
            <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
              <div className="px-4 py-3 flex flex-wrap items-center justify-between gap-2 bg-slate-50/70">
                <button
                  type="button"
                  onClick={() => setShowEditor((p) => !p)}
                  className="flex items-center gap-2 text-xs font-extrabold text-slate-800"
                >
                  <SlidersHorizontal className="w-4 h-4 text-[#0d6e52]" />
                  Chỉnh sửa kịch bản &amp; từng cảnh ({scenes.length} cảnh)
                  {showEditor ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </button>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      setScenes((p) => [
                        ...p,
                        {
                          id: `s-${Date.now()}`,
                          title: `Cảnh ${p.length + 1}`,
                          durationSec: 5,
                          narration: '',
                          subtitle: '',
                          badge: initialLegalCode || '',
                          imagePrompt: '',
                          veoPrompt: '',
                          motion: 'zoom-in',
                          imgState: 'idle',
                          veoState: 'idle'
                        }
                      ])
                    }
                    className="px-2.5 py-1 rounded-full bg-white border border-slate-200 hover:bg-slate-100 text-[11px] font-bold text-slate-700 flex items-center gap-1"
                  >
                    <Plus className="w-3 h-3" /> Thêm cảnh
                  </button>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={rebuildVideoOnly}
                    className="px-3 py-1 rounded-full bg-[#0d3b2e] hover:bg-[#145543] disabled:opacity-50 text-white text-[11px] font-bold flex items-center gap-1"
                  >
                    <Film className="w-3 h-3" /> Dựng lại video
                  </button>
                </div>
              </div>

              {showEditor && (
                <div className="p-4 grid sm:grid-cols-2 gap-3.5 border-t border-slate-100">
                  {scenes.map((sc, idx) => (
                    <div key={sc.id} className="rounded-2xl border border-slate-200 overflow-hidden bg-slate-50/40 flex flex-col">
                      <div className="relative h-36 bg-slate-900 flex items-center justify-center overflow-hidden">
                        {sc.videoUrl ? (
                          <video src={sc.videoUrl} controls className="w-full h-full object-cover" />
                        ) : sc.imageUrl ? (
                          <img src={sc.imageUrl} alt={sc.title} className="w-full h-full object-cover" />
                        ) : (
                          <ImageIcon className="w-6 h-6 text-slate-500" />
                        )}
                        <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-black/70 text-amber-300 text-[10px] font-bold">
                          Cảnh {idx + 1} · {sc.durationSec}s
                        </span>
                        <div className="absolute top-2 right-2 flex gap-1">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() =>
                              setScenes((p) => {
                                const c = [...p];
                                [c[idx - 1], c[idx]] = [c[idx], c[idx - 1]];
                                return c;
                              })
                            }
                            className="p-1 rounded bg-black/60 text-white disabled:opacity-30"
                          >
                            <ArrowUp className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === scenes.length - 1}
                            onClick={() =>
                              setScenes((p) => {
                                const c = [...p];
                                [c[idx + 1], c[idx]] = [c[idx], c[idx + 1]];
                                return c;
                              })
                            }
                            className="p-1 rounded bg-black/60 text-white disabled:opacity-30"
                          >
                            <ArrowDown className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setScenes((p) => p.filter((x) => x.id !== sc.id))}
                            className="p-1 rounded bg-rose-600/90 text-white"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </div>

                      <div className="p-3 space-y-2 text-[11.5px]">
                        <div className="flex gap-1.5">
                          <input
                            value={sc.title}
                            onChange={(e) =>
                              setScenes((p) => p.map((x) => (x.id === sc.id ? { ...x, title: e.target.value } : x)))
                            }
                            className="flex-1 px-2.5 py-1 rounded-lg border border-slate-200 bg-white font-bold"
                          />
                          <input
                            type="number"
                            min={2}
                            max={15}
                            value={sc.durationSec}
                            onChange={(e) =>
                              setScenes((p) =>
                                p.map((x) =>
                                  x.id === sc.id ? { ...x, durationSec: Math.max(2, Number(e.target.value)) } : x
                                )
                              )
                            }
                            className="w-12 px-1.5 py-1 rounded-lg border border-slate-200 bg-white text-center"
                          />
                        </div>
                        <textarea
                          rows={2}
                          value={sc.subtitle}
                          onChange={(e) =>
                            setScenes((p) => p.map((x) => (x.id === sc.id ? { ...x, subtitle: e.target.value } : x)))
                          }
                          placeholder="Phụ đề trên video..."
                          className="w-full px-2.5 py-1 rounded-lg border border-slate-200 bg-white"
                        />
                        <textarea
                          rows={2}
                          value={sc.imagePrompt}
                          onChange={(e) =>
                            setScenes((p) =>
                              p.map((x) => (x.id === sc.id ? { ...x, imagePrompt: e.target.value } : x))
                            )
                          }
                          placeholder="Mô tả ảnh Gemini muốn tạo..."
                          className="w-full px-2.5 py-1 rounded-lg border border-slate-200 bg-white text-[10.5px] text-slate-600"
                        />
                        {sc.errorMsg && (
                          <div className="text-[10.5px] text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2 py-1">
                            {sc.errorMsg}
                          </div>
                        )}
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          <button
                            type="button"
                            disabled={sc.imgState === 'loading'}
                            onClick={() => regenerateOneImage(sc.id)}
                            className="px-2.5 py-1 rounded-lg bg-[#0d3b2e] text-white text-[10.5px] font-bold flex items-center gap-1"
                          >
                            {sc.imgState === 'loading' ? <Loader2 className="w-3 h-3 animate-spin" /> : <RefreshCw className="w-3 h-3" />}
                            Ảnh mới
                          </button>
                          <button
                            type="button"
                            disabled={sc.veoState === 'loading'}
                            onClick={() => renderOneVeo(sc.id)}
                            className="px-2.5 py-1 rounded-lg bg-sky-700 text-white text-[10.5px] font-bold flex items-center gap-1"
                          >
                            {sc.veoState === 'loading' ? <Loader2 className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3" />}
                            Clip Veo
                          </button>
                          <label className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-700 text-[10.5px] font-semibold flex items-center gap-1 cursor-pointer">
                            <Upload className="w-3 h-3" /> Tải file
                            <input
                              type="file"
                              accept="image/*,video/*"
                              className="hidden"
                              onChange={(e) => {
                                const f = e.target.files?.[0];
                                if (!f) return;
                                const u = URL.createObjectURL(f);
                                const isV = f.type.startsWith('video/');
                                setScenes((p) =>
                                  p.map((x) =>
                                    x.id === sc.id
                                      ? { ...x, imageUrl: isV ? x.imageUrl : u, videoUrl: isV ? u : undefined }
                                      : x
                                  )
                                );
                                e.target.value = '';
                              }}
                            />
                          </label>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
