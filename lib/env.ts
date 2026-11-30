import "server-only";
import { z } from "zod";

const schema = z.object({
  NEXT_PUBLIC_APP_URL: z.string().url(),
  SESSION_SECRET: z.string().min(32, "SESSION_SECRET must be at least 32 characters"),
  SUPABASE_URL: z.string().url(),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1),
  X_CLIENT_ID: z.string().min(1),
  X_CLIENT_SECRET: z.string().min(1),
  X_HOST_USER_ID: z.string().optional().default(""),
  /** 32 random bytes, base64 (`openssl rand -base64 32`). Encrypts saved X tokens. Without it, nothing is saved
   *  and the one-click "Share my latest post" / "Check my replies" buttons ask members to paste links instead. */
  X_TOKEN_KEY: z
    .string()
    .optional()
    .default("")
    .refine((v) => !v || Buffer.from(v, "base64").length === 32, "X_TOKEN_KEY must be 32 bytes, base64"),
});

let cached: z.infer<typeof schema> | null = null;

/** Validated server env. Throws a readable error listing missing vars. */
export function env() {
  if (cached) return cached;
  const parsed = schema.safeParse(process.env);
  if (!parsed.success) {
    const issues = parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("\n");
    throw new Error(`Invalid environment variables:\n${issues}`);
  }
  cached = parsed.data;
  return cached;
}

/** True when the database is configured. Used by public pages to fall back gracefully. */
export function hasDatabase() {
  return Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
}
