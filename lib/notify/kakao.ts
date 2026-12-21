import "server-only";
import { getStore } from "../store";

/**
 * 카카오톡 '나에게 보내기'.
 * 카카오 로그인(동의 항목: 카카오톡 메시지 전송 talk_message) → 토큰 저장 → 메모 API 로 전송.
 * 참고: https://developers.kakao.com/docs/latest/ko/message/rest-api
 */

export function kakaoConfigured() {
  return Boolean(process.env.KAKAO_REST_API_KEY);
}

export function appUrl() {
  return (process.env.APP_URL || "http://localhost:3000").replace(/\/$/, "");
}

export function kakaoRedirectUri() {
  return process.env.KAKAO_REDIRECT_URI || `${appUrl()}/api/kakao/callback`;
}

export function kakaoAuthorizeUrl(state: string) {
  const u = new URL("https://kauth.kakao.com/oauth/authorize");
  u.searchParams.set("client_id", process.env.KAKAO_REST_API_KEY!);
  u.searchParams.set("redirect_uri", kakaoRedirectUri());
  u.searchParams.set("response_type", "code");
  u.searchParams.set("scope", "talk_message");
  u.searchParams.set("state", state);
  return u.toString();
}

async function tokenRequest(params: Record<string, string>) {
  const body = new URLSearchParams({ client_id: process.env.KAKAO_REST_API_KEY!, ...params });
  if (process.env.KAKAO_CLIENT_SECRET) body.set("client_secret", process.env.KAKAO_CLIENT_SECRET);
  const res = await fetch("https://kauth.kakao.com/oauth/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded;charset=utf-8" },
    body,
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`카카오 토큰 요청 실패 (${res.status})`);
  return (await res.json()) as { access_token: string; refresh_token?: string; expires_in: number };
}

export async function exchangeKakaoCode(code: string) {
  const t = await tokenRequest({ grant_type: "authorization_code", redirect_uri: kakaoRedirectUri(), code });
  await getStore().saveKakaoToken({ accessToken: t.access_token, refreshToken: t.refresh_token ?? "", expiresAt: Date.now() + t.expires_in * 1000 });
}

async function validAccessToken(): Promise<string | null> {
  const store = getStore();
  const saved = await store.getKakaoToken();
  if (!saved) return null;
  if (saved.expiresAt - 5 * 60_000 > Date.now()) return saved.accessToken;
  const t = await tokenRequest({ grant_type: "refresh_token", refresh_token: saved.refreshToken });
  await store.saveKakaoToken({
    accessToken: t.access_token,
    refreshToken: t.refresh_token ?? saved.refreshToken,
    expiresAt: Date.now() + t.expires_in * 1000,
  });
  return t.access_token;
}

export async function kakaoConnected() {
  return Boolean(await getStore().getKakaoToken());
}

/** 브리핑 요약을 '나와의 채팅'으로 보낸다 */
export async function sendKakaoMemo(text: string, path: string) {
  if (!kakaoConfigured()) return { ok: false, reason: "KAKAO_REST_API_KEY 없음" };
  const token = await validAccessToken();
  if (!token) return { ok: false, reason: "카카오 연결 안 됨" };
  const link = `${appUrl()}${path}`;
  const template = {
    object_type: "text",
    text: text.slice(0, 200),
    link: { web_url: link, mobile_web_url: link },
    button_title: "노트 열기",
  };
  const res = await fetch("https://kapi.kakao.com/v2/api/talk/memo/default/send", {
    method: "POST",
    headers: { authorization: `Bearer ${token}`, "content-type": "application/x-www-form-urlencoded;charset=utf-8" },
    body: new URLSearchParams({ template_object: JSON.stringify(template) }),
    cache: "no-store",
  });
  return res.ok ? { ok: true } : { ok: false, reason: `카카오 전송 실패 (${res.status})` };
}
