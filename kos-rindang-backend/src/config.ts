import z from "zod";

declare module "bun" {
  interface Env {
    // General
    PORT?: string;
    LOG_LEVEL?: string;
    CORS_ORIGINS?: string;

    // Cookie
    COOKIE_SECRET?: string;

    // Databases
    DB_HOST?: string;
    DB_PORT?: string;
    DB_USER?: string;
    DB_PASSWORD?: string;
    DB_NAME?: string;
    DB_URL?: string;

    // Better Auth
    BETTER_AUTH_SECRET?: string;
    BETTER_AUTH_URL?: string;

    // Admin Creds
    ADMIN_EMAIL?: string;
    ADMIN_PASSWORD?: string;
    ADMIN_NAME?: string;
    ADMIN_WHATSAPP_NUMBER?: string;

    // Object Storage (S3-compatible)
    S3_ENDPOINT?: string;
    S3_REGION?: string;
    S3_BUCKET?: string;
    S3_ACCESS_KEY_ID?: string;
    S3_SECRET_ACCESS_KEY?: string;
    S3_PUBLIC_BASE_URL?: string;

    // AI Service (FastAPI)
    AI_SERVICE_URL?: string;

    // WAHA Whatsapp Gateway
    WAHA_BASE_URL?: string;
    WAHA_API_KEY?: string;
    WHATSAPP_WEBHOOK_URL?: string;
  }
}

const envSchema = z.object({
  // General
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  PORT: z.coerce.number().int().positive().default(3001),
  LOG_LEVEL: z.enum(["error", "warn", "info", "debug"]).default("info"),
  CORS_ORIGINS: z.string().default(""),

  // Cookie
  COOKIE_SECRET: z.string().min(32),

  // Database
  DB_HOST: z.string().min(1).default("127.0.0.1"),
  DB_PORT: z.coerce.number().int().positive().default(5432),
  DB_USER: z.string().min(1),
  DB_PASSWORD: z.string().min(1),
  DB_NAME: z.string().min(1),
  DB_URL: z.string().regex(/^postgres(ql)?:\/\/.+/, "Must be a valid PostgreSQL connection string"),

  // Better Auth
  BETTER_AUTH_SECRET: z.string().min(32),
  BETTER_AUTH_URL: z.url(),

  // Admin creds
  ADMIN_EMAIL: z.email().default("admin@example.com"),
  ADMIN_PASSWORD: z.string().min(8),
  ADMIN_NAME: z.string().min(5),
  ADMIN_WHATSAPP_NUMBER: z
    .string()
    .regex(/^\d{8,15}$/, "Must be digits only, international format without '+' (e.g., 6281122334455)"),

  // Object Storage (S3-compatible)
  S3_ENDPOINT: z.url(),
  S3_REGION: z.string().min(1),
  S3_BUCKET: z.string().min(5),
  S3_ACCESS_KEY_ID: z.string().min(5),
  S3_SECRET_ACCESS_KEY: z.string().min(5),
  S3_PUBLIC_BASE_URL: z.url(),

  // AI Service (FastAPI)
  AI_SERVICE_URL: z.url(),

  // WAHA Whatsapp Gateway
  WAHA_BASE_URL: z.url(),
  WAHA_API_KEY: z.string().min(1),
  WHATSAPP_WEBHOOK_URL: z.url()
});

const parsedEnv = envSchema.safeParse(Bun.env);

if (!parsedEnv.success) {
  console.error("❌ Invalid environment configuration:");
  for (const issue of parsedEnv.error.issues) {
    console.error(`  • ${issue.path.join(".")}: ${issue.message}`);
  }

  process.exit(1);
}

const env = parsedEnv.data;

const config = Object.freeze({
  nodeEnv: env.NODE_ENV,
  isDev: env.NODE_ENV === "development",
  isTest: env.NODE_ENV === "test",
  isProd: env.NODE_ENV === "production",
  port: env.PORT,
  logLevel: env.LOG_LEVEL,
  cookieSecret: env.COOKIE_SECRET,

  corsOrigins: env.CORS_ORIGINS.split(",")
    .map((origin) => origin.trim())
    .filter(Boolean),

  db: Object.freeze({
    host: env.DB_HOST,
    port: env.DB_PORT,
    user: env.DB_USER,
    password: env.DB_PASSWORD,
    name: env.DB_NAME,
    url: env.DB_URL
  }),

  betterAuth: Object.freeze({
    secret: env.BETTER_AUTH_SECRET,
    baseUrl: env.BETTER_AUTH_URL
  }),

  admin: Object.freeze({
    email: env.ADMIN_EMAIL,
    name: env.ADMIN_NAME,
    password: env.ADMIN_PASSWORD,
    whatsappNumber: env.ADMIN_WHATSAPP_NUMBER
  }),

  s3: Object.freeze({
    endpoint: env.S3_ENDPOINT.replace(/\/+$/, ""),
    region: env.S3_REGION,
    bucket: env.S3_BUCKET,
    accessKeyId: env.S3_ACCESS_KEY_ID,
    secretAccessKey: env.S3_SECRET_ACCESS_KEY,
    publicBaseUrl: env.S3_PUBLIC_BASE_URL.replace(/\/+$/, "")
  }),

  ai: Object.freeze({
    baseUrl: env.AI_SERVICE_URL.replace(/\/+$/, "")
  }),

  waha: Object.freeze({
    baseUrl: env.WAHA_BASE_URL.replace(/\/+$/, ""),
    apiKey: env.WAHA_API_KEY,
    webhookUrl: env.WHATSAPP_WEBHOOK_URL.replace(/\/+$/, "")
  })
});

export type Config = typeof config;
export default config;
