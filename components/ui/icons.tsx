import type { CSSProperties, HTMLAttributes } from "react";

type IconProps = HTMLAttributes<HTMLElement> & {
  size?: number | string;
  strokeWidth?: number;
};

const iconNames = {
  Activity: "chart-line",
  AlertCircle: "circle-exclamation",
  AlertTriangle: "triangle-exclamation",
  ArrowRight: "arrow-right",
  Award: "award",
  BookOpen: "book-open",
  Camera: "camera",
  Briefcase: "briefcase",
  Building2: "building",
  Calendar: "calendar-days",
  Check: "check",
  CheckCircle: "circle-check",
  CheckCircle2: "circle-check",
  CheckSquare: "square-check",
  ChevronDown: "chevron-down",
  ChevronLeft: "chevron-left",
  ChevronRight: "chevron-right",
  ChevronUp: "chevron-up",
  Clock: "clock",
  CloudUpload: "cloud-arrow-up",
  Code: "code",
  Copy: "copy",
  Cpu: "microchip",
  Database: "database",
  Download: "download",
  Edit2: "pen-to-square",
  ExternalLink: "arrow-up-right-from-square",
  Eye: "eye",
  EyeOff: "eye-slash",
  FileJson: "file-code",
  FileSpreadsheet: "file-excel",
  FileText: "file-lines",
  Filter: "filter",
  FolderOpen: "folder-open",
  GitMerge: "code-branch",
  Globe: "globe",
  GraduationCap: "graduation-cap",
  Info: "circle-info",
  KeyRound: "key",
  Languages: "language",
  Layers: "layer-group",
  Link: "link",
  Link2: "link",
  LoaderCircle: "spinner",
  LockKeyhole: "lock",
  Mail: "envelope",
  MapPin: "location-dot",
  Phone: "phone",
  Plus: "plus",
  RefreshCw: "arrows-rotate",
  Save: "floppy-disk",
  Search: "magnifying-glass",
  Settings2: "gear",
  Sparkles: "wand-magic-sparkles",
  Star: "star",
  Tag: "tag",
  Target: "bullseye",
  Trash2: "trash-can",
  TrendingUp: "arrow-trend-up",
  Trophy: "trophy",
  Upload: "arrow-up-from-bracket",
  User: "user",
  UserRound: "user",
  Users: "users",
  X: "xmark",
  Zap: "bolt",
} as const;

function makeIcon(icon: string) {
  return function FontAwesomeIcon({ size, className = "", style, ...props }: IconProps) {
    const iconStyle: CSSProperties = { ...(size ? { fontSize: typeof size === "number" ? `${size}px` : size } : {}), ...style };
    return <i aria-hidden="true" className={`fa-solid fa-${icon} ${className}`} style={iconStyle} {...props} />;
  };
}

export const Activity = makeIcon(iconNames.Activity);
export const AlertCircle = makeIcon(iconNames.AlertCircle);
export const AlertTriangle = makeIcon(iconNames.AlertTriangle);
export const ArrowRight = makeIcon(iconNames.ArrowRight);
export const Award = makeIcon(iconNames.Award);
export const BookOpen = makeIcon(iconNames.BookOpen);
export const Camera = makeIcon(iconNames.Camera);
export const Briefcase = makeIcon(iconNames.Briefcase);
export const Building2 = makeIcon(iconNames.Building2);
export const Calendar = makeIcon(iconNames.Calendar);
export const Check = makeIcon(iconNames.Check);
export const CheckCircle = makeIcon(iconNames.CheckCircle);
export const CheckCircle2 = makeIcon(iconNames.CheckCircle2);
export const CheckSquare = makeIcon(iconNames.CheckSquare);
export const ChevronDown = makeIcon(iconNames.ChevronDown);
export const ChevronLeft = makeIcon(iconNames.ChevronLeft);
export const ChevronRight = makeIcon(iconNames.ChevronRight);
export const ChevronUp = makeIcon(iconNames.ChevronUp);
export const Clock = makeIcon(iconNames.Clock);
export const CloudUpload = makeIcon(iconNames.CloudUpload);
export const Code = makeIcon(iconNames.Code);
export const Copy = makeIcon(iconNames.Copy);
export const Cpu = makeIcon(iconNames.Cpu);
export const Database = makeIcon(iconNames.Database);
export const Download = makeIcon(iconNames.Download);
export const Edit2 = makeIcon(iconNames.Edit2);
export const ExternalLink = makeIcon(iconNames.ExternalLink);
export const Eye = makeIcon(iconNames.Eye);
export const EyeOff = makeIcon(iconNames.EyeOff);
export const FileJson = makeIcon(iconNames.FileJson);
export const FileSpreadsheet = makeIcon(iconNames.FileSpreadsheet);
export const FileText = makeIcon(iconNames.FileText);
export const Filter = makeIcon(iconNames.Filter);
export const FolderOpen = makeIcon(iconNames.FolderOpen);
export const GitMerge = makeIcon(iconNames.GitMerge);
export const Globe = makeIcon(iconNames.Globe);
export const GraduationCap = makeIcon(iconNames.GraduationCap);
export const Info = makeIcon(iconNames.Info);
export const KeyRound = makeIcon(iconNames.KeyRound);
export const Languages = makeIcon(iconNames.Languages);
export const Layers = makeIcon(iconNames.Layers);
export const Link = makeIcon(iconNames.Link);
export const Link2 = makeIcon(iconNames.Link2);
export const LoaderCircle = makeIcon(iconNames.LoaderCircle);
export const LockKeyhole = makeIcon(iconNames.LockKeyhole);
export const Mail = makeIcon(iconNames.Mail);
export const MapPin = makeIcon(iconNames.MapPin);
export const Phone = makeIcon(iconNames.Phone);
export const Plus = makeIcon(iconNames.Plus);
export const RefreshCw = makeIcon(iconNames.RefreshCw);
export const Save = makeIcon(iconNames.Save);
export const Search = makeIcon(iconNames.Search);
export const Settings2 = makeIcon(iconNames.Settings2);
export const Sparkles = makeIcon(iconNames.Sparkles);
export const Star = makeIcon(iconNames.Star);
export const Tag = makeIcon(iconNames.Tag);
export const Target = makeIcon(iconNames.Target);
export const Trash2 = makeIcon(iconNames.Trash2);
export const TrendingUp = makeIcon(iconNames.TrendingUp);
export const Trophy = makeIcon(iconNames.Trophy);
export const Upload = makeIcon(iconNames.Upload);
export const User = makeIcon(iconNames.User);
export const UserRound = makeIcon(iconNames.UserRound);
export const Users = makeIcon(iconNames.Users);
export const X = makeIcon(iconNames.X);
export const Zap = makeIcon(iconNames.Zap);
