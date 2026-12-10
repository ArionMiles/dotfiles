// OpenCode plugin: when a Bedrock request fails because the AWS SSO token has
// expired, run `aws sso login` and retry the request.
//
// Based on https://github.com/anomalyco/opencode/issues/55550#issuecomment-6180150244
//
// Options are optional and set through the object form in `plugins`:
//   profile    AWS profile to log in with. Default: the Bedrock provider's
//              `settings.profile`, then $AWS_PROFILE, then none.
//   command    Shell command to run instead of `aws sso login`.
//   timeoutMs  Kill the login and give up after this long. Default: 5 minutes.

import { spawn, type ChildProcess } from "node:child_process"
import type { Plugin } from "@opencode/plugin"

const PROVIDER_PREFIX = "amazon-bedrock"
const MAX_ATTEMPT = 3
const DEFAULT_TIMEOUT_MS = 5 * 60_000

const isExpiredSsoError = (message: string) => /sso/i.test(message) && /expired|refresh/i.test(message)

const detached = process.platform !== "win32"

const stop = (child: ChildProcess) => {
  try {
    if (detached && child.pid) process.kill(-child.pid, "SIGTERM")
    else child.kill()
  } catch {
    child.kill()
  }
}

const plugin: Plugin.Plugin = {
  id: "aws-sso-refresh",
  setup: async (ctx) => {
    const options = ctx.options as { command?: string; profile?: string; timeoutMs?: number }
    const timeoutMs =
      typeof options.timeoutMs === "number" && options.timeoutMs > 0 ? options.timeoutMs : DEFAULT_TIMEOUT_MS
    let running: Promise<boolean> | undefined
    let active: ChildProcess | undefined

    const resolveProfile = async (providerID: string) => {
      if (options.profile) return options.profile
      const provider = await ctx.provider.get({ providerID }).catch(() => undefined)
      const configured = provider?.data.settings?.profile
      if (typeof configured === "string" && configured) return configured
      return process.env.AWS_PROFILE || undefined
    }

    const run = (profile: string | undefined) =>
      new Promise<boolean>((resolve) => {
        const child = options.command
          ? spawn(options.command, { shell: true, stdio: "ignore", detached })
          : spawn("aws", ["sso", "login", ...(profile ? ["--profile", profile] : [])], { stdio: "ignore", detached })
        active = child

        let timer: ReturnType<typeof setTimeout> | undefined
        let settled = false
        const finish = (ok: boolean) => {
          if (settled) return
          settled = true
          clearTimeout(timer)
          if (active === child) active = undefined
          resolve(ok)
        }

        timer = setTimeout(() => {
          stop(child)
          finish(false)
        }, timeoutMs)
        child.on("error", () => finish(false))
        child.on("exit", (code) => finish(code === 0))
      })

    const login = (profile: string | undefined) =>
      (running ??= run(profile).finally(() => {
        running = undefined
      }))

    await ctx.session.hook("retry", async (event) => {
      if (!event.model.providerID.startsWith(PROVIDER_PREFIX)) return
      if (!isExpiredSsoError(event.error.message)) return
      if (event.attempt > MAX_ATTEMPT) return
      const profile = await resolveProfile(event.model.providerID)
      if (await login(profile)) event.decision = { retry: true, delay: 0 }
    })

    return () => {
      if (active) stop(active)
    }
  },
}

export default plugin
