'use client';

import { useTabFreshness } from "@/hooks/use-tab-freshness"
import { MobileTabPage } from "@/components/mobile-tab-pages"
import React, { useEffect, useRef, useState } from "react";
import { PLAN_KEY } from "@/lib/bac-check";
import { useAuth } from "@/components/auth-provider";
import { supabase } from "@/lib/supabaseClient";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Navigation } from "@/components/navigation";
import { MOBILE_BOTTOM_NAV_PADDING_CLASS } from "@/lib/mobile-app-nav";
import { ArrowLeft, EllipsisVertical, Camera, Pencil, Settings, Lock, Shield, Trophy, Gift, CreditCard, LogOut } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useResendConfirmationEmail } from "@/hooks/use-resend-confirmation";
import { UserBadges } from "@/components/user-badges";
import { TeacherSubjectSetting } from "@/components/profesor/teacher-subject-setting";
import { CosmeticsAvatarFrame } from "@/components/planckpass/cosmetics-avatar-frame";
import {
  PlanckPassInventory,
  useEquippedCosmetics,
} from "@/components/planckpass/planckpass-inventory";
import { ChangePasswordModal } from "@/components/change-password-modal";
import { isEmailVerified, EMAIL_UNVERIFIED_PASSWORD_MESSAGE } from "@/lib/email-verification";
import { PrivacySettings } from "@/components/privacy-settings";
import { VerifyEmailBanner } from "@/components/verify-email-banner";
import { Progress } from "@/components/ui/progress";
import { ProfileSkeleton, StatsSkeleton } from "./profile-skeletons";
import Image from "next/image";
import { getRankIconPath } from "@/lib/rank-icon";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { getNextRankThreshold } from "@/lib/dashboard-data";
import { cn } from "@/lib/utils";
import { useRouter, useSearchParams } from "next/navigation";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ProfileActivityCard } from "./activity-card";
import { ProfileGiftCard } from "@/components/cadou/profile-gift-card";

const ProfilPage = () => {
  const { user, subscriptionPlan, loading, logout, profile: authProfile, profileSyncedUserId } = useAuth();
  const { toast } = useToast();
  const { toastUnverified } = useResendConfirmationEmail();
  const router = useRouter();
  const searchParams = useSearchParams();
  const editing = searchParams.get("edit") === "1";
  const openEditor = () => router.push("/profil?edit=1");
  const profileRead = useTabFreshness(user?.id ?? "")
  const statsRead = useTabFreshness(user?.id ?? "")
  const [profile, setProfile] = useState<any>(null);
  const [bio, setBio] = useState("");
  const [bioEdit, setBioEdit] = useState(false);
  const [nickname, setNickname] = useState("");
  const [nicknameEdit, setNicknameEdit] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState("");
  const [saving, setSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [showChangePasswordModal, setShowChangePasswordModal] = useState(false);
  const [showPrivacyModal, setShowPrivacyModal] = useState(false);
  const [profileLoading, setProfileLoading] = useState(true);
  const [userStats, setUserStats] = useState<any>(null);
  const [statsLoading, setStatsLoading] = useState(true);
  // Route loading.tsx already showed the page skeleton — skip repeating it on first data fetch.
  const suppressInitialSectionSkeletonRef = useRef(true);
  const cosmetics = useEquippedCosmetics();

  useEffect(() => {
    if (!loading && !user) {
      router.replace("/login");
    }
  }, [loading, user, router]);

  useEffect(() => {
    if (searchParams.get("setari") === "1") {
      setShowPrivacyModal(true);
      router.replace("/profil", { scroll: false });
    }
  }, [searchParams, router]);

  useEffect(() => {
    if (!profileLoading && !statsLoading) {
      suppressInitialSectionSkeletonRef.current = false;
    }
  }, [profileLoading, statsLoading]);

  // Get rank color
  const getRankColor = (rankName: string) => {
    if (rankName?.includes('Bronze')) return 'text-amber-700';
    if (rankName?.includes('Silver')) return 'text-gray-600';
    if (rankName?.includes('Gold')) return 'text-yellow-600';
    if (rankName?.includes('Platinum')) return 'text-cyan-600';
    if (rankName?.includes('Diamond')) return 'text-blue-600';
    if (rankName?.includes('Masters')) return 'text-purple-600';
    if (rankName?.includes('Ascendant')) return 'text-indigo-600';
    if (rankName?.includes('Singularity')) return 'text-pink-600';
    return 'text-gray-600';
  };

  useEffect(() => {
    if (!user || profileRead.fresh()) return;
    const fetchProfile = async () => {
      if (!profile) setProfileLoading(true);
      const { data, error } = await supabase
        .from("profiles")
        .select("name, bio, user_icon, nickname")
        .eq("user_id", user.id)
        .single();
      if (data) {
        profileRead.complete();
        setProfile(data);
        setBio(data.bio || "");
        setAvatarUrl(data.user_icon || "");
        setNickname(data.nickname || "");
      }
      setProfileLoading(false);
    };
    fetchProfile();
  }, [user, profileRead]);

  useEffect(() => {
    if (!user || statsRead.fresh()) return;
    const fetchUserStats = async () => {
      if (!userStats) setStatsLoading(true);
      const { error: streakRpcError } = await supabase.rpc('check_and_reset_streak_if_needed', {
        user_uuid: user.id,
      })
      if (streakRpcError) {
        console.warn('Streak reset check failed:', streakRpcError.message)
      }
      const { data, error } = await supabase
        .from('user_stats')
        .select("elo, rank, current_streak, best_streak, problems_solved_total")
        .eq('user_id', user.id)
        .single();

      if (data) {
        statsRead.complete();
        setUserStats(data);
      } else {
        // Default stats if not found
        setUserStats({
          elo: 500,
          rank: 'Bronze III',
          current_streak: 0,
          best_streak: 0,
          problems_solved_total: 0,
        });
      }
      setStatsLoading(false);
    };
    fetchUserStats();
  }, [user, statsRead]);

  const handleBioSave = async () => {
    if (!user) return;
    setSaving(true);
    await supabase.from("profiles").update({ bio }).eq("user_id", user.id);
    setBioEdit(false);
    setSaving(false);
    toast({ title: 'Bio actualizat cu succes!' });
  };

  const handleNicknameSave = async () => {
    if (!user) return;
    setSaving(true);
    await supabase.from("profiles").update({ nickname }).eq("user_id", user.id);
    setNicknameEdit(false);
    setSaving(false);
    toast({ title: 'Username actualizat cu succes!' });
  };

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || !e.target.files[0] || !user) return;
    const file = e.target.files[0];
    setUploadingAvatar(true);
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;
      if (!token) {
        toast({ title: 'Sesiune expirată.', variant: 'destructive' });
        return;
      }
      const form = new FormData();
      form.append("file", file);
      const res = await fetch("/api/profile/avatar", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: form,
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast({
          title: 'Eroare la upload imagine',
          description: typeof json.error === "string" ? json.error : undefined,
          variant: 'destructive',
        });
        return;
      }
      const publicUrl = typeof json.url === "string" ? json.url : "";
      const { data } = await supabase
        .from("profiles")
        .select("name, bio, user_icon, nickname")
        .eq("user_id", user.id)
        .single();
      if (data) {
        profileRead.complete();
        setProfile(data);
        setAvatarUrl(data.user_icon || publicUrl);
        toast({ title: 'Poza de profil a fost actualizată!' });
      }
    } catch (err: any) {
      toast({ title: 'Eroare la upload imagine', description: err.message, variant: 'destructive' });
    } finally {
      setUploadingAvatar(false);
    }
  };

  // AuthSessionGate + route loading.tsx already covered initial auth/page paint.
  if (loading || !user) {
    return null;
  }

  const showProfileSkeleton = profileLoading && !suppressInitialSectionSkeletonRef.current;
  const showStatsSkeleton = statsLoading && !suppressInitialSectionSkeletonRef.current;

  const nextRankInfo = userStats ? getNextRankThreshold(userStats.elo) : { nextRank: 'Bronze II', threshold: 650, progress: 0 };
  const rankIconPath = userStats ? getRankIconPath(userStats.rank) : getRankIconPath("Bronze");
  const rankColor = userStats ? getRankColor(userStats.rank) : 'text-gray-400';

  return (
    <>
      <div className="min-h-screen bg-white text-zinc-950">
        <div className="hidden burger:block"><Navigation /></div>
        <main className={cn("burger:px-6 burger:pt-24 burger:pb-12", MOBILE_BOTTOM_NAV_PADDING_CLASS)}>
          <div className="mx-auto w-full max-w-6xl">
            <VerifyEmailBanner />
            {editing && (
              <div className="flex items-center gap-3 px-4 py-4 lg:px-0">
                <button aria-label="Înapoi la profil" onClick={() => router.replace("/profil")} className="grid size-10 place-items-center rounded-full bg-violet-100 hover:bg-violet-200">
                  <ArrowLeft className="size-5" />
                </button>
                <h1 className="text-xl font-bold">Editează profilul</h1>
              </div>
            )}
            <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,19rem)_minmax(0,1fr)]">
              <div className={cn("mx-4 min-w-0 lg:sticky lg:top-24 lg:mx-0", !editing && "hidden lg:block")}>
                {showProfileSkeleton ? (
                  <ProfileSkeleton />
                ) : profileLoading ? (
                  <div className="min-h-64" aria-busy="true" aria-label="Se încarcă profilul" />
                ) : (
                  <section className="flex flex-col gap-3 rounded-2xl border border-zinc-200 bg-white p-4 sm:p-5 lg:max-h-[calc(100dvh-7rem)] lg:overflow-y-auto" aria-label="Date de profil">
                    <div className="flex items-center gap-4">
                      <div className="relative shrink-0">
                        <CosmeticsAvatarFrame
                          size={64}
                          borderPresetId={cosmetics.borderPresetId}
                          borderImageUrl={
                            cosmetics.borderPresetId ? null : cosmetics.border?.imageUrl
                          }
                          badgePresetId={cosmetics.badgePresetId}
                          badgeImageUrl={
                            cosmetics.badgePresetId ? null : cosmetics.badge?.imageUrl
                          }
                        >
                          <Avatar className="h-full w-full border-4 border-white shadow-lg shadow-black/10">
                            {cosmetics.icon?.imageUrl || avatarUrl ? (
                              <AvatarImage
                                src={cosmetics.icon?.imageUrl || avatarUrl}
                                alt={profile?.name || user.email}
                              />
                            ) : (
                              <AvatarFallback className="bg-violet-50 text-2xl text-violet-700">
                                {(profile?.name || user.email || "U").charAt(0).toUpperCase()}
                              </AvatarFallback>
                            )}
                          </Avatar>
                        </CosmeticsAvatarFrame>
                        {uploadingAvatar && (
                          <div className="absolute inset-0 z-10 flex items-center justify-center rounded-full bg-black/60">
                            <svg className="h-8 w-8 animate-spin text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"></path>
                            </svg>
                          </div>
                        )}
                        {/* Rank Badge Overlay */}
                        {userStats && !cosmetics.badgePresetId && !cosmetics.badge?.imageUrl && (
                          <div className="absolute -bottom-1 -right-1 z-30 flex h-7 w-7 items-center justify-center overflow-hidden rounded-full border-2 border-white bg-white shadow-lg shadow-black/10">
                            <Image
                              src={rankIconPath}
                              alt={userStats.rank}
                              width={26}
                              height={26}
                              className="object-contain"
                            />
                          </div>
                        )}
                        <label className="absolute -bottom-1 -left-1 z-30 flex size-7 cursor-pointer items-center justify-center rounded-full border border-zinc-200 bg-white text-zinc-600 shadow-sm hover:text-violet-700 focus-within:ring-2 focus-within:ring-violet-500" title="Schimbă avatarul">
                          <input
                            type="file"
                            accept="image/*"
                            className="sr-only"
                            aria-label="Schimbă avatarul"
                            onChange={handleAvatarChange}
                            disabled={uploadingAvatar}
                          />
                          <Camera className="size-3.5" aria-hidden="true" />
                        </label>
                      </div>
                      <p className="line-clamp-2 min-w-0 break-words text-base font-semibold text-zinc-900">
                        {profile?.name || user.email}
                      </p>
                    </div>

                    <div className="space-y-2.5">
                      {/* Username */}
                      <div className="w-full">
                        <label className="mb-1 block text-xs font-medium text-zinc-500">Username</label>
                        {nicknameEdit ? (
                          <div className="flex flex-col gap-2">
                            <input
                              className="w-full rounded-2xl border border-[#e5e5e5] bg-[#fafafa] p-2 px-3 text-[#191919] focus:border-[#bdbdbd] focus:outline-none"
                              aria-label="Username"
                              value={nickname}
                              onChange={e => setNickname(e.target.value)}
                              maxLength={32}
                              autoFocus
                            />
                            <div className="flex gap-2">
                              <Button size="sm" onClick={handleNicknameSave} disabled={saving} className="flex-1 rounded-full bg-[#111111] text-white hover:bg-[#2a2a2a]">
                                Salvează
                              </Button>
                              <Button size="sm" variant="outline" onClick={() => setNicknameEdit(false)} className="flex-1 rounded-full border-[#e5e5e5] bg-white text-[#444444] hover:bg-[#f7f7f7]">
                                Anulează
                              </Button>
                            </div>
                          </div>
                        ) : (
                          <div className="flex items-center justify-between gap-2 rounded-xl bg-zinc-50 px-2.5 py-1">
                            <span className="min-w-0 break-words text-sm font-medium text-zinc-900">
                              {nickname || <span className="italic text-[#8a8a8a]">Adaugă un username...</span>}
                            </span>
                            <Button
                              size="icon"
                              variant="ghost"
                              className="h-8 w-8 shrink-0 text-[#707070] hover:bg-[#eeeeee] hover:text-[#191919]"
                              aria-label="Editează username-ul"
                              onClick={() => setNicknameEdit(true)}
                            >
                              <Pencil size={16} />
                            </Button>
                          </div>
                        )}
                      </div>

                      {/* Bio */}
                      <div className="w-full">
                        <label className="mb-1 block text-xs font-medium text-zinc-500">Bio</label>
                        {bioEdit ? (
                          <div className="flex flex-col gap-2">
                            <textarea
                              className="min-h-[80px] w-full rounded-2xl border border-[#e5e5e5] bg-[#fafafa] p-3 text-[#191919] focus:border-[#bdbdbd] focus:outline-none"
                              aria-label="Bio"
                              value={bio}
                              onChange={e => setBio(e.target.value)}
                              maxLength={300}
                            />
                            <div className="flex gap-2">
                              <Button size="sm" onClick={handleBioSave} disabled={saving} className="flex-1 rounded-full bg-[#111111] text-white hover:bg-[#2a2a2a]">
                                Salvează
                              </Button>
                              <Button size="sm" variant="outline" onClick={() => setBioEdit(false)} className="flex-1 rounded-full border-[#e5e5e5] bg-white text-[#444444] hover:bg-[#f7f7f7]">
                                Anulează
                              </Button>
                            </div>
                          </div>
                        ) : (
                          <div className="rounded-xl bg-zinc-50 px-2.5 py-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="line-clamp-3 min-w-0 flex-1 whitespace-pre-line break-words text-sm text-zinc-600" title={bio || undefined}>
                                {bio || <span className="italic text-[#8a8a8a]">Adaugă un bio...</span>}
                              </span>
                              <Button
                                size="icon"
                                variant="ghost"
                                className="h-8 w-8 shrink-0 text-[#707070] hover:bg-[#eeeeee] hover:text-[#191919]"
                                aria-label="Editează descrierea"
                                onClick={() => setBioEdit(true)}
                              >
                                <Pencil size={16} />
                              </Button>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>

                    {!editing && (
                      <Button variant="outline" onClick={openEditor} className="rounded-xl">
                        <Pencil className="size-4" /> Editează profilul
                      </Button>
                    )}
                    {user.user_metadata?.[PLAN_KEY] && (
                      <Button variant="outline" className="w-full rounded-lg text-violet-700" onClick={() => router.push("/evaluare-bac?plan=1")}>
                        Planul meu de recapitulare
                      </Button>
                    )}
                    <div className="mt-auto flex gap-2 border-t border-zinc-100 pt-3">
                      <Button
                        size="sm"
                        onClick={() => router.push("/profil/referral")}
                        className="min-w-0 flex-1 rounded-lg bg-violet-600 text-white hover:bg-violet-700"
                      >
                        <Gift className="size-4" />
                        Invită prieteni
                      </Button>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button size="sm" variant="outline" aria-label="Setări cont" className="rounded-lg">
                            <Settings className="size-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="min-w-48">
                          <DropdownMenuItem onSelect={() => {
                            if (profileSyncedUserId === user.id && !isEmailVerified(authProfile)) {
                              toastUnverified("Confirmă-ți emailul", EMAIL_UNVERIFIED_PASSWORD_MESSAGE)
                              return
                            }
                            setShowChangePasswordModal(true)
                          }}>
                            <Lock /> Schimbă parola
                          </DropdownMenuItem>
                          <DropdownMenuItem onSelect={() => setShowPrivacyModal(true)}>
                            <Shield /> Confidențialitate
                          </DropdownMenuItem>
                          <DropdownMenuItem onSelect={() => router.push("/pricing")}>
                            <CreditCard /> Abonament
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem className="text-red-600" onSelect={async () => {
                            await logout()
                            toast({ title: "Te-ai delogat cu succes!" })
                            router.push("/")
                          }}>
                            <LogOut /> Deconectează-te
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </section>
                )}
              </div>

              <section
                aria-label="Activitate și progres"
                hidden={editing} className="min-w-0 space-y-4 pb-4"
              >
                <div className="bg-gradient-to-br from-[#f6f3ff] to-[#e9e1ff] px-4 pt-4 burger:rounded-t-[2rem]">
                  <div className="flex items-center justify-between">
                    <button aria-label="Înapoi la dashboard" onClick={() => router.push("/dashboard")} className="grid size-10 place-items-center rounded-full bg-violet-200/50 hover:bg-violet-200">
                      <ArrowLeft className="size-5" />
                    </button>
                    <h1 className="text-lg font-bold tracking-tight sm:text-xl">Profilul meu</h1>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <button aria-label="Opțiuni profil" className="grid size-10 place-items-center rounded-full bg-violet-200/50 hover:bg-violet-200"><EllipsisVertical className="size-5" /></button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onSelect={openEditor}><Pencil /> Editează profilul</DropdownMenuItem>
                        <DropdownMenuItem onSelect={() => setShowPrivacyModal(true)}><Shield /> Confidențialitate</DropdownMenuItem>
                        <DropdownMenuItem onSelect={() => router.push("/pricing")}><CreditCard /> Abonament</DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                  <Image src="/profile-reader.webp" alt="" width={640} height={427} priority className="relative z-10 mx-auto mt-3 w-[62%] max-w-60" />
                </div>
                {!editing && <ProfileGiftCard key={user.id} userId={user.id} />}
                <ProfileActivityCard key={user.id + ":" + subscriptionPlan} userId={user.id} grade={authProfile?.grade} elo={userStats?.elo} />
              </section>
              {editing && (
              <section aria-label="Rang și personalizare" className="mx-4 min-w-0 space-y-4 pb-6 lg:mx-0">
                {showStatsSkeleton ? (
                  <StatsSkeleton />
                ) : statsLoading ? (
                  <div className="min-h-[20rem]" aria-busy="true" aria-label="Se încarcă statisticile" />
                ) : (
                  <>
                    {/* Rank & ELO Card */}
                    {userStats && (
                      <section className="rounded-2xl border border-zinc-200 bg-white p-4 sm:p-5" aria-labelledby="profile-rank">
                        <div className="mb-3 flex items-center justify-between gap-3">
                          <div className="flex min-w-0 items-center gap-2.5">
                            <Image src={rankIconPath} alt="" width={44} height={44} />
                            <div>
                              <h2 id="profile-rank" className="scroll-mt-32 text-xs text-zinc-500">Rang</h2>
                              <p className={cn("font-bold", rankColor)}>{userStats.rank}</p>
                            </div>
                          </div>
                          <div className="flex shrink-0 items-center gap-1.5 font-semibold tabular-nums text-zinc-900">
                            <Trophy className="size-4 text-amber-500" aria-hidden="true" />
                            {userStats.elo} <span className="text-xs font-medium text-zinc-500">ELO</span>
                          </div>
                        </div>
                        <Progress
                          aria-label={userStats.elo < nextRankInfo.threshold ? "Progres către următorul rang" : "Rang maxim atins"}
                          value={nextRankInfo.progress}
                          className="h-1.5 bg-violet-100"
                          indicatorClassName="bg-violet-600"
                        />
                        <p className="mt-1.5 text-xs text-zinc-500">
                          {userStats.elo < nextRankInfo.threshold
                            ? `${nextRankInfo.threshold - userStats.elo} ELO până la ${nextRankInfo.nextRank}`
                            : "Rang maxim atins"}
                        </p>
                        <dl className="mt-3 grid grid-cols-3 gap-2 border-t border-zinc-100 pt-3">
                          {[
                            ["Probleme rezolvate", userStats.problems_solved_total ?? 0],
                            ["Streak curent", `${userStats.current_streak ?? 0} zile`],
                            ["Record streak", `${userStats.best_streak ?? 0} zile`],
                          ].map(([label, value]) => (
                            <div key={label}>
                              <dt className="text-xs text-zinc-500">{label}</dt>
                              <dd className="mt-0.5 text-sm font-semibold tabular-nums text-zinc-900">{value}</dd>
                            </div>
                          ))}
                        </dl>
                      </section>
                    )}

                    {/* Badges Card */}
                    <UserBadges />

                    <PlanckPassInventory
                      className="rounded-2xl border-zinc-200 p-4 shadow-none sm:p-5"
                      onEquippedChange={cosmetics.setFromInventory}
                    />
                  </>
                )}
                <TeacherSubjectSetting />
              </section>
              )}
            </div>
          </div>
        </main>
      </div>

      {/* Password Change Modal */}
      <ChangePasswordModal
        isOpen={showChangePasswordModal}
        onClose={() => setShowChangePasswordModal(false)}
      />

      {/* Privacy Settings Modal */}
      <Dialog open={showPrivacyModal} onOpenChange={setShowPrivacyModal}>
        <DialogContent className="max-h-[90vh] max-w-4xl overflow-y-auto rounded-3xl border border-[#e5e5e5] bg-white text-[#191919] shadow-2xl">
          <DialogHeader>
            <DialogTitle className="text-2xl text-[#191919]">Setări Confidențialitate</DialogTitle>
          </DialogHeader>
          <div className="mt-4">
            <PrivacySettings />
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default function ProfileTab() {
  return <MobileTabPage href="/profil"><ProfilPage /></MobileTabPage>
}
