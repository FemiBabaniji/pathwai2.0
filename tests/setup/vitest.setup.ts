import { vi } from "vitest";

process.env.NEXT_PUBLIC_APP_URL = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

vi.mock("next/font/google", () => ({
  Inter: () => ({ className: "inter" }),
  Manrope: () => ({ className: "manrope" }),
  Public_Sans: () => ({ className: "public-sans" }),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    refresh: vi.fn(),
    prefetch: vi.fn(),
  }),
  useSearchParams: () => new URLSearchParams(),
  usePathname: () => "/",
  useParams: () => ({}),
  notFound: vi.fn(),
  redirect: vi.fn(),
}));
