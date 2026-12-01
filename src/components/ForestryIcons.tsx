import React from 'react';

export interface IconProps {
  className?: string;
}

/**
 * Biểu tượng Thương hiệu Chính: Thông tin Lâm nghiệp - Gis.vn
 * Phong cách bản đồ địa hình (Topographic) + Thảm thực vật rừng + Tâm tọa độ GIS
 */
export const BrandEmblemIcon: React.FC<IconProps> = ({ className = 'w-12 h-12' }) => (
  <svg
    viewBox="0 0 64 64"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    {/* Khung lục giác trắc địa nền rừng sâu */}
    <path
      d="M32 3L57 17.5V46.5L32 61L7 46.5V17.5L32 3Z"
      fill="#124E3B"
      stroke="#24A77E"
      strokeWidth="2"
    />
    {/* Vòng đồng mức địa hình (Contour lines) */}
    <path
      d="M13 21.5L32 10.5L51 21.5V42.5L32 53.5L13 42.5V21.5Z"
      stroke="#34D399"
      strokeOpacity="0.35"
      strokeWidth="1.2"
      strokeDasharray="3 2"
    />
    {/* Đường kinh tuyến & vĩ tuyến GIS */}
    <line x1="32" y1="8" x2="32" y2="56" stroke="#A7F3D0" strokeOpacity="0.28" strokeWidth="1" />
    <line x1="11" y1="32" x2="53" y2="32" stroke="#A7F3D0" strokeOpacity="0.28" strokeWidth="1" />
    {/* Tán cây lá kim & cây gỗ tầng cao */}
    <path
      d="M32 15L22.5 29H27.5L20 40H44L36.5 29H41.5L32 15Z"
      fill="#ECFDF5"
      fillOpacity="0.95"
    />
    {/* Thân cây & rễ bám đất */}
    <path d="M32 40V49" stroke="#FBBF24" strokeWidth="2.4" strokeLinecap="round" />
    <path d="M24 46.5H40" stroke="#FBBF24" strokeWidth="1.8" strokeLinecap="round" />
    {/* Điểm định vị Bắc / Vệ tinh GIS */}
    <circle cx="32" cy="11" r="2.2" fill="#FBBF24" />
    <circle cx="14" cy="32" r="1.5" fill="#34D399" />
    <circle cx="50" cy="32" r="1.5" fill="#34D399" />
  </svg>
);

/** Trang chủ: Bản đồ địa hình & ranh giới lô rừng */
export const NavHomeIcon: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M3 6.5L9 4L15 6.5L21 4V17.5L15 20L9 17.5L3 20V6.5Z"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinejoin="round"
    />
    <path d="M9 4V17.5M15 6.5V20" stroke="currentColor" strokeWidth="1.5" strokeDasharray="2 1.5" />
    <path d="M12 9L9.8 13.5H14.2L12 9Z" fill="currentColor" fillOpacity="0.85" />
  </svg>
);

/** Tin tức & Chuyên đề: Công báo & Bản tin Lâm nghiệp */
export const NavNewsIcon: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <rect x="3" y="4" width="18" height="16" rx="2" stroke="currentColor" strokeWidth="1.75" />
    <path d="M6.5 8H17.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    <rect x="6.5" y="11" width="5" height="5.5" rx="0.75" fill="currentColor" fillOpacity="0.25" stroke="currentColor" strokeWidth="1.3" />
    <path d="M13.5 11.5H17.5M13.5 14H17.5M13.5 16.5H16" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);

/** Tra cứu văn bản: Bộ pháp điển & Kính lúp đối chiếu */
export const NavLegalIcon: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M5 4.5C5 3.67 5.67 3 6.5 3H15.5L19 6.5V19.5C19 20.33 18.33 21 17.5 21H6.5C5.67 21 5 20.33 5 19.5V4.5Z"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinejoin="round"
    />
    <path d="M8 8.5H13.5M8 12H11.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    <circle cx="14.5" cy="14.5" r="3" fill="currentColor" fillOpacity="0.18" stroke="currentColor" strokeWidth="1.6" />
    <path d="M16.8 16.8L19.5 19.5" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
  </svg>
);

/** Thực vật rừng: Tiêu bản lá có gân lá khoa học & thước đo phân loại */
export const NavBotanicalIcon: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M19.5 4.5C12.5 4.5 7 8 5.5 15C5.2 16.4 5 18 5 19.5C6.5 19.5 8.1 19.3 9.5 19C16.5 17.5 19.5 11.5 19.5 4.5Z"
      fill="currentColor"
      fillOpacity="0.14"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinejoin="round"
    />
    <path d="M5 19.5L16.5 7.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    <path d="M9.5 15L8.5 11.5M12.5 12L11.5 9M12.5 12L15.5 13M9.5 15L13 16" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" />
  </svg>
);

/** Động vật rừng: Biểu tượng bảo tồn động vật hoang dã khoa học */
export const NavFaunaIcon: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.5" strokeDasharray="3 2" />
    <path
      d="M8.5 8.5C8.5 6.8 9.8 5.5 11.5 5.5M15.5 8.5C15.5 6.8 14.2 5.5 12.5 5.5"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
    />
    <path
      d="M9 11.5C9 9.8 10.3 8.5 12 8.5C13.7 8.5 15 9.8 15 11.5V14.2C15 16.2 13.7 17.8 12 18.2C10.3 17.8 9 16.2 9 14.2V11.5Z"
      fill="currentColor"
      fillOpacity="0.16"
      stroke="currentColor"
      strokeWidth="1.6"
    />
    <circle cx="10.7" cy="12.2" r="0.8" fill="currentColor" />
    <circle cx="13.3" cy="12.2" r="0.8" fill="currentColor" />
    <path d="M11.3 15L12 15.7L12.7 15" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
  </svg>
);

/** Tra cứu XLVPHC: Cán cân pháp chế & Khiên Kiểm lâm */
export const NavEnforcementIcon: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path d="M12 3.5V19.5M7.5 20H16.5" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
    <path d="M5 7.5H19" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
    <path
      d="M5 7.5L3.2 13H6.8L5 7.5ZM19 7.5L17.2 13H20.8L19 7.5Z"
      fill="currentColor"
      fillOpacity="0.2"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinejoin="round"
    />
    <circle cx="12" cy="7.5" r="1.4" fill="currentColor" />
  </svg>
);

/** Đào tạo E-Learning: Vệ tinh viễn thám & Tầng địa hình */
export const NavAcademyIcon: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M12 4L3 8.5L12 13L21 8.5L12 4Z"
      fill="currentColor"
      fillOpacity="0.18"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinejoin="round"
    />
    <path d="M6 10.5V15.5C6 17 8.7 18.5 12 18.5C15.3 18.5 18 17 18 15.5V10.5" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" />
    <path d="M21 8.5V14.5" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" />
  </svg>
);

/** Ứng dụng Lâm nghiệp & GeoGIS: Lớp dữ liệu không gian (GIS Layers) */
export const NavGeoAppsIcon: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M12 3.5L3.5 8L12 12.5L20.5 8L12 3.5Z"
      fill="currentColor"
      fillOpacity="0.22"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinejoin="round"
    />
    <path d="M3.5 12.2L12 16.7L20.5 12.2" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M3.5 16.2L12 20.7L20.5 16.2" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" />
    <circle cx="12" cy="8" r="1.3" fill="currentColor" />
  </svg>
);

/** Khung ngắm phân tích mẫu vật khoa học (thay cho icon Sparkles chung chung) */
export const ScanReticleIcon: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path d="M4 8V5.5C4 4.67 4.67 4 5.5 4H8M16 4H18.5C19.33 4 20 4.67 20 5.5V8M20 16V18.5C20 19.33 19.33 20 18.5 20H16M8 20H5.5C4.67 20 4 19.33 4 18.5V16" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="1.6" />
    <path d="M12 6.5V8.5M12 15.5V17.5M6.5 12H8.5M15.5 12H17.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);

/** Dấu chứng thực tra cứu pháp quy (thay cho Sparkles trong Tra cứu văn bản) */
export const LegalSealIcon: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M12 2.8L14.5 5.1L17.9 4.8L18.7 8.1L21.5 10L20.1 13.1L21.1 16.4L18.1 18L17.1 21.2L13.7 20.7L12 22.8L10.3 20.7L6.9 21.2L5.9 18L2.9 16.4L3.9 13.1L2.5 10L5.3 8.1L6.1 4.8L9.5 5.1L12 2.8Z"
      fill="currentColor"
      fillOpacity="0.16"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinejoin="round"
    />
    <path d="M9 12.3L11.2 14.5L15.4 9.8" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/** Huy hiệu Nghiệp vụ Lâm nghiệp (thay cho Sparkles trong Sidebar Trang chủ) */
export const ForestryCompassIcon: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.75" />
    <path
      d="M15.5 8.5L13.6 13.6L8.5 15.5L10.4 10.4L15.5 8.5Z"
      fill="currentColor"
      fillOpacity="0.25"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinejoin="round"
    />
    <circle cx="12" cy="12" r="1" fill="currentColor" />
  </svg>
);
