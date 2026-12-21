"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { io, Socket } from "socket.io-client";
import {
  ArrowLeft,
  Ban,
  CheckCircle2,
  Clock,
  Gavel,
  History,
  Play,
  Radio,
  RotateCcw,
  StopCircle,
  Trophy,
  Users,
  X,
} from "lucide-react";
import { adminFetch, getAdminToken } from "@/lib/api";
import { getBackendUrl } from "@/lib/config";
import { formatPrice } from "@/lib/format";
import {
  FieldErrors,
  hasErrors,
  validatePositiveNumber,
} from "@/lib/validation";
import {
  ConfirmDeleteModal,
  DatePicker,
  Input,
  MediaImage,
  Pagination,
  RefreshButton,
  Textarea,
  usePagination,
} from "@/components/ui";
import { Auction, Bid } from "@/types";

type RescheduleField =
  | "startsAt"
  | "endsAt"
  | "startingPrice"
  | "bidIncrement"
  | "notes";

function formatRoundDateTime(iso?: string | null) {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

function RoundHistoryCard({
  round,
  isCurrentRound,
}: {
  round: Auction;
  isCurrentRound: boolean;
}) {
  const sortedBids = React.useMemo(
    () => [...(round.bids ?? [])].sort((a, b) => b.amount - a.amount),
    [round.bids]
  );
  const {
    paginatedItems,
    page,
    pageSize,
    totalItems,
    totalPages,
    startItem,
    endItem,
    setPage,
    setPageSize,
  } = usePagination(sortedBids, 5, round.id);

  const isApproved = round.status === "APPROVED";
  const isRejected = round.status === "REJECTED";

  return (
    <div
      className={`overflow-hidden rounded-2xl border ${
        isApproved
          ? "border-emerald-200 bg-emerald-50/30"
          : "border-slate-200 bg-slate-50/60"
      }`}
    >
      {/* Round Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 bg-white px-4 py-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-lg bg-slate-900 px-2.5 py-1 text-xs font-bold text-white">
            Round {round.roundNumber}
          </span>
          <span className="text-xs font-semibold text-slate-500">
            {round.auctionCode}
          </span>
          <span
            className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
              isApproved
                ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                : isRejected
                ? "border-rose-200 bg-rose-50 text-rose-700"
                : round.status === "LIVE"
                ? "border-blue-200 bg-blue-50 text-blue-700"
                : "border-slate-200 bg-slate-100 text-slate-700"
            }`}
          >
            {round.status}
          </span>
          {isCurrentRound && (
            <span className="rounded-full bg-blue-50 px-2 py-0.5 text-xs font-semibold text-blue-700">
              Current
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
          <span>
            {isApproved ? "Winning Bid: " : "Highest: "}
            <strong className="text-slate-900">
              {round.currentHighestBid ? formatPrice(round.currentHighestBid) : "None"}
            </strong>
          </span>
          {round.highestBidder && (
            <span className="inline-flex items-center gap-1 font-semibold text-slate-800">
              {isApproved && <Trophy className="h-3.5 w-3.5 text-emerald-600" />}
              {isApproved ? "Winner: " : "Leader: "}
              {round.highestBidder.dealerProfile?.dealershipName ||
                round.highestBidder.name}
            </span>
          )}
          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700">
            {sortedBids.length} {sortedBids.length === 1 ? "bid" : "bids"}
          </span>
        </div>
      </div>

      {/* Round Schedule / Timing Strip */}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 border-b border-slate-200/70 bg-slate-50/80 px-4 py-2 text-xs text-slate-600">
        <span className="inline-flex items-center gap-1.5">
          <Clock className="h-3.5 w-3.5 text-slate-400" />
          <span className="font-medium text-slate-500">
            {round.status === "SCHEDULED" ? "Starts:" : "Started:"}
          </span>
          <strong className="font-semibold text-slate-800">
            {formatRoundDateTime(round.startsAt)}
          </strong>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Clock className="h-3.5 w-3.5 text-slate-400" />
          <span className="font-medium text-slate-500">
            {round.status === "SCHEDULED" || round.status === "LIVE"
              ? "Ends:"
              : "Ended:"}
          </span>
          <strong className="font-semibold text-slate-800">
            {formatRoundDateTime(round.endsAt)}
          </strong>
        </span>
      </div>

      {round.adminDecisionNotes && (
        <div className="border-b border-slate-200/70 bg-amber-50/50 px-4 py-2 text-xs text-slate-700">
          <span className="font-semibold">Admin Note:</span>{" "}
          {round.adminDecisionNotes}
        </div>
      )}

      {/* Round Bids Table */}
      {sortedBids.length === 0 ? (
        <p className="px-4 py-4 text-sm text-slate-500">
          No bids placed in Round {round.roundNumber}.
        </p>
      ) : (
        <>
          <div className="max-h-72 overflow-auto bg-white/70">
            <table className="w-full text-left text-sm">
              <thead className="sticky top-0 z-10 border-b border-slate-100 bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-2.5">#</th>
                  <th className="px-4 py-2.5">Dealer Name</th>
                  <th className="px-4 py-2.5">City</th>
                  <th className="px-4 py-2.5">Bid Amount</th>
                  <th className="px-4 py-2.5 text-right">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {paginatedItems.map((b, idx) => {
                  const globalRank = (page - 1) * pageSize + idx + 1;
                  const isTop = b.isWinning || globalRank === 1;
                  return (
                    <tr
                      key={b.id}
                      className={b.isWinning ? "bg-emerald-50/60" : undefined}
                    >
                      <td className="px-4 py-3 font-semibold text-slate-500">
                        {globalRank}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-slate-900">
                            {b.dealer.dealerProfile?.dealershipName || b.dealer.name}
                          </span>
                          {b.dealer.dealerProfile?.dealershipName && (
                            <span className="text-xs text-slate-500">
                              ({b.dealer.name})
                            </span>
                          )}
                          {b.isWinning ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-700">
                              <Trophy className="h-3 w-3" /> Winner
                            </span>
                          ) : isTop ? (
                            <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-700">
                              Highest
                            </span>
                          ) : null}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        {b.dealer.dealerProfile?.city || "—"}
                      </td>
                      <td className="px-4 py-3 font-bold text-slate-900">
                        {formatPrice(b.amount)}
                      </td>
                      <td className="px-4 py-3 text-right text-xs text-slate-500">
                        {new Date(b.createdAt).toLocaleString()}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <Pagination
            compact
            pageSizeOptions={[5, 10, 20]}
            page={page}
            pageSize={pageSize}
            totalItems={totalItems}
            totalPages={totalPages}
            startItem={startItem}
            endItem={endItem}
            onPageChange={setPage}
            onPageSizeChange={setPageSize}
          />
        </>
      )}
    </div>
  );
}

export default function LiveAuctionMonitorPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();

  const [auction, setAuction] = useState<Auction | null>(null);
  const [roundsHistory, setRoundsHistory] = useState<Auction[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeDealers, setActiveDealers] = useState(0);
  const [socketConnected, setSocketConnected] = useState(false);
  const [countdown, setCountdown] = useState("");
  const [actionError, setActionError] = useState<string | null>(null);

  // Approve Highest Bid Modal
  const [approveOpen, setApproveOpen] = useState(false);
  const [approveNotes, setApproveNotes] = useState("Approved winning dealer bid");
  const [approveSubmitting, setApproveSubmitting] = useState(false);
  const [approveError, setApproveError] = useState<string | null>(null);

  // Reject & Reschedule Modal
  const [rescheduleOpen, setRescheduleOpen] = useState(false);
  const [startsAt, setStartsAt] = useState("");
  const [endsAt, setEndsAt] = useState("");
  const [startingPrice, setStartingPrice] = useState("");
  const [bidIncrement, setBidIncrement] = useState("");
  const [notes, setNotes] = useState("");
  const [rescheduleSubmitting, setRescheduleSubmitting] = useState(false);
  const [rescheduleError, setRescheduleError] = useState<string | null>(null);
  const [rescheduleFieldErrors, setRescheduleFieldErrors] = useState<
    FieldErrors<RescheduleField>
  >({});

  // Cancel Auction Modal
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [cancelError, setCancelError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const loadAuction = useCallback(async (isRefresh = false) => {
    if (!id) return;
    if (isRefresh) setRefreshing(true);
    try {
      const res = await adminFetch<{ auction: Auction; roundsHistory: Auction[] }>(
        `/admin/auctions/${id}`
      );
      setAuction(res.auction);
      setRoundsHistory(res.roundsHistory);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [id]);

  const handleConfirmCancelAuction = async () => {
    if (!auction) return;
    setCancelling(true);
    setCancelError(null);
    try {
      await adminFetch(`/admin/auctions/${auction.id}/cancel`, {
        method: "POST",
        body: JSON.stringify({ notes: "Cancelled by admin" }),
      });
      setCancelOpen(false);
      await loadAuction();
    } catch (err) {
      setCancelError(
        err instanceof Error ? err.message : "Failed to cancel auction"
      );
    } finally {
      setCancelling(false);
    }
  };

  useEffect(() => {
    loadAuction();
  }, [loadAuction]);

  // Real-time Socket.IO connection
  useEffect(() => {
    if (!id) return;
    const token = getAdminToken();
    const backendUrl = getBackendUrl();
    if (!token || !backendUrl) return;

    const socket: Socket = io(backendUrl, {
      auth: { token },
      transports: ["websocket", "polling"],
    });

    socket.on("connect", () => {
      setSocketConnected(true);
      socket.emit("join_auction", id);
    });

    socket.on("disconnect", () => {
      setSocketConnected(false);
    });

    socket.on("auction:viewer_count", (data: { auctionId: string; activeDealers: number }) => {
      if (data.auctionId === id) {
        setActiveDealers(data.activeDealers);
      }
    });

    socket.on(
      "auction:bid_placed",
      (data: {
        auctionId: string;
        bid: Bid;
        currentHighestBid: number;
        highestBidder: Auction["highestBidder"];
      }) => {
        if (data.auctionId !== id) return;
        setAuction((prev) => {
          if (!prev) return prev;
          const existingBids = prev.bids || [];
          if (existingBids.some((b) => b.id === data.bid.id)) return prev;
          return {
            ...prev,
            currentHighestBid: data.currentHighestBid,
            highestBidder: data.highestBidder,
            bids: [data.bid, ...existingBids],
          };
        });
      }
    );

    socket.on("auction:status_changed", () => loadAuction());
    socket.on("auction:ended", () => loadAuction());
    socket.on("auction:approved", () => loadAuction());
    socket.on("auction:rejected", () => loadAuction());

    return () => {
      socket.emit("leave_auction", id);
      socket.disconnect();
    };
  }, [id, loadAuction]);

  // Live countdown ticker
  useEffect(() => {
    if (!auction) return;
    const updateTimer = () => {
      const target =
        auction.status === "SCHEDULED"
          ? new Date(auction.startsAt).getTime()
          : new Date(auction.endsAt).getTime();
      const diff = target - Date.now();
      if (diff <= 0) {
        setCountdown(auction.status === "LIVE" ? "Time Elapsed" : "Started");
        return;
      }
      const hrs = Math.floor(diff / 3600000);
      const mins = Math.floor((diff % 3600000) / 60000);
      const secs = Math.floor((diff % 60000) / 1000);
      setCountdown(`${hrs}h ${mins}m ${secs}s`);
    };
    updateTimer();
    const timer = setInterval(updateTimer, 1000);
    return () => clearInterval(timer);
  }, [auction]);

  const openReschedule = () => {
    if (!auction) return;
    setStartsAt("");
    setEndsAt("");
    setStartingPrice("");
    setBidIncrement("");
    setNotes("");
    setRescheduleError(null);
    setRescheduleFieldErrors({});
    setRescheduleOpen(true);
  };

  const openApproveModal = () => {
    if (!auction) return;
    setActionError(null);
    setApproveError(null);
    setApproveNotes("Approved winning dealer bid");
    setApproveOpen(true);
  };

  const closeApproveModal = () => {
    if (approveSubmitting) return;
    setApproveOpen(false);
    setApproveError(null);
  };

  const handleConfirmApprove = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auction) return;
    setApproveError(null);
    setActionError(null);
    setApproveSubmitting(true);
    try {
      await adminFetch(`/admin/auctions/${auction.id}/approve`, {
        method: "POST",
        body: JSON.stringify({ notes: approveNotes.trim() || undefined }),
      });
      setApproveOpen(false);
      await loadAuction();
    } catch (err) {
      setApproveError(err instanceof Error ? err.message : "Approval failed");
    } finally {
      setApproveSubmitting(false);
    }
  };

  const validateRescheduleForm = (): FieldErrors<RescheduleField> => {
    const next: FieldErrors<RescheduleField> = {
      startsAt: !startsAt ? "New start date & time is required" : undefined,
      endsAt: !endsAt ? "New end date & time is required" : undefined,
      startingPrice: validatePositiveNumber(startingPrice, "Starting price", {
        integer: false,
      }),
      bidIncrement: validatePositiveNumber(bidIncrement, "Bid increment", {
        integer: false,
      }),
      notes:
        notes.trim().length > 600
          ? "Notes must be at most 600 characters"
          : undefined,
    };
    if (startsAt && endsAt) {
      const startMs = new Date(startsAt).getTime();
      const endMs = new Date(endsAt).getTime();
      if (Number.isNaN(startMs)) next.startsAt = "Invalid start date & time";
      if (Number.isNaN(endMs)) next.endsAt = "Invalid end date & time";
      if (!Number.isNaN(startMs) && !Number.isNaN(endMs) && endMs <= startMs) {
        next.endsAt = "End date & time must be after start date & time";
      }
    }
    return next;
  };

  const handleRejectReschedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auction) return;
    setRescheduleError(null);
    const nextErrors = validateRescheduleForm();
    setRescheduleFieldErrors(nextErrors);
    if (hasErrors(nextErrors)) return;

    setRescheduleSubmitting(true);
    try {
      const res = await adminFetch<{ newAuction: Auction }>(
        `/admin/auctions/${auction.id}/reject-reschedule`,
        {
          method: "POST",
          body: JSON.stringify({
            startsAt: new Date(startsAt).toISOString(),
            endsAt: new Date(endsAt).toISOString(),
            startingPrice: Number(startingPrice),
            bidIncrement: Number(bidIncrement),
            notes: notes.trim() || undefined,
          }),
        }
      );
      setRescheduleOpen(false);
      router.push(`/auctions/${res.newAuction.id}`);
    } catch (err) {
      setRescheduleError(err instanceof Error ? err.message : "Reschedule failed");
    } finally {
      setRescheduleSubmitting(false);
    }
  };

  if (loading || !auction) {
    return (
      <div className="p-8 text-center text-sm text-slate-500">
        Loading live auction room...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Link
          href="/auctions"
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Auctions
        </Link>

        <div className="flex items-center gap-3">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
              socketConnected
                ? "bg-emerald-50 text-emerald-700"
                : "bg-slate-200 text-slate-600"
            }`}
          >
            <Radio className={`h-3.5 w-3.5 ${socketConnected ? "animate-pulse" : ""}`} />
            {socketConnected ? "Socket.IO Live" : "Connecting..."}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-semibold text-slate-700 border border-slate-200">
            <Users className="h-3.5 w-3.5 text-blue-600" />
            {activeDealers} Active Dealers
          </span>
          <RefreshButton onClick={() => loadAuction(true)} loading={refreshing} />
        </div>
      </div>

      {actionError && (
        <div className="rounded-xl bg-rose-50 p-3 text-xs font-semibold text-rose-700">
          {actionError}
        </div>
      )}

      {/* Top Auction Summary */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-3xl border border-slate-200 bg-white p-6 lg:col-span-5">
          <MediaImage
            url={auction.vehicle.images?.[0]?.url}
            className="aspect-[16/10] w-full rounded-2xl object-cover"
            showLabel
          />
          <div className="mt-4">
            <span className="text-xs font-semibold text-blue-600">
              {auction.auctionCode} • Round {auction.roundNumber}
            </span>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
              {auction.vehicle.title}
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Direct Asking Price: {formatPrice(auction.vehicle.price)} •{" "}
              {auction.vehicle.registrationCity}
            </p>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3 rounded-2xl bg-slate-50 p-4 text-sm">
            <div>
              <p className="text-xs text-slate-500">Starting Price</p>
              <p className="font-bold text-slate-900">
                {formatPrice(auction.startingPrice)}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Min Increment</p>
              <p className="font-bold text-slate-900">
                +{formatPrice(auction.bidIncrement)}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Starts</p>
              <p className="font-medium text-slate-800">
                {new Date(auction.startsAt).toLocaleString()}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Ends</p>
              <p className="font-medium text-slate-800">
                {new Date(auction.endsAt).toLocaleString()}
              </p>
            </div>
          </div>
        </div>

        {/* Live Monitor & Admin Decision Controls */}
        <div className="space-y-5 lg:col-span-7">
          <div className="rounded-3xl bg-slate-950 p-6 text-white">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-blue-300">
                Status: {auction.status}
              </span>
              <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-amber-300">
                <Clock className="h-4 w-4" />
                {countdown}
              </span>
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl bg-white/5 p-4">
                <p className="text-xs text-slate-400">
                  {auction.status === "APPROVED"
                    ? "Winning Bid"
                    : auction.status === "ENDED_PENDING_APPROVAL"
                    ? "Final Highest Bid"
                    : "Current Highest Bid"}
                </p>
                <p className="mt-1 text-3xl font-bold text-emerald-400">
                  {auction.currentHighestBid
                    ? formatPrice(auction.currentHighestBid)
                    : "No Bids Yet"}
                </p>
              </div>
              <div
                className={`rounded-2xl p-4 ${
                  auction.status === "APPROVED" && auction.highestBidder
                    ? "border border-emerald-500/40 bg-emerald-500/10"
                    : "bg-white/5"
                }`}
              >
                <p className="flex items-center gap-1.5 text-xs text-slate-400">
                  {auction.status === "APPROVED" && auction.highestBidder && (
                    <Trophy className="h-3.5 w-3.5 text-emerald-400" />
                  )}
                  {auction.status === "APPROVED"
                    ? "Auction Winner"
                    : auction.status === "ENDED_PENDING_APPROVAL"
                    ? "Highest Bidder (Pending Approval)"
                    : "Leading Dealer"}
                </p>
                <p className="mt-1 text-base font-bold text-white">
                  {auction.highestBidder?.dealerProfile?.dealershipName ||
                    auction.highestBidder?.name ||
                    "—"}
                </p>
                {(auction.highestBidder?.dealerProfile?.city ||
                  auction.highestBidder?.phone) && (
                  <p className="mt-0.5 text-xs text-slate-300">
                    {[
                      auction.highestBidder.dealerProfile?.city,
                      auction.highestBidder.phone,
                    ]
                      .filter(Boolean)
                      .join(" • ")}
                  </p>
                )}
              </div>
            </div>

            {/* Action Buttons */}
            <div className="mt-6 flex flex-wrap gap-2.5">
              {auction.status === "SCHEDULED" && (
                <button
                  onClick={async () => {
                    await adminFetch(`/admin/auctions/${auction.id}/start`, {
                      method: "POST",
                    });
                    loadAuction();
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-500"
                >
                  <Play className="h-4 w-4" /> Start Auction Now
                </button>
              )}

              {auction.status === "LIVE" && (
                <button
                  onClick={async () => {
                    await adminFetch(`/admin/auctions/${auction.id}/end`, {
                      method: "POST",
                    });
                    loadAuction();
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-amber-500"
                >
                  <StopCircle className="h-4 w-4" /> End Bidding Now
                </button>
              )}

              {(auction.status === "ENDED_PENDING_APPROVAL" ||
                (auction.status === "LIVE" && auction.currentHighestBid)) && (
                <button
                  onClick={openApproveModal}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-blue-500"
                >
                  <CheckCircle2 className="h-4 w-4" /> Approve Highest Bid
                </button>
              )}

              {["ENDED_PENDING_APPROVAL", "ENDED_NO_BIDS", "CANCELLED", "SCHEDULED"].includes(
                auction.status
              ) && (
                <button
                  onClick={openReschedule}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 px-4 py-2.5 text-xs font-semibold text-white hover:bg-white/25"
                >
                  <RotateCcw className="h-4 w-4" /> Reject &amp; Reschedule
                </button>
              )}

              {auction.status !== "APPROVED" && auction.status !== "CANCELLED" && (
                <button
                  onClick={() => {
                    setCancelError(null);
                    setCancelOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-500/15 px-4 py-2.5 text-xs font-semibold text-rose-300 hover:bg-rose-500/25"
                >
                  <Ban className="h-4 w-4" /> Cancel Auction
                </button>
              )}
            </div>
          </div>

          {/* Live Bid Stream (Current Round) */}
          <div className="rounded-3xl border border-slate-200 bg-white p-6">
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
              <Gavel className="h-4 w-4 text-blue-600" />
              Round {auction.roundNumber} Live Bid Feed ({auction.bids?.length ?? 0})
            </h2>
            <div className="mt-4 max-h-72 space-y-2 overflow-y-auto">
              {!auction.bids?.length ? (
                <p className="text-sm text-slate-500">
                  Waiting for approved dealers to place bids via Dealer API / Socket.IO...
                </p>
              ) : (
                auction.bids.map((b, idx) => (
                  <div
                    key={b.id}
                    className={`flex items-center justify-between rounded-xl border p-3.5 text-sm ${
                      b.isWinning || idx === 0
                        ? "border-emerald-200 bg-emerald-50/70"
                        : "border-slate-100 bg-slate-50"
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      {(b.isWinning || idx === 0) && (
                        <Trophy className="h-4 w-4 text-emerald-600" />
                      )}
                      <div>
                        <p className="font-bold text-slate-900">
                          {b.dealer.dealerProfile?.dealershipName || b.dealer.name}
                        </p>
                        <p className="text-xs text-slate-500">
                          {b.dealer.dealerProfile?.city} •{" "}
                          {new Date(b.createdAt).toLocaleTimeString()}
                        </p>
                      </div>
                    </div>
                    <span className="text-base font-bold text-slate-900">
                      {formatPrice(b.amount)}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Preserved Multi-Round Bidding History */}
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
            <History className="h-5 w-5 text-slate-600" />
            Complete Vehicle Auction &amp; Bidding History
          </h2>
          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
            {roundsHistory.length}{" "}
            {roundsHistory.length === 1 ? "Round" : "Rounds"}
          </span>
        </div>

        <div className="mt-5 space-y-4">
          {[...roundsHistory]
            .sort((a, b) => a.roundNumber - b.roundNumber)
            .map((round) => (
              <RoundHistoryCard
                key={round.id}
                round={round}
                isCurrentRound={round.id === auction.id}
              />
            ))}
        </div>
      </div>

      {/* Approve Highest Bid Modal */}
      {approveOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="approve-bid-title"
        >
          <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
              <div className="flex items-start gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
                  <Trophy className="h-5 w-5" />
                </div>
                <div>
                  <h3
                    id="approve-bid-title"
                    className="text-lg font-bold text-slate-900"
                  >
                    Approve Winning Bid
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Finalize Round {auction.roundNumber} and award this vehicle
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={closeApproveModal}
                disabled={approveSubmitting}
                className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 disabled:opacity-50"
                aria-label="Close modal"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleConfirmApprove} className="mt-4 space-y-4">
              <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-3.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-blue-600">
                    {auction.auctionCode} • Round {auction.roundNumber}
                  </span>
                  <span className="text-sm font-bold text-emerald-700">
                    {formatPrice(auction.currentHighestBid ?? auction.startingPrice)}
                  </span>
                </div>
                <p className="mt-1 text-sm font-semibold text-slate-900">
                  {auction.vehicle?.title}
                </p>
                {auction.highestBidder && (
                  <p className="mt-1 text-slate-600">
                    Winning Dealer:{" "}
                    <strong className="text-slate-800">
                      {auction.highestBidder.dealerProfile?.dealershipName ||
                        auction.highestBidder.name}
                    </strong>
                    {auction.highestBidder.dealerProfile?.city
                      ? ` • ${auction.highestBidder.dealerProfile.city}`
                      : ""}
                  </p>
                )}
              </div>

              <div className="rounded-xl border border-emerald-200 bg-emerald-50/80 px-3.5 py-2.5 text-xs font-medium text-emerald-800">
                Approving this bid marks the vehicle as SOLD and creates a pending handover record for the winning dealer.
              </div>

              <Textarea
                label="Approval Note (Optional)"
                rows={3}
                maxLength={600}
                value={approveNotes}
                onChange={(e) => setApproveNotes(e.target.value)}
                placeholder="Approved winning dealer bid"
              />

              {approveError && (
                <div
                  role="alert"
                  className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-700"
                >
                  {approveError}
                </div>
              )}

              <div className="flex items-center justify-end gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={closeApproveModal}
                  disabled={approveSubmitting}
                  className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={approveSubmitting}
                  className="rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-50"
                >
                  {approveSubmitting ? "Approving..." : "Approve Highest Bid"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reject & Reschedule Modal */}
      {rescheduleOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">
                Reject Result &amp; Reschedule Round {auction.roundNumber + 1}
              </h3>
              <button
                onClick={() => setRescheduleOpen(false)}
                className="rounded-lg p-1 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="mt-2 text-xs text-slate-500">
              All bids from Round {auction.roundNumber} will be permanently preserved in history.
            </p>
            <form noValidate onSubmit={handleRejectReschedule} className="mt-4 space-y-3.5">
              <DatePicker
                label="New Start Date & Time"
                required
                mode="datetime"
                value={startsAt}
                error={rescheduleFieldErrors.startsAt}
                onChange={(val) => {
                  setStartsAt(val);
                  setRescheduleFieldErrors((prev) => ({
                    ...prev,
                    startsAt: undefined,
                    endsAt: undefined,
                  }));
                }}
              />
              <DatePicker
                label="New End Date & Time"
                required
                mode="datetime"
                value={endsAt}
                error={rescheduleFieldErrors.endsAt}
                onChange={(val) => {
                  setEndsAt(val);
                  setRescheduleFieldErrors((prev) => ({ ...prev, endsAt: undefined }));
                }}
              />
              <div className="grid grid-cols-2 gap-3">
                <Input
                  label="Starting Price"
                  required
                  type="number"
                  min={1}
                  step={1}
                  placeholder="e.g., 400000"
                  value={startingPrice}
                  error={rescheduleFieldErrors.startingPrice}
                  onChange={(e) => {
                    setStartingPrice(e.target.value);
                    setRescheduleFieldErrors((prev) => ({
                      ...prev,
                      startingPrice: undefined,
                    }));
                  }}
                />
                <Input
                  label="Bid Increment"
                  required
                  type="number"
                  min={1}
                  step={1}
                  placeholder="e.g., 10000"
                  value={bidIncrement}
                  error={rescheduleFieldErrors.bidIncrement}
                  onChange={(e) => {
                    setBidIncrement(e.target.value);
                    setRescheduleFieldErrors((prev) => ({
                      ...prev,
                      bidIncrement: undefined,
                    }));
                  }}
                />
              </div>
              <Textarea
                label="Rejection Reason / Notes"
                rows={2}
                maxLength={600}
                value={notes}
                error={rescheduleFieldErrors.notes}
                onChange={(e) => {
                  setNotes(e.target.value);
                  setRescheduleFieldErrors((prev) => ({ ...prev, notes: undefined }));
                }}
              />
              {rescheduleError && (
                <p className="rounded-xl bg-rose-50 p-3 text-xs font-medium text-rose-700">
                  {rescheduleError}
                </p>
              )}
              <button
                type="submit"
                disabled={rescheduleSubmitting}
                className="w-full rounded-xl bg-blue-600 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
              >
                {rescheduleSubmitting
                  ? "Rescheduling..."
                  : `Confirm Reject & Create Round ${auction.roundNumber + 1}`}
              </button>
            </form>
          </div>
        </div>
      )}

      <ConfirmDeleteModal
        open={cancelOpen}
        onClose={() => {
          if (!cancelling) {
            setCancelOpen(false);
            setCancelError(null);
          }
        }}
        onConfirm={handleConfirmCancelAuction}
        title="Cancel Auction"
        description="Are you sure you want to cancel this auction round? The vehicle will be released back to AVAILABLE status."
        itemTitle={auction.vehicle?.title}
        itemSubtitle={`${auction.auctionCode} • Round ${auction.roundNumber}`}
        confirmLabel="Cancel Auction"
        loadingLabel="Cancelling..."
        cancelLabel="Keep Auction"
        loading={cancelling}
        error={cancelError}
      />
    </div>
  );
}
