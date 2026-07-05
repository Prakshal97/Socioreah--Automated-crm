/**
 * AppShell — Main layout wrapper with sidebar + header + outlet
 */

import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import Header from './Header';

export default function AppShell() {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <div className="flex h-screen bg-gray-50 overflow-hidden font-sans">
      <Sidebar collapsed={collapsed} onToggle={() => setCollapsed(!collapsed)} />
      <div 
        className="flex-1 flex flex-col min-w-0 transition-all duration-300"
        style={{ marginLeft: collapsed ? '64px' : '240px' }}
      >
        <Header sidebarCollapsed={collapsed} />
        <main className="flex-1 overflow-y-auto p-6 mt-[60px]">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
