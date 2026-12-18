import z from "zod";

export const wahaWebhookSchema = z.object({
  event: z.string().optional(),
  payload: z.object({
    id: z.string().optional(),
    from: z.string().optional(),
    body: z.string().optional(),
    text: z.object({ body: z.string().optional() }).optional(),
    fromMe: z.boolean().optional(),
    _data: z
      .object({
        key: z
          .object({
            remoteJid: z.string().optional(),
            remoteJidAlt: z.string().optional()
          })
          .optional()
      })
      .optional()
  })
});

export const wahaSessionStatusSchema = z.object({
  name: z.string(),
  status: z.string()
});

export const wahaQrCodeSchema = z.object({
  mimetype: z.string(),
  data: z.string()
});

export type WahaSessionStatus = z.infer<typeof wahaSessionStatusSchema>;
export type WahaWebhook = z.infer<typeof wahaWebhookSchema>;
