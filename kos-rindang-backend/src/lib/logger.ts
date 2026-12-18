import { createLogger, format, transports } from "winston";

import config from "@/config";

const { colorize, combine, errors, json, printf, timestamp } = format;

const devFormat = combine(
  colorize(),
  printf((info) => `${info.timestamp as string} [${info.level}] ${(info.stack as string) ?? (info.message as string)}`)
);

export const logger = createLogger({
  level: config.logLevel,
  format: combine(
    errors({ stack: true }),
    timestamp({ format: "YYYY-MM-DD HH:mm:ss" }),
    config.isDev ? devFormat : json()
  ),
  transports: [new transports.Console()]
});

export const httpLogStream = {
  write: (message: string) => {
    logger.info(message.trim());
  }
};
