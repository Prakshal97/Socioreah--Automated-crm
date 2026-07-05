import { Link } from 'react-router-dom';
import { ArrowLeft, Sparkles } from 'lucide-react';

export default function ForgotPasswordPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
      <div className="w-full max-w-sm">
        <div className="flex items-center gap-2 mb-8">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary-300 to-primary-400 flex items-center justify-center">
            <Sparkles size={18} className="text-white" />
          </div>
          <p className="text-base font-bold text-gray-900">SocioReach</p>
        </div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Reset Password</h2>
        <p className="text-sm text-gray-500 mb-6">Contact your administrator to reset your password.</p>
        <Link to="/login" className="btn-outline w-full flex items-center justify-center gap-2">
          <ArrowLeft size={14} />
          Back to Login
        </Link>
      </div>
    </div>
  );
}
