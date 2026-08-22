import React, { useEffect, useState } from 'react';
import { Layout } from '../components/layout/Layout';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Skeleton } from '../components/ui/Skeleton';
import { Badge } from '../components/ui/Badge';
import { employeeApi } from '../api/employee';
import { Employee } from '../types';
import { useToast } from '../components/ui/Toast';
import { User, Phone, MapPin, Building, Briefcase, Calendar, Lock, CheckCircle2 } from 'lucide-react';

export const EmployeeProfilePage: React.FC = () => {
  const { showToast } = useToast();

  const [profile, setProfile] = useState<Employee | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [profilePic, setProfilePic] = useState('');

  const loadProfile = async () => {
    try {
      setIsLoading(true);
      const res = await employeeApi.getMyProfile();
      setProfile(res);
      setPhone(res.phone || '');
      setAddress(res.address || '');
      setProfilePic(res.profile_picture_url || '');
    } catch (err: any) {
      showToast(err.message || 'Failed to load profile', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadProfile();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setIsSaving(true);
      const updated = await employeeApi.updateMyProfile({
        phone,
        address,
        profile_picture_url: profilePic,
      });
      setProfile(updated);
      showToast('Profile updated successfully!', 'success');
    } catch (err: any) {
      showToast(err.message || 'Failed to update profile', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <Layout title="My Profile">
        <div className="space-y-6">
          <Skeleton className="h-44" />
          <Skeleton className="h-96" />
        </div>
      </Layout>
    );
  }

  return (
    <Layout title="My Profile">
      <div className="space-y-6 max-w-4xl mx-auto">
        {/* Top Profile Header Card */}
        <Card className="p-8 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white">
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6">
            <div className="relative">
              {profile?.profile_picture_url ? (
                <img
                  src={profile.profile_picture_url}
                  alt={profile.full_name}
                  className="w-24 h-24 rounded-full object-cover border-4 border-indigo-500/40 shadow-xl"
                />
              ) : (
                <div className="w-24 h-24 rounded-full bg-indigo-600 flex items-center justify-center text-3xl font-extrabold text-white border-4 border-indigo-500/40 shadow-xl">
                  {profile?.full_name?.charAt(0) || 'E'}
                </div>
              )}
            </div>

            <div className="space-y-2 text-center sm:text-left flex-1">
              <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                <h1 className="text-2xl font-bold tracking-tight">{profile?.full_name}</h1>
                <Badge variant={profile?.is_active ? 'success' : 'danger'} size="sm">
                  {profile?.is_active ? 'Active Employee' : 'Inactive'}
                </Badge>
              </div>

              <p className="text-sm text-slate-300 font-medium">{profile?.designation} • {profile?.department}</p>

              <div className="flex flex-wrap items-center gap-4 text-xs text-slate-400 pt-2">
                <span className="bg-white/10 px-2.5 py-1 rounded-md">Code: {profile?.employee_code}</span>
                <span className="bg-white/10 px-2.5 py-1 rounded-md">Email: {profile?.email}</span>
              </div>
            </div>
          </div>
        </Card>

        {/* Profile Content Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Read-only Employment Information */}
          <Card title="Employment Details" description="System record (Read-only)" className="md:col-span-1 space-y-4">
            <div className="space-y-4">
              <div>
                <span className="text-[10px] font-semibold uppercase text-slate-400 block">Employee Code</span>
                <span className="text-sm font-semibold text-slate-900">{profile?.employee_code}</span>
              </div>

              <div>
                <span className="text-[10px] font-semibold uppercase text-slate-400 block">Department</span>
                <span className="text-sm font-semibold text-slate-900">{profile?.department}</span>
              </div>

              <div>
                <span className="text-[10px] font-semibold uppercase text-slate-400 block">Designation</span>
                <span className="text-sm font-semibold text-slate-900">{profile?.designation}</span>
              </div>

              <div>
                <span className="text-[10px] font-semibold uppercase text-slate-400 block">Date of Joining</span>
                <span className="text-sm font-semibold text-slate-900">{profile?.date_of_joining || 'Not specified'}</span>
              </div>

              <div className="p-3 bg-amber-50 rounded-lg border border-amber-200/80 text-amber-800 text-xs flex items-center gap-2 mt-4">
                <Lock className="w-4 h-4 shrink-0 text-amber-600" />
                <span>Protected fields can only be modified by HR Admin</span>
              </div>
            </div>
          </Card>

          {/* Editable Self-Service Form */}
          <Card title="Personal Information" description="Editable contact details" className="md:col-span-2">
            <form onSubmit={handleSave} className="space-y-5">
              <div className="space-y-4">
                <Input
                  label="Full Name"
                  value={profile?.full_name || ''}
                  disabled
                  helperText="Name is managed by system administrator"
                  className="bg-slate-100 cursor-not-allowed"
                />

                <Input
                  label="Email Address"
                  value={profile?.email || ''}
                  disabled
                  helperText="Primary email identity cannot be changed self-service"
                  className="bg-slate-100 cursor-not-allowed"
                />

                <Input
                  label="Phone Number"
                  placeholder="+1 (555) 000-0000"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />

                <Input
                  label="Home Address"
                  placeholder="123 Main St, City, State, ZIP"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                />

                <Input
                  label="Profile Picture URL"
                  placeholder="https://example.com/avatar.jpg"
                  value={profilePic}
                  onChange={(e) => setProfilePic(e.target.value)}
                />
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
                <Button type="button" variant="outline" onClick={loadProfile} disabled={isSaving}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" isLoading={isSaving} leftIcon={<CheckCircle2 className="w-4 h-4" />}>
                  Save Profile Changes
                </Button>
              </div>
            </form>
          </Card>
        </div>
      </div>
    </Layout>
  );
};
