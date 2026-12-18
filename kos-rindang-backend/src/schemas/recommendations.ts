import z from "zod";

export const createRecommendationBodySchema = z.object({
  occupation_category: z.enum(["Mahasiswa", "Pekerja kantoran", "Pekerja lapangan/ritel", "Wirausaha/Freelance"]),
  gender: z.enum(["Laki-laki", "Perempuan"]),
  main_reason: z.enum(["Fasilitas", "Harga", "Keamanan", "Kebersihan/lingkungan", "Lokasi dekat tempat kerja"]),
  desired_extra_facility: z.enum([
    "Air panas",
    "Dapur bersama",
    "Mesin cuci/laundry",
    "Parkir lebih luas",
    "Ruang kerja bersama",
    "Tidak ada",
    "WiFi lebih cepat"
  ]),
  age: z.number().int().min(15).max(80),
  distance_to_work_km: z.number().min(0).max(100)
});

export type CreateRecommendationInput = z.infer<typeof createRecommendationBodySchema>;
