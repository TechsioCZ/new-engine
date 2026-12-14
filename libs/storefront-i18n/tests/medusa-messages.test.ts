import type { Client, FetchArgs, FetchInput } from "@medusajs/js-sdk"
import { describe, expect, it } from "vitest"

import { loadMedusaStorefrontMessages } from "../src/medusa/messages"

const createClient = (response: unknown) => {
  const calls: [FetchInput, FetchArgs | undefined][] = []
  const client = {
    fetch<T>(input: FetchInput, init?: FetchArgs): Promise<T> {
      calls.push([input, init])
      return Promise.resolve(response as T)
    },
  } satisfies Pick<Client, "fetch">

  return {
    calls,
    client,
  }
}

describe("loadMedusaStorefrontMessages", () => {
  it("loads the exact market and locale without caching", async () => {
    const signal = AbortSignal.timeout(1000)
    const { calls, client } = createClient({
      locale: "cs-CZ",
      market: "cz",
      messages: { "cart.title": "Košík" },
    })

    await expect(
      loadMedusaStorefrontMessages(client, {
        locale: "cs-CZ",
        market: "cz",
        signal,
      })
    ).resolves.toEqual({ "cart.title": "Košík" })

    expect(calls).toEqual([
      [
        "/store/storefront-texts",
        {
          cache: "no-store",
          query: {
            locale: "cs-CZ",
            market: "cz",
          },
          signal,
        },
      ],
    ])
  })

  it("rejects a response for a different locale", async () => {
    const { client } = createClient({
      locale: "sk-SK",
      market: "cz",
      messages: { "cart.title": "Košík" },
    })

    await expect(
      loadMedusaStorefrontMessages(client, {
        locale: "cs-CZ",
        market: "cz",
      })
    ).rejects.toThrow("Invalid storefront messages response.")
  })
})
