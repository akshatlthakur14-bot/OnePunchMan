import {
  BarChart3,
  Bot,
  CalendarCheck,
  Home,
  MessageCircle,
  ScrollText,
  User,
  UserRound,
  type LucideIcon,
} from 'lucide-react';

export interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  /** Shown in the mobile bottom bar (max 5). */
  mobile?: boolean;
}

export const NAV: NavItem[] = [
  { to: '/', label: 'Home', icon: Home, mobile: true },
  { to: '/today', label: 'Today', icon: CalendarCheck, mobile: true },
  { to: '/quests', label: 'Quests', icon: ScrollText, mobile: true },
  { to: '/analytics', label: 'Analytics', icon: BarChart3, mobile: true },
  { to: '/character', label: 'Character', icon: UserRound },
  { to: '/coach', label: 'AI Coach', icon: Bot, mobile: true },
  { to: '/saitama', label: 'Ask Saitama', icon: MessageCircle },
  { to: '/profile', label: 'Profile', icon: User },
];
