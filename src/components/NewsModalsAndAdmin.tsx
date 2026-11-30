import React, { useState } from 'react';
import {
  X,
  Plus,
  Image as ImageIcon,
  Video,
  Type,
  ArrowUp,
  ArrowDown,
  Trash2,
  CheckCircle2,
  XCircle,
  Lock,
  ShieldCheck,
  Clock,
  Upload,
  Eye,
  ExternalLink
} from 'lucide-react';

export interface ArticleBlock {
  id: string;
  type: 'text' | 'image' | 'video';
  heading?: string;
  text?: string;
  url?: string;
  caption?: string;
  align?: 'full' | 'center' | 'left' | 'right';
}

export interface NewsArticle {
  id: string;
  title: string;
  category: string;
  author: string;
  day: string;
  month: string;
  date: string;
  readTime: string;
  image: string;
  summary: string;
  content: string;
  blocks?: ArticleBlock[];
  tags: string[];
  isFeatured?: boolean;
  status?: 'pending' | 'approved';
  sourceName?: string;
  sourceUrl?: string;
  copyrightNotice?: string;
}

function getYoutubeEmbedUrl(url: string): string | null {
  const m = url.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/
  );
  return m ? `https://www.youtube.com/embed/${m[1]}` : null;
}

export function ArticleReaderModal({
  article,
  onClose
}: {
  article: NewsArticle;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-3xl w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-slate-200">
        <div className="relative h-64">
          <img
            src={article.image}
            alt={article.title}
            referrerPolicy="no-referrer"
            onError={(e) => {
              e.currentTarget.src =
                'https://images.unsplash.com/photo-1511497584788-876760111969?auto=format&fit=crop&w=900&q=80';
            }}
            className="w-full h-full object-cover"
          />
          <button
            onClick={onClose}
            className="absolute top-4 right-4 bg-slate-900/75 hover:bg-slate-900 text-white p-2 rounded-full"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 sm:p-8 space-y-5">
          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
            <span className="bg-[#24a77e]/15 text-[#16654c] font-bold px-2.5 py-1 rounded-lg">
              {article.category}
            </span>
            <span>{article.date}</span>
            <span>•</span>
            <span>{article.author}</span>
          </div>

          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 leading-snug">
            {article.title}
          </h2>

          {article.blocks && article.blocks.length > 0 ? (
            <div className="space-y-4 text-sm text-slate-700 leading-relaxed clearfix">
              {article.blocks.map((blk) => {
                if (blk.type === 'text') {
                  return (
                    <div key={blk.id} className="space-y-1.5">
                      {blk.heading && (
                        <h3 className="font-bold text-base text-slate-900 pt-1">{blk.heading}</h3>
                      )}
                      <p className="whitespace-pre-line">{blk.text}</p>
                    </div>
                  );
                }

                if (blk.type === 'image' && blk.url) {
                  const alignClass =
                    blk.align === 'left'
                      ? 'sm:float-left sm:w-1/2 sm:mr-5 mb-3'
                      : blk.align === 'right'
                      ? 'sm:float-right sm:w-1/2 sm:ml-5 mb-3'
                      : blk.align === 'center'
                      ? 'max-w-lg mx-auto my-3'
                      : 'w-full my-3';
                  return (
                    <figure key={blk.id} className={`${alignClass} clear-none`}>
                      <img
                        src={blk.url}
                        alt={blk.caption || article.title}
                        className="w-full rounded-2xl border border-slate-200 shadow-sm object-cover max-h-96"
                      />
                      {blk.caption && (
                        <figcaption className="text-xs italic text-slate-500 text-center mt-1.5">
                          {blk.caption}
                        </figcaption>
                      )}
                    </figure>
                  );
                }

                if (blk.type === 'video' && blk.url) {
                  const yt = getYoutubeEmbedUrl(blk.url);
                  return (
                    <figure key={blk.id} className="w-full my-4 clear-both space-y-1.5">
                      {yt ? (
                        <div className="aspect-video w-full rounded-2xl overflow-hidden border border-slate-200 shadow-sm bg-black">
                          <iframe
                            src={yt}
                            title={blk.caption || 'Video'}
                            className="w-full h-full"
                            allowFullScreen
                          />
                        </div>
                      ) : (
                        <video
                          src={blk.url}
                          controls
                          className="w-full rounded-2xl border border-slate-200 shadow-sm max-h-96 bg-black"
                        />
                      )}
                      {blk.caption && (
                        <figcaption className="text-xs italic text-slate-500 text-center">
                          {blk.caption}
                        </figcaption>
                      )}
                    </figure>
                  );
                }
                return null;
              })}
            </div>
          ) : (
            <div className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
              {article.content}
            </div>
          )}

          {article.sourceUrl && (
            <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="text-emerald-950 space-y-0.5">
                <div>
                  <strong>Nguồn trích dẫn:</strong> {article.sourceName || article.author}
                </div>
                <div className="text-[11px] text-emerald-800">
                  {article.copyrightNotice || `© Bản quyền nội dung thuộc về ${article.sourceName || article.author}.`}
                </div>
              </div>
              <a
                href={article.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#24a77e] hover:bg-[#16654c] text-white font-bold transition"
              >
                Xem toàn văn tại nguồn <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          )}

          {article.tags && article.tags.length > 0 && (
            <div className="pt-4 border-t border-slate-100 flex flex-wrap gap-1.5 clear-both">
              {article.tags.map((t, i) => (
                <span
                  key={i}
                  className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-xs font-medium"
                >
                  #{t}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function ArticleComposerModal({
  onClose,
  onSubmitPending
}: {
  onClose: () => void;
  onSubmitPending: (article: NewsArticle) => void;
}) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Góc Chuyên Gia (Định kỳ)');
  const [author, setAuthor] = useState('');
  const [summary, setSummary] = useState('');
  const [coverImage, setCoverImage] = useState(
    'https://images.unsplash.com/photo-1448375240586-882707db888b?auto=format&fit=crop&w=900&q=80'
  );
  const [tags, setTags] = useState('');
  const [blocks, setBlocks] = useState<ArticleBlock[]>([
    { id: `blk-${Date.now()}`, type: 'text', heading: '', text: '' }
  ]);

  const addBlock = (type: 'text' | 'image' | 'video') => {
    setBlocks((prev) => [
      ...prev,
      {
        id: `blk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        type,
        heading: '',
        text: '',
        url: '',
        caption: '',
        align: 'full'
      }
    ]);
  };

  const updateBlock = (id: string, patch: Partial<ArticleBlock>) => {
    setBlocks((prev) => prev.map((b) => (b.id === id ? { ...b, ...patch } : b)));
  };

  const moveBlock = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= blocks.length) return;
    const copy = [...blocks];
    const [item] = copy.splice(index, 1);
    copy.splice(target, 0, item);
    setBlocks(copy);
  };

  const removeBlock = (id: string) => {
    if (blocks.length <= 1) return;
    setBlocks((prev) => prev.filter((b) => b.id !== id));
  };

  const handleImageFileUpload = (file: File, onDone: (dataUrl: string) => void) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      if (typeof e.target?.result === 'string') {
        onDone(e.target.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const combinedText = blocks
      .filter((b) => b.type === 'text')
      .map((b) => [b.heading, b.text].filter(Boolean).join('\n'))
      .join('\n\n')
      .trim();

    if (!title.trim() || (!combinedText && blocks.every((b) => !b.url))) return;

    const now = new Date();
    const newArticle: NewsArticle = {
      id: `news-${Date.now()}`,
      title: title.trim(),
      category,
      author: author.trim() || 'Cộng tác viên Lâm nghiệp',
      day: String(now.getDate()).padStart(2, '0'),
      month: `Th${now.getMonth() + 1}`,
      date: now.toLocaleDateString('vi-VN'),
      readTime: `${Math.max(3, Math.ceil((combinedText.length || 400) / 450))} phút đọc`,
      image: coverImage.trim() || 'https://images.unsplash.com/photo-1448375240586-882707db888b?auto=format&fit=crop&w=900&q=80',
      summary: summary.trim() || (combinedText ? combinedText.slice(0, 180) + '...' : title.trim()),
      content: combinedText || title.trim(),
      blocks,
      tags: tags ? tags.split(',').map((t) => t.trim()).filter(Boolean) : ['Chuyên đề Lâm nghiệp'],
      status: 'pending'
    };

    onSubmitPending(newArticle);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4">
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-3xl max-w-4xl w-full max-h-[92vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden"
      >
        <div className="px-6 py-4 bg-gradient-to-r from-[#16654c] to-[#24a77e] text-white flex items-center justify-between">
          <div>
            <h3 className="font-bold text-lg">Soạn &amp; Gửi Bài Viết Chuyên Đề</h3>
            <p className="text-xs text-emerald-100">
              Hỗ trợ chèn văn bản, hình ảnh (căn trái/phải/giữa) và video (YouTube/MP4) ở mọi vị trí • Bài viết sẽ hiển thị sau khi Admin duyệt
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl hover:bg-white/15 text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1">Tiêu đề bài viết *</label>
              <input
                type="text"
                required
                placeholder="Nhập tiêu đề bài viết hoặc thông báo..."
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#24a77e]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Chuyên mục</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-[#24a77e]"
              >
                <option value="Góc Chuyên Gia (Định kỳ)">Góc Chuyên Gia (Định kỳ)</option>
                <option value="Cục Lâm nghiệp - Kiểm lâm">Cục Lâm nghiệp - Kiểm lâm</option>
                <option value="Bộ NN&MT">Bộ NN&amp;MT</option>
                <option value="Chia sẻ Thực địa">Chia sẻ Thực địa</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Tác giả / Đơn vị</label>
              <input
                type="text"
                placeholder="VD: KS. Nguyễn Văn A - Hạt Kiểm lâm..."
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#24a77e]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Ảnh bìa (URL hoặc tải từ máy)</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={coverImage}
                  onChange={(e) => setCoverImage(e.target.value)}
                  className="flex-1 px-3 py-2 text-xs border border-slate-300 rounded-xl"
                />
                <label className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700 cursor-pointer flex items-center gap-1 shrink-0">
                  <Upload className="w-3.5 h-3.5" />
                  Tải ảnh
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleImageFileUpload(f, setCoverImage);
                    }}
                  />
                </label>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Thẻ từ khóa (phân cách dấu phẩy)</label>
              <input
                type="text"
                placeholder="VD: Kiểm kê rừng, PCCCR, MapInfo"
                value={tags}
                onChange={(e) => setTags(e.target.value)}
                className="w-full px-3.5 py-2 text-xs sm:text-sm border border-slate-300 rounded-xl"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1">Tóm tắt ngắn</label>
              <input
                type="text"
                placeholder="Tóm tắt nội dung chính (1-2 câu)..."
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl"
              />
            </div>
          </div>

          {/* TRÌNH SOẠN THẢO ĐA KHỐI */}
          <div className="space-y-3 pt-2 border-t border-slate-200">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
                Nội dung chi tiết theo từng khối (Sắp xếp thứ tự tùy ý)
              </span>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => addBlock('text')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-bold"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <Type className="w-3.5 h-3.5" />
                  Thêm đoạn chữ
                </button>
                <button
                  type="button"
                  onClick={() => addBlock('image')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-800 border border-sky-200 text-xs font-bold"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <ImageIcon className="w-3.5 h-3.5" />
                  Chèn Hình ảnh
                </button>
                <button
                  type="button"
                  onClick={() => addBlock('video')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 text-xs font-bold"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <Video className="w-3.5 h-3.5" />
                  Chèn Video
                </button>
              </div>
            </div>

            <div className="space-y-3">
              {blocks.map((blk, idx) => (
                <div
                  key={blk.id}
                  className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
                      Khối #{idx + 1}:{' '}
                      {blk.type === 'text' ? 'Đoạn văn bản' : blk.type === 'image' ? 'Hình ảnh' : 'Video'}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => moveBlock(idx, -1)}
                        className="p-1 rounded hover:bg-slate-200 disabled:opacity-30"
                        title="Đưa lên"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === blocks.length - 1}
                        onClick={() => moveBlock(idx, 1)}
                        className="p-1 rounded hover:bg-slate-200 disabled:opacity-30"
                        title="Đưa xuống"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={blocks.length <= 1}
                        onClick={() => removeBlock(blk.id)}
                        className="p-1 rounded hover:bg-rose-100 text-rose-600 disabled:opacity-30"
                        title="Xóa khối"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {blk.type === 'text' && (
                    <div className="space-y-2">
                      <input
                        type="text"
                        placeholder="Tiêu đề mục nhỏ (tùy chọn)..."
                        value={blk.heading || ''}
                        onChange={(e) => updateBlock(blk.id, { heading: e.target.value })}
                        className="w-full px-3 py-1.5 text-xs font-semibold bg-white border border-slate-200 rounded-xl"
                      />
                      <textarea
                        rows={4}
                        placeholder="Nhập nội dung đoạn văn..."
                        value={blk.text || ''}
                        onChange={(e) => updateBlock(blk.id, { text: e.target.value })}
                        className="w-full px-3 py-2 text-xs sm:text-sm bg-white border border-slate-200 rounded-xl"
                      />
                    </div>
                  )}

                  {blk.type === 'image' && (
                    <div className="grid sm:grid-cols-2 gap-2.5">
                      <div className="flex gap-2 sm:col-span-2">
                        <input
                          type="text"
                          placeholder="Dán link ảnh (https://...) hoặc tải ảnh từ máy"
                          value={blk.url || ''}
                          onChange={(e) => updateBlock(blk.id, { url: e.target.value })}
                          className="flex-1 px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl"
                        />
                        <label className="px-3 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-xs font-semibold cursor-pointer flex items-center gap-1 shrink-0">
                          <Upload className="w-3.5 h-3.5" />
                          Chọn file ảnh
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => {
                              const f = e.target.files?.[0];
                              if (f) handleImageFileUpload(f, (dataUrl) => updateBlock(blk.id, { url: dataUrl }));
                            }}
                          />
                        </label>
                      </div>
                      <input
                        type="text"
                        placeholder="Chú thích hình ảnh..."
                        value={blk.caption || ''}
                        onChange={(e) => updateBlock(blk.id, { caption: e.target.value })}
                        className="px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl"
                      />
                      <select
                        value={blk.align || 'full'}
                        onChange={(e) =>
                          updateBlock(blk.id, { align: e.target.value as ArticleBlock['align'] })
                        }
                        className="px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl"
                      >
                        <option value="full">Vị trí: Toàn chiều rộng</option>
                        <option value="center">Vị trí: Căn giữa gọn</option>
                        <option value="left">Vị trí: Nổi bên trái (chữ bao quanh)</option>
                        <option value="right">Vị trí: Nổi bên phải (chữ bao quanh)</option>
                      </select>
                    </div>
                  )}

                  {blk.type === 'video' && (
                    <div className="grid sm:grid-cols-2 gap-2.5">
                      <input
                        type="text"
                        placeholder="Dán link Video YouTube (youtube.com / youtu.be) hoặc link .mp4..."
                        value={blk.url || ''}
                        onChange={(e) => updateBlock(blk.id, { url: e.target.value })}
                        className="px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl"
                      />
                      <input
                        type="text"
                        placeholder="Tiêu đề / Chú thích video..."
                        value={blk.caption || ''}
                        onChange={(e) => updateBlock(blk.id, { caption: e.target.value })}
                        className="px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl"
                      />
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-3">
          <span className="text-xs text-slate-500">
            Bài viết gửi lên sẽ vào hàng chờ để Admin kiểm duyệt trước khi hiển thị công khai.
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm text-slate-600 rounded-xl hover:bg-slate-200"
            >
              Hủy
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 text-sm font-bold bg-[#24a77e] hover:bg-[#16654c] text-white rounded-xl shadow-sm"
            >
              Gửi duyệt bài viết
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}

export function AdminModerationView({
  pendingArticles,
  approvedArticles,
  onApprove,
  onRejectPending,
  onDeleteApproved,
  onPreview
}: {
  pendingArticles: NewsArticle[];
  approvedArticles: NewsArticle[];
  onApprove: (id: string) => void;
  onRejectPending: (id: string) => void;
  onDeleteApproved: (id: string) => void;
  onPreview: (article: NewsArticle) => void;
}) {
  const [unlocked, setUnlocked] = useState(false);
  const [passcode, setPasscode] = useState('');
  const [authError, setAuthError] = useState('');

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (passcode.trim() === '0983407464' || passcode.trim() === 'admin2026') {
      setUnlocked(true);
      setAuthError('');
    } else {
      setAuthError('Mã quản trị không đúng.');
    }
  };

  if (!unlocked) {
    return (
      <div className="max-w-md mx-auto px-4 py-16">
        <form
          onSubmit={handleLogin}
          className="bg-white rounded-3xl border border-slate-200 shadow-lg p-7 space-y-4 text-center"
        >
          <div className="w-12 h-12 rounded-2xl bg-[#24a77e]/15 text-[#16654c] flex items-center justify-center mx-auto">
            <Lock className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-extrabold text-slate-900">Quản trị Duyệt Bài (/admin)</h1>
          <p className="text-xs text-slate-500">
            Nhập mật khẩu quản trị viên để duyệt các bài viết chuyên đề đang chờ xuất bản.
          </p>
          <input
            type="password"
            value={passcode}
            onChange={(e) => setPasscode(e.target.value)}
            placeholder="Nhập mã quản trị..."
            className="w-full px-4 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#24a77e]"
          />
          {authError && <div className="text-xs text-rose-600 font-semibold">{authError}</div>}
          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-[#24a77e] hover:bg-[#16654c] text-white font-bold text-sm"
          >
            Đăng nhập Admin
          </button>
        </form>
      </div>
    );
  }

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-[#24a77e]/15 text-[#16654c] flex items-center justify-center">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold text-slate-900">
              Bảng Điều Khiển Duyệt Bài Viết (/admin)
            </h1>
            <p className="text-xs text-slate-500">
              Chờ duyệt: <strong>{pendingArticles.length}</strong> bài • Đã xuất bản:{' '}
              <strong>{approvedArticles.length}</strong> bài
            </p>
          </div>
        </div>
      </div>

      {/* DANH SÁCH CHỜ DUYỆT */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
        <h2 className="font-bold text-base text-slate-900 flex items-center gap-2">
          <Clock className="w-4 h-4 text-amber-600" />
          Bài viết đang chờ duyệt ({pendingArticles.length})
        </h2>

        {pendingArticles.length === 0 ? (
          <p className="text-xs text-slate-500 py-4">Hiện không có bài viết nào đang chờ duyệt.</p>
        ) : (
          <div className="space-y-3">
            {pendingArticles.map((art) => (
              <div
                key={art.id}
                className="p-4 rounded-2xl bg-amber-50/50 border border-amber-200 flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="text-xs text-slate-500">
                    <span className="font-bold text-[#16654c]">{art.category}</span> • {art.date} •{' '}
                    {art.author}
                  </div>
                  <div className="font-bold text-sm text-slate-900">{art.title}</div>
                  <div className="text-xs text-slate-600 line-clamp-2">{art.summary}</div>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    onClick={() => onPreview(art)}
                    className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 flex items-center gap-1"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    Xem trước
                  </button>
                  <button
                    onClick={() => onApprove(art.id)}
                    className="px-3.5 py-1.5 rounded-xl bg-[#24a77e] hover:bg-[#16654c] text-white text-xs font-bold flex items-center gap-1"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Duyệt &amp; Đăng
                  </button>
                  <button
                    onClick={() => onRejectPending(art.id)}
                    className="px-3 py-1.5 rounded-xl bg-rose-100 hover:bg-rose-200 text-rose-800 text-xs font-bold flex items-center gap-1"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    Từ chối
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* DANH SÁCH ĐÃ XUẤT BẢN */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
        <h2 className="font-bold text-base text-slate-900">
          Bài viết đã hiển thị trên trang ({approvedArticles.length})
        </h2>
        <div className="divide-y divide-slate-100">
          {approvedArticles.map((art) => (
            <div key={art.id} className="py-3 flex items-center justify-between gap-4">
              <div className="min-w-0">
                <div className="font-semibold text-sm text-slate-900 truncate">{art.title}</div>
                <div className="text-xs text-slate-500">
                  {art.category} • {art.date} • {art.author}
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={() => onPreview(art)}
                  className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700"
                >
                  Xem
                </button>
                <button
                  onClick={() => onDeleteApproved(art.id)}
                  className="px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-xs font-semibold text-rose-700"
                >
                  Gỡ bài
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
