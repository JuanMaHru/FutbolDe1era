import { Promo } from "@/components/Promo";
export const metadata = { alternates: { canonical: "/promo" }, title: "Promo · Fútbol de Primera", robots: { index: false, follow: false } };
export default function Page() {
  return <Promo />;
}
