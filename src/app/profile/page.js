'use client';

import { useState, useEffect } from 'react';
import { User, Camera, Lock, Save, Check } from 'lucide-react';
import { apiFetch } from '@/lib/apiclient';
import { Card, Badge } from '@/components/ui/uikit';
import { useAuth } from '@/context/authcontext';

const ALL_SUBJECTS = [
  'Physics',
  'Mathematics',
  'Chemistry',
  'Biology',
  'Computer Science',
  'English',
  'Urdu',
];

export default function StudentProfilePage() {
  const { refreshAuth } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  const [userInfo, setUserInfo] = useState(null);
  const [form, setForm] = useState({
    fullName: '',
    avatarUrl: '',
    educationLevel: 'Matric (SSC)',
    className: 'Class 9',
    boardName: 'FBISE',
    subjects: [],
    institution: '',
  });

  const [passwords, setPasswords] = useState({
    currentPassword: '',
    newPassword: '',
    confirmNewPassword: '',
  });
  const [message, setMessage] = useState({ type: '', text: '' });
  const [passMessage, setPassMessage] = useState({ type: '', text: '' });

  useEffect(() => {
    let active = true;
    async function loadProfile() {
      try {
        const data = await apiFetch('/profile');
        if (active) {
          setUserInfo(data.user);
          setForm({
            fullName: data.user?.fullName || '',
            avatarUrl: data.profile?.avatarUrl || '',
            educationLevel: data.profile?.educationLevel || 'Matric (SSC)',
            className: data.profile?.className || 'Class 9',
            boardName: data.profile?.boardName || 'FBISE',
            subjects: data.profile?.subjects || [],
            institution: data.profile?.institution || '',
          });
        }
      } catch (err) {
        if (active) setMessage({ type: 'error', text: err.message });
      } finally {
        if (active) setLoading(false);
      }
    }
    loadProfile();
    return () => {
      active = false;
    };
  }, []);

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingAvatar(true);
    setMessage({ type: '', text: '' });
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('category', 'avatar');

      const data = await apiFetch('/upload', { method: 'POST', body: fd });
      setForm((prev) => ({ ...prev, avatarUrl: data.url }));
      setMessage({
        type: 'success',
        text: 'Profile picture uploaded! Click Save Changes to persist.',
      });
    } catch (err) {
      setMessage({ type: 'error', text: err.message });
    } finally {
      setUploadingAvatar(false);
    }
  };

  const toggleSubject = (subj) => {
    setForm((prev) => ({
      ...prev,
      subjects: prev.subjects.includes(subj)
        ? prev.subjects.filter((s) => s !== subj)
        : [...prev.subjects, subj],
    }));
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage({ type: '', text: '' });
    try {
      await apiFetch('/profile', {
        method: 'PUT',
        body: JSON.stringify(form),
      });
      await refreshAuth();
      setMessage({ type: 'success', text: 'Profile changes saved to database!' });
    } catch (err) {
      setMessage({ type: 'error', text: err.message });
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setPassMessage({ type: '', text: '' });
    try {
      await apiFetch('/profile/password', {
        method: 'PUT',
        body: JSON.stringify(passwords),
      });
      setPasswords({
        currentPassword: '',
        newPassword: '',
        confirmNewPassword: '',
      });
      setPassMessage({ type: 'success', text: 'Password changed successfully!' });
    } catch (err) {
      setPassMessage({ type: 'error', text: err.message });
    }
  };

  if (loading) {
    return (
      <div className="py-16 text-center text-sm text-slate-500">
        Loading your profile...
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
          <User className="w-6 h-6 text-indigo-600" />
          Student Profile &amp; Settings
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Manage your personal details, academic subjects, profile photo, and password.
        </p>
      </div>

      <Card className="p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center gap-5 pb-5 border-b border-slate-100">
          <div className="relative w-20 h-20 shrink-0">
            {form.avatarUrl ? (
              <img
                src={form.avatarUrl}
                alt={form.fullName}
                className="w-20 h-20 rounded-2xl object-cover border border-slate-200"
              />
            ) : (
              <div className="w-20 h-20 rounded-2xl bg-indigo-600 text-white font-bold text-2xl flex items-center justify-center">
                {(form.fullName || 'ST').slice(0, 2).toUpperCase()}
              </div>
            )}
            <label className="absolute -bottom-2 -right-2 w-8 h-8 rounded-xl bg-slate-900 hover:bg-indigo-600 text-white flex items-center justify-center cursor-pointer shadow">
              <Camera className="w-4 h-4" />
              <input
                type="file"
                accept="image/*"
                onChange={handleAvatarUpload}
                className="hidden"
              />
            </label>
          </div>

          <div>
            <h2 className="text-lg font-bold text-slate-900">{form.fullName}</h2>
            <p className="text-xs text-slate-500">{userInfo?.email}</p>
            <div className="flex flex-wrap items-center gap-2 mt-2">
              <Badge variant="primary">{userInfo?.role}</Badge>
              <span className="text-xs text-slate-500">
                Member since:{' '}
                {userInfo?.createdAt
                  ? new Date(userInfo.createdAt).toLocaleDateString()
                  : 'Recently'}
              </span>
              {uploadingAvatar && (
                <span className="text-xs text-indigo-600 font-medium">
                  Uploading photo...
                </span>
              )}
            </div>
          </div>
        </div>

        {message.text && (
          <div
            className={`p-3 rounded-xl text-xs font-medium ${
              message.type === 'error'
                ? 'bg-rose-50 text-rose-700'
                : 'bg-emerald-50 text-emerald-700'
            }`}
          >
            {message.text}
          </div>
        )}

        <form onSubmit={handleSaveProfile} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Full Name
              </label>
              <input
                type="text"
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Email Address
              </label>
              <input
                type="email"
                value={userInfo?.email || ''}
                disabled
                className="w-full px-3.5 py-2.5 bg-slate-100 border border-slate-200 rounded-xl text-sm text-slate-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Education Level
              </label>
              <select
                value={form.educationLevel}
                onChange={(e) =>
                  setForm({ ...form, educationLevel: e.target.value })
                }
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm"
              >
                <option>Matric (SSC)</option>
                <option>Intermediate (HSSC)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Class / Grade
              </label>
              <select
                value={form.className}
                onChange={(e) => setForm({ ...form, className: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm"
              >
                <option>Class 9</option>
                <option>Class 10</option>
                <option>Class 11</option>
                <option>Class 12</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Education Board
              </label>
              <select
                value={form.boardName}
                onChange={(e) => setForm({ ...form, boardName: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm"
              >
                <option>FBISE</option>
                <option>BISE Lahore</option>
                <option>Karachi Board</option>
                <option>BISE Rawalpindi</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Institution Name (Optional)
              </label>
              <input
                type="text"
                value={form.institution}
                onChange={(e) =>
                  setForm({ ...form, institution: e.target.value })
                }
                placeholder="School or College name"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-2">
              Your Subjects
            </label>
            <div className="flex flex-wrap gap-2">
              {ALL_SUBJECTS.map((subj) => {
                const selected = form.subjects.includes(subj);
                return (
                  <button
                    key={subj}
                    type="button"
                    onClick={() => toggleSubject(subj)}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
                      selected
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {selected && <Check className="w-3.5 h-3.5" />}
                    {subj}
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-semibold px-6 py-2.5 rounded-xl text-sm"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Saving...' : 'Save Profile Changes'}
          </button>
        </form>
      </Card>

      <Card className="p-6 space-y-4">
        <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
          <Lock className="w-4 h-4 text-indigo-600" />
          Change Password
        </h2>

        {passMessage.text && (
          <div
            className={`p-3 rounded-xl text-xs font-medium ${
              passMessage.type === 'error'
                ? 'bg-rose-50 text-rose-700'
                : 'bg-emerald-50 text-emerald-700'
            }`}
          >
            {passMessage.text}
          </div>
        )}

        <form onSubmit={handlePasswordChange} className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <input
            type="password"
            value={passwords.currentPassword}
            onChange={(e) =>
              setPasswords({ ...passwords, currentPassword: e.target.value })
            }
            placeholder="Current Password"
            className="px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm"
          />
          <input
            type="password"
            value={passwords.newPassword}
            onChange={(e) =>
              setPasswords({ ...passwords, newPassword: e.target.value })
            }
            placeholder="New Password"
            className="px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm"
          />
          <input
            type="password"
            value={passwords.confirmNewPassword}
            onChange={(e) =>
              setPasswords({ ...passwords, confirmNewPassword: e.target.value })
            }
            placeholder="Confirm New Password"
            className="px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm"
          />
          <div className="sm:col-span-3">
            <button
              type="submit"
              className="bg-slate-900 hover:bg-slate-800 text-white font-semibold px-5 py-2.5 rounded-xl text-xs"
            >
              Update Password
            </button>
          </div>
        </form>
      </Card>
    </div>
  );
}