/**
 * Sidebar Navigation Component
 * Premium collapsible sidebar with Sociocraft branding
 */

import { NavLink, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../../contexts/AuthContext';
import {
  LayoutDashboard, Users, Megaphone, Mail, Sparkles, Calendar,
  BarChart3, Contact, FileText, Settings, Zap, ChevronLeft,
  ChevronRight, ListTodo, UserCircle, Server, Kanban, Bell, Target, Share2
} from 'lucide-react';

interface NavItem {
  label: string;
  path: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
  roles?: string[];
  badge?: number;
}

const NAV_ITEMS: NavItem[] = [
  { label: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
  { label: 'Lead Finder', path: '/lead-finder', icon: Target },
  { label: 'Leads', path: '/leads', icon: Contact },
  { label: 'Pipeline', path: '/pipeline', icon: Kanban },
  { label: 'Campaigns', path: '/campaigns', icon: Megaphone },
  { label: 'Templates', path: '/templates', icon: Mail },
  { label: 'AI Prompt Builder', path: '/ai-prompt', icon: Sparkles },
  { label: 'Calendar', path: '/calendar', icon: Calendar },
  { label: 'Analytics', path: '/analytics', icon: BarChart3 },
  { label: 'CRM', path: '/crm', icon: UserCircle },
  { label: 'Tasks', path: '/tasks', icon: ListTodo },
  { label: 'Reports', path: '/reports', icon: FileText },
];

const BOTTOM_ITEMS: NavItem[] = [
  { label: 'Local Sharing', path: '/settings/local-sharing', icon: Share2 },
  { label: 'SMTP Settings', path: '/settings/smtp', icon: Server, roles: ['ADMIN', 'MANAGER'] },
  { label: 'OpenAI Settings', path: '/settings/openai', icon: Zap, roles: ['ADMIN', 'MANAGER'] },
  { label: 'Users', path: '/users', icon: Users, roles: ['ADMIN', 'MANAGER'] },
  { label: 'Profile', path: '/profile', icon: UserCircle },
];

interface SidebarProps {
  collapsed: boolean;
  onToggle: () => void;
}

export default function Sidebar({ collapsed, onToggle }: SidebarProps) {
  const { user } = useAuth();
  const location = useLocation();

  const isActive = (path: string) => location.pathname === path || location.pathname.startsWith(path + '/');

  const filteredBottomItems = BOTTOM_ITEMS.filter(
    (item) => !item.roles || item.roles.includes(user?.role || '')
  );

  return (
    <motion.aside
      initial={false}
      animate={{ width: collapsed ? 64 : 240 }}
      transition={{ duration: 0.25, ease: [0.4, 0, 0.2, 1] }}
      className="fixed left-0 top-0 h-full bg-white border-r border-gray-100 z-40 flex flex-col overflow-hidden shadow-soft"
    >
      {/* Logo */}
      <div className="flex items-center px-4 py-4 border-b border-gray-100 h-[60px] shrink-0">
        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary-300 to-primary-500 flex items-center justify-center shrink-0 shadow-soft">
          <Sparkles size={16} className="text-white" />
        </div>
        <AnimatePresence>
          {!collapsed && (
            <motion.div
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              transition={{ duration: 0.15 }}
              className="ml-3 overflow-hidden"
            >
              <p className="text-sm font-bold text-gray-900 leading-none">SocioReach</p>
              <p className="text-xs text-gray-400 mt-0.5">by Sociocraft</p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto py-3 px-2 space-y-0.5">
        {NAV_ITEMS.map((item) => {
          const active = isActive(item.path);
          return (
            <NavLink
              key={item.path}
              to={item.path}
              title={collapsed ? item.label : undefined}
              className={`
                flex items-center gap-3 px-2.5 py-2 rounded-lg text-sm font-medium
                transition-all duration-150 cursor-pointer group
                ${active
                  ? 'bg-primary-100 text-primary-800'
                  : 'text-gray-500 hover:text-gray-800 hover:bg-gray-50'
                }
              `}
            >
              <item.icon
                size={18}
                className={`shrink-0 transition-colors ${active ? 'text-primary-700' : 'text-gray-400 group-hover:text-gray-600'}`}
              />
              <AnimatePresence>
                {!collapsed && (
                  <motion.span
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="truncate"
                  >
                    {item.label}
                  </motion.span>
                )}
              </AnimatePresence>
              {active && !collapsed && (
                <motion.div
                  layoutId="active-indicator"
                  className="ml-auto w-1.5 h-1.5 rounded-full bg-primary-600"
                />
              )}
            </NavLink>
          );
        })}
      </nav>

      {/* Divider */}
      <div className="border-t border-gray-100 mx-3" />

      {/* Bottom Items */}
      <div className="py-3 px-2 space-y-0.5">
        {filteredBottomItems.map((item) => {
          const active = isActive(item.path);
          return (
            <NavLink
              key={item.path}
              to={item.path}
              title={collapsed ? item.label : undefined}
              className={`
                flex items-center gap-3 px-2.5 py-2 rounded-lg text-sm font-medium
                transition-all duration-150 cursor-pointer group
                ${active
                  ? 'bg-primary-100 text-primary-800'
                  : 'text-gray-400 hover:text-gray-700 hover:bg-gray-50'
                }
              `}
            >
              <item.icon size={17} className="shrink-0" />
              <AnimatePresence>
                {!collapsed && (
                  <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="truncate text-xs">
                    {item.label}
                  </motion.span>
                )}
              </AnimatePresence>
            </NavLink>
          );
        })}
      </div>

      {/* Toggle Button */}
      <button
        onClick={onToggle}
        className="absolute top-[22px] -right-3 w-6 h-6 bg-white border border-gray-200 rounded-full flex items-center justify-center
                   text-gray-400 hover:text-gray-600 hover:border-gray-300 transition-colors shadow-soft z-50"
      >
        {collapsed ? <ChevronRight size={12} /> : <ChevronLeft size={12} />}
      </button>
    </motion.aside>
  );
}
