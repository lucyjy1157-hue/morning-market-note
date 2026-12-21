import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "아침 시장 노트",
    short_name: "시장 노트",
    description: "매일 아침 시장 흐름을 5분 안에",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#F5EFE3",
    theme_color: "#F5EFE3",
    lang: "ko",
    icons: [
      { src: "/icons/192", sizes: "192x192", type: "image/png" },
      { src: "/icons/512", sizes: "512x512", type: "image/png" },
      { src: "/icons/512-maskable", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
