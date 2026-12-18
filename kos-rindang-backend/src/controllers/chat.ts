import type { RequestHandler } from "express";

import { sendOk } from "@/lib/http";
import type { CreateChatInput } from "@/schemas/chat";
import * as chatService from "@/services/chat";

export const sendChatMessage: RequestHandler<{}, {}, CreateChatInput> = async (req, res) => {
  const data = await chatService.sendChatMessage(req.body);
  sendOk(res, "Balasan chat berhasil dibuat", data);
};
