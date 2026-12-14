import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

import type { Database } from "@/types/database";
import { getSupabasePublicEnv } from "./env";

type ServerClientOptions = {
  writeCookies?: boolean;
};

export async function createClient(
  { writeCookies = false }: ServerClientOptions = {}
) {
  const { url, key } = getSupabasePublicEnv();
  const cookieStore = await cookies();

  return createServerClient<Database>(url, key, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      ...(writeCookies
        ? {
            setAll(
              cookiesToSet: Array<{
                name: string;
                value: string;
                options: Parameters<typeof cookieStore.set>[2];
              }>
            ) {
              cookiesToSet.forEach(({ name, value, options }) => {
                cookieStore.set(name, value, options);
              });
            },
          }
        : {}),
    },
  });
}
