
import {
  ShieldCheck,
  MailCheck,
  KeyRound,
  UserRound,
  Users,
  ClipboardList,
  LockKeyhole,
  MonitorSmartphone,
  UserPlus,
  RefreshCw,
  CloudUpload,
  NotebookPen,
  Radio,
  Mail,
} from "lucide-react";

export const features = [
  {
    title: "User Registration",
    description:
      "Create new user accounts with validated personal information.",
    icon: UserPlus,
    color: "text-blue-600",
    bg: "bg-blue-100",
  },
  {
    title: "Secure Authentication",
    description:
      "Secure login using JWT access and refresh tokens.",
    icon: ShieldCheck,
    color: "text-indigo-600",
    bg: "bg-indigo-100",
  },
  {
    title: "Email Verification",
    description:
      "Verify user email addresses through secure email workflows.",
    icon: MailCheck,
    color: "text-violet-600",
    bg: "bg-violet-100",
  },
  {
    title: "Password Recovery",
    description:
      "Recover accounts through secure forgot-password and reset workflows.",
    icon: KeyRound,
    color: "text-amber-600",
    bg: "bg-amber-100",
  },
  {
    title: "Profile Management",
    description:
      "Update personal information and manage account profiles.",
    icon: UserRound,
    color: "text-emerald-600",
    bg: "bg-emerald-100",
  },
  {
    title: "Profile Image Upload",
    description:
      "Upload and manage profile images using Cloudinary storage.",
    icon: CloudUpload,
    color: "text-cyan-600",
    bg: "bg-cyan-100",
  },
  {
    title: "Session Management",
    description:
      "Track active sessions and manage authenticated devices.",
    icon: MonitorSmartphone,
    color: "text-pink-600",
    bg: "bg-pink-100",
  },
  {
    title: "Real-Time Logout",
    description:
      "Synchronize logout across connected browser windows using Socket.IO.",
    icon: Radio,
    color: "text-red-600",
    bg: "bg-red-100",
  },
  {
    title: "Token Refresh",
    description:
      "Maintain authenticated sessions through secure token rotation.",
    icon: RefreshCw,
    color: "text-teal-600",
    bg: "bg-teal-100",
  },
  {
    title: "Admin User Management",
    description:
      "Allow administrators to view and manage registered users.",
    icon: Users,
    color: "text-fuchsia-600",
    bg: "bg-fuchsia-100",
  },
  {
    title: "Notes Management",
    description:
      "Create, retrieve, and delete personal notes through an integrated notes module.",
    icon: NotebookPen,
    color: "text-amber-600",
    bg: "bg-amber-100",
  },
  {
    title: "Background Email Processing",
    description:
      "Process transactional emails asynchronously using BullMQ and Resend.",
    icon: Mail,
    color: "text-sky-600",
    bg: "bg-sky-100",
  },
  {
    title: "Audit Log Tracking",
    description:
      "Record important authentication and account activities.",
    icon: ClipboardList,
    color: "text-slate-600",
    bg: "bg-slate-100",
  },
  {
    title: "Security Controls",
    description:
      "Protect API endpoints using Redis-backed rate limiting and brute-force protection.",
    icon: LockKeyhole,
    color: "text-orange-600",
    bg: "bg-orange-100",
  },
];
