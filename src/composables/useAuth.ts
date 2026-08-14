import { ref } from "vue";
import type { User } from "@db/schema";
import { trpc } from "@/lib/trpc";

const user = ref<User | null>(null);
const loading = ref(true);
let started = false;

async function refresh() {
  loading.value = true;
  try {
    user.value = await trpc.auth.me.query();
  } catch {
    user.value = null;
  } finally {
    loading.value = false;
  }
}

export function useAuth() {
  if (!started) {
    started = true;
    void refresh();
  }

  /** 账号密码登录，成功后刷新当前用户 */
  const login = async (username: string, password: string) => {
    await trpc.auth.login.mutate({ username, password });
    await refresh();
  };

  const logout = async () => {
    try {
      await trpc.auth.logout.mutate();
    } finally {
      user.value = null;
      window.location.hash = "#/login";
      window.location.reload();
    }
  };

  return { user, loading, refresh, login, logout };
}
