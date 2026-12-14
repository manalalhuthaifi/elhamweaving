export type Role = 'student' | 'family' | 'staff';

export interface Participant {
  id: string;
  token: string;
  name: string;
  role: Role;
  stage: string | null;
  class_name: string | null;
  consent: boolean;
}

export interface TileInfo {
  i: number;
  n: string | null;
  m: string | null;
  t: string | null;
}

export interface Settings {
  tile_count: number;
  target: number;
  per_kind_limit: number;
  challenge_count: number;
  auto_count_challenge: boolean;
  campaign_name: string;
  program_name: string;
  school_name: string;
  supervisors: string;
  site_url: string;
  certificates_self: boolean;
  letters_open: boolean;
  drawings_open: boolean;
  live_letter_seconds: number;
}

export interface PublicState {
  settings: Settings;
  counts: { participants: number; counted: number; letters: number; drawings: number };
  tile_total: number;
  tiles: TileInfo[];
}

export interface WallLetter {
  id: string;
  body: string;
  public_name: string | null;
  created_at: string;
}
export interface WallDrawing {
  id: string;
  title: string;
  description: string | null;
  public_name: string | null;
  class_label: string | null;
  url: string;
  created_at: string;
}
export interface GalleryItem {
  id: string;
  kind: 'image' | 'video' | 'initiative';
  title: string;
  caption: string | null;
  url: string | null;
  media_path?: string | null;
  external_url?: string | null;
  sort_order: number;
  published: boolean;
}

export type QuestionType = 'mcq' | 'tf' | 'match' | 'order';
export interface PublicQuestion {
  id: string;
  type: QuestionType;
  category: string;
  prompt: string;
  options?: string[];
  images?: string[];
  labels?: string[];
  items?: string[];
}

export const ROLE_LABEL: Record<Role, string> = { student: 'طالبة', family: 'من الأسرة', staff: 'من منسوبات المدرسة' };
export const STAGES = ['الأول المتوسط', 'الثاني المتوسط', 'الثالث المتوسط'];

export const DEFAULT_SETTINGS: Settings = {
  tile_count: 150,
  target: 150,
  per_kind_limit: 1,
  challenge_count: 10,
  auto_count_challenge: true,
  campaign_name: 'يا مال العز | قلوبنا معكم',
  program_name: 'برنامج اعتزاز',
  school_name: 'معهد الرياض النموذجي المتوسط',
  supervisors: 'عزيزة الشهري – غادة العتيبي',
  site_url: '',
  certificates_self: true,
  letters_open: true,
  drawings_open: true,
  live_letter_seconds: 10,
};

/** أسماء الصور المتاحة (قصاصات) المستخدمة في أسئلة المطابقة */
export const CUTOUT_LABEL: Record<string, string> = {
  helmet: 'خوذة الجندي', shield: 'الدرع', envelope: 'ظرف الرسالة', medal: 'وسام', ribbon: 'شريط التقدير', palette: 'لوحة الألوان', skyline: 'أفق المدينة', map: 'خريطة المملكة',
};
