import {
  AlertCircle,
  ArrowRight,
  Loader2,
  SearchX,
} from "lucide-react";
import { useEffect, useMemo } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { PublicPageHeader } from "../components/layout/PublicPageHeader.tsx";
import { RoomCard } from "../components/rooms/RoomCard.tsx";
import { RoomComparisonTable } from "../components/rooms/RoomComparisonTable.tsx";
import { RoomFilterBar } from "../components/rooms/RoomFilterBar.tsx";
import { ShinyButton } from "../components/ui/ShinyButton.tsx";
import { useBookingStore } from "../stores/useBookingStore.ts";
import { useRoomStore, type FacilityFilter } from "../stores/useRoomStore.ts";
import type { Room } from "../types/room.ts";

function matchesFacilityFilter(room: Room, pref: FacilityFilter): boolean {
  if (pref === "all") return true;
  const joined = room.facilities.join(" ").toLowerCase();
  if (pref === "ac_wifi")
    return joined.includes("ac") && joined.includes("wifi");
  if (pref === "dapur_kulkas") {
    return joined.includes("dapur mini") || joined.includes("kulkas");
  }
  if (pref === "hemat_listrik") return joined.includes("listrik gratis");
  return true;
}

export function RoomsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const {
    rooms,
    isLoadingRooms,
    roomsError,
    filters,
    fetchRooms,
    setFilters,
    resetFilters,
  } = useRoomStore();
  const { openDetail, openBooking } = useBookingStore();

  useEffect(() => {
    const typeParam = searchParams.get("type");
    const budgetParam = searchParams.get("budget");
    const prefParam = searchParams.get("pref");

    if (!typeParam && !budgetParam && !prefParam) return;

    setFilters({
      roomTypeId: typeParam || "all",
      maxPrice: budgetParam ? Number(budgetParam) || null : null,
      facilityPref: (prefParam as FacilityFilter) || "all",
    });
  }, [searchParams, setFilters]);

  const filteredRooms = useMemo(() => {
    return rooms.filter((room) => {
      if (filters.roomTypeId !== "all" && room.id !== filters.roomTypeId) {
        return false;
      }
      if (filters.maxPrice && room.monthly_price > filters.maxPrice) {
        return false;
      }
      if (filters.availableOnly && room.available_stock <= 0) {
        return false;
      }
      return matchesFacilityFilter(room, filters.facilityPref);
    });
  }, [rooms, filters]);

  const hasActiveFilter =
    filters.roomTypeId !== "all" ||
    filters.maxPrice !== null ||
    filters.facilityPref !== "all" ||
    filters.availableOnly;

  const handleReset = () => {
    resetFilters();
    if (searchParams.size > 0) {
      setSearchParams({});
    }
  };

  return (
    <>
      <PublicPageHeader
        eyebrow="KATALOG KAMAR & FASILITAS"
        title="Pilihan Kamar & Perbandingan Fasilitas"
        description="Pantau ketersediaan unit Ekonomi, Deluxe, dan Exclusive secara real-time, lalu bandingkan fasilitasnya secara berdampingan."
        actionTo="/kalkulator"
        actionLabel="Lanjut ke Kalkulator Biaya"
      />

      <section id="kamar" className="py-14 sm:py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-coklat-tua mb-1.5">
                STOK UNIT TERKINI
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-rindang-900 leading-[1.15] tracking-tight">
                Pilih Tipe Kamar Sesuai Kebutuhan
              </h2>
            </div>

            <div className="flex items-center gap-3">
              {hasActiveFilter && (
                <button
                  type="button"
                  onClick={handleReset}
                  className="text-xs font-semibold text-coklat-tua underline hover:text-rindang-900 transition-colors cursor-pointer"
                >
                  Reset Filter
                </button>
              )}
              <Link
                to="/rekomendasi"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-rindang-900 hover:text-coklat-tua transition-colors"
              >
                <span>Cek Rekomendasi AI</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          <RoomFilterBar
            rooms={rooms}
            filters={filters}
            onUpdateFilters={setFilters}
          />

          {isLoadingRooms && rooms.length === 0 ? (
            <div className="py-16 flex items-center justify-center gap-2 text-sm text-ink-muted">
              <Loader2 className="w-5 h-5 animate-spin text-coklat-tua" />
              <span>Memuat daftar tipe kamar...</span>
            </div>
          ) : roomsError && rooms.length === 0 ? (
            <div className="text-center py-12 px-6 bg-rose-50 rounded-2xl border border-rose-200">
              <AlertCircle className="w-10 h-10 text-rose-600 mx-auto mb-3" />
              <h3 className="font-display text-xl font-bold text-rindang-900">
                Gagal memuat daftar tipe kamar
              </h3>
              <p className="text-sm text-rose-700 mt-1">{roomsError}</p>
              <ShinyButton
                className="mt-4"
                onClick={() => void fetchRooms(true)}
              >
                Coba Lagi
              </ShinyButton>
            </div>
          ) : filteredRooms.length === 0 ? (
            <div className="text-center py-12 px-6 bg-coklat-soft rounded-2xl border border-dashed border-coklat-muda/50">
              <SearchX className="w-10 h-10 text-coklat-tua mx-auto mb-3" />
              <h3 className="font-display text-xl font-bold text-rindang-900">
                Tidak ada kamar yang cocok dengan filter
              </h3>
              <p className="text-sm text-gray-600 mt-1">
                Coba ubah batas anggaran atau prioritas fasilitas untuk melihat
                semua tipe kamar.
              </p>
              <ShinyButton className="mt-4" onClick={handleReset}>
                Tampilkan Semua Kamar
              </ShinyButton>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {filteredRooms.map((room) => (
                <RoomCard
                  key={room.id}
                  room={room}
                  onOpenDetail={openDetail}
                  onOpenBooking={(id) => openBooking({ roomId: id })}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      <RoomComparisonTable />
    </>
  );
}
