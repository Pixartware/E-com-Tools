"use client";

import {
  Scissors,
  ClipboardList,
  Truck,
  Scale,
  Package,
  Box,
  Tag,
  Barcode,
  Hash,
  FileSpreadsheet,
  Calculator,
  RotateCcw,
  TrendingUp,
  FileText,
  Percent,
  Table2,
  ShieldCheck,
  Route,
  Zap,
  SearchCheck,
  ImagePlus,
  HeartHandshake,
  MessageCircle,
  MessageSquarePlus,
  MailWarning,
  FileImage,
  Building2,
  FileCheck2,
  BookOpenCheck,
  Award,
  Wrench,
} from "lucide-react";

const ICON_MAP = {
  Scissors,
  ClipboardList,
  Truck,
  Scale,
  Package,
  Box,
  Tag,
  Barcode,
  Hash,
  FileSpreadsheet,
  Calculator,
  RotateCcw,
  TrendingUp,
  FileText,
  Percent,
  Table2,
  ShieldCheck,
  Route,
  Zap,
  SearchCheck,
  ImagePlus,
  HeartHandshake,
  MessageCircle,
  MessageSquarePlus,
  MailWarning,
  FileImage,
  Building2,
  FileCheck2,
  BookOpenCheck,
  Award,
};

export function ToolIcon({
  name,
  className = "w-5 h-5",
}: {
  name: string;
  className?: string;
}) {
  const Component = ICON_MAP[name as keyof typeof ICON_MAP] || Wrench;
  return <Component className={className} aria-hidden="true" />;
}
