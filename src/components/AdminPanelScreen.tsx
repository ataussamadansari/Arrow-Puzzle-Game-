import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { User } from 'firebase/auth';
import {
  Activity,
  ArrowLeft,
  CheckCircle2,
  Coins,
  Database,
  Download,
  FileText,
  Film,
  LayoutGrid,
  Lock,
  LogIn,
  LogOut,
  Megaphone,
  RefreshCw,
  Save,
  Search,
  Shield,
  ShieldCheck,
  Sliders,
  Smartphone,
  Trash2,
  Trophy,
  UserCheck,
  UserPlus,
  Users,
  Wrench,
} from 'lucide-react';
import {
  AnalyticsStatus,
  initAnalytics,
  trackEvent,
} from '../analytics';
import {
  adminDeleteLeaderboardEntry,
  adminDeletePlayer,
  adminGrantRole,
  adminRevokeRole,
  adminUpdatePlayer,
  BOOTSTRAPPED_ADMIN_EMAIL,
  checkIsAdmin,
  fetchAdminPlayers,
  fetchAdminRoles,
  fetchTopLeaderboard,
  saveAppConfig,
} from '../firebase';
import {
  AdminPlayerRecord,
  AdminRoleRecord,
  AppConfig,
  LeaderboardEntry,
  ServerAdConfig,
} from '../game/types';
import { getNativePlatform, isNativeApp } from '../native/capacitorBridge';
import { CandyToggle } from './Chrome';
import { PlayerAvatarArt } from './GameArt';

type AdminTab = 'overview' | 'modules' | 'ads' | 'data' | 'policies';

interface AdminPanelScreenProps {
  user: User | null;
  authLoading: boolean;
  isAdmin: boolean;
  appConfig: AppConfig;
  serverAdConfig: ServerAdConfig;
  analyticsStatus: AnalyticsStatus;
  onConfigSaved: (next: AppConfig) => void;
  onRefreshServerAdConfig: () => Promise<void>;
  onSignIn: () => Promise<void>;
  onSwitchAccount: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onOpenLegalPreview: () => void;
  onAdminAccessLost: () => void;
  onBack: () => void;
  onToast: (msg: string) => void;
}

export const AdminPanelScreen: React.FC<AdminPanelScreenProps> = ({
  user,
  authLoading,
  isAdmin,
  appConfig,
  serverAdConfig,
  analyticsStatus,
  onConfigSaved,
  onRefreshServerAdConfig,
  onSignIn,
  onSwitchAccount,
  onSignOut,
  onOpenLegalPreview,
  onAdminAccessLost,
  onBack,
  onToast,
}) => {
  const [tab, setTab] = useState<AdminTab>('overview');
  const [draft, setDraft] = useState<AppConfig>(appConfig);
  const [saving, setSaving] = useState(false);

  const [players, setPlayers] = useState<AdminPlayerRecord[]>([]);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [adminRoles, setAdminRoles] = useState<AdminRoleRecord[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  // Inline player edit state
  const [editingUid, setEditingUid] = useState<string | null>(null);
  const [editCoins, setEditCoins] = useState<number>(0);
  const [editLevel, setEditLevel] = useState<number>(1);
  const [confirmDeleteUid, setConfirmDeleteUid] = useState<string | null>(null);

  // Add co-admin state
  const [newAdminUid, setNewAdminUid] = useState('');
  const [newAdminLabel, setNewAdminLabel] = useState('');

  useEffect(() => {
    setDraft(appConfig);
  }, [appConfig]);

  const loadAdminDatasets = useCallback(async () => {
    if (!isAdmin || !user) return;
    setLoadingData(true);
    try {
      const [pList, lbList, roles] = await Promise.all([
        fetchAdminPlayers(100),
        fetchTopLeaderboard(50),
        fetchAdminRoles(),
      ]);
      setPlayers(pList);
      setLeaderboard(lbList);
      setAdminRoles(roles);
    } catch (err) {
      const stillAdmin = await checkIsAdmin(user);
      if (!stillAdmin) {
        onAdminAccessLost();
        return;
      }
      console.error('Failed loading admin datasets:', err);
      onToast('Could not load Firestore admin data.');
    } finally {
      setLoadingData(false);
    }
  }, [isAdmin, user, onAdminAccessLost, onToast]);

  useEffect(() => {
    if (isAdmin) {
      void loadAdminDatasets();
    }
  }, [isAdmin, loadAdminDatasets]);

  const hasUnsavedChanges = useMemo(
    () => JSON.stringify(draft) !== JSON.stringify(appConfig),
    [draft, appConfig]
  );

  const handleSaveConfig = async () => {
    if (!user || !isAdmin) return;
    setSaving(true);
    try {
      const saved = await saveAppConfig(user, draft);
      onConfigSaved(saved);
      onToast('Admin settings saved & synced live!');
    } catch (err) {
      console.error('Failed saving config:', err);
      onToast('Failed to save settings to Firestore.');
    } finally {
      setSaving(false);
    }
  };

  const handleStartEditPlayer = (p: AdminPlayerRecord) => {
    setEditingUid(p.uid);
    setEditCoins(p.coins);
    setEditLevel(p.highestUnlocked);
    setConfirmDeleteUid(null);
  };

  const handleSavePlayerEdit = async (targetUid: string) => {
    try {
      await adminUpdatePlayer(targetUid, {
        coins: editCoins,
        highestUnlocked: editLevel,
      });
      setEditingUid(null);
      onToast('Player record updated!');
      await loadAdminDatasets();
    } catch (err) {
      console.error('Failed updating player:', err);
      onToast('Could not update player record.');
    }
  };

  const handleDeletePlayer = async (targetUid: string) => {
    try {
      await adminDeletePlayer(targetUid);
      setConfirmDeleteUid(null);
      onToast('Player cloud save & leaderboard entry deleted.');
      await loadAdminDatasets();
    } catch (err) {
      console.error('Failed deleting player:', err);
      onToast('Could not delete player record.');
    }
  };

  const handleRemoveFromLeaderboard = async (targetUid: string) => {
    try {
      await adminDeleteLeaderboardEntry(targetUid);
      onToast('Removed player from leaderboard.');
      await loadAdminDatasets();
    } catch (err) {
      console.error('Failed removing leaderboard entry:', err);
      onToast('Could not remove leaderboard entry.');
    }
  };

  const handleGrantAdmin = async (uid: string, label: string) => {
    if (!user || !uid.trim()) return;
    try {
      await adminGrantRole(user, uid.trim(), label.trim() || 'Co-Admin');
      setNewAdminUid('');
      setNewAdminLabel('');
      onToast('Admin role granted!');
      await loadAdminDatasets();
    } catch (err) {
      console.error('Failed granting admin:', err);
      onToast('Failed to grant admin role. Check UID format.');
    }
  };

  const handleRevokeAdmin = async (uid: string) => {
    if (user && uid === user.uid) {
      onToast('You cannot revoke your own active admin session.');
      return;
    }
    try {
      await adminRevokeRole(uid);
      onToast('Admin role revoked.');
      await loadAdminDatasets();
    } catch (err) {
      const stillAdmin = await checkIsAdmin(user);
      if (!stillAdmin) {
        onAdminAccessLost();
        return;
      }
      console.error('Failed revoking admin:', err);
      onToast('Could not revoke admin role.');
    }
  };

  const handleExportJson = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      appConfig: draft,
      players,
      leaderboard,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `arrow-escape-admin-export-${new Date()
      .toISOString()
      .slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    onToast('Exported JSON snapshot!');
  };

  const activeModulesCount = [
    draft.dailyChallengeEnabled,
    draft.dailyRewardsEnabled,
    draft.leaderboardEnabled,
    draft.themesShopEnabled,
    draft.birdModeEnabled,
    draft.rateUsEnabled,
    draft.infiniteLevelsEnabled,
  ].filter(Boolean).length;

  const totalStarsAcrossPlayers = players.reduce(
    (sum, p) => sum + p.totalStars,
    0
  );

  const adminUidSet = useMemo(
    () => new Set(adminRoles.map((r) => r.uid)),
    [adminRoles]
  );

  const filteredPlayers = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return players;
    return players.filter(
      (p) =>
        p.playerName.toLowerCase().includes(q) ||
        p.uid.toLowerCase().includes(q)
    );
  }, [players, searchTerm]);

  const effectiveAdMode = !draft.adsEnabled
    ? 'Disabled'
    : draft.forceTestAds
    ? 'Test Mode (Forced)'
    : serverAdConfig.mode === 'live'
    ? 'Live (Secret Env)'
    : 'Test Mode (Fallback)';

  /* -------------------- Auth / Access Gate -------------------- */
  if (authLoading || !user || !isAdmin) {
    return (
      <div className="relative z-10 flex min-h-0 flex-1 flex-col bg-[#0F172A] text-slate-100">
        <header className="flex items-center justify-between border-b border-slate-800 bg-[#0B1220] px-4 py-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800/80 px-3 py-2 text-xs font-bold text-slate-200 hover:bg-slate-700"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Game
          </button>
          <div className="flex items-center gap-2 font-display text-sm font-bold text-white">
            <Shield className="h-4 w-4 text-sky-400" />
            <span>Admin Panel</span>
          </div>
          <span className="w-20" aria-hidden="true" />
        </header>

        <div className="flex flex-1 items-center justify-center p-5">
          <div className="w-full max-w-md rounded-3xl border border-slate-800 bg-[#111C31] p-6 text-center shadow-2xl">
            <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-sky-500/15 text-sky-400">
              <Lock className="h-7 w-7" />
            </div>
            <h1 className="font-display text-xl font-extrabold text-white">
              {authLoading
                ? 'Checking Admin Access...'
                : !user
                ? 'Admin Sign-In Required'
                : 'Admin Access Restricted'}
            </h1>
            {!authLoading && !user && (
              <>
                <p className="mt-2 text-sm text-slate-300">
                  Sign in with your Google Admin account to manage modules,
                  secret Ad unit delivery, player data, and legal policies.
                </p>
                <button
                  type="button"
                  onClick={onSignIn}
                  className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-sky-500 px-4 py-3 font-display text-sm font-bold text-slate-950 hover:bg-sky-400"
                >
                  <LogIn className="h-4 w-4" />
                  Sign In with Google
                </button>
              </>
            )}

            {!authLoading && user && !isAdmin && (
              <>
                <p className="mt-2 text-sm text-slate-300">
                  Signed in as{' '}
                  <span className="font-semibold text-white">{user.email}</span>
                  , which does not currently have Admin privileges.
                </p>
                <div className="mt-4 rounded-xl border border-slate-700 bg-slate-900/70 p-3 text-left text-xs text-slate-300">
                  <p className="font-bold text-slate-200">Default Admin Email:</p>
                  <p className="mt-0.5 font-mono text-sky-300">
                    {BOOTSTRAPPED_ADMIN_EMAIL}
                  </p>
                  <p className="mt-2 font-bold text-slate-200">Your UID:</p>
                  <p className="mt-0.5 break-all font-mono text-slate-400">
                    {user.uid}
                  </p>
                </div>
                <p className="mt-3 text-xs text-slate-400">
                  Sign in with the default admin Google account, or ask an admin
                  to grant your UID access inside the Players &amp; Access tab.
                </p>

                <div className="mt-5 flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={onSwitchAccount}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-sky-500 px-4 py-3 font-display text-sm font-bold text-slate-950 hover:bg-sky-400"
                  >
                    <LogIn className="h-4 w-4" />
                    Switch Google Account (Admin Login)
                  </button>
                  <button
                    type="button"
                    onClick={onSignOut}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-800/80 px-4 py-2.5 font-display text-xs font-bold text-slate-200 hover:bg-slate-700"
                  >
                    <LogOut className="h-4 w-4" />
                    Sign Out
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    );
  }

  /* -------------------- Full Admin Console -------------------- */
  const TABS: { id: AdminTab; label: string; icon: React.ReactNode }[] = [
    { id: 'overview', label: 'Overview', icon: <LayoutGrid className="h-4 w-4" /> },
    { id: 'modules', label: 'Modules', icon: <Sliders className="h-4 w-4" /> },
    { id: 'ads', label: 'Ads & Economy', icon: <Film className="h-4 w-4" /> },
    { id: 'data', label: 'Players & Data', icon: <Database className="h-4 w-4" /> },
    { id: 'policies', label: 'Policies', icon: <FileText className="h-4 w-4" /> },
  ];

  return (
    <div className="relative z-10 flex min-h-0 flex-1 flex-col bg-[#0B1220] text-slate-100">
      {/* Top Executive Bar */}
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-[#080E1A] px-4 py-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800/80 px-3 py-1.5 text-xs font-bold text-slate-200 hover:bg-slate-700"
          >
            <ArrowLeft className="h-4 w-4" />
            <span className="hidden sm:inline">Exit Admin</span>
          </button>
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-sky-500/20 text-sky-400">
              <ShieldCheck className="h-4 w-4" />
            </div>
            <div>
              <h1 className="font-display text-sm font-extrabold leading-tight text-white sm:text-base">
                Arrow Escape Admin
              </h1>
              <p className="text-[11px] text-slate-400">{user.email}</p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              void loadAdminDatasets();
              void onRefreshServerAdConfig();
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800/70 px-3 py-1.5 text-xs font-bold text-slate-200 hover:bg-slate-700"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${loadingData ? 'animate-spin' : ''}`}
            />
            <span className="hidden sm:inline">Refresh</span>
          </button>

          <button
            type="button"
            disabled={saving || !hasUnsavedChanges}
            onClick={handleSaveConfig}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-extrabold transition-all ${
              hasUnsavedChanges
                ? 'bg-emerald-500 text-slate-950 shadow-lg shadow-emerald-500/20 hover:bg-emerald-400'
                : 'cursor-not-allowed bg-slate-800 text-slate-500'
            }`}
          >
            <Save className="h-3.5 w-3.5" />
            <span>{saving ? 'Saving...' : hasUnsavedChanges ? 'Save Changes' : 'Saved'}</span>
          </button>
        </div>
      </header>

      {/* Responsive Tab Strip */}
      <nav
        className="flex shrink-0 gap-1.5 overflow-x-auto border-b border-slate-800 bg-[#0D1628] px-4 py-2 no-scrollbar"
        aria-label="Admin sections"
      >
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition-colors ${
              tab === t.id
                ? 'bg-sky-500 text-slate-950'
                : 'text-slate-300 hover:bg-slate-800 hover:text-white'
            }`}
          >
            {t.icon}
            <span>{t.label}</span>
          </button>
        ))}
      </nav>

      {/* Main Scrollable Content */}
      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-5">
        <div className="mx-auto max-w-4xl space-y-5">
          {/* ---------------- TAB 1: OVERVIEW ---------------- */}
          {tab === 'overview' && (
            <>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <StatCard
                  icon={<Users className="h-4 w-4 text-sky-400" />}
                  label="Cloud Players"
                  value={String(players.length)}
                  sub="Synced Firestore saves"
                />
                <StatCard
                  icon={<Trophy className="h-4 w-4 text-amber-400" />}
                  label="Leaderboard"
                  value={String(leaderboard.length)}
                  sub={`${totalStarsAcrossPlayers} total stars`}
                />
                <StatCard
                  icon={<Sliders className="h-4 w-4 text-emerald-400" />}
                  label="Active Modules"
                  value={`${activeModulesCount} / 7`}
                  sub={draft.maintenanceMode ? 'Maintenance ON' : 'Live & Playable'}
                />
                <StatCard
                  icon={<Film className="h-4 w-4 text-fuchsia-400" />}
                  label="Ad Delivery"
                  value={effectiveAdMode}
                  sub={serverAdConfig.provider.toUpperCase()}
                />
              </div>

              {/* Capacitor Mobile + Google Analytics 4 Status */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-2xl border border-slate-800 bg-[#111C31] p-4">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Smartphone className="h-4 w-4 text-sky-400" />
                      <h2 className="text-sm font-bold text-white">
                        Capacitor Native Bridge
                      </h2>
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                        isNativeApp()
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : 'bg-sky-500/15 text-sky-300'
                      }`}
                    >
                      {getNativePlatform().toUpperCase()}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs text-slate-400">
                    App ID: <span className="font-mono text-slate-200">com.arrowescape.puzzle</span> · Native AdMob SDK, Haptics &amp; Back Button wired.
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-800 bg-[#111C31] p-4">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Activity className="h-4 w-4 text-emerald-400" />
                      <h2 className="text-sm font-bold text-white">
                        Google Analytics 4 Activity
                      </h2>
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                        analyticsStatus.enabled
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : 'bg-amber-500/20 text-amber-300'
                      }`}
                    >
                      {analyticsStatus.enabled ? 'Connected' : 'Pending Secret'}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs text-slate-400">
                    ID: <span className="font-mono text-slate-200">{analyticsStatus.maskedId}</span> · {analyticsStatus.eventsTracked} events tracked this session.
                  </p>
                  {!analyticsStatus.enabled && (
                    <p className="mt-1.5 text-[11px] text-amber-300/90">
                      Add <span className="font-mono font-bold">GA_MEASUREMENT_ID</span> (e.g. <span className="font-mono">G-XXXXXXXXXX</span>) in Secrets to stream live events to GA4.
                    </p>
                  )}
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        trackEvent('admin_test_ping', {
                          platform: getNativePlatform(),
                        });
                        onToast(
                          analyticsStatus.enabled
                            ? 'Test event sent to Google Analytics 4!'
                            : 'Event logged locally (add GA_MEASUREMENT_ID to send to GA4).'
                        );
                      }}
                      className="rounded-lg bg-emerald-500/20 px-2.5 py-1 text-[11px] font-bold text-emerald-300 hover:bg-emerald-500/30"
                    >
                      Send Test Event
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        void initAnalytics(true).then((st) => {
                          onToast(
                            st.enabled
                              ? `GA4 connected (${st.maskedId})`
                              : 'GA_MEASUREMENT_ID secret still not set.'
                          );
                        });
                      }}
                      className="rounded-lg bg-slate-800 px-2.5 py-1 text-[11px] font-bold text-slate-200 hover:bg-slate-700"
                    >
                      Recheck Secret
                    </button>
                  </div>
                  {analyticsStatus.recentEvents.length > 0 && (
                    <div className="mt-3 max-h-32 space-y-1 overflow-y-auto rounded-xl border border-slate-800 bg-slate-950/60 p-2 no-scrollbar">
                      {analyticsStatus.recentEvents.slice(0, 8).map((ev, idx) => (
                        <div
                          key={`${ev.name}-${ev.time}-${idx}`}
                          className="flex items-center justify-between gap-2 text-[11px]"
                        >
                          <div className="min-w-0 truncate">
                            <span className="font-mono font-bold text-sky-300">
                              {ev.name}
                            </span>
                            {ev.summary && (
                              <span className="ml-1.5 text-slate-400">
                                {ev.summary}
                              </span>
                            )}
                          </div>
                          <span
                            className={`shrink-0 font-mono text-[10px] ${
                              ev.sentToGa ? 'text-emerald-400' : 'text-amber-300'
                            }`}
                          >
                            {ev.sentToGa ? 'GA4 ✓' : 'Local'} · {ev.time}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Live Announcement & Quick Maintenance */}
              <div className="rounded-2xl border border-slate-800 bg-[#111C31] p-4 space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <Wrench className="h-5 w-5 text-amber-400" />
                    <div>
                      <h2 className="text-sm font-bold text-white">
                        Maintenance Mode
                      </h2>
                      <p className="text-xs text-slate-400">
                        Pause gameplay for regular players while keeping Admin access open.
                      </p>
                    </div>
                  </div>
                  <CandyToggle
                    checked={draft.maintenanceMode}
                    onChange={() =>
                      setDraft((d) => ({
                        ...d,
                        maintenanceMode: !d.maintenanceMode,
                      }))
                    }
                    label="Toggle maintenance mode"
                  />
                </div>

                <div className="border-t border-slate-800 pt-4">
                  <label className="mb-1.5 flex items-center gap-2 text-xs font-bold text-slate-200">
                    <Megaphone className="h-4 w-4 text-sky-400" />
                    Home Screen Announcement Banner (leave empty to hide)
                  </label>
                  <input
                    type="text"
                    maxLength={240}
                    value={draft.announcementBanner}
                    onChange={(e) =>
                      setDraft((d) => ({
                        ...d,
                        announcementBanner: e.target.value,
                      }))
                    }
                    placeholder="e.g., Weekend 2x Coin Event is live!"
                    className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none focus:border-sky-500"
                  />
                </div>
              </div>
            </>
          )}

          {/* ---------------- TAB 2: MODULES ---------------- */}
          {tab === 'modules' && (
            <div className="rounded-2xl border border-slate-800 bg-[#111C31] p-4 space-y-3">
              <div className="mb-2">
                <h2 className="font-display text-base font-bold text-white">
                  Game Modules Control
                </h2>
                <p className="text-xs text-slate-400">
                  Enable or disable live app modules globally for all players.
                </p>
              </div>

              {(
                [
                  {
                    key: 'infiniteLevelsEnabled',
                    title: 'Infinite Levels',
                    desc: 'Allow progression beyond Level 24 with deterministic endless campaign stages.',
                  },
                  {
                    key: 'dailyChallengeEnabled',
                    title: 'Daily Challenge',
                    desc: 'Daily seeded puzzle board card on the Home screen.',
                  },
                  {
                    key: 'dailyRewardsEnabled',
                    title: '7-Day Daily Rewards',
                    desc: 'Daily login coin streak and Day 7 Grand Treasure Chest.',
                  },
                  {
                    key: 'leaderboardEnabled',
                    title: 'Global Leaderboard',
                    desc: 'Real-time Top 50 rankings on Home and Journey screens.',
                  },
                  {
                    key: 'themesShopEnabled',
                    title: 'Themes & Skins Shop',
                    desc: 'Arrow color themes, sky backdrops, and mascot skin unlocks.',
                  },
                  {
                    key: 'birdModeEnabled',
                    title: 'Bird Escape Mode',
                    desc: 'Alternate bird sprite visual mode in Mode Select.',
                  },
                  {
                    key: 'rateUsEnabled',
                    title: 'Rate Us Prompt',
                    desc: 'Allow players to rate the game inside Settings.',
                  },
                ] as const
              ).map((mod) => (
                <div
                  key={mod.key}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-900/60 px-3.5 py-3"
                >
                  <div>
                    <p className="text-sm font-bold text-white">{mod.title}</p>
                    <p className="text-xs text-slate-400">{mod.desc}</p>
                  </div>
                  <CandyToggle
                    checked={draft[mod.key]}
                    onChange={() =>
                      setDraft((d) => ({ ...d, [mod.key]: !d[mod.key] }))
                    }
                    label={`Toggle ${mod.title}`}
                  />
                </div>
              ))}

              <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-bold text-amber-200">
                      Maintenance Mode
                    </p>
                    <p className="text-xs text-amber-200/75">
                      Display maintenance notice to non-admin players.
                    </p>
                  </div>
                  <CandyToggle
                    checked={draft.maintenanceMode}
                    onChange={() =>
                      setDraft((d) => ({
                        ...d,
                        maintenanceMode: !d.maintenanceMode,
                      }))
                    }
                    label="Toggle maintenance mode"
                  />
                </div>
                <textarea
                  rows={2}
                  maxLength={300}
                  value={draft.maintenanceMessage}
                  onChange={(e) =>
                    setDraft((d) => ({
                      ...d,
                      maintenanceMessage: e.target.value,
                    }))
                  }
                  placeholder="Maintenance message shown to players..."
                  className="w-full rounded-lg border border-amber-500/30 bg-slate-950/70 px-3 py-2 text-xs text-white outline-none focus:border-amber-400"
                />
              </div>
            </div>
          )}

          {/* ---------------- TAB 3: ADS & ECONOMY ---------------- */}
          {tab === 'ads' && (
            <>
              {/* Secret Env Ad IDs Status (Read-Only) */}
              <div className="rounded-2xl border border-slate-800 bg-[#111C31] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display text-base font-bold text-white">
                      Original Ad IDs (Secret Environment)
                    </h2>
                    <p className="text-xs text-slate-400">
                      Managed securely via server environment secrets (never stored in client code).
                    </p>
                  </div>
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-extrabold ${
                      serverAdConfig.mode === 'live'
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : 'bg-amber-500/20 text-amber-300'
                    }`}
                  >
                    {serverAdConfig.mode === 'live'
                      ? `LIVE (${serverAdConfig.provider.toUpperCase()})`
                      : 'TEST FALLBACK'}
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {(
                    [
                      {
                        env: 'AD_APP_ID',
                        label: 'App / Publisher ID',
                        ok: serverAdConfig.configured.appId,
                        masked: serverAdConfig.masked.appId,
                      },
                      {
                        env: 'AD_BANNER_UNIT_ID',
                        label: 'Banner Ad Unit',
                        ok: serverAdConfig.configured.banner,
                        masked: serverAdConfig.masked.banner,
                      },
                      {
                        env: 'AD_INTERSTITIAL_UNIT_ID',
                        label: 'Interstitial Ad Unit',
                        ok: serverAdConfig.configured.interstitial,
                        masked: serverAdConfig.masked.interstitial,
                      },
                      {
                        env: 'AD_REWARDED_UNIT_ID',
                        label: 'Rewarded Video Unit',
                        ok: serverAdConfig.configured.rewarded,
                        masked: serverAdConfig.masked.rewarded,
                      },
                    ] as const
                  ).map((item) => (
                    <div
                      key={item.env}
                      className="rounded-xl border border-slate-800 bg-slate-900/70 p-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[11px] font-bold text-sky-300">
                          {item.env}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 text-[11px] font-bold ${
                            item.ok ? 'text-emerald-400' : 'text-amber-300'
                          }`}
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          {item.ok ? 'Configured' : 'Test ID'}
                        </span>
                      </div>
                      <p className="mt-1 truncate font-mono text-xs text-slate-300">
                        {item.masked}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Ad Delivery Switches */}
              <div className="rounded-2xl border border-slate-800 bg-[#111C31] p-4 space-y-3">
                <h2 className="font-display text-base font-bold text-white">
                  Ad Delivery Controls
                </h2>

                {(
                  [
                    {
                      key: 'adsEnabled',
                      label: 'Master Ads Switch',
                      desc: 'Enable or disable all ads app-wide.',
                    },
                    {
                      key: 'forceTestAds',
                      label: 'Force Test Ads Mode',
                      desc: 'Override secret env Ad IDs with Google Test Ad IDs for QA.',
                    },
                    {
                      key: 'bannerAdsEnabled',
                      label: 'Bottom Banner Ad',
                      desc: 'Show compact 320×50 banner on menu screens.',
                    },
                    {
                      key: 'interstitialEnabled',
                      label: 'Interstitial Ads',
                      desc: 'Show full-screen break after completed levels.',
                    },
                    {
                      key: 'rewardedAdsEnabled',
                      label: 'Rewarded Video Ads',
                      desc: 'Allow rewarded ads for coins, heart refills, and 1-hour ad removal.',
                    },
                  ] as const
                ).map((row) => (
                  <div
                    key={row.key}
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-900/60 px-3.5 py-2.5"
                  >
                    <div>
                      <p className="text-sm font-bold text-white">{row.label}</p>
                      <p className="text-xs text-slate-400">{row.desc}</p>
                    </div>
                    <CandyToggle
                      checked={draft[row.key]}
                      onChange={() =>
                        setDraft((d) => ({ ...d, [row.key]: !d[row.key] }))
                      }
                      label={row.label}
                    />
                  </div>
                ))}

                {draft.forceTestAds && serverAdConfig.mode === 'live' && (
                  <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-3.5 py-2.5 text-xs font-semibold text-amber-200">
                    Force Test Ads Mode is currently ON. Turn it OFF and click Save Changes to serve your live AdMob IDs.
                  </div>
                )}

                <div className="grid grid-cols-1 gap-3 pt-1 sm:grid-cols-3">
                  <NumberField
                    label="Interstitial Every N Levels"
                    value={draft.interstitialEveryNLevels}
                    min={1}
                    max={10}
                    onChange={(v) =>
                      setDraft((d) => ({ ...d, interstitialEveryNLevels: v }))
                    }
                  />
                  <NumberField
                    label="Rewarded Ad Coins"
                    value={draft.rewardedCoinsAmount}
                    min={10}
                    max={5000}
                    onChange={(v) =>
                      setDraft((d) => ({ ...d, rewardedCoinsAmount: v }))
                    }
                  />
                  <NumberField
                    label="Level Win Coins"
                    value={draft.levelWinCoins}
                    min={10}
                    max={2000}
                    onChange={(v) =>
                      setDraft((d) => ({ ...d, levelWinCoins: v }))
                    }
                  />
                  <NumberField
                    label="Daily Challenge Coins"
                    value={draft.dailyChallengeCoins}
                    min={10}
                    max={5000}
                    onChange={(v) =>
                      setDraft((d) => ({ ...d, dailyChallengeCoins: v }))
                    }
                  />
                  <NumberField
                    label="Treasure Chest Bonus"
                    value={draft.chestBonusCoins}
                    min={50}
                    max={10000}
                    onChange={(v) =>
                      setDraft((d) => ({ ...d, chestBonusCoins: v }))
                    }
                  />
                  <NumberField
                    label="Life Refill Coin Cost"
                    value={draft.lifeRefillCost}
                    min={50}
                    max={5000}
                    onChange={(v) =>
                      setDraft((d) => ({ ...d, lifeRefillCost: v }))
                    }
                  />
                </div>
              </div>
            </>
          )}

          {/* ---------------- TAB 4: PLAYERS & DATA ---------------- */}
          {tab === 'data' && (
            <>
              <div className="rounded-2xl border border-slate-800 bg-[#111C31] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display text-base font-bold text-white">
                      Player Cloud Saves ({players.length})
                    </h2>
                    <p className="text-xs text-slate-400">
                      Moderate coins, unlock levels, manage leaderboard entries, or export JSON.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleExportJson}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-bold text-slate-200 hover:bg-slate-700"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Export JSON
                  </button>
                </div>

                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Search by nickname or UID..."
                    className="w-full rounded-xl border border-slate-700 bg-slate-900 py-2 pl-9 pr-3 text-sm text-white placeholder-slate-500 outline-none focus:border-sky-500"
                  />
                </div>

                {filteredPlayers.length === 0 ? (
                  <p className="py-6 text-center text-xs text-slate-400">
                    {loadingData
                      ? 'Loading Firestore player records...'
                      : 'No matching player records found.'}
                  </p>
                ) : (
                  <div className="space-y-2">
                    {filteredPlayers.map((p) => {
                      const isEditing = editingUid === p.uid;
                      const isConfirmingDelete = confirmDeleteUid === p.uid;
                      const hasRole = adminUidSet.has(p.uid);
                      return (
                        <div
                          key={p.uid}
                          className="rounded-xl border border-slate-800 bg-slate-900/70 p-3"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-3">
                            <div className="flex min-w-0 items-center gap-2.5">
                              <div className="h-10 w-10 shrink-0 overflow-hidden rounded-full border-2 border-slate-700 bg-white">
                                <PlayerAvatarArt avatarId={p.avatarId} size={36} />
                              </div>
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5">
                                  <span className="truncate font-display text-sm font-bold text-white">
                                    {p.playerName}
                                  </span>
                                  {hasRole && (
                                    <span className="rounded bg-sky-500/20 px-1.5 py-0.5 text-[10px] font-bold text-sky-300">
                                      ADMIN
                                    </span>
                                  )}
                                </div>
                                <p className="truncate font-mono text-[11px] text-slate-400">
                                  {p.uid}
                                </p>
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-3 text-xs font-bold">
                              <span className="rounded-lg bg-slate-800 px-2 py-1 text-amber-300">
                                ★ {p.totalStars}
                              </span>
                              <span className="rounded-lg bg-slate-800 px-2 py-1 text-sky-300">
                                Lv.{p.highestUnlocked}
                              </span>
                              <span className="inline-flex items-center gap-1 rounded-lg bg-slate-800 px-2 py-1 text-emerald-300">
                                <Coins className="h-3.5 w-3.5" />
                                {p.coins.toLocaleString()}
                              </span>
                            </div>
                          </div>

                          {/* Action Bar */}
                          <div className="mt-2.5 flex flex-wrap items-center gap-2 border-t border-slate-800 pt-2.5">
                            {isEditing ? (
                              <div className="flex flex-wrap items-center gap-2">
                                <label className="text-[11px] text-slate-400">
                                  Coins:
                                  <input
                                    type="number"
                                    min={0}
                                    max={10000000}
                                    value={editCoins}
                                    onChange={(e) =>
                                      setEditCoins(Number(e.target.value) || 0)
                                    }
                                    className="ml-1 w-24 rounded-lg border border-slate-700 bg-slate-950 px-2 py-1 text-xs text-white"
                                  />
                                </label>
                                <label className="text-[11px] text-slate-400">
                                  Level:
                                  <input
                                    type="number"
                                    min={1}
                                    max={100000}
                                    value={editLevel}
                                    onChange={(e) =>
                                      setEditLevel(
                                        Math.max(1, Number(e.target.value) || 1)
                                      )
                                    }
                                    className="ml-1 w-20 rounded-lg border border-slate-700 bg-slate-950 px-2 py-1 text-xs text-white"
                                  />
                                </label>
                                <button
                                  type="button"
                                  onClick={() => handleSavePlayerEdit(p.uid)}
                                  className="rounded-lg bg-emerald-500 px-2.5 py-1 text-xs font-bold text-slate-950"
                                >
                                  Apply
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setEditingUid(null)}
                                  className="rounded-lg bg-slate-800 px-2.5 py-1 text-xs font-bold text-slate-300"
                                >
                                  Cancel
                                </button>
                              </div>
                            ) : (
                              <>
                                <button
                                  type="button"
                                  onClick={() => handleStartEditPlayer(p)}
                                  className="rounded-lg bg-slate-800 px-2.5 py-1 text-xs font-bold text-sky-300 hover:bg-slate-700"
                                >
                                  Edit Coins / Level
                                </button>

                                {!hasRole ? (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleGrantAdmin(p.uid, p.playerName)
                                    }
                                    className="inline-flex items-center gap-1 rounded-lg bg-slate-800 px-2.5 py-1 text-xs font-bold text-emerald-300 hover:bg-slate-700"
                                  >
                                    <UserCheck className="h-3.5 w-3.5" />
                                    Make Admin
                                  </button>
                                ) : p.uid === user.uid ? (
                                  <span className="rounded-lg bg-sky-500/15 px-2.5 py-1 text-xs font-bold text-sky-300">
                                    Current Admin (You)
                                  </span>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => handleRevokeAdmin(p.uid)}
                                    className="rounded-lg bg-slate-800 px-2.5 py-1 text-xs font-bold text-amber-300 hover:bg-slate-700"
                                  >
                                    Revoke Admin
                                  </button>
                                )}

                                <button
                                  type="button"
                                  onClick={() =>
                                    handleRemoveFromLeaderboard(p.uid)
                                  }
                                  className="rounded-lg bg-slate-800 px-2.5 py-1 text-xs font-bold text-amber-200 hover:bg-slate-700"
                                >
                                  Hide Leaderboard
                                </button>

                                {!isConfirmingDelete ? (
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteUid(p.uid)}
                                    className="inline-flex items-center gap-1 rounded-lg bg-rose-500/15 px-2.5 py-1 text-xs font-bold text-rose-300 hover:bg-rose-500/25"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                    Delete
                                  </button>
                                ) : (
                                  <div className="inline-flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => handleDeletePlayer(p.uid)}
                                      className="rounded-lg bg-rose-500 px-2.5 py-1 text-xs font-bold text-white"
                                    >
                                      Confirm Delete
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setConfirmDeleteUid(null)}
                                      className="rounded-lg bg-slate-800 px-2 py-1 text-xs font-bold text-slate-300"
                                    >
                                      Cancel
                                    </button>
                                  </div>
                                )}
                              </>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Admin Access Registry */}
              <div className="rounded-2xl border border-slate-800 bg-[#111C31] p-4 space-y-3">
                <h2 className="font-display text-base font-bold text-white">
                  Admin Access Registry
                </h2>
                <div className="rounded-xl border border-sky-500/30 bg-sky-500/10 px-3.5 py-2.5 text-xs text-sky-200">
                  <span className="font-bold">Primary Owner Admin:</span>{' '}
                  <span className="font-mono">{BOOTSTRAPPED_ADMIN_EMAIL}</span>
                </div>

                <div className="flex flex-col gap-2 sm:flex-row">
                  <input
                    type="text"
                    value={newAdminUid}
                    onChange={(e) => setNewAdminUid(e.target.value)}
                    placeholder="Firebase User UID to grant admin"
                    className="flex-1 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white placeholder-slate-500 outline-none focus:border-sky-500"
                  />
                  <input
                    type="text"
                    maxLength={60}
                    value={newAdminLabel}
                    onChange={(e) => setNewAdminLabel(e.target.value)}
                    placeholder="Label (e.g., Ops Manager)"
                    className="sm:w-44 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white placeholder-slate-500 outline-none focus:border-sky-500"
                  />
                  <button
                    type="button"
                    onClick={() => handleGrantAdmin(newAdminUid, newAdminLabel)}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-sky-500 px-3.5 py-2 text-xs font-extrabold text-slate-950 hover:bg-sky-400"
                  >
                    <UserPlus className="h-3.5 w-3.5" />
                    Grant
                  </button>
                </div>

                {adminRoles.length > 0 && (
                  <div className="space-y-1.5">
                    {adminRoles.map((role) => (
                      <div
                        key={role.uid}
                        className="flex items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-900/60 px-3 py-2 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="font-bold text-white">{role.label}</p>
                          <p className="truncate font-mono text-[11px] text-slate-400">
                            {role.uid}
                          </p>
                        </div>
                        {role.uid === user.uid ? (
                          <span className="shrink-0 rounded-lg bg-sky-500/15 px-2.5 py-1 text-xs font-bold text-sky-300">
                            You
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleRevokeAdmin(role.uid)}
                            className="shrink-0 rounded-lg bg-rose-500/15 px-2.5 py-1 text-xs font-bold text-rose-300 hover:bg-rose-500/25"
                          >
                            Revoke
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}

          {/* ---------------- TAB 5: POLICIES & LEGAL ---------------- */}
          {tab === 'policies' && (
            <div className="rounded-2xl border border-slate-800 bg-[#111C31] p-4 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-base font-bold text-white">
                    Privacy Policy &amp; Terms Editor
                  </h2>
                  <p className="text-xs text-slate-400">
                    Updates publish instantly to Settings &rarr; Privacy Policy &amp; Terms for all players.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onOpenLegalPreview}
                  className="rounded-xl border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-bold text-sky-300 hover:bg-slate-700"
                >
                  Preview Live Modal
                </button>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-300">
                  Support Contact Email
                </label>
                <input
                  type="email"
                  maxLength={120}
                  value={draft.supportEmail}
                  onChange={(e) =>
                    setDraft((d) => ({ ...d, supportEmail: e.target.value }))
                  }
                  className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-sm text-white outline-none focus:border-sky-500"
                />
              </div>

              <div className="space-y-2 border-t border-slate-800 pt-3">
                <label className="block text-xs font-bold text-slate-300">
                  Privacy Policy Title
                </label>
                <input
                  type="text"
                  maxLength={100}
                  value={draft.privacyPolicyTitle}
                  onChange={(e) =>
                    setDraft((d) => ({
                      ...d,
                      privacyPolicyTitle: e.target.value,
                    }))
                  }
                  className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-sm text-white outline-none focus:border-sky-500"
                />
                <label className="block text-xs font-bold text-slate-300">
                  Privacy Policy Content
                </label>
                <textarea
                  rows={8}
                  maxLength={10000}
                  value={draft.privacyPolicyContent}
                  onChange={(e) =>
                    setDraft((d) => ({
                      ...d,
                      privacyPolicyContent: e.target.value,
                    }))
                  }
                  className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-xs leading-relaxed text-slate-100 outline-none focus:border-sky-500"
                />
              </div>

              <div className="space-y-2 border-t border-slate-800 pt-3">
                <label className="block text-xs font-bold text-slate-300">
                  Terms of Service Title
                </label>
                <input
                  type="text"
                  maxLength={100}
                  value={draft.termsTitle}
                  onChange={(e) =>
                    setDraft((d) => ({ ...d, termsTitle: e.target.value }))
                  }
                  className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-sm text-white outline-none focus:border-sky-500"
                />
                <label className="block text-xs font-bold text-slate-300">
                  Terms of Service Content
                </label>
                <textarea
                  rows={6}
                  maxLength={10000}
                  value={draft.termsContent}
                  onChange={(e) =>
                    setDraft((d) => ({ ...d, termsContent: e.target.value }))
                  }
                  className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-xs leading-relaxed text-slate-100 outline-none focus:border-sky-500"
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* Compact Helper Subcomponents                                               */
/* -------------------------------------------------------------------------- */

const StatCard: React.FC<{
  icon: React.ReactNode;
  label: string;
  value: string;
  sub: string;
}> = ({ icon, label, value, sub }) => (
  <div className="rounded-2xl border border-slate-800 bg-[#111C31] p-3.5">
    <div className="flex items-center justify-between">
      <span className="text-[11px] font-bold text-slate-400">{label}</span>
      {icon}
    </div>
    <p className="font-display mt-1.5 text-lg font-extrabold text-white">
      {value}
    </p>
    <p className="mt-0.5 text-[11px] text-slate-400">{sub}</p>
  </div>
);

const NumberField: React.FC<{
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (val: number) => void;
}> = ({ label, value, min, max, onChange }) => (
  <label className="block rounded-xl border border-slate-800 bg-slate-900/60 p-3">
    <span className="block text-[11px] font-bold text-slate-300">{label}</span>
    <input
      type="number"
      min={min}
      max={max}
      value={value}
      onChange={(e) => {
        const parsed = Math.floor(Number(e.target.value));
        if (Number.isFinite(parsed)) {
          onChange(Math.max(min, Math.min(max, parsed)));
        }
      }}
      className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 font-mono text-sm font-bold text-white outline-none focus:border-sky-500"
    />
  </label>
);
