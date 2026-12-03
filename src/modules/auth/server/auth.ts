import "dotenv/config"
import { env } from "node:process"
import { drizzleAdapter } from "@better-auth/drizzle-adapter"
import { betterAuth } from "better-auth"
import { tanstackStartCookies } from "better-auth/tanstack-start"
import { account, session, user, verification } from "@/server/db/schema/auth"
import { getDatabase } from "@/server/db"

const secret = env.BETTER_AUTH_SECRET
if (!secret || secret.length < 32) {
  throw new Error("BETTER_AUTH_SECRET must contain at least 32 characters.")
}

export const auth = betterAuth({
  appName: "Krommmino",
  baseURL: env.BETTER_AUTH_URL ?? "http://localhost:3000",
  secret,
  database: drizzleAdapter(getDatabase(), {
    provider: "pg",
    schema: { user, session, account, verification },
  }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 12,
    maxPasswordLength: 128,
  },
  plugins: [tanstackStartCookies()],
})
