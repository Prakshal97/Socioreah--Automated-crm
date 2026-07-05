/**
 * Stub pages — placeholder pages to prevent build errors
 */

// ForgotPassword
export { default as ForgotPassword } from './ForgotPasswordPage';

// ─── Simple Stubs ─────────────────────────────────────────────────────────────
import React from 'react';
import { Construction } from 'lucide-react';

function Stub({ title }: { title: string }) {
  return (
    <div className="flex flex-col items-center justify-center h-[60vh] text-center">
      <Construction size={40} className="text-gray-200 mb-4" />
      <h2 className="text-xl font-semibold text-gray-700">{title}</h2>
      <p className="text-sm text-gray-400 mt-2">This page is coming soon.</p>
    </div>
  );
}

export function CRM() { return <Stub title="CRM" />; }
export function Tasks() { return <Stub title="Tasks" />; }
export function Reports() { return <Stub title="Reports" />; }
export function Users() { return <Stub title="Users" />; }
export function Profile() { return <Stub title="Profile" />; }
export function CalendarPage() { return <Stub title="Calendar" />; }
