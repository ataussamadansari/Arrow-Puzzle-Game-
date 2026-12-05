import React, { useCallback, useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import { Crown, LogIn, RefreshCw, Share2, Trophy } from 'lucide-react';
import { fetchTopLeaderboard } from '../firebase';
import { LeaderboardEntry, SavedProgress } from '../game/types';
import { BackCircleButton, PinkRibbon } from './Chrome';
import { ArrowMascot, GlossyStar, PlayerAvatarArt } from './GameArt';

interface LeaderboardScreenProps {
  user: User | null;
  authLoading: boolean;
  progress: SavedProgress;
  onSignIn: () => Promise<void>;
  onShareRank: (rank: number | null, totalStars: number) => void;
  onBack: () => void;
}

export const LeaderboardScreen: React.FC<LeaderboardScreenProps> = ({
  user,
  authLoading,
  progress,
  onSignIn,
  onShareRank,
  onBack,
}) => {
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [signingIn, setSigningIn] = useState<boolean>(false);

  const loadBoard = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const list = await fetchTopLeaderboard(50);
      setEntries(list);
    } catch {
      setErrorMsg('Could not load leaderboard right now. Tap refresh to retry.');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (user) {
      loadBoard();
    } else {
      setEntries([]);
    }
  }, [user, loadBoard]);

  const handleSignInClick = async () => {
    if (signingIn) return;
    setSigningIn(true);
    try {
      await onSignIn();
    } finally {
      setSigningIn(false);
    }
  };

  const myIndex = user ? entries.findIndex((e) => e.uid === user.uid) : -1;
  const myRank = myIndex >= 0 ? myIndex + 1 : null;
  const myTotalStars = Object.values(progress.levels).reduce(
    (sum, l) => sum + (l?.completed ? l.bestStars || 0 : 0),
    0
  );

  const top3 = entries.slice(0, 3);
  const rest = entries.slice(3);

  return (
    <div className="relative z-10 flex min-h-0 w-full flex-1 flex-col items-center px-4 pb-4 pt-4">
      {/* Top Bar */}
      <div className="relative mb-3 flex w-full max-w-md items-center justify-center">
        <div className="absolute left-0">
          <BackCircleButton onClick={onBack} label="Back" />
        </div>
        <PinkRibbon title="Leaderboard" compact />
        {user && (
          <button
            type="button"
            onClick={loadBoard}
            disabled={loading}
            aria-label="Refresh leaderboard"
            className="btn-circle-glossy absolute right-0 inline-flex h-11 w-11 items-center justify-center rounded-full text-[#0284C7] hover:scale-105 disabled:opacity-60"
          >
            <RefreshCw className={`h-5 w-5 stroke-[2.6] ${loading ? 'animate-spin' : ''}`} />
          </button>
        )}
      </div>

      {/* Unauthenticated Sign-In Gate */}
      {!authLoading && !user ? (
        <div className="my-auto w-full max-w-sm">
          <div className="card-glossy flex flex-col items-center rounded-[34px] px-6 py-7 text-center">
            <ArrowMascot
              skin={progress.mascotSkin}
              pose="star"
              size={136}
            />
            <h2 className="font-display mt-2 text-2xl font-extrabold text-[#4A1C88]">
              Global Rankings
            </h2>
            <p className="mt-1.5 text-sm font-semibold text-[#526071]">
              Sign in with Google to save your infinite level progress to the
              cloud and compete on the live Leaderboard!
            </p>
            <button
              type="button"
              onClick={handleSignInClick}
              disabled={signingIn}
              className="btn-candy-gold mt-5 flex h-13 w-full items-center justify-center gap-2.5 rounded-full font-display text-lg font-extrabold disabled:opacity-70"
            >
              <LogIn className="h-5 w-5 stroke-[2.8]" />
              <span>{signingIn ? 'Signing in...' : 'Sign In with Google'}</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="flex min-h-0 w-full max-w-md flex-1 flex-col gap-3">
          {/* Top 3 Podium */}
          {top3.length > 0 && (
            <div className="grid grid-cols-3 items-end gap-2 px-1 pt-2">
              {/* #2 Silver (Left) */}
              <PodiumCard entry={top3[1]} rank={2} isMe={top3[1]?.uid === user?.uid} />
              {/* #1 Gold (Center Tallest) */}
              <PodiumCard entry={top3[0]} rank={1} isMe={top3[0]?.uid === user?.uid} />
              {/* #3 Bronze (Right) */}
              <PodiumCard entry={top3[2]} rank={3} isMe={top3[2]?.uid === user?.uid} />
            </div>
          )}

          {/* Ranked List Card */}
          <div className="card-glossy flex min-h-0 flex-1 flex-col overflow-hidden rounded-[30px] p-3">
            {loading && entries.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center py-10 text-center">
                <RefreshCw className="h-8 w-8 animate-spin text-[#0284C7]" />
                <p className="font-display mt-2 text-sm font-bold text-[#4A1C88]">
                  Loading top players...
                </p>
              </div>
            ) : errorMsg ? (
              <div className="flex flex-1 flex-col items-center justify-center py-8 text-center">
                <p className="text-sm font-bold text-[#DC2626]">{errorMsg}</p>
                <button
                  type="button"
                  onClick={loadBoard}
                  className="btn-candy-sky mt-3 h-10 rounded-full px-5 font-display text-sm font-bold"
                >
                  Retry
                </button>
              </div>
            ) : entries.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center py-8 text-center">
                <Trophy className="h-10 w-10 text-[#F59E0B]" />
                <p className="font-display mt-2 text-base font-bold text-[#4A1C88]">
                  Be the First Champion!
                </p>
                <p className="mt-1 text-xs font-semibold text-[#64748B]">
                  Complete a level to post your stars onto the global board.
                </p>
              </div>
            ) : (
              <div className="no-scrollbar flex flex-1 flex-col gap-2 overflow-y-auto pr-0.5">
                {(rest.length > 0 ? rest : entries).map((entry) => {
                  const rank = entries.findIndex((e) => e.uid === entry.uid) + 1;
                  const isMe = entry.uid === user?.uid;
                  return (
                    <div
                      key={entry.uid}
                      className={`flex items-center justify-between gap-2.5 rounded-2xl border-2 px-3 py-2 ${
                        isMe
                          ? 'border-[#FFD000] bg-gradient-to-r from-[#FFFCE0] to-[#FFF2B2]'
                          : 'border-[#E6EFFA] bg-[#F7FAFF]'
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span className="font-display font-mono-num w-7 text-center text-sm font-extrabold text-[#4A1C88]">
                          #{rank}
                        </span>
                        <div className="h-10 w-10 shrink-0 overflow-hidden rounded-full border-2 border-white bg-white shadow-xs">
                          <PlayerAvatarArt avatarId={entry.avatarId} size={36} />
                        </div>
                        <div className="min-w-0">
                          <p className="truncate font-display text-sm font-bold text-[#1E1B4B]">
                            {entry.playerName}
                            {isMe && (
                              <span className="ml-1.5 text-xs font-extrabold text-[#D97706]">
                                (You)
                              </span>
                            )}
                          </p>
                          <p className="font-mono-num text-[11px] font-bold text-[#64748B]">
                            Level {entry.highestLevel} · {entry.levelsCompleted} cleared
                          </p>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-1 rounded-full bg-white px-2.5 py-1 shadow-xs">
                        <GlossyStar filled size={16} />
                        <span className="font-display font-mono-num text-sm font-extrabold text-[#5C2800]">
                          {entry.totalStars}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Your Current Standing Footer */}
          <div className="flex items-center justify-between rounded-2xl border-2 border-white bg-gradient-to-r from-[#4A1C88] to-[#6D28D9] px-4 py-2.5 text-white shadow-md">
            <div className="flex items-center gap-2.5">
              <div className="h-9 w-9 overflow-hidden rounded-full border-2 border-white bg-white">
                <PlayerAvatarArt avatarId={progress.avatarId} size={32} />
              </div>
              <div>
                <p className="font-display text-sm font-bold leading-tight">
                  {progress.playerName} {myRank ? `· Rank #${myRank}` : ''}
                </p>
                <p className="font-mono-num text-[11px] text-purple-200">
                  Current Level {progress.highestUnlocked}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1 rounded-full bg-white/15 px-3 py-1">
                <GlossyStar filled size={16} />
                <span className="font-display font-mono-num text-sm font-extrabold text-[#FFE600]">
                  {myTotalStars}
                </span>
              </div>
              <button
                type="button"
                onClick={() => onShareRank(myRank, myTotalStars)}
                aria-label="Share your leaderboard rank"
                className="inline-flex h-8 items-center gap-1 rounded-full bg-[#22C55E] px-2.5 font-display text-xs font-extrabold text-[#052E16] shadow-xs hover:brightness-105"
              >
                <Share2 className="h-3.5 w-3.5 stroke-[2.8]" />
                <span>Share</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const PodiumCard: React.FC<{
  entry?: LeaderboardEntry;
  rank: 1 | 2 | 3;
  isMe: boolean;
}> = ({ entry, rank, isMe }) => {
  if (!entry) return <div />;

  const ringClass =
    rank === 1
      ? 'border-[#FFD400] bg-gradient-to-b from-[#FFFCE0] to-[#FFE98A]'
      : rank === 2
      ? 'border-[#CBD5E1] bg-gradient-to-b from-white to-[#E2E8F0]'
      : 'border-[#FDBA74] bg-gradient-to-b from-[#FFF7ED] to-[#FED7AA]';

  const badgeBg =
    rank === 1
      ? 'bg-[#F59E0B] text-white'
      : rank === 2
      ? 'bg-[#64748B] text-white'
      : 'bg-[#C2410C] text-white';

  return (
    <div
      className={`flex flex-col items-center rounded-2xl border-[3px] px-2 pb-2.5 pt-2 text-center shadow-md ${ringClass} ${
        rank === 1 ? '-translate-y-1.5' : ''
      } ${isMe ? 'ring-2 ring-[#FF2E93]' : ''}`}
    >
      {rank === 1 && (
        <Crown className="mb-0.5 h-5 w-5 fill-[#F59E0B] text-[#B45309]" />
      )}
      <div className="relative">
        <div
          className={`overflow-hidden rounded-full border-2 border-white bg-white shadow ${
            rank === 1 ? 'h-14 w-14' : 'h-11 w-11'
          }`}
        >
          <PlayerAvatarArt avatarId={entry.avatarId} size={rank === 1 ? 52 : 40} />
        </div>
        <span
          className={`font-display absolute -bottom-1 left-1/2 -translate-x-1/2 rounded-full px-1.5 text-[10px] font-extrabold shadow ${badgeBg}`}
        >
          #{rank}
        </span>
      </div>
      <p className="mt-2 w-full truncate font-display text-xs font-extrabold text-[#1E1B4B]">
        {entry.playerName}
      </p>
      <p className="font-mono-num text-[10px] font-bold text-[#64748B]">
        Lv.{entry.highestLevel}
      </p>
      <div className="mt-1 inline-flex items-center gap-0.5 rounded-full bg-white/90 px-2 py-0.5">
        <GlossyStar filled size={13} />
        <span className="font-display font-mono-num text-xs font-extrabold text-[#5C2800]">
          {entry.totalStars}
        </span>
      </div>
    </div>
  );
};
